import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

export const productsRouter = Router();
productsRouter.get('/', requireAuth(), async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, sku, name, unit_price_cost, shelf_life_days FROM products ORDER BY name',
  );
  res.json({ products: rows });
});
