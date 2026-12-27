import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { closeApp } from './helpers.js';

const clientDir = await mkdtemp(join(tmpdir(), 'jalurstok-'));
await writeFile(join(clientDir, 'index.html'), '<div id="root">JalurStok</div>');

describe('Fase 2: kerangka server', () => {
  const app = createApp({ clientDir });
  after(async () => {
    await closeApp(app);
    await pool.end();
    await rm(clientDir, { recursive: true, force: true });
  });

  test('/api/health menjawab', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.deepEqual(res.body, { ok: true, db: true });
  });

  test('endpoint tidak ada: 404 berbentuk JSON, bukan halaman frontend', async () => {
    const res = await request(app).get('/api/tidak-ada').expect(404);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  test('alamat halaman frontend mengembalikan index.html', async () => {
    const res = await request(app).get('/seller/receive').expect(200);
    assert.match(res.text, /JalurStok/);
  });

  test('JSON rusak ditolak dengan 400', async () => {
    const res = await request(app).post('/api/x').set('Content-Type', 'application/json').send('{rusak').expect(400);
    assert.equal(res.body.error.code, 'VALIDATION');
  });

  test('header keamanan terpasang', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-powered-by'], undefined);
  });
});
