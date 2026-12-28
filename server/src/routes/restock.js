import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { idParam, parse } from '../middleware/error.js';
import { ApiError, notFound } from '../middleware/error.js';

export const restockRouter = Router();
restockRouter.use(requireAuth());

restockRouter.get('/', async (req, res) => {
  const storeId = req.user.role === 'TOKO' ? req.user.store_id : null;
  if (req.user.role === 'PEMBELI') throw new ApiError(403, 'FORBIDDEN', 'Tidak punya akses');
  const { rows } = await pool.query(
    `SELECT o.id, o.store_id, s.name AS store_name, u.full_name, o.items, o.total_crates,
            o.status, o.created_at, o.updated_at
     FROM restock_orders o JOIN stores s ON s.id = o.store_id JOIN users u ON u.id = o.user_id
     WHERE $1::int IS NULL OR o.store_id = $1 ORDER BY o.created_at DESC LIMIT 100`,
    [storeId],
  );
  res.json({ orders: rows });
});

restockRouter.post('/', requireAuth('TOKO'), async (req, res) => {
  const body = parse(z.object({
    items: z.array(z.object({ product_id: z.number().int().positive(), quantity: z.number().int().min(1).max(1000) })).min(1).max(30),
  }), req.body);
  const productIds = [...new Set(body.items.map((item) => item.product_id))];
  const { rows } = await pool.query('SELECT id FROM products WHERE id = ANY($1::int[])', [productIds]);
  if (rows.length !== productIds.length) throw notFound('Produk tidak ada');
  const totalCrates = body.items.reduce((sum, item) => sum + item.quantity, 0);
  const { rows: [order] } = await pool.query(
    `INSERT INTO restock_orders(store_id, user_id, items, total_crates)
     VALUES ($1, $2, $3::jsonb, $4) RETURNING id, status, created_at`,
    [req.user.store_id, req.user.id, JSON.stringify(body.items), totalCrates],
  );
  res.status(201).json({ ...order, total_crates: totalCrates });
});

restockRouter.patch('/:id', requireAuth('PABRIK'), async (req, res) => {
  const id = idParam(req.params.id);
  const { status } = parse(z.object({ status: z.enum(['APPROVED', 'REJECTED']) }), req.body);
  const { rows: [order] } = await pool.query(
    `UPDATE restock_orders SET status = $2, updated_at = now()
     WHERE id = $1 AND status = 'REQUESTED' RETURNING id, status`, [id, status],
  );
  if (!order) throw notFound('Pesanan tidak ada atau sudah diproses');
  res.json(order);
});
