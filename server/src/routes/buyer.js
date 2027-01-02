import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError, idParam, parse } from '../middleware/error.js';
import { hariIni, selisihHari } from '../services/dates.js';

const profileInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().max(32).optional().default(''),
  address: z.string().trim().max(300).optional().default(''),
  homeLat: z.number().min(-90).max(90).nullable().optional(),
  homeLon: z.number().min(-180).max(180).nullable().optional(),
}).refine((value) => (value.homeLat == null) === (value.homeLon == null), 'Koordinat harus diisi berpasangan');

const preferencesInput = z.object({
  fridgeDaily: z.boolean(),
  expirationReminder: z.boolean(),
  nearbyStock: z.boolean(),
});
const locationInput = z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) });
const bottleInput = z.object({ token: z.string().trim().min(1).max(500), location: z.enum(['KULKAS', 'FREEZER']).default('KULKAS') });
const bottleUpdate = z.object({
  status: z.enum(['ACTIVE', 'CONSUMED', 'DISCARDED']).optional(),
  location: z.enum(['KULKAS', 'FREEZER']).optional(),
}).refine((value) => value.status || value.location, 'Pilih perubahan botol');
const passwordInput = z.object({ currentPassword: z.string().min(1).max(200), newPassword: z.string().min(8).max(200) });
const normalizePhone = (value) => {
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) return `+62${digits.slice(1)}`;
  if (digits.startsWith('62')) return `+${digits}`;
  return `+${digits}`;
};

const toBottle = (row, today) => ({
  id: String(row.id),
  name: row.product,
  batchCode: row.batch_code,
  producedAt: row.produced_at,
  expiredAt: row.expired_at,
  daysLeft: selisihHari(today, row.expired_at),
  status: row.status,
  location: row.storage_location,
  scannedAt: row.scanned_at,
});

export const buyerRouter = Router();
buyerRouter.use(requireAuth('PEMBELI'));

buyerRouter.get('/profile', async (req, res) => {
  const { rows: [profile] } = await pool.query(
    `SELECT u.email, bp.full_name, bp.phone, bp.address, bp.home_lat, bp.home_lon
     FROM users u JOIN buyer_profiles bp ON bp.user_id = u.id WHERE u.id = $1`,
    [req.user.id],
  );
  res.json({
    profile: {
      name: profile.full_name,
      email: profile.email,
      phone: profile.phone ?? '',
      address: profile.address,
      homeLat: profile.home_lat,
      homeLon: profile.home_lon,
    },
  });
});

buyerRouter.patch('/profile', async (req, res) => {
  const input = parse(profileInput, req.body);
  const email = input.email.trim().toLowerCase();
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { rows: [other] } = await db.query('SELECT id FROM users WHERE lower(email) = $1 AND id <> $2', [email, req.user.id]);
    if (other) throw new ApiError(409, 'EMAIL_EXISTS', 'Email sudah digunakan akun lain.');
    const phone = normalizePhone(input.phone);
    const { rows: [otherPhone] } = phone
      ? await db.query('SELECT user_id FROM buyer_profiles WHERE phone = $1 AND user_id <> $2', [phone, req.user.id])
      : { rows: [] };
    if (otherPhone) throw new ApiError(409, 'PHONE_EXISTS', 'Nomor WhatsApp sudah digunakan akun lain.');
    await db.query('UPDATE users SET email = $2 WHERE id = $1', [req.user.id, email]);
    await db.query(
      `UPDATE buyer_profiles SET full_name = $2, phone = $3, address = $4, home_lat = $5, home_lon = $6, updated_at = now()
       WHERE user_id = $1`,
      [req.user.id, input.name, phone, input.address, input.homeLat ?? null, input.homeLon ?? null],
    );
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
  const { rows: [saved] } = await pool.query(
    `SELECT u.email, bp.full_name, bp.phone, bp.address, bp.home_lat, bp.home_lon
     FROM users u JOIN buyer_profiles bp ON bp.user_id = u.id WHERE u.id = $1`,
    [req.user.id],
  );
  res.json({ profile: { name: saved.full_name, email: saved.email, phone: saved.phone ?? '', address: saved.address, homeLat: saved.home_lat, homeLon: saved.home_lon } });
});

buyerRouter.patch('/password', async (req, res) => {
  const { currentPassword, newPassword } = parse(passwordInput, req.body);
  const { rows: [account] } = await pool.query('SELECT password_hash FROM users WHERE id = $1 AND role = \'PEMBELI\'', [req.user.id]);
  if (!await bcrypt.compare(currentPassword, account.password_hash)) {
    throw new ApiError(400, 'PASSWORD_MISMATCH', 'Kata sandi saat ini tidak cocok.');
  }
  const hash = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, hash]);
  res.status(204).end();
});

buyerRouter.patch('/location', async (req, res) => {
  const { lat, lon } = parse(locationInput, req.body);
  await pool.query('UPDATE buyer_profiles SET home_lat = $2, home_lon = $3, updated_at = now() WHERE user_id = $1', [req.user.id, lat, lon]);
  res.json({ homeLat: lat, homeLon: lon });
});

buyerRouter.get('/notifications', async (req, res) => {
  const { rows: [preferences] } = await pool.query(
    `INSERT INTO buyer_notification_preferences(user_id) VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
     RETURNING fridge_daily, expiration_reminder, nearby_stock`,
    [req.user.id],
  );
  res.json({ preferences: { fridgeDaily: preferences.fridge_daily, expirationReminder: preferences.expiration_reminder, nearbyStock: preferences.nearby_stock } });
});

buyerRouter.patch('/notifications', async (req, res) => {
  const input = parse(preferencesInput, req.body);
  const { rows: [preferences] } = await pool.query(
    `INSERT INTO buyer_notification_preferences(user_id, fridge_daily, expiration_reminder, nearby_stock)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET fridge_daily = EXCLUDED.fridge_daily,
       expiration_reminder = EXCLUDED.expiration_reminder, nearby_stock = EXCLUDED.nearby_stock, updated_at = now()
     RETURNING fridge_daily, expiration_reminder, nearby_stock`,
    [req.user.id, input.fridgeDaily, input.expirationReminder, input.nearbyStock],
  );
  res.json({ preferences: { fridgeDaily: preferences.fridge_daily, expirationReminder: preferences.expiration_reminder, nearbyStock: preferences.nearby_stock } });
});

buyerRouter.get('/fridge', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT bb.id, bb.status, bb.storage_location, bb.scanned_at,
            b.batch_code, b.produced_at, b.expired_at, p.name AS product
     FROM buyer_bottles bb JOIN batches b ON b.id = bb.batch_id JOIN products p ON p.id = b.product_id
     WHERE bb.user_id = $1 ORDER BY bb.scanned_at DESC`,
    [req.user.id],
  );
  const today = hariIni();
  res.json({ bottles: rows.map((row) => toBottle(row, today)) });
});

buyerRouter.post('/fridge', async (req, res) => {
  const { token, location } = parse(bottleInput, req.body);
  const { rows: [batch] } = await pool.query(
    `SELECT b.id, b.batch_code, b.produced_at, b.expired_at, p.name AS product
     FROM batches b JOIN products p ON p.id = b.product_id WHERE b.qr_token = $1`,
    [token],
  );
  if (!batch) throw new ApiError(404, 'QR_NOT_FOUND', 'QR tidak dikenal. Periksa kode pada botol.');
  const { rows: [created] } = await pool.query(
    `INSERT INTO buyer_bottles(user_id, batch_id, storage_location) VALUES ($1, $2, $3)
     RETURNING id, status, storage_location, scanned_at`,
    [req.user.id, batch.id, location],
  );
  res.status(201).json({ bottle: toBottle({ ...batch, ...created }, hariIni()) });
});

buyerRouter.patch('/fridge/:id', async (req, res) => {
  const id = idParam(req.params.id);
  const input = parse(bottleUpdate, req.body);
  const { rows: [updated] } = await pool.query(
    `UPDATE buyer_bottles SET status = coalesce($3, status), storage_location = coalesce($4, storage_location), updated_at = now()
     WHERE id = $1 AND user_id = $2
     RETURNING id, status, storage_location, scanned_at`,
    [id, req.user.id, input.status ?? null, input.location ?? null],
  );
  if (!updated) throw new ApiError(404, 'NOT_FOUND', 'Botol tidak ditemukan.');
  const { rows: [details] } = await pool.query(
    `SELECT b.batch_code, b.produced_at, b.expired_at, p.name AS product
     FROM buyer_bottles bb JOIN batches b ON b.id = bb.batch_id JOIN products p ON p.id = b.product_id
     WHERE bb.id = $1 AND bb.user_id = $2`,
    [id, req.user.id],
  );
  res.json({ bottle: toBottle({ ...details, ...updated }, hariIni()) });
});

buyerRouter.get('/dashboard', async (req, res) => {
  const { rows: [counts] } = await pool.query(
    `SELECT count(*) FILTER (WHERE status = 'ACTIVE')::int AS active,
            count(*) FILTER (WHERE status = 'ACTIVE' AND storage_location = 'KULKAS')::int AS fridge,
            count(*) FILTER (WHERE status = 'ACTIVE' AND storage_location = 'FREEZER')::int AS freezer,
            count(*)::int AS scanned
     FROM buyer_bottles WHERE user_id = $1`,
    [req.user.id],
  );
  const { rows } = await pool.query(
    `SELECT bb.id, bb.status, bb.storage_location, bb.scanned_at, b.batch_code, b.produced_at, b.expired_at, p.name AS product
     FROM buyer_bottles bb JOIN batches b ON b.id = bb.batch_id JOIN products p ON p.id = b.product_id
     WHERE bb.user_id = $1 ORDER BY bb.scanned_at DESC LIMIT 5`,
    [req.user.id],
  );
  res.json({
    profile: { name: req.user.full_name || req.user.email },
    counts,
    recent: rows.map((row) => toBottle(row, hariIni())),
  });
});

buyerRouter.get('/nearby', async (req, res) => {
  const query = z.object({ lat: z.coerce.number().min(-90).max(90).optional(), lon: z.coerce.number().min(-180).max(180).optional(), open: z.enum(['true', 'false']).optional() });
  const input = parse(query, req.query);
  const lat = input.lat ?? req.user.home_lat;
  const lon = input.lon ?? req.user.home_lon;
  if (lat == null || lon == null) throw new ApiError(400, 'LOCATION_REQUIRED', 'Aktifkan lokasi atau simpan alamat lokasi di profil terlebih dahulu.');
  const { rows } = await pool.query(
    `WITH distance AS (
       SELECT s.id, s.name, s.lat, s.lon, s.status_pin,
         6371000 * acos(least(1, greatest(-1,
           cos(radians($1)) * cos(radians(s.lat)) * cos(radians(s.lon) - radians($2)) + sin(radians($1)) * sin(radians(s.lat))
         ))) AS distance_m,
         coalesce(sum(i.qty_remaining - i.reserved_qty) FILTER (WHERE b.expired_at >= $4), 0)::int AS fresh_qty
       FROM stores s
       LEFT JOIN store_inventory_batches i ON i.store_id = s.id
       LEFT JOIN batches b ON b.id = i.batch_id
       GROUP BY s.id
     )
     SELECT id, name, lat, lon, status_pin, distance_m, (fresh_qty > 0) AS has_fresh_stock
     FROM distance WHERE ($3::boolean = false OR status_pin <> 'ABU_TUTUP_TERJADWAL')
     ORDER BY distance_m LIMIT 30`,
    [lat, lon, input.open === 'true', hariIni()],
  );
  res.json({ stores: rows.map((row) => ({
    id: row.id,
    name: row.name,
    lat: row.lat,
    lon: row.lon,
    distanceMeters: Math.round(Number(row.distance_m)),
    isOpen: row.status_pin !== 'ABU_TUTUP_TERJADWAL',
    hasFreshStock: row.has_fresh_stock,
  })) });
});
