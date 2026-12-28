import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, USER_QUERY } from '../middleware/auth.js';
import { ApiError, parse } from '../middleware/error.js';

const credentials = z.object({ email: z.string().max(200), password: z.string().min(1).max(200) });
// Dipakai saat email tidak ada, supaya lama jawabannya mirip dengan password salah.
const DUMMY_HASH = bcrypt.hashSync('bukan-password-siapa-pun', 10);
const registration = z.object({
  role: z.enum(['PABRIK', 'TOKO', 'PEMBELI']),
  full_name: z.string().trim().min(2).max(120),
  organization: z.string().trim().max(160).optional(),
  email: z.email().max(200).transform((value) => value.trim().toLowerCase()),
  phone: z.string().trim().min(8).max(30).optional().or(z.literal('')),
  password: z.string().min(8).max(200),
  store_name: z.string().trim().min(2).max(160).optional(),
  address: z.string().trim().max(300).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),
}).refine((value) => value.role !== 'TOKO' || !!value.store_name, {
  path: ['store_name'], message: 'Nama warung wajib diisi',
}).refine((value) => (value.lat === undefined) === (value.lon === undefined), {
  path: ['lat'], message: 'Koordinat lokasi harus dikirim berpasangan',
});

export function authRouter() {
  const router = Router();
  // Hanya percobaan gagal yang dihitung.
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    handler: (req, res, next) =>
      next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.')),
  });

  const registerLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    handler: (req, res, next) => next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak pendaftaran. Coba lagi nanti.')),
  });

  router.post('/register', registerLimit, async (req, res) => {
    const body = parse(registration, req.body);
    const phone = body.phone?.replace(/[\s()-]/g, '') || null;
    const password_hash = await bcrypt.hash(body.password, 10);
    const client = await pool.connect();
    let userId;
    try {
      await client.query('BEGIN');
      let storeId = null;
      if (body.role === 'TOKO') {
        const { rows: [store] } = await client.query(
          `INSERT INTO stores(name, address, lat, lon)
           VALUES ($1, $2, coalesce($3, -6.595), coalesce($4, 106.79)) RETURNING id`,
          [body.store_name, body.address ?? '', body.lat ?? null, body.lon ?? null],
        );
        storeId = store.id;
      }
      const { rows: [user] } = await client.query(
        `INSERT INTO users(email, password_hash, role, store_id, full_name, organization, phone, address)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [body.email, password_hash, body.role, storeId, body.full_name, body.organization ?? '', phone, body.role === 'PEMBELI' ? body.address ?? '' : ''],
      );
      userId = user.id;
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    await new Promise((done, fail) => req.session.regenerate((e) => (e ? fail(e) : done())));
    req.session.userId = userId;
    const { rows: [user] } = await pool.query(USER_QUERY, [userId]);
    res.status(201).json({ user });
  });

  router.post('/login', loginLimit, async (req, res) => {
    const { email, password } = parse(credentials, req.body);
    const identifier = email.trim();
    const { rows: [found] } = await pool.query(
      `SELECT id, password_hash FROM users WHERE lower(email) = lower($1) OR phone = $2`,
      [identifier, identifier.replace(/[\s()-]/g, '')],
    );
    const ok = await bcrypt.compare(password, found?.password_hash ?? DUMMY_HASH);
    if (!found || !ok) throw new ApiError(401, 'UNAUTHENTICATED', 'Email atau password salah');

    // ID sesi baru setiap login.
    await new Promise((done, fail) => req.session.regenerate((e) => (e ? fail(e) : done())));
    req.session.userId = found.id;
    const { rows: [user] } = await pool.query(USER_QUERY, [found.id]);
    res.json({ user });
  });

  router.post('/logout', async (req, res) => {
    await new Promise((done, fail) => req.session.destroy((e) => (e ? fail(e) : done())));
    res.clearCookie('jalurstok.sid').status(204).end();
  });

  router.get('/me', requireAuth(), (req, res) => res.json({ user: req.user }));
  return router;
}
