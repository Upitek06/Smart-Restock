import { pool } from './pool.js';

// Perubahan skema yang aman untuk database demo yang sudah berisi data.
const client = await pool.connect();
try {
  await client.query('BEGIN');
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
  await client.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check`);
  await client.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_supported`);
  await client.query(`ALTER TABLE users ADD CONSTRAINT users_role_supported
    CHECK (role IN ('PABRIK','TOKO','PEMBELI'))`);
  await client.query('CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique ON users(phone) WHERE phone IS NOT NULL');
  await client.query(`ALTER TABLE batches
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ`);
  await client.query(`UPDATE batches SET created_at = produced_at::timestamp AT TIME ZONE 'Asia/Jakarta' WHERE created_at IS NULL`);
  await client.query(`ALTER TABLE batches ALTER COLUMN created_at SET DEFAULT now()`);
  await client.query(`ALTER TABLE batches ALTER COLUMN created_at SET NOT NULL`);
  await client.query(`ALTER TABLE shipments
    ADD COLUMN IF NOT EXISTS received_qty INT`);
  await client.query(`UPDATE shipments SET received_qty = qty WHERE status = 'RECEIVED' AND received_qty IS NULL`);
  await client.query(`DO $$ BEGIN
    ALTER TABLE shipments ADD CONSTRAINT shipments_received_qty_valid
      CHECK (received_qty IS NULL OR (received_qty > 0 AND received_qty <= qty));
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$`);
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
