// Yang dipakai layar pabrik: peta, update otomatis, dan hitung ulang.
import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { hariIni } from '../services/dates.js';

export const monitoringRouter = Router();

monitoringRouter.get('/factory/summary', requireAuth('PABRIK'), async (req, res) => {
  const today = hariIni();
  const [storesResult, batchesResult, shipmentsResult] = await Promise.all([
    pool.query(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE status_pin = 'MERAH_KRITIS')::int AS critical,
              count(*) FILTER (WHERE status_pin = 'KUNING_MENIPIS')::int AS warning,
              count(*) FILTER (WHERE status_pin = 'HIJAU_AMAN')::int AS safe
       FROM stores`,
    ),
    pool.query(
      `SELECT coalesce(sum(greatest(b.total_qty - coalesce(sent.qty, 0), 0)) FILTER (WHERE b.expired_at >= $1), 0)::int AS available,
              count(*) FILTER (WHERE b.expired_at >= $1 AND b.total_qty > coalesce(sent.qty, 0))::int AS active
       FROM batches b
       LEFT JOIN (SELECT batch_id, sum(qty)::int AS qty FROM shipments GROUP BY batch_id) sent ON sent.batch_id = b.id`,
      [today],
    ),
    pool.query(
      `SELECT count(*)::int AS today FROM shipments
       WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date = $1`,
      [today],
    ),
  ]);
  const stores = storesResult.rows[0];
  const batches = batchesResult.rows[0];
  res.json({
    stores: Number(stores.total),
    critical: Number(stores.critical),
    warning: Number(stores.warning),
    safe: Number(stores.safe),
    active_demand: Number(stores.critical) + Number(stores.warning),
    warehouse_stock: Number(batches.available),
    active_batches: Number(batches.active),
    shipments_today: Number(shipmentsResult.rows[0].today),
  });
});

monitoringRouter.get('/map/stores', requireAuth('PABRIK'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.id, s.name, s.lat, s.lon, s.status_pin, s.burn_rate, s.dos_days,
            coalesce(sum(i.qty_remaining - i.reserved_qty) FILTER (WHERE b.expired_at >= $1), 0)::int AS free_stock
     FROM stores s
     LEFT JOIN store_inventory_batches i ON i.store_id = s.id
     LEFT JOIN batches b ON b.id = i.batch_id
     GROUP BY s.id ORDER BY s.id`,
    [hariIni()],
  );
  res.json({ stores: rows });
});

monitoringRouter.get('/stream', requireAuth('PABRIK'), (req, res) => {
  // Sambungan panjang: jangan simpan ulang sesi saat ditutup (bisa terjadi saat database sudah ditutup).
  req.session = null;
  req.app.locals.hub.add(req, res);
});

monitoringRouter.post('/admin/recompute', requireAuth('PABRIK'), async (req, res) => {
  res.json({ updated: await req.app.locals.recalcAll('MANUAL') });
});
