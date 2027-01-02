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

// Schema untuk registrasi
const registerSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(6).max(200),
  name: z.string().min(1).max(100),
  shopName: z.string().min(1).max(100),
  role: z.enum(['TOKO', 'PABRIK']).default('TOKO'),
});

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

  // Rate limit untuk register (lebih ketat)
  const registerLimit = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 jam
    limit: 5,
    handler: (req, res, next) =>
      next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak pendaftaran. Coba lagi 1 jam lagi.')),
  });

  router.post('/register', registerLimit, async (req, res) => {
    const { email, password, name, shopName, role } = parse(registerSchema, req.body);
    const emailLower = email.trim().toLowerCase();

    // Cek email sudah terdaftar
    const { rows: [existing] } = await pool.query('SELECT id FROM users WHERE email = $1', [emailLower]);
    if (existing) throw new ApiError(409, 'EMAIL_EXISTS', 'Email sudah terdaftar');

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Transaksi: buat user + store (jika TOKO)
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let store_id = null;
      if (role === 'TOKO') {
        const { rows: [store] } = await client.query(
          'INSERT INTO stores (name, lat, lon) VALUES ($1, $2, $3) RETURNING id',
          [shopName.trim(), -6.2, 106.8] // default koordinat Jakarta, nanti diupdate via onboarding
        );
        store_id = store.id;
      }

      const { rows: [user] } = await client.query(
        `INSERT INTO users (email, password_hash, role, store_id) 
         VALUES ($1, $2, $3, $4) RETURNING id, email, role, store_id`,
        [emailLower, password_hash, role, store_id]
      );

      await client.query('COMMIT');

      // Auto-login setelah register
      await new Promise((done, fail) => req.session.regenerate((e) => (e ? fail(e) : done())));
      req.session.userId = user.id;

      const { rows: [fullUser] } = await pool.query(USER_QUERY, [user.id]);
      res.status(201).json({ user: fullUser });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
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