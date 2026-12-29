import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

export const productsRouter = Router();

productsRouter.get('/', requireAuth('PABRIK'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, sku, name, shelf_life_days
     FROM products ORDER BY name, id`,
  );
  res.json({ products: rows });
});
