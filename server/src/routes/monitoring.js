// Yang dipakai layar pabrik: peta, update otomatis, dan hitung ulang.
import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { hariIni } from '../services/dates.js';

export const monitoringRouter = Router();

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
