import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { forbidden, idParam, notFound } from '../middleware/error.js';
import { hariIni } from '../services/dates.js';
import { storeStock } from '../services/stock.js';
import { z } from 'zod';
import { parse } from '../middleware/error.js';

export const storesRouter = Router();

storesRouter.get('/nearby', requireAuth('PEMBELI'), async (req, res) => {
  const { lat, lon } = parse(z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180) }), req.query);
  const { rows } = await pool.query(
    `SELECT s.id, s.name, s.address, s.lat, s.lon,
       round((6371000 * acos(least(1, greatest(-1,
         sin(radians($1)) * sin(radians(s.lat)) + cos(radians($1)) * cos(radians(s.lat)) * cos(radians(s.lon - $2))
       ))))::numeric, 0)::int AS distance_m,
       coalesce(sum(i.qty_remaining - i.reserved_qty) FILTER (WHERE b.expired_at >= $3), 0)::int AS free_stock
     FROM stores s LEFT JOIN store_inventory_batches i ON i.store_id = s.id
     LEFT JOIN batches b ON b.id = i.batch_id
     GROUP BY s.id ORDER BY distance_m LIMIT 25`, [lat, lon, hariIni()],
  );
  res.json({ stores: rows });
});

storesRouter.get('/', requireAuth('PABRIK'), async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, address, lat, lon FROM stores ORDER BY name');
  res.json({ stores: rows });
});

storesRouter.get('/:id/summary', requireAuth('TOKO', 'PABRIK'), async (req, res) => {
  const id = idParam(req.params.id);
  if (req.user.role === 'TOKO' && req.user.store_id !== id) throw forbidden();
  const { rows: [summary] } = await pool.query(
    `SELECT coalesce(sum(qty) FILTER (WHERE event_type = 'TERJUAL' AND created_at >= current_date), 0)::int AS sold_today,
            coalesce(sum(qty) FILTER (WHERE event_type = 'RUSAK' AND created_at >= current_date), 0)::int AS damaged_today
     FROM stock_events WHERE store_id = $1`, [id],
  );
  res.json(summary);
});

storesRouter.get('/:id/stock', requireAuth('TOKO', 'PABRIK'), async (req, res) => {
  const id = idParam(req.params.id);
  if (req.user.role === 'TOKO' && req.user.store_id !== id) throw forbidden();
  const found = await pool.query('SELECT 1 FROM stores WHERE id = $1', [id]);
  if (!found.rowCount) throw notFound('Toko tidak ada');
  res.json({ store_id: id, batches: await storeStock(pool, id, hariIni()) });
});
