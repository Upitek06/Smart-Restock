import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { hariIni, tambahHari } from '../src/services/dates.js';
import { batch, loginAs, one, rows, stockOf, storeId, closeApp } from './helpers.js';

const sale = (qty, event_id = randomUUID()) => ({ type: 'TERJUAL', event_id, qty });

describe('Fase 3: login, terima, jual', () => {
  let app;
  const as = {};
  before(async () => {
    await setup();
    app = createApp();
    for (const who of ['pabrik', 'A', 'B', 'F', 'G', 'H']) as[who] = await loginAs(app, who);
  });
  after(async () => {
    await closeApp(app);
    await pool.end();
  });

  test('login, cek sesi, logout', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/login')
      .send({ email: 'toko.a@demo.id', password: process.env.SEED_PASSWORD }).expect(200);
    assert.equal(res.body.user.role, 'TOKO');
    assert.equal(res.body.user.store_name, 'Toko A');
    assert.equal(res.body.user.password_hash, undefined);
    assert.match(res.headers['set-cookie'][0], /HttpOnly/);
    assert.match(res.headers['set-cookie'][0], /SameSite=Lax/);
    await agent.get('/api/auth/me').expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  test('password salah dan email tidak ada dijawab sama', async () => {
    const a = await request(app).post('/api/auth/login').send({ email: 'toko.a@demo.id', password: 'salah' }).expect(401);
    const b = await request(app).post('/api/auth/login').send({ email: 'x@demo.id', password: 'salah' }).expect(401);
    assert.deepEqual(a.body, b.body);
  });

  test('tanpa login ditolak, pabrik tidak bisa mencatat jual', async () => {
    await request(app).post('/api/events').send(sale(1)).expect(401);
    await as.pabrik.post('/api/events').send(sale(1)).expect(403);
  });

  test('toko hanya melihat stoknya sendiri', async () => {
    const a = await storeId('A');
    await as.B.get(`/api/stores/${a}/stock`).expect(403);
    const own = await as.A.get(`/api/stores/${a}/stock`).expect(200);
    assert.equal(own.body.batches[0].free, 24);
    await as.pabrik.get(`/api/stores/${a}/stock`).expect(200);
    await as.pabrik.get('/api/stores/abc/stock').expect(404);
  });

  test('isian ngawur ditolak', async () => {
    for (const body of [sale(0), sale(-3), sale(1.5), { type: 'TERJUAL', qty: 1 }, { type: 'HAPUS' }]) {
      const res = await as.A.post('/api/events').send(body).expect(400);
      assert.equal(res.body.error.code, 'VALIDATION');
    }
  });

  test('FEFO: batch yang lebih cepat basi habis duluan', async () => {
    const [a, b2] = [await storeId('A'), await batch('SB-DEMO-02')];
    await pool.query('INSERT INTO store_inventory_batches(store_id, batch_id, qty_remaining) VALUES ($1, $2, 10)', [a, b2.id]);
    const res = await as.A.post('/api/events').send(sale(30)).expect(201);
    assert.deepEqual(res.body.lines, [{ batch_code: 'SB-DEMO-01', qty: 24 }, { batch_code: 'SB-DEMO-02', qty: 6 }]);
    assert.equal(res.body.free_stock, 4);
  });

  test('stok kurang: ditolak dan tidak ada yang terpotong', async () => {
    const res = await as.B.post('/api/events').send(sale(9)).expect(409);
    assert.equal(res.body.error.code, 'INSUFFICIENT_STOCK');
    assert.equal(res.body.error.details.free_stock, 8);
    assert.equal(await stockOf('B'), 8);
  });

  test('event_id sama dikirim 5 kali bersamaan: dipotong sekali', async () => {
    const body = sale(8); // menghabiskan stok B
    const results = await Promise.all(Array.from({ length: 5 }, () => as.B.post('/api/events').send(body)));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 200, 200, 201]);
    assert.equal(await stockOf('B'), 0);
    const other = await as.A.post('/api/events').send(body).expect(409);
    assert.equal(other.body.error.code, 'DUPLICATE_EVENT');
  });

  test('20 penjualan bersamaan: stok pas 0, tidak pernah minus', async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => as.G.post('/api/events').send(sale(5))));
    assert.equal(results.filter((r) => r.status === 201).length, 12);
    assert.equal(results.filter((r) => r.status === 409).length, 8);
    assert.equal(await stockOf('G'), 0);
  });

  test('stok cadangan tidak bisa dijual atau dilaporkan rusak', async () => {
    const [h, b2] = [await storeId('H'), await batch('SB-DEMO-02')];
    await pool.query('UPDATE store_inventory_batches SET reserved_qty = 30 WHERE store_id = $1', [h]);
    await as.H.post('/api/events').send(sale(6)).expect(409);
    await as.H.post('/api/events').send({ type: 'RUSAK', event_id: randomUUID(), batch_id: b2.id, qty: 6 }).expect(409);
    await as.H.post('/api/events').send({ type: 'REKONSILIASI', event_id: randomUUID(), batch_id: b2.id, actual_qty: 29 }).expect(409);
    const res = await as.H.post('/api/events').send(sale(5)).expect(201);
    assert.equal(res.body.free_stock, 0);
  });

  test('rusak, retur, dan koreksi stok fisik', async () => {
    const b2 = await batch('SB-DEMO-02'); // Toko F punya 40
    const send = (body) => as.F.post('/api/events').send({ event_id: randomUUID(), batch_id: b2.id, ...body });
    await send({ type: 'RUSAK', qty: 2 }).expect(201);
    await send({ type: 'RETUR', qty: 3 }).expect(201);
    const res = await send({ type: 'REKONSILIASI', actual_qty: 30 }).expect(201);
    assert.equal(res.body.lines[0].qty, -5);
    assert.equal(res.body.free_stock, 30);
    await send({ type: 'RUSAK', batch_id: 9999, qty: 1 }).expect(404);
  });

  test('terima kiriman: QR harus cocok dan hanya sekali', async () => {
    const list = await as.F.get('/api/shipments').expect(200);
    assert.equal(list.body.shipments.length, 1);
    assert.equal((await as.A.get('/api/shipments')).body.shipments.length, 0);
    const { id } = list.body.shipments[0];
    const { qr_token } = await batch('SB-DEMO-02');
    const before = await stockOf('F');

    await as.A.post(`/api/shipments/${id}/receive`).send({ qr_token }).expect(404);
    const salah = await as.F.post(`/api/shipments/${id}/receive`).send({ qr_token: 'palsu' }).expect(409);
    assert.equal(salah.body.error.code, 'QR_MISMATCH');
    await as.F.post(`/api/shipments/${id}/receive`).send({}).expect(400);

    const kirim = () => as.F.post(`/api/shipments/${id}/receive`).send({ qr_token: `https://contoh.id/qr/${qr_token}` });
    const hasil = await Promise.all([kirim(), kirim(), kirim()]);
    assert.deepEqual(hasil.map((r) => r.status).sort(), [200, 409, 409]);
    assert.equal(await stockOf('F'), before + 20);
  });

  test('terima sebagian dengan kode batch manual, batch basi ditolak', async () => {
    const [f, b2] = [await storeId('F'), await batch('SB-DEMO-02')];
    const kiriman = async (batchId) =>
      (await one('INSERT INTO shipments(batch_id, store_id, qty) VALUES ($1, $2, 10) RETURNING id', [batchId, f])).id;

    const id = await kiriman(b2.id);
    await as.F.post(`/api/shipments/${id}/receive`).send({ batch_code: 'sb-demo-02', qty: 11 }).expect(400);
    const res = await as.F.post(`/api/shipments/${id}/receive`).send({ batch_code: 'sb-demo-02', qty: 7 }).expect(200);
    assert.equal(res.body.qty, 7);

    const basi = await one(
      `INSERT INTO batches(batch_code, product_id, produced_at, expired_at, qr_token, total_qty)
       VALUES ('BASI', $1, $2, $3, 'token-basi', 100) RETURNING id`,
      [b2.product_id, tambahHari(hariIni(), -9), tambahHari(hariIni(), -2)],
    );
    const id2 = await kiriman(basi.id);
    const tolak = await as.F.post(`/api/shipments/${id2}/receive`).send({ qr_token: 'token-basi' }).expect(409);
    assert.equal(tolak.body.error.code, 'BATCH_EXPIRED');
  });

  test('setiap perubahan stok tercatat', async () => {
    const types = await rows('SELECT DISTINCT event_type FROM stock_events ORDER BY 1');
    assert.deepEqual(types.map((t) => t.event_type), ['DITERIMA', 'REKONSILIASI', 'RETUR', 'RUSAK', 'TERJUAL']);
  });

  test('salah password 10 kali: diblokir sementara', async () => {
    const fresh = createApp();
    const coba = () => request(fresh).post('/api/auth/login').send({ email: 'toko.a@demo.id', password: 'salah' });
    for (let i = 0; i < 10; i++) await coba().expect(401);
    const res = await coba().expect(429);
    assert.equal(res.body.error.code, 'RATE_LIMITED');
    await closeApp(fresh);
  });
});
