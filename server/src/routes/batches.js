import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { conflict, notFound, parse } from '../middleware/error.js';
import { hariIni, selisihHari } from '../services/dates.js';

const newBatch = z
  .object({
    batch_code: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/, 'Huruf, angka, atau "-" (3-40 karakter)'),
    product_id: z.number().int().positive().optional(),
    produced_at: z.iso.date(),
    expired_at: z.iso.date(),
    total_qty: z.number().int().min(1).max(1_000_000),
  })
  .refine((b) => b.expired_at > b.produced_at, { path: ['expired_at'], message: 'Harus setelah tanggal produksi' })
  .refine((b) => b.produced_at <= hariIni(), { path: ['produced_at'], message: 'Tidak boleh di masa depan' })
  .refine((b) => b.expired_at >= hariIni(), { path: ['expired_at'], message: 'Batch sudah kedaluwarsa' });

export const batchesRouter = Router();
batchesRouter.use(requireAuth('PABRIK'));

batchesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.id, b.batch_code, b.product_id, p.name AS product_name,
            b.produced_at, b.expired_at, b.created_at, b.total_qty, b.qr_token,
            coalesce(sum(h.qty), 0)::int AS shipped_qty
     FROM batches b JOIN products p ON p.id = b.product_id
     LEFT JOIN shipments h ON h.batch_id = b.id
     GROUP BY b.id, p.name ORDER BY b.id DESC LIMIT 200`,
  );
  const today = hariIni();
  res.json({ batches: rows.map((b) => ({ ...b, days_left: selisihHari(today, b.expired_at) })) });
});

batchesRouter.post('/', async (req, res) => {
  const { batch_code, product_id, produced_at, expired_at, total_qty } = parse(newBatch, req.body);
  const product = product_id
    ? (await pool.query('SELECT id FROM products WHERE id = $1', [product_id])).rows[0]
    : (await pool.query('SELECT id FROM products ORDER BY id LIMIT 1')).rows[0];
  if (!product) throw notFound('Produk tidak ditemukan');
  // Token acak, bukan nomor urut, supaya halaman publik tidak bisa ditebak.
  const qr_token = randomBytes(16).toString('base64url');
  const { rows: [row] } = await pool.query(
    `INSERT INTO batches (batch_code, product_id, produced_at, expired_at, qr_token, total_qty)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (batch_code) DO NOTHING RETURNING id`,
    [batch_code, product.id, produced_at, expired_at, qr_token, total_qty],
  );
  if (!row) throw conflict('DUPLICATE_BATCH_CODE', 'Kode batch sudah dipakai');
  req.app.locals.hub.broadcast('TRACEABILITY_UPDATED', { batch_code });
  res.status(201).json({ id: row.id, batch_code, qr_token });
});
