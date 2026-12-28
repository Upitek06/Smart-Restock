import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { conflict, parse } from '../middleware/error.js';
import { hariIni, selisihHari } from '../services/dates.js';

const newBatch = z
  .object({
    batch_code: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/, 'Huruf, angka, atau "-" (3-40 karakter)'),
    produced_at: z.iso.date(),
    expired_at: z.iso.date(),
    total_qty: z.number().int().min(1).max(1_000_000),
    product_id: z.number().int().positive().optional(),
  })
  .refine((b) => b.expired_at > b.produced_at, { path: ['expired_at'], message: 'Harus setelah tanggal produksi' })
  .refine((b) => b.produced_at <= hariIni(), { path: ['produced_at'], message: 'Tidak boleh di masa depan' })
  .refine((b) => b.expired_at >= hariIni(), { path: ['expired_at'], message: 'Batch sudah kedaluwarsa' });

export const batchesRouter = Router();
batchesRouter.use(requireAuth('PABRIK'));

batchesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.id, b.batch_code, b.product_id, p.name AS product, b.produced_at, b.expired_at, b.created_at, b.total_qty, b.qr_token,
            coalesce(h.shipped_qty, 0)::int AS shipped_qty
     FROM batches b JOIN products p ON p.id = b.product_id
     LEFT JOIN (
       SELECT batch_id, sum(qty) AS shipped_qty FROM shipments GROUP BY batch_id
     ) h ON h.batch_id = b.id
     ORDER BY b.id DESC LIMIT 200`,
  );
  const today = hariIni();
  res.json({ batches: rows.map((b) => ({ ...b, days_left: selisihHari(today, b.expired_at) })) });
});

batchesRouter.post('/', async (req, res) => {
  const { batch_code, produced_at, expired_at, total_qty, product_id } = parse(newBatch, req.body);
  // Token acak, bukan nomor urut, supaya halaman publik tidak bisa ditebak.
  const qr_token = randomBytes(16).toString('base64url');
  const { rows: [row] } = await pool.query(
    `INSERT INTO batches (batch_code, product_id, produced_at, expired_at, qr_token, total_qty)
     SELECT $1, id, $2, $3, $4, $5 FROM products WHERE ($6::int IS NULL OR id = $6) ORDER BY id LIMIT 1
     ON CONFLICT (batch_code) DO NOTHING RETURNING id`,
    [batch_code, produced_at, expired_at, qr_token, total_qty, product_id ?? null],
  );
  if (!row) {
    const { rows: [existing] } = await pool.query('SELECT 1 FROM batches WHERE batch_code = $1', [batch_code]);
    if (existing) throw conflict('DUPLICATE_BATCH_CODE', 'Kode batch sudah dipakai');
    throw conflict('CONFLICT', 'Produk tidak ditemukan');
  }
  req.app.locals.hub.broadcast('TRACEABILITY_UPDATED', { batch_code });
  res.status(201).json({ id: row.id, batch_code, qr_token });
});
