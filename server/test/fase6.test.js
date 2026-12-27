import { after, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createAi } from '../src/ai/index.js';
import * as mock from '../src/ai/mock.js';
import { pool } from '../src/db/pool.js';
import { setup } from '../src/db/setup.js';
import { hariIni, tambahHari } from '../src/services/dates.js';
import { closeApp, loginAs, one, storeId } from './helpers.js';

const options = [
  { candidate_id: 'C-01', from_store_id: 1, to_store_id: 2, qty: 20, hemat: 215000, km: 3.8 },
  { candidate_id: 'C-02', from_store_id: 1, to_store_id: 3, qty: 5, hemat: 35000, km: 2 },
];
const answer = (extra) => ({ candidate_id: 'C-02', reason: 'Tujuan paling butuh, {qty} botol.', needs_human_check: false, ...extra });
const pickWith = (pickCandidate, timeoutMs) => createAi({ provider: { ...mock, pickCandidate }, timeoutMs }).pick(options);

describe('Fase 6: pengaman AI, chat, ringkasan, log', () => {
  let app;
  const start = async (opts) => {
    if (app) await closeApp(app);
    await setup();
    app = createApp(opts);
  };
  beforeEach(() => start());
  after(async () => {
    await closeApp(app);
    await pool.end();
  });

  test('jawaban AI yang sah dipakai', async () => {
    const res = await pickWith(async () => answer());
    assert.equal(res.candidate_id, 'C-02');
    assert.equal(res.used_fallback, false);
  });

  test('jawaban AI yang menyimpang diganti aturan', async () => {
    const buruk = {
      'id karangan': async () => answer({ candidate_id: 'C-99' }),
      'menulis angka sendiri': async () => answer({ reason: 'Hemat Rp500000' }),
      'placeholder asing': async () => answer({ reason: 'Hemat {untung}' }),
      'field tambahan': async () => answer({ qty: 999 }),
      error: async () => { throw new Error('API mati'); },
      lambat: () => new Promise(() => {}),
    };
    for (const [nama, fn] of Object.entries(buruk)) {
      const res = await pickWith(fn, 100);
      assert.equal(res.used_fallback, true, nama);
      assert.equal(res.candidate_id, 'C-01', nama);
    }
  });

  test('alat baca dibatasi 4 panggilan dan hanya toko kandidat', async () => {
    const res = await pickWith(async (input, { tools }) => {
      await assert.rejects(tools.getStoreStock(99));
      await tools.getStoreStock(1);
      await tools.getStoreSales(2);
      await tools.getStoreNotes(3);
      await assert.rejects(tools.getStoreStock(1), /Batas/);
      return answer();
    });
    assert.equal(res.used_fallback, false);
    assert.equal(res.tool_calls.length, 4);
  });

  test('AI mati: usulan tetap muncul dan ditandai', async () => {
    await start({ ai: createAi({ provider: { ...mock, pickCandidate: async () => { throw new Error('mati'); } } }) });
    const pabrik = await loginAs(app, 'pabrik');
    await pabrik.post('/api/admin/recompute').expect(200);
    const [p] = (await pabrik.get('/api/proposals').expect(200)).body.proposals;
    assert.equal(p.used_fallback, true);
    assert.equal(p.qty, 20);
  });

  test('chat: draf belum berlaku sampai dikonfirmasi', async () => {
    const pabrik = await loginAs(app, 'pabrik');
    const b = await loginAs(app, 'B');
    const today = hariIni();
    await pabrik.post('/api/admin/recompute').expect(200);

    const { body } = await b.post('/api/chat').send({ message: 'toko kami tutup 3 hari ya' }).expect(201);
    assert.deepEqual(
      [body.draft.status_tag, body.draft.valid_from, body.draft.valid_until],
      ['TEMPORARY_CLOSED', today, tambahHari(today, 2)],
    );
    const pin = async () => (await one('SELECT status_pin FROM stores WHERE id = $1', [await storeId('B')])).status_pin;
    assert.equal(await pin(), 'MERAH_KRITIS');

    const c = await loginAs(app, 'C');
    await c.post(`/api/chat/${body.id}/confirm`).send({}).expect(404);
    await b.post(`/api/chat/${body.id}/confirm`).send({ valid_until: tambahHari(today, -1) }).expect(400);
    await b.post(`/api/chat/${body.id}/confirm`).send({}).expect(200);
    await b.post(`/api/chat/${body.id}/confirm`).send({}).expect(409);
    assert.equal(await pin(), 'ABU_TUTUP_TERJADWAL');

    // Toko tujuan tutup: usulan ke B tidak berlaku lagi.
    await app.locals.agent.idle();
    const list = (await pabrik.get('/api/proposals')).body.proposals;
    assert.ok(list.every((p) => p.to.name !== 'Toko B'));
  });

  test('chat: tanggal dan alat dipahami, sisanya ditanya balik', async () => {
    const b = await loginAs(app, 'B');
    const today = hariIni();
    const send = async (message) => (await b.post('/api/chat').send({ message })).body;

    const rusak = await send('kulkas rusak sampai besok');
    assert.equal(rusak.draft.status_tag, 'EQUIPMENT_ISSUE');
    assert.equal(rusak.draft.valid_until, tambahHari(today, 1));
    const besok = await send('besok libur');
    assert.equal(besok.draft.valid_from, tambahHari(today, 1));
    assert.ok((await send('toko tutup')).question);
    assert.ok((await send('halo')).question);
    await b.post('/api/chat').send({ message: '' }).expect(400);
  });

  test('ringkasan dan log hanya untuk pabrik', async () => {
    const pabrik = await loginAs(app, 'pabrik');
    const a = await loginAs(app, 'A');
    await pabrik.post('/api/admin/recompute').expect(200);
    await a.get('/api/brief/daily').expect(403);
    await a.get('/api/agent/logs').expect(403);

    const brief = (await pabrik.get('/api/brief/daily').expect(200)).body;
    assert.equal(brief.pending_proposals, 1);
    assert.match(brief.text, /1 usulan menunggu/);
    const [log] = (await pabrik.get('/api/agent/logs').expect(200)).body.logs;
    assert.equal(log.used_fallback, false);
    assert.match(log.reasoning, /20 botol.*Rp215\.000/);
    assert.equal(log.decision, null);
  });
});
