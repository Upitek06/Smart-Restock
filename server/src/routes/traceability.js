import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { idParam, notFound, parse } from '../middleware/error.js';
import { z } from 'zod';

const filtersSchema = z.object({
  range: z.enum(['7d', '30d', 'all']).optional(),
  category: z.enum(['QR', 'ARMADA', 'TOKO', 'SELISIH']).optional(),
  search: z.string().trim().max(100).optional(),
});

// Sumber riwayat dari transaksi yang sudah tercatat. DITERIMA dari stock_events
// tidak dimasukkan lagi karena penerimaan kiriman sudah punya baris shipment.
const activitySource = `
  SELECT 'batch-' || b.id AS id, 'QR'::text AS category, 'QR_ISSUED'::text AS kind,
         b.created_at AS happened_at, b.id AS batch_id, b.batch_code, p.name AS product,
         NULL::int AS store_id, NULL::text AS store_name, b.total_qty AS qty,
         NULL::int AS expected_qty, 'Stiker QR batch diterbitkan'::text AS title,
         concat(b.total_qty, ' unit · produksi ', to_char(b.produced_at, 'DD Mon YYYY')) AS detail,
         'COMPLETE'::text AS status, NULL::text AS actor_name
  FROM batches b JOIN products p ON p.id = b.product_id

  UNION ALL

  SELECT 'shipment-sent-' || h.id, 'ARMADA', 'SHIPMENT_SENT', h.created_at,
         b.id, b.batch_code, p.name, s.id, s.name, h.qty, NULL::int,
         'Armada berangkat ke ' || s.name,
         concat(h.qty, ' unit dikirim · ', b.batch_code),
         CASE WHEN h.status = 'RECEIVED' AND coalesce(h.received_qty, h.qty) < h.qty THEN 'PARTIAL' ELSE h.status END,
         NULL::text
  FROM shipments h JOIN batches b ON b.id = h.batch_id
       JOIN products p ON p.id = b.product_id JOIN stores s ON s.id = h.store_id

  UNION ALL

  SELECT 'shipment-received-' || h.id,
         CASE WHEN coalesce(h.received_qty, h.qty) < h.qty THEN 'SELISIH' ELSE 'TOKO' END,
         'SHIPMENT_RECEIVED', h.received_at, b.id, b.batch_code, p.name, s.id, s.name,
         coalesce(h.received_qty, h.qty), h.qty,
         CASE WHEN coalesce(h.received_qty, h.qty) < h.qty
           THEN 'Selisih serah terima — ' || s.name ELSE 'Serah terima selesai — ' || s.name END,
         concat(coalesce(h.received_qty, h.qty), ' dari ', h.qty, ' unit diterima dengan QR'),
         CASE WHEN coalesce(h.received_qty, h.qty) < h.qty THEN 'PARTIAL' ELSE 'VERIFIED' END,
         NULL::text
  FROM shipments h JOIN batches b ON b.id = h.batch_id
       JOIN products p ON p.id = b.product_id JOIN stores s ON s.id = h.store_id
  WHERE h.status = 'RECEIVED'

  UNION ALL

  SELECT 'stock-' || e.id,
         CASE WHEN e.event_type IN ('RUSAK', 'REKONSILIASI') THEN 'SELISIH' ELSE 'TOKO' END,
         e.event_type, e.created_at, b.id, b.batch_code, p.name, s.id, s.name, e.qty,
         NULL::int,
         CASE e.event_type
           WHEN 'TERJUAL' THEN 'Penjualan dicatat — ' || s.name
           WHEN 'RUSAK' THEN 'Produk rusak dilaporkan — ' || s.name
           WHEN 'RETUR' THEN 'Retur produk — ' || s.name
           WHEN 'REKONSILIASI' THEN 'Stok fisik dikonfirmasi — ' || s.name
           WHEN 'TRANSFER_KELUAR' THEN 'Transfer keluar — ' || s.name
           WHEN 'TRANSFER_MASUK' THEN 'Transfer masuk — ' || s.name
           ELSE e.event_type
         END,
         CASE WHEN e.event_type = 'REKONSILIASI'
           THEN concat('Perubahan stok ', e.qty, ' unit · ', b.batch_code)
           ELSE concat(e.qty, ' unit · ', b.batch_code) END,
         'RECORDED', u.full_name
  FROM stock_events e JOIN batches b ON b.id = e.batch_id
       JOIN products p ON p.id = b.product_id JOIN stores s ON s.id = e.store_id
       LEFT JOIN users u ON u.id = e.actor_id
  WHERE e.event_type <> 'DITERIMA'
`;

function startAt(range) {
  if (range === 'all') return null;
  const hours = range === '30d' ? 30 * 24 : 7 * 24;
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export const traceabilityRouter = Router();
traceabilityRouter.use(requireAuth('PABRIK'));

traceabilityRouter.get('/', async (req, res) => {
  const { range = '7d', category, search = '' } = parse(filtersSchema, req.query);
  const from = startAt(range);
  const values = [from, category ?? null, search ? `%${search}%` : null];
  const where = `($1::timestamptz IS NULL OR happened_at >= $1)
    AND ($2::text IS NULL OR category = $2)
    AND ($3::text IS NULL OR concat_ws(' ', batch_code, product, store_name, title, detail) ILIKE $3)`;

  const [activityResult, summaryResult] = await Promise.all([
    pool.query(
      `WITH activities AS (${activitySource})
       SELECT activities.*, count(*) OVER()::int AS total_count
       FROM activities WHERE ${where}
       ORDER BY happened_at DESC, id DESC LIMIT 200`,
      values,
    ),
    pool.query(
      `WITH activities AS (${activitySource})
       SELECT count(*)::int AS activities,
              count(*) FILTER (WHERE kind = 'SHIPMENT_SENT')::int AS shipments,
              count(*) FILTER (WHERE kind = 'SHIPMENT_SENT' AND status = 'RECEIVED')::int AS received,
              count(*) FILTER (WHERE kind = 'SHIPMENT_SENT' AND status = 'SHIPPED')::int AS pending,
              count(*) FILTER (WHERE kind = 'SHIPMENT_RECEIVED' AND status = 'PARTIAL')::int AS discrepancies,
              count(*) FILTER (WHERE category = 'QR')::int AS qr_count,
              count(*) FILTER (WHERE category = 'ARMADA')::int AS armada_count,
              count(*) FILTER (WHERE category = 'TOKO')::int AS toko_count,
              count(*) FILTER (WHERE category = 'SELISIH')::int AS selisih_count
       FROM activities WHERE $1::timestamptz IS NULL OR happened_at >= $1`,
      [from],
    ),
  ]);

  const summary = summaryResult.rows[0];
  const shipments = Number(summary.shipments);
  const received = Number(summary.received);
  res.json({
    range,
    summary: {
      activities: Number(summary.activities),
      shipments,
      received,
      pending: Number(summary.pending),
      discrepancies: Number(summary.discrepancies),
      verification_rate: shipments ? Math.round((received / shipments) * 1000) / 10 : 0,
      categories: {
        QR: Number(summary.qr_count),
        ARMADA: Number(summary.armada_count),
        TOKO: Number(summary.toko_count),
        SELISIH: Number(summary.selisih_count),
      },
    },
    events: activityResult.rows.map(({ total_count, ...event }) => ({ ...event, qty: Number(event.qty), expected_qty: event.expected_qty === null ? null : Number(event.expected_qty) })),
    total: activityResult.rows[0]?.total_count ?? 0,
  });
});

traceabilityRouter.get('/batches/:id', async (req, res) => {
  const id = idParam(req.params.id);
  const { rows: [batch] } = await pool.query(
    `SELECT b.id, b.batch_code, b.produced_at, b.expired_at, b.created_at, b.total_qty,
            p.name AS product, coalesce(sum(h.qty), 0)::int AS shipped_qty,
            coalesce(sum(h.received_qty) FILTER (WHERE h.status = 'RECEIVED'), 0)::int AS received_qty,
            count(h.id)::int AS shipment_count,
            count(h.id) FILTER (WHERE h.status = 'RECEIVED')::int AS verified_count
     FROM batches b JOIN products p ON p.id = b.product_id
     LEFT JOIN shipments h ON h.batch_id = b.id
     WHERE b.id = $1 GROUP BY b.id, p.name`, [id],
  );
  if (!batch) throw notFound('Batch tidak ditemukan');
  const [shipmentResult, timelineResult] = await Promise.all([
    pool.query(
      `SELECT h.id, h.qty, h.received_qty, h.status, h.created_at, h.received_at, s.id AS store_id, s.name AS store_name
       FROM shipments h JOIN stores s ON s.id = h.store_id
       WHERE h.batch_id = $1 ORDER BY h.created_at DESC`, [id],
    ),
    pool.query(
      `WITH activities AS (${activitySource})
       SELECT * FROM activities WHERE batch_id = $1 ORDER BY happened_at ASC, id ASC`, [id],
    ),
  ]);
  res.json({
    batch: {
      ...batch,
      total_qty: Number(batch.total_qty),
      shipped_qty: Number(batch.shipped_qty),
      received_qty: Number(batch.received_qty),
      shipment_count: Number(batch.shipment_count),
      verified_count: Number(batch.verified_count),
    },
    shipments: shipmentResult.rows.map((shipment) => ({
      ...shipment,
      qty: Number(shipment.qty),
      received_qty: shipment.received_qty === null ? null : Number(shipment.received_qty),
    })),
    timeline: timelineResult.rows.map((event) => ({
      ...event,
      qty: Number(event.qty),
      expected_qty: event.expected_qty === null ? null : Number(event.expected_qty),
    })),
  });
});
