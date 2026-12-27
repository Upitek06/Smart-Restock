import { after, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { dayaSerap } from '../src/services/rules.js';
import { batch, closeApp, loginAs, one, rows, stockOf, storeId } from './helpers.js';

const sale = (qty) => ({ type: 'TERJUAL', event_id: randomUUID(), qty });

describe('Fase 5: usulan dan transfer', () => {
  let app;
  let as = {};
  let qr_token;

  beforeEach(async () => {
    if (app) await closeApp(app);
    await setup();
    app = createApp();
    as = {};
    for (const who of ['pabrik', 'A', 'B', 'C']) as[who] = await loginAs(app, who);
    ({ qr_token } = await batch('SB-DEMO-01'));
    await as.pabrik.post('/api/admin/recompute').expect(200);
  });
  after(async () => {
    await closeApp(app);
    await pool.end();
  });

  const proposals = async () => {
    await app.locals.agent.idle();
    return (await as.pabrik.get('/api/proposals').expect(200)).body.proposals;
  };
  const decide = (id, body) => as.pabrik.post(`/api/proposals/${id}/decision`).send(body);
  const reserved = async () =>
    (await one('SELECT reserved_qty FROM store_inventory_batches WHERE store_id = $1', [await storeId('A')])).reserved_qty;

  test('usulan A ke B: 20 botol, hemat Rp215.000, tidak dobel', async () => {
    await as.pabrik.post('/api/admin/recompute').expect(200);
    const list = await proposals();
    assert.equal(list.length, 1);
    const [p] = list;
    assert.equal(p.from.name, 'Toko A');
    assert.equal(p.to.name, 'Toko B');
    assert.equal(p.qty, 20);
    assert.equal(p.saved_value, 215000);
    assert.equal(p.road_km, 3.8);
    assert.match(p.reason, /20 botol \(3,8 km\).*Rp215\.000/);
    assert.equal(dayaSerap({ laju: 15, stok: 8, sisaHari: 2, hariTiba: 1 }), 15);
  });

  test('alur penuh: setujui, kirim, terima', async () => {
    const [{ id }] = await proposals();
    await as.A.post(`/api/redistributions/${id}/ship`).expect(409); // belum disetujui
    await decide(id, { decision: 'APPROVED' }).expect(200);
    assert.equal(await reserved(), 20);
    await as.A.post('/api/events').send(sale(5)).expect(409); // hanya 4 yang bebas

    assert.equal((await as.B.get('/api/redistributions')).body.redistributions.length, 1);
    assert.equal((await as.C.get('/api/redistributions')).body.redistributions.length, 0);
    await as.B.post(`/api/redistributions/${id}/ship`).expect(403);
    await as.C.post(`/api/redistributions/${id}/ship`).expect(404);
    await as.B.post(`/api/redistributions/${id}/receive`).send({ qr_token }).expect(409); // belum dikirim

    await as.A.post(`/api/redistributions/${id}/ship`).expect(200);
    assert.equal(await stockOf('A'), 4);
    assert.equal(await reserved(), 0);
    assert.equal(await stockOf('B'), 8, 'stok tujuan belum berubah sebelum diterima');
    await as.A.post(`/api/redistributions/${id}/ship`).expect(409);
    await as.pabrik.post(`/api/redistributions/${id}/cancel`).expect(409);

    await as.B.post(`/api/redistributions/${id}/receive`).send({ qr_token: 'palsu' }).expect(409);
    const kirim = () => as.B.post(`/api/redistributions/${id}/receive`).send({ qr_token });
    const hasil = await Promise.all([kirim(), kirim()]);
    assert.deepEqual(hasil.map((r) => r.status).sort(), [200, 409]);
    assert.equal(await stockOf('B'), 28);

    const events = await rows(`SELECT event_type, qty FROM stock_events WHERE event_type LIKE 'TRANSFER%' ORDER BY id`);
    assert.deepEqual(events, [{ event_type: 'TRANSFER_KELUAR', qty: 20 }, { event_type: 'TRANSFER_MASUK', qty: 20 }]);
  });

  test('tolak: tidak diusulkan lagi hari ini', async () => {
    const [{ id }] = await proposals();
    await decide(id, { decision: 'REJECTED', note: 'toko tujuan penuh' }).expect(200);
    await as.pabrik.post('/api/admin/recompute').expect(200);
    assert.equal((await proposals()).length, 0);
    assert.equal(await reserved(), 0);
    await decide(id, { decision: 'APPROVED' }).expect(409);
  });

  test('ubah jumlah jadi 15, lalu batalkan: cadangan dilepas', async () => {
    const [{ id }] = await proposals();
    const res = await decide(id, { decision: 'MODIFIED', adjusted_qty: 15 }).expect(200);
    assert.equal(res.body.saved_value, 155000);
    assert.equal(await reserved(), 15);
    await as.A.post(`/api/redistributions/${id}/cancel`).expect(403);
    await as.pabrik.post(`/api/redistributions/${id}/cancel`).expect(200);
    assert.equal(await reserved(), 0);
    await as.pabrik.post(`/api/redistributions/${id}/cancel`).expect(409);
    assert.equal((await proposals()).length, 0);
  });

  test('jumlah di atas daya serap ditolak', async () => {
    const [{ id }] = await proposals();
    const res = await decide(id, { decision: 'MODIFIED', adjusted_qty: 23 }).expect(409);
    assert.equal(res.body.error.details.max_qty, 22);
    await decide(id, { decision: 'MODIFIED' }).expect(400);
    assert.equal(await reserved(), 0);
  });

  test('dua persetujuan bersamaan: hanya satu yang jalan', async () => {
    const [{ id }] = await proposals();
    const hasil = await Promise.all([1, 2].map(() => decide(id, { decision: 'APPROVED' })));
    assert.deepEqual(hasil.map((r) => r.status).sort(), [200, 409]);
    assert.equal(await reserved(), 20);
  });

  test('stok berubah: usulan lama dibatalkan, diganti angka baru', async () => {
    const [lama] = await proposals();
    await as.A.post('/api/events').send(sale(10)).expect(201);
    const list = await proposals();
    assert.equal(list.length, 1);
    assert.notEqual(list[0].id, lama.id);
    assert.equal(list[0].qty, 10);
    await decide(lama.id, { decision: 'APPROVED' }).expect(409);
  });
});
