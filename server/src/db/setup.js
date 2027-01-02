// Bikin ulang semua tabel lalu isi data contoh. SEMUA DATA LAMA DIHAPUS.
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { pool } from './pool.js';
import { seed } from './seed.js';

export async function setup() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Ditolak: db:setup menghapus data, jangan dijalankan di production.');
  }
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query(`DROP TABLE IF EXISTS restock_orders, buyer_messages, buyer_scans, product_feedback,
      buyer_password_resets, buyer_notification_preferences, buyer_bottles, buyer_profiles, factory_profiles,
      agent_actions_log, store_context_memory, redistributions,
      shipments, stock_events, store_inventory_batches, batches, products, users, stores CASCADE`);
    await db.query(schema);
    // Akun dibuat ulang, jadi sesi login lama harus hilang.
    const { rows: [sesi] } = await db.query(`SELECT to_regclass('session') AS ada`);
    if (sesi.ada) await db.query('DELETE FROM session');
    await seed(db, { password: process.env.SEED_PASSWORD });
    await db.query('COMMIT');
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    db.release();
  }
}

// Dijalankan langsung lewat `npm run db:setup`.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await setup();
    const { rows } = await pool.query('SELECT name, status_pin, burn_rate, dos_days FROM stores ORDER BY id');
    console.table(rows);
    console.log('Selesai. Akun: pabrik@demo.id dan toko.a@demo.id sampai toko.j@demo.id');
  } catch (e) {
    console.error('Gagal:', e.message || e.code);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
