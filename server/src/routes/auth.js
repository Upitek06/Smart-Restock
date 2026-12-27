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

  router.post('/login', loginLimit, async (req, res) => {
    const { email, password } = parse(credentials, req.body);
    const { rows: [found] } = await pool.query('SELECT id, password_hash FROM users WHERE email = $1', [
      email.trim().toLowerCase(),
    ]);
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
