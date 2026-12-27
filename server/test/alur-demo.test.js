// Cerita demo dari awal sampai akhir, lewat server HTTP sungguhan (bukan supertest), termasuk SSE.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { closeApp } from './helpers.js';

let app;
let server;
let base;

before(async () => {
  await setup();
  app = createApp();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  server.close();
  await closeApp(app);
  await pool.end();
});

async function loginHttp(name) {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: name, password: process.env.SEED_PASSWORD }),
  });
  assert.equal(res.status, 200, `login ${name}`);
  const cookie = res.headers.get('set-cookie').split(';')[0];
  return async (method, path, body, expected = 200) => {
    const r = await fetch(`${base}${path}`, {
      method,
      headers: { cookie, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const text = await r.text();
    assert.equal(r.status, expected, `${method} ${path}: ${text}`);
    return text ? JSON.parse(text) : null;
  };
}

test('dari batch baru sampai botol pindah toko', async () => {
  const pabrik = await loginHttp('pabrik@demo.id');
  const tokoA = await loginHttp('toko.a@demo.id');
  const tokoB = await loginHttp('toko.b@demo.id');

  // Dengarkan SSE seperti dashboard pabrik.
  const abort = new AbortController();
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'pabrik@demo.id', password: process.env.SEED_PASSWORD }),
  });
  const stream = await fetch(`${base}/api/stream`, {
    headers: { cookie: login.headers.get('set-cookie').split(';')[0] },
    signal: abort.signal,
  });
  let events = '';
  const reading = (async () => {
    for await (const chunk of stream.body) events += Buffer.from(chunk).toString();
  })().catch(() => {});

  await pabrik('POST', '/api/admin/recompute');
  const [proposal] = (await pabrik('GET', '/api/proposals')).proposals;
  assert.equal(proposal.qty, 20);

  await pabrik('POST', `/api/proposals/${proposal.id}/decision`, { decision: 'APPROVED' });
  await tokoA('POST', `/api/redistributions/${proposal.id}/ship`);
  const { batches } = await pabrik('GET', '/api/batches');
  const { qr_token } = batches.find((b) => b.batch_code === 'SB-DEMO-01');
  await tokoB('POST', `/api/redistributions/${proposal.id}/receive`, { qr_token });

  // Toko B menjual: batch pindahan (paling cepat basi) terpotong lebih dulu.
  const sale = await tokoB('POST', '/api/events', { type: 'TERJUAL', event_id: randomUUID(), qty: 3 }, 201);
  assert.equal(sale.lines[0].batch_code, 'SB-DEMO-01');

  const qr = await (await fetch(`${base}/api/qr/${qr_token}`)).json();
  assert.deepEqual(qr.stores.map((s) => s.name), ['Toko A', 'Toko B']);

  const logs = (await pabrik('GET', '/api/agent/logs')).logs;
  assert.ok(logs.some((l) => l.decision === 'APPROVED'));

  await app.locals.agent.idle();
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.match(events, /event: MAP_PIN_UPDATED/);
  assert.match(events, /event: PROPOSALS_CHANGED/);
  abort.abort();
  await reading;
});
