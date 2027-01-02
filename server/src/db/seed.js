// Data contoh: 1 pabrik, 10 toko, 1 produk. Semua tanggal relatif ke hari seed dijalankan.
import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { hariIni, tambahHari } from '../services/dates.js';
import { tentukanStatus } from '../services/rules.js';

// laku = botol per hari. akhir = hari terakhir ada penjualan (-1 = kemarin).
export const TOKO = [
  { kode: 'A', lat: -6.595, lon: 106.79, stok: 24, laku: 2, batch: 'SB-DEMO-01' },
  { kode: 'B', lat: -6.62234, lon: 106.79, stok: 8, laku: 15 },
  { kode: 'C', lat: -6.585, lon: 106.806, stok: 30, laku: 10 },
  { kode: 'D', lat: -6.578, lon: 106.775, stok: 20, laku: 5, tutup: true },
  { kode: 'E', lat: -6.61, lon: 106.812, stok: 25, laku: 6, akhir: -3 },
  { kode: 'F', lat: -6.568, lon: 106.798, stok: 40, laku: 5 },
  { kode: 'G', lat: -6.601, lon: 106.768, stok: 60, laku: 8 },
  { kode: 'H', lat: -6.632, lon: 106.808, stok: 35, laku: 4 },
  { kode: 'I', lat: -6.556, lon: 106.782, stok: 50, laku: 6 },
  { kode: 'J', lat: -6.618, lon: 106.759, stok: 28, laku: 3 },
];

/** Menghapus semua isi tabel lalu mengisinya lagi. Panggil di dalam transaksi. */
export async function seed(db, { password, hari = hariIni() }) {
  if (!password || password.length < 8) throw new Error('SEED_PASSWORD minimal 8 karakter.');

  await db.query(`TRUNCATE product_feedback, agent_actions_log, store_context_memory, redistributions, shipments,
    stock_events, store_inventory_batches, batches, products, users, stores RESTART IDENTITY CASCADE`);

  const hash = await bcrypt.hash(password, 10);
  const satu = async (sql, params) => (await db.query(sql, params)).rows[0].id;

  await db.query(`INSERT INTO users(email, password_hash, role) VALUES ('pabrik@demo.id', $1, 'PABRIK')`, [hash]);
  const produk = await satu(
    `INSERT INTO products(sku, name, unit_price_cost, shelf_life_days)
     VALUES ('SUSU250', 'Susu pasteurisasi 250 ml', 12000, 7) RETURNING id`,
  );

  const buatBatch = (kode, dibuat, basi, total) =>
    satu(
      `INSERT INTO batches(batch_code, product_id, produced_at, expired_at, qr_token, total_qty)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [kode, produk, tambahHari(hari, dibuat), tambahHari(hari, basi), randomBytes(16).toString('base64url'), total],
    );
  const batch = {
    'SB-DEMO-01': { id: await buatBatch('SB-DEMO-01', -5, 2, 24), expiredAt: tambahHari(hari, 2) },
    'SB-DEMO-02': { id: await buatBatch('SB-DEMO-02', -1, 6, 500), expiredAt: tambahHari(hari, 6) },
  };
  // Batch lama, hanya supaya riwayat penjualan punya batch rujukan.
  const batchLama = await buatBatch('SB-RIWAYAT', -30, -1, 5000);

  let idTokoF;
  const usersByStore = {};
  for (const t of TOKO) {
    const storeId = await satu(`INSERT INTO stores(name, lat, lon) VALUES ($1, $2, $3) RETURNING id`, [
      `Toko ${t.kode}`, t.lat, t.lon,
    ]);
    if (t.kode === 'F') idTokoF = storeId;
    const userId = await satu(
      `INSERT INTO users(email, password_hash, role, store_id) VALUES ($1, $2, 'TOKO', $3) RETURNING id`,
      [`toko.${t.kode.toLowerCase()}@demo.id`, hash, storeId],
    );
    usersByStore[t.kode] = { storeId, userId };

    const b = batch[t.batch ?? 'SB-DEMO-02'];
    await db.query(`INSERT INTO store_inventory_batches(store_id, batch_id, qty_remaining) VALUES ($1, $2, $3)`, [
      storeId, b.id, t.stok,
    ]);

    // 14 hari riwayat penjualan.
    const penjualan = new Map();
    const akhir = t.akhir ?? -1;
    for (let i = 0; i < 14; i++) {
      const tanggal = tambahHari(hari, akhir - i);
      penjualan.set(tanggal, t.laku);
      await db.query(
        `INSERT INTO stock_events(event_id, event_type, store_id, batch_id, qty, actor_id, created_at)
         VALUES ($1, 'TERJUAL', $2, $3, $4, $5, $6)`,
        [randomUUID(), storeId, batchLama, t.laku, userId, `${tanggal}T12:00:00+07:00`],
      );
    }

    if (t.tutup) {
      await db.query(
        `INSERT INTO store_context_memory
           (store_id, status, status_tag, note, valid_from, valid_until, source_text, confirmed_by)
         VALUES ($1, 'CONFIRMED', 'TEMPORARY_CLOSED', 'renovasi', $2, $3, 'toko renovasi beberapa hari', $4)`,
        [storeId, tambahHari(hari, -1), tambahHari(hari, 3), userId],
      );
    }

    const s = tentukanStatus({
      hari,
      batches: [{ qty: t.stok, reserved: 0, expiredAt: b.expiredAt }],
      penjualan,
      tutup: t.tutup,
    });
    await db.query(`UPDATE stores SET status_pin = $2, burn_rate = $3, dos_days = $4 WHERE id = $1`, [
      storeId, s.status, s.laju.toFixed(2), s.dos === null ? null : s.dos.toFixed(2),
    ]);
  }

  const sampleFeedback = [
    ['A', 'Susu pasteurisasi 250 ml', 'SB-DEMO-01', 5, 5, 5, 'FAST', 'Kemasan rapi dan suhu tetap dingin. Stok cepat habis di rak.', 'NEW'],
    ['B', 'Susu pasteurisasi 250 ml', 'SB-DEMO-02', 3, 4, 4, 'NORMAL', 'Ada dua botol dengan dus penyok. Produk masih aman, mohon cek armada.', 'FOLLOW_UP'],
    ['C', 'Susu pasteurisasi 250 ml', 'SB-DEMO-02', 5, 5, 4, 'FAST', 'Suhu terjaga saat diterima dan produk terjual stabil.', 'NEW'],
    ['D', 'Susu pasteurisasi 250 ml', 'SB-DEMO-02', 4, 4, 5, 'NORMAL', 'Kualitas barang baik dan label batch terbaca jelas.', 'NEW'],
  ];
  for (const [storeCode, name, batchCode, packaging, temperature, freshness, speed, comment, status] of sampleFeedback) {
    const account = usersByStore[storeCode];
    await db.query(
      `INSERT INTO product_feedback
        (store_id, user_id, product_name, batch_code, packaging_rating, temperature_rating,
         freshness_rating, sales_speed, comment, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [account.storeId, account.userId, name, batchCode, packaging, temperature, freshness, speed, comment, status],
    );
  }

  const sampleReceipts = [
    ['A', 45, 45, 0, null, null, 'NONE'],
    ['B', 60, 58, 0, 'Surat jalan 60 dus, hasil pindai penerima 58 dus. Dua dus penyok saat turun dari armada.', 'Foto kerusakan dus terlampir (data contoh)', 'OPEN'],
    ['C', 40, 40, 1, 'Satu dus bocor di bagian bawah; foto bukti terlampir.', 'Foto barang rusak terlampir (data contoh)', 'OPEN'],
    ['D', 30, 30, 0, null, null, 'NONE'],
  ];
  for (const [storeCode, qty, receivedQty, damagedQty, note, evidence, reportStatus] of sampleReceipts) {
    await db.query(
      `INSERT INTO shipments
        (batch_id, store_id, qty, status, received_qty, damaged_qty, receiver_note, evidence_ref, report_status, received_at)
       VALUES ($1,$2,$3,'RECEIVED',$4,$5,$6,$7,$8,now() - interval '1 day')`,
      [batch['SB-DEMO-02'].id, usersByStore[storeCode].storeId, qty, receivedQty, damagedQty, note, evidence, reportStatus],
    );
  }

  // Satu kiriman yang belum diterima, untuk mencoba alur terima di Fase 3.
  await db.query(`INSERT INTO shipments(batch_id, store_id, qty) VALUES ($1, $2, 20)`, [
    batch['SB-DEMO-02'].id, idTokoF,
  ]);
}
