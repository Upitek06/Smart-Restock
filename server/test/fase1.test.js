// PERHATIAN: tes ini mengisi ulang database dengan data contoh.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { seed } from '../src/db/seed.js';
import { hariIni, tambahHari } from '../src/services/dates.js';
import { hitungLaju, jarakJalanKm, tentukanStatus } from '../src/services/rules.js';

const rows = async (sql, params) => (await pool.query(sql, params)).rows;

/** Query harus ditolak database. Selalu di-ROLLBACK supaya data tidak berubah. */
async function harusDitolak(kodeError, ...queries) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await assert.rejects(async () => {
      for (const q of queries) await db.query(q);
    }, { code: kodeError });
  } finally {
    await db.query('ROLLBACK');
    db.release();
  }
}

describe('Fase 1: database dan data contoh', () => {
  before(setup);
  after(() => pool.end());

  test('10 toko, 1 akun pabrik, 10 akun toko', async () => {
    const [r] = await rows(`SELECT (SELECT count(*) FROM stores)::int AS toko,
      (SELECT count(*) FROM users WHERE role = 'PABRIK')::int AS pabrik,
      (SELECT count(*) FROM users WHERE role = 'TOKO')::int AS akun_toko`);
    assert.deepEqual(r, { toko: 10, pabrik: 1, akun_toko: 10 });
  });

  test('keenam status muncul di toko yang benar', async () => {
    const status = (await rows('SELECT status_pin FROM stores ORDER BY id')).map((r) => r.status_pin);
    assert.deepEqual(status, [
      'MERAH_OVERSTOCK_NEAR_EXP',
      'MERAH_KRITIS',
      'KUNING_MENIPIS',
      'ABU_TUTUP_TERJADWAL',
      'ABU_PERLU_VERIFIKASI',
      ...Array(5).fill('HIJAU_AMAN'),
    ]);
  });

  test('skenario A ke B siap: stok, laju, sisa hari, dan jarak', async () => {
    const data = await rows(`SELECT s.name, s.lat, s.lon, s.burn_rate, i.qty_remaining, b.expired_at
      FROM stores s JOIN store_inventory_batches i ON i.store_id = s.id JOIN batches b ON b.id = i.batch_id
      WHERE s.name IN ('Toko A', 'Toko B') ORDER BY s.name`);
    const [a, b] = data;
    assert.equal(a.qty_remaining, 24);
    assert.equal(a.burn_rate, 2);
    assert.equal(a.expired_at, tambahHari(hariIni(), 2));
    assert.equal(b.qty_remaining, 8);
    assert.equal(b.burn_rate, 15);
    assert.equal(jarakJalanKm(a, b).toFixed(1), '3.8');
  });

  test('password disimpan sebagai hash', async () => {
    const [u] = await rows(`SELECT password_hash FROM users WHERE email = 'toko.a@demo.id'`);
    assert.notEqual(u.password_hash, process.env.SEED_PASSWORD);
    assert.ok(await bcrypt.compare(process.env.SEED_PASSWORD, u.password_hash));
  });

  test('seed bisa diulang tanpa data dobel', async () => {
    const hitung = () => rows(`SELECT (SELECT count(*) FROM stores)::int AS toko,
      (SELECT count(*) FROM stock_events)::int AS event, (SELECT count(*) FROM batches)::int AS batch`);
    const sebelum = await hitung();
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      await seed(db, { password: process.env.SEED_PASSWORD });
      await db.query('COMMIT');
    } finally {
      db.release();
    }
    assert.deepEqual(await hitung(), sebelum);
  });

  test('database menolak stok cadangan melebihi stok', () =>
    harusDitolak('23514', 'UPDATE store_inventory_batches SET reserved_qty = 25 WHERE store_id = 1'));

  test('database menolak stok cadangan ikut terjual', () =>
    harusDitolak('23514',
      'UPDATE store_inventory_batches SET reserved_qty = 20 WHERE store_id = 1',
      'UPDATE store_inventory_batches SET qty_remaining = qty_remaining - 5 WHERE store_id = 1'));

  test('database menolak akun toko tanpa toko', () =>
    harusDitolak('23514', `INSERT INTO users(email, password_hash, role) VALUES ('x@demo.id', 'h', 'TOKO')`));

  test('database menolak transaksi yang sama dua kali', () => {
    const q = `INSERT INTO stock_events(event_id, event_type, store_id, batch_id, qty)
               VALUES ('${randomUUID()}', 'TERJUAL', 1, 1, 1)`;
    return harusDitolak('23505', q, q);
  });

  test('database menolak transfer kedua untuk batch yang sama', () => {
    const q = (tujuan) => `INSERT INTO redistributions
      (from_store_id, to_store_id, batch_id, qty, road_km, cost, saved_value)
      VALUES (1, ${tujuan}, 1, 5, 3.8, 25000, 1000)`;
    return harusDitolak('23505', q(2), q(3));
  });
});

describe('Rumus', () => {
  const hari = '2026-12-26';

  test('penjualan hari ini tidak menurunkan atau menaikkan laju', () => {
    const jual = new Map(Array.from({ length: 7 }, (_, i) => [tambahHari(hari, -1 - i), 13]));
    assert.equal(hitungLaju(jual, hari), 13);
    jual.set(hari, 100);
    assert.equal(hitungLaju(jual, hari), 13);
  });

  test('stok 0 selalu merah kritis', () => {
    const s = tentukanStatus({ hari, batches: [], penjualan: new Map() });
    assert.equal(s.status, 'MERAH_KRITIS');
    assert.equal(s.dos, null);
  });

  test('batch yang sudah basi tidak dihitung sebagai stok', () => {
    const s = tentukanStatus({
      hari,
      batches: [{ qty: 50, reserved: 0, expiredAt: tambahHari(hari, -1) }],
      penjualan: new Map(),
    });
    assert.equal(s.stok, 0);
  });

  test('tanggal ikut zona Jakarta, bukan UTC', () => {
    assert.equal(hariIni(new Date('2026-12-25T18:00:00Z')), '2026-12-26');
  });
});
