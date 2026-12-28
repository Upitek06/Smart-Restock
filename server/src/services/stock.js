// Semua perubahan stok. Setiap fungsi dipanggil di dalam transaksi setelah lockStores().
import { randomUUID } from 'node:crypto';
import { conflict, notFound } from '../middleware/error.js';
import { selisihHari } from './dates.js';

export async function freeStock(db, storeId, today) {
  const { rows: [r] } = await db.query(
    `SELECT coalesce(sum(i.qty_remaining - i.reserved_qty), 0)::int AS free
     FROM store_inventory_batches i JOIN batches b ON b.id = i.batch_id
     WHERE i.store_id = $1 AND b.expired_at >= $2`,
    [storeId, today],
  );
  return r.free;
}

export async function storeStock(db, storeId, today) {
  const { rows } = await db.query(
    `SELECT b.id AS batch_id, b.batch_code, b.expired_at, b.product_id, p.name AS product,
            i.qty_remaining AS qty, i.reserved_qty AS reserved
     FROM store_inventory_batches i JOIN batches b ON b.id = i.batch_id JOIN products p ON p.id = b.product_id
     WHERE i.store_id = $1 AND i.qty_remaining > 0 ORDER BY b.expired_at, b.id`,
    [storeId],
  );
  return rows.map((r) => ({ ...r, days_left: selisihHari(today, r.expired_at), free: r.qty - r.reserved }));
}

export async function addStock(db, storeId, batchId, qty) {
  await db.query(
    `INSERT INTO store_inventory_batches(store_id, batch_id, qty_remaining) VALUES ($1, $2, $3)
     ON CONFLICT (store_id, batch_id) DO UPDATE
     SET qty_remaining = store_inventory_batches.qty_remaining + EXCLUDED.qty_remaining, updated_at = now()`,
    [storeId, batchId, qty],
  );
}

export async function recordEvent(db, { eventId = randomUUID(), line = 1, type, storeId, batchId, qty, userId }) {
  await db.query(
    `INSERT INTO stock_events(event_id, line_no, event_type, store_id, batch_id, qty, actor_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [eventId, line, type, storeId, batchId, qty, userId],
  );
}

const changeQty = (db, storeId, batchId, delta) =>
  db.query(
    `UPDATE store_inventory_batches SET qty_remaining = qty_remaining + $3, updated_at = now()
     WHERE store_id = $1 AND batch_id = $2`,
    [storeId, batchId, delta],
  );

/** Kiriman ulang dengan event_id yang sama tidak mengubah apa-apa. */
async function previousEvent(db, eventId, storeId) {
  const { rows } = await db.query(
    `SELECT e.store_id, b.batch_code, e.qty FROM stock_events e JOIN batches b ON b.id = e.batch_id
     WHERE e.event_id = $1 ORDER BY e.line_no`,
    [eventId],
  );
  if (!rows.length) return null;
  if (rows[0].store_id !== storeId) throw conflict('DUPLICATE_EVENT', 'event_id sudah dipakai');
  return rows.map(({ batch_code, qty }) => ({ batch_code, qty }));
}

async function inventoryRow(db, storeId, batchId) {
  const { rows: [row] } = await db.query(
    `SELECT i.qty_remaining, i.reserved_qty, b.batch_code
     FROM store_inventory_batches i JOIN batches b ON b.id = i.batch_id
     WHERE i.store_id = $1 AND i.batch_id = $2`,
    [storeId, batchId],
  );
  if (!row) throw notFound('Batch ini tidak ada di toko');
  return row;
}

/** FEFO: batch yang paling cepat basi dipotong lebih dulu. Yang dicadangkan tidak ikut. */
async function sell(db, { storeId, userId, event_id, qty }, today) {
  const { rows } = await db.query(
    `SELECT i.batch_id, b.batch_code, i.qty_remaining - i.reserved_qty AS free
     FROM store_inventory_batches i JOIN batches b ON b.id = i.batch_id
     WHERE i.store_id = $1 AND b.expired_at >= $2 AND i.qty_remaining > i.reserved_qty
     ORDER BY b.expired_at, b.id`,
    [storeId, today],
  );
  const available = rows.reduce((sum, r) => sum + r.free, 0);
  if (available < qty) throw conflict('INSUFFICIENT_STOCK', 'Stok tidak cukup', { free_stock: available });

  const lines = [];
  let remaining = qty;
  for (const row of rows) {
    if (remaining === 0) break;
    const take = Math.min(row.free, remaining);
    await changeQty(db, storeId, row.batch_id, -take);
    await recordEvent(db, {
      eventId: event_id, line: lines.length + 1, type: 'TERJUAL', storeId, batchId: row.batch_id, qty: take, userId,
    });
    lines.push({ batch_code: row.batch_code, qty: take });
    remaining -= take;
  }
  return lines;
}

async function damage(db, { storeId, userId, event_id, type, batch_id, qty }) {
  const row = await inventoryRow(db, storeId, batch_id);
  const free = row.qty_remaining - row.reserved_qty;
  if (free < qty) {
    throw conflict('INSUFFICIENT_STOCK', 'Stok bebas batch ini tidak cukup. Kalau ada cadangan, batalkan transfernya dulu.', {
      free_stock: free, reserved_qty: row.reserved_qty,
    });
  }
  await changeQty(db, storeId, batch_id, -qty);
  await recordEvent(db, { eventId: event_id, type, storeId, batchId: batch_id, qty, userId });
  return [{ batch_code: row.batch_code, qty }];
}

async function reconcile(db, { storeId, userId, event_id, batch_id, actual_qty }) {
  const row = await inventoryRow(db, storeId, batch_id);
  if (actual_qty < row.reserved_qty) {
    throw conflict('INSUFFICIENT_STOCK', 'Stok fisik di bawah jumlah cadangan. Batalkan transfernya dulu.', {
      reserved_qty: row.reserved_qty,
    });
  }
  const diff = actual_qty - row.qty_remaining;
  await changeQty(db, storeId, batch_id, diff);
  await recordEvent(db, { eventId: event_id, type: 'REKONSILIASI', storeId, batchId: batch_id, qty: diff, userId });
  return [{ batch_code: row.batch_code, qty: diff }];
}

export async function applyEvent(db, event, today) {
  const previous = await previousEvent(db, event.event_id, event.storeId);
  if (previous) return { duplicate: true, lines: previous };
  const handler = { TERJUAL: sell, RUSAK: damage, RETUR: damage, REKONSILIASI: reconcile }[event.type];
  return { duplicate: false, lines: await handler(db, event, today) };
}
