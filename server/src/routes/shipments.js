import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { lockStores, tx } from '../db/tx.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError, conflict, idParam, notFound, parse } from '../middleware/error.js';
import { hariIni } from '../services/dates.js';
import { addStock, recordEvent } from '../services/stock.js';
import { matchesBatch, scanBody } from '../services/scan.js';

// qty boleh lebih kecil dari yang dikirim, misalnya ada botol pecah di jalan.
const receiveBody = scanBody({ qty: z.number().int().min(1).optional() });

export const shipmentsRouter = Router();

shipmentsRouter.get('/', requireAuth('TOKO', 'PABRIK'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT h.id, b.batch_code, b.qr_token, p.name AS product, h.store_id, s.name AS store_name,
            h.qty, h.received_qty, b.expired_at, h.status, h.created_at, h.received_at
     FROM shipments h JOIN batches b ON b.id = h.batch_id JOIN products p ON p.id = b.product_id JOIN stores s ON s.id = h.store_id
     WHERE $1::int IS NULL OR h.store_id = $1 ORDER BY h.id DESC LIMIT 200`,
    [req.user.store_id],
  );
  res.json({ shipments: rows });
});

const sendBody = z.object({
  batch_id: z.number().int().positive(),
  store_id: z.number().int().positive(),
  qty: z.number().int().min(1).max(100_000),
});

shipmentsRouter.post('/', requireAuth('PABRIK'), async (req, res) => {
  const { batch_id, store_id, qty } = parse(sendBody, req.body);
  const id = await tx(async (db) => {
    // Baris batch dikunci supaya dua pengiriman bersamaan tidak melebihi total produksi.
    const { rows: [batch] } = await db.query(
      'SELECT total_qty, expired_at FROM batches WHERE id = $1 FOR NO KEY UPDATE', [batch_id],
    );
    if (!batch) throw notFound('Batch tidak ada');
    if (batch.expired_at < hariIni()) throw conflict('BATCH_EXPIRED', 'Batch sudah kedaluwarsa');
    const { rows: [store] } = await db.query('SELECT id FROM stores WHERE id = $1', [store_id]);
    if (!store) throw notFound('Toko tidak ada');
    const { rows: [{ sent }] } = await db.query(
      'SELECT coalesce(sum(qty), 0)::int AS sent FROM shipments WHERE batch_id = $1', [batch_id],
    );
    if (sent + qty > batch.total_qty) {
      throw conflict('INSUFFICIENT_STOCK', 'Melebihi sisa batch di pabrik', { available: batch.total_qty - sent });
    }
    const { rows: [row] } = await db.query(
      'INSERT INTO shipments (batch_id, store_id, qty) VALUES ($1, $2, $3) RETURNING id',
      [batch_id, store_id, qty],
    );
    return row.id;
  });
  // Barang dalam perjalanan ikut dihitung saat menilai daya serap toko.
  await req.app.locals.stockChanged([store_id], 'DIKIRIM_PABRIK');
  req.app.locals.hub.broadcast('TRACEABILITY_UPDATED', { batch_id, store_id });
  res.status(201).json({ id, status: 'SHIPPED' });
});

shipmentsRouter.post('/:id/receive', requireAuth('TOKO'), async (req, res) => {
  const id = idParam(req.params.id);
  const body = parse(receiveBody, req.body);
  const storeId = req.user.store_id;
  const result = await tx(async (db) => {
    await lockStores(db, storeId);
    const { rows: [h] } = await db.query(
      `SELECT h.id, h.status, h.qty, h.batch_id, b.batch_code, b.qr_token, b.expired_at
       FROM shipments h JOIN batches b ON b.id = h.batch_id
       WHERE h.id = $1 AND h.store_id = $2 FOR UPDATE OF h`,
      [id, storeId],
    );
    if (!h) throw notFound('Kiriman tidak ada');
    if (h.status !== 'SHIPPED') throw conflict('ALREADY_RECEIVED', 'Kiriman ini sudah diterima');
    if (!matchesBatch(body, h)) throw conflict('QR_MISMATCH', 'QR atau kode batch tidak cocok dengan kiriman ini');
    if (h.expired_at < hariIni()) throw conflict('BATCH_EXPIRED', 'Batch sudah lewat kedaluwarsa. Hubungi pabrik.');
    const qty = body.qty ?? h.qty;
    if (qty > h.qty) throw new ApiError(400, 'VALIDATION', `Jumlah diterima tidak boleh lebih dari ${h.qty}`);

    await db.query(`UPDATE shipments SET status = 'RECEIVED', received_at = now(), received_qty = $2 WHERE id = $1`, [id, qty]);
    await addStock(db, storeId, h.batch_id, qty);
    await recordEvent(db, { type: 'DITERIMA', storeId, batchId: h.batch_id, qty, userId: req.user.id });
    return { id: h.id, status: 'RECEIVED', batch_code: h.batch_code, qty, expired_at: h.expired_at };
  });
  await req.app.locals.stockChanged([storeId], 'DITERIMA');
  req.app.locals.hub.broadcast('TRACEABILITY_UPDATED', { shipment_id: id, store_id: storeId });
  res.json(result);
});
