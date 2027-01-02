import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, USER_QUERY } from '../middleware/auth.js';
import { ApiError, parse } from '../middleware/error.js';

export const accountRouter = Router();
accountRouter.use(requireAuth());

accountRouter.get('/', (req, res) => res.json({ user: req.user }));

const profileBody = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  organization: z.string().trim().max(160).optional(),
  email: z.email().max(200).transform((value) => value.trim().toLowerCase()).optional(),
  phone: z.string().trim().min(8).max(30).optional().or(z.literal('')),
  address: z.string().trim().max(300).optional(),
  store_name: z.string().trim().min(2).max(160).optional(),
  store_address: z.string().trim().max(300).optional(),
  opening_hours: z.string().trim().max(100).optional(),
  supplier: z.string().trim().max(160).optional(),
});

accountRouter.patch('/profile', async (req, res) => {
  const body = parse(profileBody, req.body);
  const phone = body.phone?.replace(/[\s()-]/g, '') || null;
  await pool.query(
    `UPDATE users SET full_name = coalesce($2, full_name), organization = coalesce($3, organization),
       email = coalesce($4, email), phone = CASE WHEN $5::text IS NULL AND $6::boolean THEN NULL ELSE coalesce($5, phone) END,
       address = coalesce($7, address) WHERE id = $1`,
    [req.user.id, body.full_name ?? null, body.organization ?? null, body.email ?? null, phone, Object.hasOwn(body, 'phone'), body.address ?? null],
  );
  if (req.user.role === 'TOKO') {
    await pool.query(
      `UPDATE stores SET name = coalesce($2, name), address = coalesce($3, address),
         opening_hours = coalesce($4, opening_hours), supplier = coalesce($5, supplier)
       WHERE id = $1`,
      [req.user.store_id, body.store_name ?? null, body.store_address ?? null, body.opening_hours ?? null, body.supplier ?? null],
    );
  }
  const { rows: [user] } = await pool.query(USER_QUERY, [req.user.id]);
  res.json({ user });
});

accountRouter.patch('/password', async (req, res) => {
  const body = parse(z.object({ current_password: z.string().min(1).max(200), new_password: z.string().min(8).max(200) }), req.body);
  const { rows: [user] } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!(await bcrypt.compare(body.current_password, user.password_hash))) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Kata sandi saat ini salah');
  }
  await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, await bcrypt.hash(body.new_password, 10)]);
  res.status(204).end();
});

accountRouter.patch('/preferences', async (req, res) => {
  const body = parse(z.object({ fridge: z.boolean(), expiry: z.boolean(), nearby: z.boolean() }), req.body);
  const { rows: [row] } = await pool.query(
    `UPDATE users SET notification_preferences = $2::jsonb WHERE id = $1 RETURNING notification_preferences`,
    [req.user.id, JSON.stringify(body)],
  );
  const { rows: [user] } = await pool.query(USER_QUERY, [req.user.id]);
  res.json({ preferences: row.notification_preferences, user });
});
