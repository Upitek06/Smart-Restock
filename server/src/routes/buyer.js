import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { notFound, parse } from '../middleware/error.js';
import { z } from 'zod';

export const buyerRouter = Router();
buyerRouter.use(requireAuth('PEMBELI'));

buyerRouter.get('/messages', async (req, res) => {
  const { rows } = await pool.query('SELECT id, message, reply, created_at FROM buyer_messages WHERE user_id = $1 ORDER BY id', [req.user.id]);
  res.json({ messages: rows });
});

buyerRouter.post('/messages', async (req, res) => {
  const { message } = parse(z.object({ message: z.string().trim().min(1).max(500) }), req.body);
  const normalized = message.toLowerCase();
  const reply = normalized.includes('tutup')
    ? 'Terima kasih. Warung akan ditandai sebagai tutup sementara setelah tim toko mengonfirmasi jadwalnya.'
    : normalized.includes('habis')
      ? 'Terima kasih sudah memberi tahu. Saya teruskan laporan stok ini ke pengelola JalurStok.'
      : normalized.includes('lupa')
        ? 'Kamu bisa memindai QR botol yang baru dibeli untuk menyimpan pemeriksaan produk.'
        : 'Pesanmu sudah tersimpan. Tim JalurStok dapat menindaklanjutinya.';
  const { rows: [row] } = await pool.query(
    'INSERT INTO buyer_messages(user_id, message, reply) VALUES ($1, $2, $3) RETURNING id, created_at',
    [req.user.id, message, reply],
  );
  res.status(201).json({ ...row, message, reply });
});

buyerRouter.get('/scans', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT b.batch_code, p.name AS product, b.expired_at, s.name AS store_name, x.scanned_at
     FROM buyer_scans x JOIN batches b ON b.id = x.batch_id JOIN products p ON p.id = b.product_id
     LEFT JOIN store_inventory_batches i ON i.batch_id = b.id AND i.qty_remaining > 0
     LEFT JOIN stores s ON s.id = i.store_id
     WHERE x.user_id = $1 ORDER BY x.scanned_at DESC LIMIT 50`,
    [req.user.id],
  );
  res.json({ scans: rows });
});

buyerRouter.post('/scans', async (req, res) => {
  const { token } = parse(z.object({ token: z.string().min(8).max(200) }), req.body);
  const { rows: [batch] } = await pool.query('SELECT id FROM batches WHERE qr_token = $1', [token]);
  if (!batch) throw notFound('QR tidak dikenal');
  await pool.query('INSERT INTO buyer_scans(user_id, batch_id) VALUES ($1, $2)', [req.user.id, batch.id]);
  res.status(201).json({ ok: true });
});
