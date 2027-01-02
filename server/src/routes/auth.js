import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, USER_QUERY } from '../middleware/auth.js';
import { ApiError, parse } from '../middleware/error.js';
import { createClerkClient } from '@clerk/backend';

const credentials = z.object({ email: z.string().max(200), password: z.string().min(1).max(200) });
const clerkTokenSchema = z.object({ token: z.string().min(1) });
// Dipakai saat email tidak ada, supaya lama jawabannya mirip dengan password salah.
const DUMMY_HASH = bcrypt.hashSync('bukan-password-siapa-pun', 10);

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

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

  // Clerk OAuth (Google/Apple) - verify token, find/create user, create session
  router.post('/clerk', async (req, res) => {
    const { token } = parse(clerkTokenSchema, req.body);
    
    // Verify the Clerk session token
    let clerkUser;
    try {
      const verification = await clerkClient.verifyToken(token);
      if (!verification.sub) throw new Error('Invalid token');
      clerkUser = await clerkClient.users.getUser(verification.sub);
    } catch (err) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Token Clerk tidak valid');
    }

    const email = clerkUser.emailAddresses[0]?.emailAddress?.toLowerCase();
    if (!email) throw new ApiError(400, 'BAD_REQUEST', 'Email tidak tersedia dari Clerk');

    // Find or create user
    let { rows: [found] } = await pool.query('SELECT id, password_hash FROM users WHERE email = $1', [email]);
    
    if (!found) {
      // Create user with role default 'TOKO' (buyer/seller) - can be changed later
      // password_hash dummy karena login via Clerk
      const dummyHash = bcrypt.hashSync('clerk-oauth-' + Date.now(), 10);
      const { rows: [created] } = await pool.query(
        'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, password_hash',
        [email, dummyHash, 'TOKO']
      );
      found = created;
    }

    // Create session like regular login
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