import { pool } from './pool.js';

/** Jalankan fn dalam satu transaksi. Di dalam fn pakai `db`, jangan `pool`. */
export async function tx(fn) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const result = await fn(db);
    await db.query('COMMIT');
    return result;
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    db.release();
  }
}

/**
 * Satu aturan kunci untuk semua perubahan stok: kunci baris toko dulu.
 * Urut dari id terkecil supaya dua transaksi tidak saling tunggu.
 */
export async function lockStores(db, ...storeIds) {
  await db.query('SELECT id FROM stores WHERE id = ANY($1::int[]) ORDER BY id FOR NO KEY UPDATE', [storeIds]);
}
