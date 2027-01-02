import { pathToFileURL } from 'node:url';
import { pool } from './pool.js';

// Migrasi aditif untuk waktu batch, data penerimaan, serta feedback toko.
// Aman dijalankan ulang.
export async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('ALTER TABLE batches ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ');
    await client.query(`UPDATE batches
      SET created_at = produced_at::timestamp AT TIME ZONE 'Asia/Jakarta'
      WHERE created_at IS NULL`);
    await client.query('ALTER TABLE batches ALTER COLUMN created_at SET DEFAULT now()');
    await client.query('ALTER TABLE batches ALTER COLUMN created_at SET NOT NULL');

    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS received_qty INT');
    await client.query(`UPDATE shipments SET received_qty = qty
      WHERE status = 'RECEIVED' AND received_qty IS NULL`);
    await client.query(`DO $$ BEGIN
      ALTER TABLE shipments ADD CONSTRAINT shipments_received_qty_valid
        CHECK (received_qty IS NULL OR (received_qty > 0 AND received_qty <= qty));
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$`);
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS damaged_qty INT NOT NULL DEFAULT 0');
    await client.query(`DO $$ BEGIN
      ALTER TABLE shipments ADD CONSTRAINT shipments_damaged_qty_valid
        CHECK (damaged_qty >= 0 AND (received_qty IS NULL OR damaged_qty <= received_qty));
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$`);
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS receiver_note TEXT');
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS evidence_ref TEXT');
    await client.query(`ALTER TABLE shipments ADD COLUMN IF NOT EXISTS report_status TEXT NOT NULL DEFAULT 'NONE'
      CHECK (report_status IN ('NONE','OPEN','ACKNOWLEDGED','RETURN_REQUESTED','RETURN_PROCESSING','RESOLVED'))`);
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS report_action_note TEXT');
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS report_updated_by INT REFERENCES users(id)');
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS report_updated_at TIMESTAMPTZ');
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS driver_name TEXT');
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS vehicle_plate TEXT');
    await client.query('ALTER TABLE shipments ADD COLUMN IF NOT EXISTS eta_at TIMESTAMPTZ');
    await client.query(`UPDATE shipments SET report_status = 'OPEN',
      receiver_note = coalesce(receiver_note, concat('Terdapat selisih ', qty - received_qty, ' unit dari surat jalan.'))
      WHERE status = 'RECEIVED' AND received_qty < qty AND report_status = 'NONE'`);
    await client.query('CREATE INDEX IF NOT EXISTS shipments_report_status ON shipments(report_status, received_at DESC)');
    await client.query(`CREATE TABLE IF NOT EXISTS product_feedback (
      id BIGSERIAL PRIMARY KEY,
      store_id INT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_name TEXT NOT NULL,
      batch_code TEXT,
      packaging_rating SMALLINT NOT NULL CHECK (packaging_rating BETWEEN 1 AND 5),
      temperature_rating SMALLINT NOT NULL CHECK (temperature_rating BETWEEN 1 AND 5),
      freshness_rating SMALLINT NOT NULL CHECK (freshness_rating BETWEEN 1 AND 5),
      sales_speed TEXT NOT NULL CHECK (sales_speed IN ('FAST','NORMAL','SLOW')),
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW','FOLLOW_UP','REVIEWED')),
      review_note TEXT,
      reviewed_by INT REFERENCES users(id),
      reviewed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await client.query('CREATE INDEX IF NOT EXISTS product_feedback_recent ON product_feedback(created_at DESC)');
    await client.query('CREATE INDEX IF NOT EXISTS product_feedback_status ON product_feedback(status, created_at DESC)');

    // Buyer accounts and their self-service data are additive to existing factory/store data.
    await client.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
    await client.query(`ALTER TABLE users ADD CONSTRAINT users_role_check
      CHECK (role IN ('PABRIK','TOKO','PEMBELI'))`);
    await client.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_check');
    await client.query(`ALTER TABLE users ADD CONSTRAINT users_check
      CHECK ((role = 'TOKO') = (store_id IS NOT NULL))`);
    await client.query(`CREATE TABLE IF NOT EXISTS buyer_profiles (
      user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      phone TEXT,
      address TEXT NOT NULL DEFAULT '',
      home_lat DOUBLE PRECISION,
      home_lon DOUBLE PRECISION,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CHECK ((home_lat IS NULL) = (home_lon IS NULL)),
      CHECK (home_lat IS NULL OR (home_lat BETWEEN -90 AND 90 AND home_lon BETWEEN -180 AND 180))
    )`);
    await client.query('CREATE UNIQUE INDEX IF NOT EXISTS buyer_profiles_phone_unique ON buyer_profiles(phone) WHERE phone IS NOT NULL');
    await client.query(`CREATE TABLE IF NOT EXISTS factory_profiles (
      user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      business_name TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await client.query(`CREATE TABLE IF NOT EXISTS buyer_notification_preferences (
      user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      fridge_daily BOOLEAN NOT NULL DEFAULT true,
      expiration_reminder BOOLEAN NOT NULL DEFAULT true,
      nearby_stock BOOLEAN NOT NULL DEFAULT false,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await client.query(`CREATE TABLE IF NOT EXISTS buyer_password_resets (
      id BIGSERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      consumed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await client.query('CREATE INDEX IF NOT EXISTS buyer_password_resets_user ON buyer_password_resets(user_id, created_at DESC)');
    await client.query(`CREATE TABLE IF NOT EXISTS buyer_bottles (
      id BIGSERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      batch_id INT NOT NULL REFERENCES batches(id),
      storage_location TEXT NOT NULL DEFAULT 'KULKAS' CHECK (storage_location IN ('KULKAS','FREEZER')),
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','CONSUMED','DISCARDED')),
      scanned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await client.query('CREATE INDEX IF NOT EXISTS buyer_bottles_recent ON buyer_bottles(user_id, scanned_at DESC)');
    await client.query('CREATE INDEX IF NOT EXISTS buyer_bottles_active ON buyer_bottles(user_id, status, scanned_at DESC)');

    // Backend branch additions: store profile fields, account columns, and restock orders.
    await client.query(`ALTER TABLE stores
      ADD COLUMN IF NOT EXISTS address TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS opening_hours TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS supplier TEXT NOT NULL DEFAULT ''`);
    await client.query(`ALTER TABLE users
      ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS organization TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS phone TEXT,
      ADD COLUMN IF NOT EXISTS address TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS notification_preferences JSONB NOT NULL
        DEFAULT '{"fridge":true,"expiry":true,"nearby":false}'::jsonb`);
    await client.query('CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique ON users(phone) WHERE phone IS NOT NULL');
    await client.query(`CREATE TABLE IF NOT EXISTS buyer_scans (
      id BIGSERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      batch_id INT NOT NULL REFERENCES batches(id), scanned_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await client.query('CREATE INDEX IF NOT EXISTS buyer_scans_recent ON buyer_scans(user_id, scanned_at DESC)');
    await client.query(`CREATE TABLE IF NOT EXISTS buyer_messages (
      id BIGSERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message TEXT NOT NULL, reply TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await client.query('CREATE INDEX IF NOT EXISTS buyer_messages_recent ON buyer_messages(user_id, created_at)');
    await client.query(`CREATE TABLE IF NOT EXISTS restock_orders (
      id BIGSERIAL PRIMARY KEY, store_id INT NOT NULL REFERENCES stores(id), user_id INT NOT NULL REFERENCES users(id),
      items JSONB NOT NULL, total_crates INT NOT NULL CHECK (total_crates > 0),
      status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED','APPROVED','REJECTED','SHIPPED','RECEIVED')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    await client.query('CREATE INDEX IF NOT EXISTS restock_orders_status ON restock_orders(status, created_at DESC)');
    await client.query('COMMIT');
    console.log('Migrasi database selesai.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await migrate();
  } catch (error) {
    console.error('Migrasi database gagal:', error.message || error.code);
    process.exitCode = 1;
  }
}
