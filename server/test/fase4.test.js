import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { hariIni, tambahHari } from '../src/services/dates.js';
import { loginAs, rows, storeId, closeApp } from './helpers.js';

const sale = (qty) => ({ type: 'TERJUAL', event_id: randomUUID(), qty });
const pinOf = async (kode) => (await rows('SELECT status_pin FROM stores WHERE name = $1', [`Toko ${kode}`]))[0].status_pin;

/** Sambungkan SSE sungguhan, lalu baca sampai teks yang dicari muncul. */
async function listen(app) {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'pabrik@demo.id', password: process.env.SEED_PASSWORD }),
  });
  const abort = new AbortController();
  const res = await fetch(`${base}/api/stream`, {
    headers: { cookie: login.headers.get('set-cookie').split(';')[0] },
    signal: abort.signal,
  });
  const reader = res.body.getReader();
  let text = '';
  return {
    type: res.headers.get('content-type'),
    async waitFor(pattern) {
      const timer = setTimeout(() => abort.abort(), 5000);
      while (!pattern.test(text)) text += new TextDecoder().decode((await reader.read()).value);
      clearTimeout(timer);
      return text;
    },
    close() {
      abort.abort();
      server.close();
      server.closeAllConnections();
    },
  };
}

describe('Fase 4: status toko dan peta', () => {
  let app;
  const as = {};
  before(async () => {
    await setup();
    app = createApp();
    for (const who of ['pabrik', 'C', 'E']) as[who] = await loginAs(app, who);
  });
  after(async () => {
    await closeApp(app);
    await pool.end();
  });

  test('hitung ulang dari database sama dengan data contoh', async () => {
    const before = await rows('SELECT status_pin, burn_rate, dos_days FROM stores ORDER BY id');
    const res = await as.pabrik.post('/api/admin/recompute').expect(200);
    assert.equal(res.body.updated, 10);
    assert.deepEqual(await rows('SELECT status_pin, burn_rate, dos_days FROM stores ORDER BY id'), before);
  });

  test('peta hanya untuk pabrik', async () => {
    const res = await as.pabrik.get('/api/map/stores').expect(200);
    assert.equal(res.body.stores.length, 10);
    assert.equal(res.body.stores[0].free_stock, 24);
    await as.C.get('/api/map/stores').expect(403);
    await as.C.get('/api/stream').expect(403);
    await as.C.post('/api/admin/recompute').expect(403);
  });

  test('penjualan mengubah warna pin dan terkirim lewat SSE', async () => {
    const stream = await listen(app);
    assert.match(stream.type, /text\/event-stream/);
    assert.equal(await pinOf('C'), 'KUNING_MENIPIS');
    await as.C.post('/api/events').send(sale(20)).expect(201);
    const text = await stream.waitFor(/MERAH_KRITIS/);
    assert.match(text, /event: MAP_PIN_UPDATED/);
    assert.equal(await pinOf('C'), 'MERAH_KRITIS');
    stream.close();
  });

  test('toko yang dicek (abu) kembali normal setelah mencatat penjualan', async () => {
    assert.equal(await pinOf('E'), 'ABU_PERLU_VERIFIKASI');
    await as.E.post('/api/events').send(sale(1)).expect(201);
    assert.equal(await pinOf('E'), 'HIJAU_AMAN');
  });

  test('catatan tutup yang sudah lewat tidak berlaku lagi', async () => {
    await pool.query('UPDATE store_context_memory SET valid_from = $1, valid_until = $1 WHERE store_id = $2', [
      tambahHari(hariIni(), -1), await storeId('D'),
    ]);
    await as.pabrik.post('/api/admin/recompute').expect(200);
    assert.equal(await pinOf('D'), 'HIJAU_AMAN');
  });
});
