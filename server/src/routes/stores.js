import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { forbidden, idParam, notFound } from '../middleware/error.js';
import { hariIni } from '../services/dates.js';
import { storeStock } from '../services/stock.js';

export const storesRouter = Router();

storesRouter.get('/:id/stock', requireAuth(), async (req, res) => {
  const id = idParam(req.params.id);
  if (req.user.role === 'TOKO' && req.user.store_id !== id) throw forbidden();
  const found = await pool.query('SELECT 1 FROM stores WHERE id = $1', [id]);
  if (!found.rowCount) throw notFound('Toko tidak ada');
  res.json({ store_id: id, batches: await storeStock(pool, id, hariIni()) });
});
