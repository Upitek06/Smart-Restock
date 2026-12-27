// Halaman pembeli: siapa pun yang memindai QR botol. Jumlah stok tidak pernah ditampilkan.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { pool } from '../db/pool.js';
import { ApiError, notFound } from '../middleware/error.js';
import { hariIni, selisihHari } from '../services/dates.js';

export function qrRouter() {
  const router = Router();
  router.use(rateLimit({
    windowMs: 60_000,
    limit: 60,
    handler: (req, res, next) => next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak permintaan, coba lagi sebentar')),
  }));

  router.get('/:token', async (req, res) => {
    const { rows: [batch] } = await pool.query(
      `SELECT b.id, b.batch_code, p.name AS product, b.produced_at, b.expired_at
       FROM batches b JOIN products p ON p.id = b.product_id WHERE b.qr_token = $1`,
      [req.params.token],
    );
    if (!batch) throw notFound('QR tidak dikenal');
    const { rows: stores } = await pool.query(
      `SELECT s.name, s.lat, s.lon FROM store_inventory_batches i JOIN stores s ON s.id = i.store_id
       WHERE i.batch_id = $1 AND i.qty_remaining > 0 ORDER BY s.name`,
      [batch.id],
    );
    const { id, ...info } = batch;
    const days_left = selisihHari(hariIni(), batch.expired_at);
    res.json({ ...info, days_left, expired: days_left < 0, stores });
  });

  return router;
}
