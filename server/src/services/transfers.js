// Alur status: PROPOSED -> APPROVED -> SHIPPED -> RECEIVED, atau REJECTED / CANCELLED.
import { pool } from '../db/pool.js';
import { lockStores, tx } from '../db/tx.js';
import { conflict, forbidden, notFound } from '../middleware/error.js';
import { canReceive, capacity, incoming } from './candidates.js';
import { hariIni, selisihHari } from './dates.js';
import { matchesBatch } from './scan.js';
import { addStock, recordEvent } from './stock.js';
import { loadStores } from './status.js';
import { fillReason } from './text.js';

export async function listTransfers({ statuses, storeId = null }) {
  const { rows } = await pool.query(
    `SELECT r.*, b.batch_code, b.expired_at, f.name AS from_name, t.name AS to_name, l.used_fallback
     FROM redistributions r
     JOIN batches b ON b.id = r.batch_id
     JOIN stores f ON f.id = r.from_store_id
     JOIN stores t ON t.id = r.to_store_id
     LEFT JOIN agent_actions_log l ON l.redistribution_id = r.id
     WHERE ($1::text[] IS NULL OR r.status = ANY($1))
       AND ($2::int IS NULL OR r.from_store_id = $2 OR r.to_store_id = $2)
     ORDER BY r.id DESC LIMIT 200`,
    [statuses, storeId],
  );
  return rows.map((r) => ({
    id: r.id,
    from: { id: r.from_store_id, name: r.from_name },
    to: { id: r.to_store_id, name: r.to_name },
    batch_code: r.batch_code,
    expired_at: r.expired_at,
    qty: r.qty,
    road_km: r.road_km,
    cost: r.cost,
    saved_value: r.saved_value,
    status: r.status,
    reason: fillReason(r.ai_reason, r),
    needs_human_check: r.needs_human_check,
    used_fallback: r.used_fallback ?? false,
    created_at: r.created_at,
  }));
}

/** Kunci toko yang terlibat, lalu baca ulang barisnya sebelum mengubah apa pun. */
function withTransfer(id, sides, fn) {
  return tx(async (db) => {
    const { rows: [found] } = await db.query(
      'SELECT from_store_id, to_store_id FROM redistributions WHERE id = $1', [id],
    );
    if (!found) throw notFound('Transfer tidak ada');
    await lockStores(db, ...sides.map((side) => found[`${side}_store_id`]));
    const { rows: [row] } = await db.query('SELECT * FROM redistributions WHERE id = $1 FOR UPDATE', [id]);
    return fn(db, row);
  });
}

function assertSide(row, side, storeId) {
  if (row[`${side}_store_id`] === storeId) return;
  const involved = row.from_store_id === storeId || row.to_store_id === storeId;
  throw involved ? forbidden('Bukan giliran toko ini') : notFound('Transfer tidak ada');
}

const invalidStatus = (row) =>
  conflict('INVALID_STATUS', `Tidak bisa dilakukan, status sekarang ${row.status}`);

const logDecision = (db, id, decision, userId) =>
  db.query('UPDATE agent_actions_log SET decision = $2, decided_by = $3 WHERE redistribution_id = $1', [
    id, decision, userId,
  ]);

export function decide(id, { decision, adjusted_qty, note }, userId) {
  return withTransfer(id, ['from', 'to'], async (db, row) => {
    if (row.status !== 'PROPOSED') throw invalidStatus(row);
    if (decision === 'REJECTED') {
      await db.query(
        `UPDATE redistributions SET status = 'REJECTED', human_note = $2, decided_by = $3, decided_at = now()
         WHERE id = $1`,
        [id, note ?? null, userId],
      );
      await logDecision(db, id, decision, userId);
      return { id, status: 'REJECTED', qty: row.qty, saved_value: row.saved_value, from: row.from_store_id };
    }

    const today = hariIni();
    const [a, b] = await loadStores(db, today, [row.from_store_id, row.to_store_id]);
    const from = a.id === row.from_store_id ? a : b;
    const to = a.id === row.to_store_id ? a : b;
    if (from.closed || !canReceive(to)) {
      throw conflict('INVALID_STATUS', 'Toko asal atau tujuan sedang tidak bisa melakukan transfer');
    }
    const batch = from.batches.find((x) => x.batch_id === row.batch_id);
    const free = batch && selisihHari(today, batch.expiredAt) >= 1 ? batch.qty - batch.reserved : 0;
    const coming = (await incoming(db, ['APPROVED', 'SHIPPED'])).get(to.id) ?? 0;
    const max = batch ? Math.min(free, capacity(to, coming, batch.expiredAt, today)) : 0;
    const qty = decision === 'MODIFIED' ? adjusted_qty : row.qty;
    if (qty > max) {
      throw conflict('INSUFFICIENT_STOCK', 'Stok atau daya serap sudah berubah', { max_qty: max });
    }

    const saved = qty * from.product.unit_price_cost - row.cost;
    await db.query(
      `UPDATE store_inventory_batches SET reserved_qty = reserved_qty + $3 WHERE store_id = $1 AND batch_id = $2`,
      [row.from_store_id, row.batch_id, qty],
    );
    await db.query(
      `UPDATE redistributions SET status = 'APPROVED', qty = $2, saved_value = $3, human_note = $4,
         decided_by = $5, decided_at = now() WHERE id = $1`,
      [id, qty, saved, note ?? null, userId],
    );
    await logDecision(db, id, decision, userId);
    return { id, status: 'APPROVED', qty, saved_value: saved, from: row.from_store_id };
  });
}

export function ship(id, { storeId, userId }) {
  return withTransfer(id, ['from'], async (db, row) => {
    assertSide(row, 'from', storeId);
    if (row.status !== 'APPROVED') throw invalidStatus(row);
    const { rows: [batch] } = await db.query('SELECT expired_at FROM batches WHERE id = $1', [row.batch_id]);
    if (batch.expired_at < hariIni()) throw conflict('BATCH_EXPIRED', 'Batch sudah basi. Minta pabrik membatalkan.');
    // Stok keluar dari toko asal saat dikirim, bukan saat diterima.
    await db.query(
      `UPDATE store_inventory_batches SET qty_remaining = qty_remaining - $3, reserved_qty = reserved_qty - $3,
         updated_at = now() WHERE store_id = $1 AND batch_id = $2`,
      [row.from_store_id, row.batch_id, row.qty],
    );
    await db.query(`UPDATE redistributions SET status = 'SHIPPED', shipped_at = now() WHERE id = $1`, [id]);
    await recordEvent(db, { type: 'TRANSFER_KELUAR', storeId, batchId: row.batch_id, qty: row.qty, userId });
    return { id, status: 'SHIPPED' };
  });
}

export function receive(id, scan, { storeId, userId }) {
  return withTransfer(id, ['to'], async (db, row) => {
    assertSide(row, 'to', storeId);
    if (row.status === 'RECEIVED') throw conflict('ALREADY_RECEIVED', 'Transfer ini sudah diterima');
    if (row.status !== 'SHIPPED') throw invalidStatus(row);
    const { rows: [batch] } = await db.query('SELECT batch_code, qr_token FROM batches WHERE id = $1', [row.batch_id]);
    if (!matchesBatch(scan, batch)) throw conflict('QR_MISMATCH', 'QR atau kode batch tidak cocok');
    await db.query(`UPDATE redistributions SET status = 'RECEIVED', received_at = now() WHERE id = $1`, [id]);
    await addStock(db, storeId, row.batch_id, row.qty);
    await recordEvent(db, { type: 'TRANSFER_MASUK', storeId, batchId: row.batch_id, qty: row.qty, userId });
    return { id, status: 'RECEIVED' };
  });
}

export function cancel(id, userId) {
  return withTransfer(id, ['from'], async (db, row) => {
    if (!['PROPOSED', 'APPROVED'].includes(row.status)) throw invalidStatus(row);
    if (row.status === 'APPROVED') {
      await db.query(
        `UPDATE store_inventory_batches SET reserved_qty = reserved_qty - $3 WHERE store_id = $1 AND batch_id = $2`,
        [row.from_store_id, row.batch_id, row.qty],
      );
    }
    await db.query(
      `UPDATE redistributions SET status = 'CANCELLED', decided_by = $2, decided_at = now() WHERE id = $1`,
      [id, userId],
    );
    return { id, status: 'CANCELLED', from: row.from_store_id };
  });
}
