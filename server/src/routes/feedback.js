import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { conflict, idParam, notFound, parse } from '../middleware/error.js';

const feedbackBody = z.object({
  product_name: z.string().trim().min(2).max(160),
  batch_code: z.string().trim().max(40).optional().nullable(),
  packaging_rating: z.number().int().min(1).max(5),
  temperature_rating: z.number().int().min(1).max(5),
  freshness_rating: z.number().int().min(1).max(5),
  sales_speed: z.enum(['FAST', 'NORMAL', 'SLOW']),
  comment: z.string().trim().min(5).max(1000),
});

const reviewBody = z.object({
  status: z.enum(['FOLLOW_UP', 'REVIEWED']),
  review_note: z.string().trim().max(500).optional(),
});

const ratingSql = 'round((f.packaging_rating + f.temperature_rating + f.freshness_rating)::numeric / 3, 1)';
const feedbackSelect = `SELECT f.id, f.store_id, s.name AS store_name, f.user_id,
  split_part(u.email, '@', 1) AS full_name, f.product_name, f.batch_code,
  f.packaging_rating, f.temperature_rating, f.freshness_rating, f.sales_speed,
  f.comment, f.status, f.review_note, f.created_at, f.reviewed_at, ${ratingSql} AS rating
  FROM product_feedback f JOIN stores s ON s.id = f.store_id JOIN users u ON u.id = f.user_id`;

export const feedbackRouter = Router();

feedbackRouter.post('/', requireAuth('TOKO'), async (req, res) => {
  const body = parse(feedbackBody, req.body);
  const { rows: [row] } = await pool.query(
    `INSERT INTO product_feedback
      (store_id, user_id, product_name, batch_code, packaging_rating, temperature_rating,
       freshness_rating, sales_speed, comment, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,
       CASE WHEN least($5, $6, $7) <= 3 THEN 'FOLLOW_UP' ELSE 'NEW' END)
     RETURNING id, status, created_at`,
    [req.user.store_id, req.user.id, body.product_name, body.batch_code || null,
      body.packaging_rating, body.temperature_rating, body.freshness_rating, body.sales_speed, body.comment],
  );
  req.app.locals.hub.broadcast('FEEDBACK_UPDATED', { id: row.id });
  res.status(201).json(row);
});

feedbackRouter.get('/mine', requireAuth('TOKO'), async (req, res) => {
  const { rows } = await pool.query(
    `${feedbackSelect} WHERE f.store_id = $1 ORDER BY f.created_at DESC LIMIT 50`,
    [req.user.store_id],
  );
  res.json({ feedback: rows });
});

feedbackRouter.get('/factory', requireAuth('PABRIK'), async (req, res) => {
  const querySchema = z.object({
    status: z.enum(['NEW', 'FOLLOW_UP', 'REVIEWED']).optional(),
    rating: z.enum(['4', '5']).optional(),
    search: z.string().trim().max(100).optional(),
  });
  const { status, rating, search = '' } = parse(querySchema, req.query);
  const values = [status ?? null, rating ?? null, search ? `%${search}%` : null];
  const where = `($1::text IS NULL OR f.status = $1)
    AND ($2::text IS NULL OR (${ratingSql}) >= CASE WHEN $2 = '5' THEN 4.5 ELSE 3.5 END
      AND ($2 <> '4' OR (${ratingSql}) < 4.5))
    AND ($3::text IS NULL OR concat_ws(' ', f.product_name, f.batch_code, s.name, split_part(u.email, '@', 1), f.comment) ILIKE $3)`;
  const [listResult, summaryResult, productsResult] = await Promise.all([
    pool.query(`${feedbackSelect} WHERE ${where} ORDER BY f.created_at DESC LIMIT 200`, values),
    pool.query(
      `SELECT count(*)::int AS total,
              coalesce(round(avg((packaging_rating + temperature_rating + freshness_rating)::numeric / 3), 1), 0) AS average_rating,
              coalesce(round(100.0 * count(*) FILTER (WHERE packaging_rating >= 4 AND temperature_rating >= 4) / nullif(count(*), 0), 1), 0) AS smooth_rate,
              count(*) FILTER (WHERE status = 'FOLLOW_UP')::int AS follow_up
       FROM product_feedback`,
    ),
    pool.query(
      `SELECT product_name, count(*)::int AS count,
              coalesce(round(avg((packaging_rating + temperature_rating + freshness_rating)::numeric / 3), 1), 0) AS rating,
              count(*) FILTER (WHERE status = 'FOLLOW_UP')::int AS follow_up
       FROM product_feedback GROUP BY product_name ORDER BY rating DESC, count DESC LIMIT 8`,
    ),
  ]);
  res.json({
    feedback: listResult.rows,
    summary: summaryResult.rows[0],
    products: productsResult.rows,
  });
});

feedbackRouter.patch('/factory/:id/review', requireAuth('PABRIK'), async (req, res) => {
  const id = idParam(req.params.id);
  const body = parse(reviewBody, req.body);
  const { rows: [row] } = await pool.query(
    `UPDATE product_feedback SET status = $2, review_note = $3,
       reviewed_by = CASE WHEN $2 = 'REVIEWED' THEN $4 ELSE reviewed_by END,
       reviewed_at = CASE WHEN $2 = 'REVIEWED' THEN now() ELSE NULL END
     WHERE id = $1 AND status <> 'REVIEWED'
     RETURNING id, status, review_note, reviewed_at`,
    [id, body.status, body.review_note || null, req.user.id],
  );
  if (!row) {
    const { rows: [existing] } = await pool.query('SELECT status FROM product_feedback WHERE id = $1', [id]);
    if (!existing) throw notFound('Feedback tidak ditemukan');
    throw conflict('ALREADY_REVIEWED', 'Feedback ini sudah ditinjau');
  }
  req.app.locals.hub.broadcast('FEEDBACK_UPDATED', { id });
  res.json(row);
});
