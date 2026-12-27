import { after, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { hariIni, tambahHari } from '../src/services/dates.js';
import { batch, closeApp, loginAs, stockOf, storeId } from './helpers.js';

describe('Fase 7: batch, kiriman pabrik, QR publik', () => {
  let app;
  let pabrik;
  const today = hariIni();
  const data = (extra) => ({
    batch_code: 'SB-BARU-1', produced_at: today, expired_at: tambahHari(today, 7), total_qty: 30, ...extra,
  });

  beforeEach(async () => {
    if (app) await closeApp(app);
    await setup();
    app = createApp();
    pabrik = await loginAs(app, 'pabrik');
  });
  after(async () => {
    await closeApp(app);
    await pool.end();
  });

  test('buat batch, kirim, terima lewat URL QR', async () => {
    const { body } = await pabrik.post('/api/batches').send(data()).expect(201);
    assert.match(body.qr_token, /^[\w-]{22}$/);
    const b = await storeId('B');
    const kirim = (qty) => pabrik.post('/api/shipments').send({ batch_id: body.id, store_id: b, qty });

    const sent = await kirim(20).expect(201);
    const lebih = await kirim(11).expect(409);
    assert.equal(lebih.body.error.details.available, 10);
    await kirim(10).expect(201);

    const toko = await loginAs(app, 'B');
    await toko.post(`/api/shipments/${sent.body.id}/receive`)
      .send({ qr_token: `https://contoh.id/qr/${body.qr_token}` }).expect(200);
    assert.equal(await stockOf('B'), 28);

    const list = (await pabrik.get('/api/batches').expect(200)).body.batches;
    assert.equal(list[0].shipped_qty, 30);
  });

  test('dua pengiriman bersamaan tidak melebihi total batch', async () => {
    const { body } = await pabrik.post('/api/batches').send(data()).expect(201);
    const store_id = await storeId('B');
    const hasil = await Promise.all(
      [1, 2].map(() => pabrik.post('/api/shipments').send({ batch_id: body.id, store_id, qty: 20 })),
    );
    assert.deepEqual(hasil.map((r) => r.status).sort(), [201, 409]);
  });

  test('isian batch dan kiriman yang salah ditolak', async () => {
    await pabrik.post('/api/batches').send(data()).expect(201);
    const dobel = await pabrik.post('/api/batches').send(data()).expect(409);
    assert.equal(dobel.body.error.code, 'DUPLICATE_BATCH_CODE');
    for (const salah of [
      { batch_code: 'a b' },
      { expired_at: today, produced_at: today },
      { produced_at: tambahHari(today, 1) },
      { expired_at: '2026-02-30' },
      { total_qty: 0 },
    ]) {
      await pabrik.post('/api/batches').send(data({ batch_code: 'SB-LAIN', ...salah })).expect(400);
    }
    const store_id = await storeId('B');
    await pabrik.post('/api/shipments').send({ batch_id: 9999, store_id, qty: 1 }).expect(404);
    const { id } = await batch('SB-RIWAYAT');
    const basi = await pabrik.post('/api/shipments').send({ batch_id: id, store_id, qty: 1 }).expect(409);
    assert.equal(basi.body.error.code, 'BATCH_EXPIRED');

    const toko = await loginAs(app, 'B');
    await toko.get('/api/batches').expect(403);
    await toko.post('/api/shipments').send({ batch_id: id, store_id, qty: 1 }).expect(403);
  });

  test('QR publik: tanpa login, tanpa jumlah stok', async () => {
    const { qr_token } = await batch('SB-DEMO-02');
    const res = await request(app).get(`/api/qr/${qr_token}`).expect(200);
    assert.equal(res.body.days_left, 6);
    assert.equal(res.body.expired, false);
    assert.ok(res.body.stores.some((s) => s.name === 'Toko B'));
    assert.doesNotMatch(JSON.stringify(res.body), /qty|total/);
    assert.equal(res.headers['set-cookie'], undefined);
    await request(app).get('/api/qr/tidak-ada').expect(404);
  });
});
