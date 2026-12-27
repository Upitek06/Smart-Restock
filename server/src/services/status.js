// Menghitung status toko dari isi database, memakai rumus di rules.js.
import { lockStores, tx } from '../db/tx.js';
import { hariIni, tambahHari } from './dates.js';
import { tentukanStatus } from './rules.js';

/** Data mentah semua toko (atau toko tertentu) untuk dihitung. */
export async function loadStores(db, today, ids = null) {
  const q = async (sql, params) => (await db.query(sql, params)).rows;
  const filter = (column) => `($1::int[] IS NULL OR ${column} = ANY($1))`;

  const stores = await q(`SELECT id, name, lat, lon FROM stores WHERE ${filter('id')} ORDER BY id`, [ids]);
  const batches = await q(
    `SELECT i.store_id, i.batch_id, b.batch_code, i.qty_remaining AS qty, i.reserved_qty AS reserved,
            b.expired_at AS "expiredAt"
     FROM store_inventory_batches i JOIN batches b ON b.id = i.batch_id
     WHERE ${filter('i.store_id')} AND i.qty_remaining > 0 ORDER BY b.expired_at, b.id`,
    [ids],
  );
  const sales = await q(
    `SELECT store_id, (created_at AT TIME ZONE 'Asia/Jakarta')::date AS day, sum(qty)::int AS qty
     FROM stock_events
     WHERE ${filter('store_id')} AND event_type = 'TERJUAL' AND created_at >= $2::date
     GROUP BY 1, 2`,
    [ids, tambahHari(today, -90)],
  );
  const notes = await q(
    `SELECT store_id, status_tag, note FROM store_context_memory
     WHERE ${filter('store_id')} AND status = 'CONFIRMED' AND $2::date BETWEEN valid_from AND valid_until`,
    [ids, today],
  );
  const [product] = await q('SELECT * FROM products ORDER BY id LIMIT 1'); // MVP satu produk

  return stores.map((store) => {
    const own = (list) => list.filter((r) => r.store_id === store.id);
    const state = {
      ...store,
      batches: own(batches),
      sales: new Map(own(sales).map((r) => [r.day, r.qty])),
      notes: own(notes),
      product,
    };
    state.closed = state.notes.some((n) => n.status_tag === 'TEMPORARY_CLOSED');
    state.equipmentIssue = state.notes.some((n) => n.status_tag === 'EQUIPMENT_ISSUE');
    state.result = tentukanStatus({
      hari: today,
      batches: state.batches,
      penjualan: state.sales,
      tutup: state.closed,
      minKritis: product.min_dos_critical,
      minWarning: product.min_dos_warning,
    });
    return state;
  });
}

const round = (n) => (n === null ? null : Math.round(n * 100) / 100);

/** Hitung ulang dan simpan. ids = null berarti semua toko. */
export async function recalcStores(ids = null) {
  return tx(async (db) => {
    const all = ids ?? (await db.query('SELECT id FROM stores')).rows.map((r) => r.id);
    await lockStores(db, ...all);
    const states = await loadStores(db, hariIni(), all);
    const pins = [];
    for (const s of states) {
      const pin = {
        store_id: s.id,
        status_pin: s.result.status,
        burn_rate: round(s.result.laju),
        dos_days: round(s.result.dos),
        free_stock: s.result.stok,
      };
      await db.query(
        'UPDATE stores SET status_pin = $2, burn_rate = $3, dos_days = $4, updated_at = now() WHERE id = $1',
        [s.id, pin.status_pin, pin.burn_rate, pin.dos_days],
      );
      pins.push(pin);
    }
    return pins;
  });
}
