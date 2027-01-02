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
const receiveBody = scanBody({
  qty: z.number().int().min(1).optional(),
  damaged_qty: z.number().int().min(0).optional(),
  receiver_note: z.string().trim().max(1000).optional(),
  evidence_ref: z.string().trim().max(500).optional(),
});

const reportActionBody = z.object({
  action: z.enum(['ACKNOWLEDGE', 'PROCESS_RETURN', 'RESOLVE']),
  note: z.string().trim().max(500).optional(),
});
const reportFilters = z.object({
  filter: z.enum(['all', 'discrepancy', 'complete']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const shipmentsRouter = Router();

shipmentsRouter.get('/reports', requireAuth('PABRIK'), async (req, res) => {
  const { filter = 'all', search = '' } = parse(reportFilters, req.query);
  const params = [filter, search ? `%${search}%` : null];
  const where = `h.status = 'RECEIVED' AND h.received_at >= now() - interval '7 days'
    AND ($1 = 'all' OR ($1 = 'discrepancy' AND (coalesce(h.received_qty, 0) < h.qty OR h.damaged_qty > 0 OR h.report_status <> 'NONE'))
      OR ($1 = 'complete' AND coalesce(h.received_qty, 0) = h.qty AND h.damaged_qty = 0 AND h.report_status = 'NONE'))
    AND ($2::text IS NULL OR concat_ws(' ', s.name, b.batch_code, p.name, h.receiver_note) ILIKE $2)`;
  const [listResult, summaryResult] = await Promise.all([
    pool.query(
      `SELECT h.id, concat('SJ-', to_char(h.received_at, 'YYMM'), '-', lpad(h.id::text, 3, '0')) AS report_code,
              h.store_id, s.name AS store_name, b.batch_code, p.name AS product_name,
              h.qty AS sent_qty, h.received_qty, h.qty - coalesce(h.received_qty, 0) AS missing_qty,
              h.damaged_qty,
              coalesce(h.receiver_note, CASE WHEN h.damaged_qty > 0 THEN concat(h.damaged_qty, ' unit dilaporkan rusak saat diterima.') END) AS receiver_note,
              h.evidence_ref, h.report_status,
              h.report_action_note, h.created_at, h.received_at
       FROM shipments h JOIN stores s ON s.id = h.store_id
       JOIN batches b ON b.id = h.batch_id JOIN products p ON p.id = b.product_id
       WHERE ${where} ORDER BY CASE WHEN h.report_status IN ('OPEN','RETURN_REQUESTED') THEN 0 ELSE 1 END,
         h.received_at DESC, h.id ASC LIMIT 200`, params,
    ),
    pool.query(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE coalesce(received_qty, 0) = qty AND damaged_qty = 0 AND report_status = 'NONE')::int AS matched,
              count(*) FILTER (WHERE coalesce(received_qty, 0) < qty OR damaged_qty > 0 OR report_status <> 'NONE')::int AS discrepancies
       FROM shipments WHERE status = 'RECEIVED' AND received_at >= now() - interval '7 days'`,
    ),
  ]);
  res.json({ reports: listResult.rows, summary: summaryResult.rows[0] });
});

shipmentsRouter.get('/', requireAuth('TOKO', 'PABRIK'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT h.id, h.batch_id, b.batch_code, p.name AS product_name,
            h.store_id, s.name AS store_name, h.qty, h.received_qty, b.expired_at,
            h.status, h.driver_name, h.vehicle_plate, h.eta_at, h.created_at, h.received_at
     FROM shipments h JOIN batches b ON b.id = h.batch_id JOIN stores s ON s.id = h.store_id
     JOIN products p ON p.id = b.product_id
     WHERE $1::int IS NULL OR h.store_id = $1 ORDER BY h.id DESC LIMIT 200`,
    [req.user.role === 'TOKO' ? req.user.store_id : null],
  );
  res.json({ shipments: rows });
});

const sendBody = z.object({
  batch_id: z.number().int().positive(),
  store_id: z.number().int().positive(),
  qty: z.number().int().min(1).max(100_000),
  driver_name: z.string().trim().max(120).optional().default(''),
  vehicle_plate: z.string().trim().max(24).optional().default(''),
  eta_at: z.iso.datetime().optional().nullable(),
});

shipmentsRouter.post('/', requireAuth('PABRIK'), async (req, res) => {
  const { batch_id, store_id, qty, driver_name, vehicle_plate, eta_at } = parse(sendBody, req.body);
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
      `INSERT INTO shipments (batch_id, store_id, qty, driver_name, vehicle_plate, eta_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [batch_id, store_id, qty, driver_name || null, vehicle_plate || null, eta_at || null],
    );
    return row.id;
  });
  // Barang dalam perjalanan ikut dihitung saat menilai daya serap toko.
  await req.app.locals.stockChanged([store_id], 'DIKIRIM_PABRIK');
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
    const damagedQty = body.damaged_qty ?? 0;
    if (damagedQty > qty) throw new ApiError(400, 'VALIDATION', 'Jumlah rusak tidak boleh lebih dari jumlah yang diterima');
    const note = body.receiver_note || (qty < h.qty
      ? `Selisih ${h.qty - qty} unit dari surat jalan.` : null);
    const hasReport = qty < h.qty || damagedQty > 0 || Boolean(body.receiver_note || body.evidence_ref);

    await db.query(`UPDATE shipments SET status = 'RECEIVED', received_at = now(), received_qty = $2,
      damaged_qty = $3, receiver_note = $4, evidence_ref = $5, report_status = $6 WHERE id = $1`,
    [id, qty, damagedQty, note, body.evidence_ref || null, hasReport ? 'OPEN' : 'NONE']);
    const usableQty = qty - damagedQty;
    if (usableQty > 0) {
      await addStock(db, storeId, h.batch_id, usableQty);
      await recordEvent(db, { type: 'DITERIMA', storeId, batchId: h.batch_id, qty: usableQty, userId: req.user.id });
    }
    if (damagedQty > 0) {
      await recordEvent(db, { type: 'RUSAK', storeId, batchId: h.batch_id, qty: damagedQty, userId: req.user.id });
    }
    return { id: h.id, status: 'RECEIVED', batch_code: h.batch_code, qty, usable_qty: usableQty, expired_at: h.expired_at };
  });
  await req.app.locals.stockChanged([storeId], 'DITERIMA');
  req.app.locals.hub.broadcast('SHIPMENT_REPORT_UPDATED', { id });
  res.json(result);
});

shipmentsRouter.patch('/:id/report', requireAuth('PABRIK'), async (req, res) => {
  const id = idParam(req.params.id);
  const { action, note } = parse(reportActionBody, req.body);
  const actionConfig = {
    ACKNOWLEDGE: { next: 'ACKNOWLEDGED', previous: ['OPEN'] },
    PROCESS_RETURN: { next: 'RETURN_PROCESSING', previous: ['OPEN', 'ACKNOWLEDGED', 'RETURN_REQUESTED'] },
    RESOLVE: { next: 'RESOLVED', previous: ['RETURN_PROCESSING'] },
  }[action];
  const { rows: [report] } = await pool.query(
    `UPDATE shipments SET report_status = $2, report_action_note = coalesce($3, report_action_note),
       report_updated_by = $4, report_updated_at = now()
     WHERE id = $1 AND status = 'RECEIVED' AND report_status = ANY($5::text[])
     RETURNING id, report_status, report_action_note, report_updated_at`,
    [id, actionConfig.next, note || null, req.user.id, actionConfig.previous],
  );
  if (!report) {
    const { rows: [existing] } = await pool.query('SELECT status, report_status FROM shipments WHERE id = $1', [id]);
    if (!existing) throw notFound('Laporan penerima tidak ditemukan');
    throw conflict('REPORT_STATUS_CONFLICT', `Laporan tidak dapat diproses dari status ${existing.report_status}`);
  }
  req.app.locals.hub.broadcast('SHIPMENT_REPORT_UPDATED', { id });
  req.app.locals.hub.broadcast('TRACEABILITY_UPDATED', { id });
  res.json(report);
});
