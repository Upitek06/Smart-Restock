// Hal-hal yang ditemukan saat review: server tidak boleh mati atau menjawab 500 karena ini.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as tunggu } from 'node:timers/promises';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { closeApp, loginAs } from './helpers.js';

let app;

before(async () => {
  await setup();
  app = createApp();
});
after(async () => {
  await closeApp(app);
  await pool.end();
});

test('koneksi database putus: proses tetap hidup dan pulih sendiri', async () => {
  await Promise.all([pool.query('SELECT 1'), pool.query('SELECT 1')]);
  await pool.query(
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
     WHERE datname = current_database() AND usename = current_user AND pid <> pg_backend_pid()`,
  );
  await tunggu(200);
  assert.ok(pool.listenerCount('error') > 0, 'error pool harus ditangani');
  await request(app).get('/api/health').expect(200);
});

test('alamat rusak dijawab 400, bukan 500', async () => {
  const res = await request(app).get('/api/qr/%E0%A4%A4%').expect(400);
  assert.equal(res.body.error.code, 'VALIDATION');
});

test('event_id sama dari dua toko bersamaan: 201 dan 409, bukan 500', async () => {
  const [a, b] = [await loginAs(app, 'A'), await loginAs(app, 'B')];
  for (let i = 0; i < 5; i++) {
    const event_id = randomUUID();
    const hasil = await Promise.all(
      [a, b].map((toko) => toko.post('/api/events').send({ type: 'TERJUAL', event_id, qty: 1 })),
    );
    assert.deepEqual(hasil.map((r) => r.status).sort(), [201, 409]);
  }
});
