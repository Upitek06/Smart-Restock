import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth, USER_QUERY } from '../middleware/auth.js';
import { ApiError, conflict, parse } from '../middleware/error.js';
import { sendEmail } from '../services/email.js';
import { createClerkClient } from '@clerk/backend';

const clerkTokenSchema = z.object({ token: z.string().min(1) });
const registerSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(6).max(200),
  name: z.string().min(1).max(100),
  shopName: z.string().min(1).max(100),
  role: z.enum(['TOKO', 'PABRIK']).default('TOKO'),
});
const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const credentials = z.object({
  email: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(200),
  role: z.enum(['PABRIK', 'TOKO', 'PEMBELI']).optional(),
  remember_me: z.boolean().optional().default(false),
});
const buyerRegistration = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().max(32).optional().default(''),
  password: z.string().min(8).max(200),
  address: z.string().trim().max(300).optional().default(''),
});
const factoryRegistration = z.object({
  name: z.string().trim().min(2).max(120),
  business: z.string().trim().min(2).max(160),
  email: z.email().max(200),
  password: z.string().min(8).max(200),
});
const recoveryRequest = z.object({ email: z.email().max(200) });
const passwordReset = z.object({ token: z.string().min(30).max(200), password: z.string().min(8).max(200) });

const hashToken = (token) => createHash('sha256').update(token).digest('hex');
function normalizePhone(value) {
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  if (digits.startsWith('62')) return `+${digits}`;
  return `+${digits}`;
}

async function establishSession(req, userId) {
  await new Promise((done, fail) => req.session.regenerate((e) => (e ? fail(e) : done())));
  req.session.userId = userId;
  const { rows: [user] } = await pool.query(USER_QUERY, [userId]);
  return user;
}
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

  const registerLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    handler: (req, res, next) =>
      next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak pendaftaran. Coba lagi 1 jam lagi.')),
  });

  router.post('/register', registerLimit, async (req, res) => {
    const { email, password, name, shopName, role } = parse(registerSchema, req.body);
    const emailLower = email.trim().toLowerCase();

    const { rows: [existing] } = await pool.query('SELECT id FROM users WHERE lower(email) = $1', [emailLower]);
    if (existing) throw new ApiError(409, 'EMAIL_EXISTS', 'Email sudah terdaftar');

    const password_hash = await bcrypt.hash(password, 10);
    const client = await pool.connect();
    let userId;
    try {
      await client.query('BEGIN');
      let store_id = null;
      if (role === 'TOKO') {
        const { rows: [store] } = await client.query(
          'INSERT INTO stores (name, lat, lon) VALUES ($1, $2, $3) RETURNING id',
          [shopName.trim(), -6.2, 106.8],
        );
        store_id = store.id;
      }
      const { rows: [user] } = await client.query(
        `INSERT INTO users (email, password_hash, role, store_id)
         VALUES ($1, $2, $3, $4) RETURNING id, email, role, store_id`,
        [emailLower, password_hash, role, store_id],
      );
      userId = user.id;
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    const user = await establishSession(req, userId);
    res.status(201).json({ user });
  });

  router.post('/login', loginLimit, async (req, res) => {
    const { email: identifier, password, role, remember_me } = parse(credentials, req.body);
    const email = identifier.toLowerCase();
    const phone = identifier.includes('@') ? null : normalizePhone(identifier);
    const { rows: [found] } = await pool.query(
      `SELECT u.id, u.password_hash FROM users u
       LEFT JOIN buyer_profiles bp ON bp.user_id = u.id
       WHERE (lower(u.email) = $1 OR ($2::text IS NOT NULL AND bp.phone = $2))
         AND ($3::text IS NULL OR u.role = $3)
       LIMIT 1`,
      [email, role === 'PEMBELI' ? phone : null, role ?? null],
    );
    const ok = await bcrypt.compare(password, found?.password_hash ?? DUMMY_HASH);
    if (!found || !ok) throw new ApiError(401, 'UNAUTHENTICATED', 'Email atau password salah');

    const user = await establishSession(req, found.id);
    req.session.cookie.maxAge = remember_me ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    res.json({ user });
  });

  // Clerk OAuth (Google/Apple) - verify token, find/create user, create session
  router.post('/clerk', async (req, res) => {
    const { token } = parse(clerkTokenSchema, req.body);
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

    let { rows: [found] } = await pool.query('SELECT id, password_hash FROM users WHERE lower(email) = $1', [email]);
    if (!found) {
      const dummyHash = bcrypt.hashSync('clerk-oauth-' + Date.now(), 10);
      const { rows: [created] } = await pool.query(
        'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, password_hash',
        [email, dummyHash, 'TOKO'],
      );
      found = created;
    }
    const user = await establishSession(req, found.id);
    res.json({ user });
  });

  const registrationLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 8,
    handler: (req, res, next) => next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak percobaan daftar. Coba lagi nanti.')),
  });
  router.post('/buyer/register', registrationLimit, async (req, res) => {
    const input = parse(buyerRegistration, req.body);
    const email = input.email.trim().toLowerCase();
    const phone = normalizePhone(input.phone);
    const db = await pool.connect();
    let userId;
    try {
      await db.query('BEGIN');
      const { rows: [existing] } = await db.query('SELECT id FROM users WHERE lower(email) = $1', [email]);
      if (existing) throw conflict('EMAIL_EXISTS', 'Email sudah terdaftar. Silakan masuk.');
      if (phone) {
        const { rows: [existingPhone] } = await db.query('SELECT user_id FROM buyer_profiles WHERE phone = $1', [phone]);
        if (existingPhone) throw conflict('PHONE_EXISTS', 'Nomor WhatsApp sudah digunakan akun lain.');
      }
      const passwordHash = await bcrypt.hash(input.password, 10);
      const { rows: [created] } = await db.query(
        `INSERT INTO users(email, password_hash, role) VALUES ($1, $2, 'PEMBELI') RETURNING id`,
        [email, passwordHash],
      );
      userId = created.id;
      await db.query('INSERT INTO buyer_profiles(user_id, full_name, phone, address) VALUES ($1, $2, $3, $4)', [
        userId, input.name, phone, input.address,
      ]);
      await db.query('INSERT INTO buyer_notification_preferences(user_id) VALUES ($1)', [userId]);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally {
      db.release();
    }
    const user = await establishSession(req, userId);
    res.status(201).json({ user });
  });

  router.post('/factory/register', registrationLimit, async (req, res) => {
    const input = parse(factoryRegistration, req.body);
    const email = input.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(input.password, 10);
    const db = await pool.connect();
    let userId;
    try {
      await db.query('BEGIN');
      const { rows: [existing] } = await db.query('SELECT id FROM users WHERE lower(email) = $1', [email]);
      if (existing) throw conflict('EMAIL_EXISTS', 'Email sudah terdaftar. Silakan masuk.');
      const { rows: [created] } = await db.query(
        `INSERT INTO users(email, password_hash, role) VALUES ($1, $2, 'PABRIK') RETURNING id`,
        [email, passwordHash],
      );
      userId = created.id;
      await db.query(
        'INSERT INTO factory_profiles(user_id, full_name, business_name) VALUES ($1, $2, $3)',
        [userId, input.name, input.business],
      );
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      if (error.code === '23505') throw conflict('EMAIL_EXISTS', 'Email sudah terdaftar. Silakan masuk.');
      throw error;
    } finally {
      db.release();
    }
    const user = await establishSession(req, userId);
    res.status(201).json({ user });
  });

  const recoveryLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    handler: (req, res, next) => next(new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak permintaan pemulihan. Coba lagi nanti.')),
  });
  router.post('/buyer/forgot-password', recoveryLimit, async (req, res) => {
    const { email } = parse(recoveryRequest, req.body);
    // Fail honestly if delivery is unavailable, regardless of whether the account exists.
    if (!process.env.EMAIL_DELIVERY_URL || !process.env.EMAIL_DELIVERY_API_KEY || !process.env.EMAIL_FROM) {
      throw new ApiError(503, 'DELIVERY_UNAVAILABLE', 'Layanan email belum dikonfigurasi. Hubungi dukungan untuk memulihkan akun.');
    }
    const { rows: [buyer] } = await pool.query(
      `SELECT u.id FROM users u WHERE lower(u.email) = $1 AND u.role = 'PEMBELI'`,
      [email.trim().toLowerCase()],
    );
    if (buyer) {
      const token = randomBytes(32).toString('base64url');
      const tokenHash = hashToken(token);
      await pool.query(
        `INSERT INTO buyer_password_resets(user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + interval '15 minutes')`,
        [buyer.id, tokenHash],
      );
      const appUrl = (process.env.PUBLIC_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
      try {
        await sendEmail({
          to: email,
          subject: 'Atur ulang kata sandi SegarTrack',
          text: `Buka tautan ini dalam 15 menit untuk mengganti kata sandi: ${appUrl}/reset-password/buyer?token=${encodeURIComponent(token)}`,
        });
      } catch (error) {
        await pool.query('DELETE FROM buyer_password_resets WHERE token_hash = $1', [tokenHash]);
        throw error;
      }
    }
    res.json({ message: 'Jika email terdaftar, tautan pemulihan akan dikirim.' });
  });

  router.post('/buyer/reset-password', recoveryLimit, async (req, res) => {
    const { token, password } = parse(passwordReset, req.body);
    const passwordHash = await bcrypt.hash(password, 10);
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      const { rows: [reset] } = await db.query(
        `SELECT r.id, r.user_id FROM buyer_password_resets r
         JOIN users u ON u.id = r.user_id
         WHERE r.token_hash = $1 AND r.consumed_at IS NULL AND r.expires_at > now() AND u.role = 'PEMBELI'
         FOR UPDATE`,
        [hashToken(token)],
      );
      if (!reset) throw new ApiError(400, 'INVALID_TOKEN', 'Tautan pemulihan sudah tidak berlaku. Minta tautan baru.');
      await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [reset.user_id, passwordHash]);
      await db.query('UPDATE buyer_password_resets SET consumed_at = now() WHERE id = $1', [reset.id]);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally {
      db.release();
    }
    res.status(204).end();
  });

  router.post('/logout', async (req, res) => {
    await new Promise((done, fail) => req.session.destroy((e) => (e ? fail(e) : done())));
    res.clearCookie('jalurstok.sid').status(204).end();
  });

  router.get('/me', requireAuth(), (req, res) => res.json({ user: req.user }));
  return router;
}
