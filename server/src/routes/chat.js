// Catatan toko lewat chat. AI hanya membuat draf; baru berlaku setelah toko mengonfirmasi.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError, conflict, idParam, notFound, parse } from '../middleware/error.js';
import { hariIni, selisihHari } from '../services/dates.js';

const message = z.object({ message: z.string().trim().min(1).max(500) });
const confirmBody = z.object({
  valid_from: z.iso.date().optional(),
  valid_until: z.iso.date().optional(),
  status_tag: z.enum(['TEMPORARY_CLOSED', 'EQUIPMENT_ISSUE', 'OTHER']).optional(),
});

export function chatRouter() {
  const router = Router();
  router.use(requireAuth('TOKO'));
  const limit = rateLimit({
    windowMs: 60_000,
    limit: 20,
    keyGenerator: (req) => String(req.user.id),
    handler: (req, res, next) => next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak pesan, coba lagi sebentar')),
  });

  router.post('/', limit, async (req, res) => {
    const { message: text } = parse(message, req.body);
    const parsed = await req.app.locals.ai.parseChat(text);
    if (parsed.question) return res.json({ question: parsed.question });
    const { status_tag, valid_from, valid_until, note } = parsed;
    const { rows: [row] } = await pool.query(
      `INSERT INTO store_context_memory (store_id, status_tag, note, valid_from, valid_until, source_text)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [req.user.store_id, status_tag, note, valid_from, valid_until, text],
    );
    res.status(201).json({ id: row.id, draft: { status_tag, valid_from, valid_until, note } });
  });

  router.post('/:id/confirm', async (req, res) => {
    const id = idParam(req.params.id);
    const body = parse(confirmBody, req.body);
    const { rows: [draft] } = await pool.query(
      'SELECT * FROM store_context_memory WHERE id = $1 AND store_id = $2',
      [id, req.user.store_id],
    );
    if (!draft) throw notFound('Draf tidak ada');

    const today = hariIni();
    const from = body.valid_from ?? draft.valid_from;
    const until = body.valid_until ?? draft.valid_until;
    if (until < from || until < today || selisihHari(today, until) > 90) {
      throw new ApiError(400, 'VALIDATION', 'Rentang tanggal tidak valid (maksimal 90 hari ke depan)');
    }
    // Syarat status = 'DRAFT' membuat konfirmasi ganda hanya berlaku sekali.
    const { rowCount } = await pool.query(
      `UPDATE store_context_memory SET status = 'CONFIRMED', status_tag = $2, valid_from = $3, valid_until = $4,
         confirmed_by = $5 WHERE id = $1 AND status = 'DRAFT'`,
      [id, body.status_tag ?? draft.status_tag, from, until, req.user.id],
    );
    if (!rowCount) throw conflict('INVALID_STATUS', 'Catatan ini sudah dikonfirmasi');
    await req.app.locals.stockChanged([req.user.store_id], 'CATATAN_TOKO');
    res.json({ id, status: 'CONFIRMED' });
  });

  return router;
}
