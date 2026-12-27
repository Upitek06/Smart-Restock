import request from 'supertest';
import { pool } from '../src/db/pool.js';

export const rows = async (sql, params) => (await pool.query(sql, params)).rows;
export const one = async (sql, params) => (await rows(sql, params))[0];

/** Agent supertest yang sudah login (cookie disimpan). */
export async function loginAs(app, who) {
  const agent = request.agent(app);
  const email = who === 'pabrik' ? 'pabrik@demo.id' : `toko.${who.toLowerCase()}@demo.id`;
  await agent.post('/api/auth/login').send({ email, password: process.env.SEED_PASSWORD }).expect(200);
  return agent;
}

export const storeId = async (kode) => (await one('SELECT id FROM stores WHERE name = $1', [`Toko ${kode}`])).id;
export const batch = (kode) => one('SELECT * FROM batches WHERE batch_code = $1', [kode]);
export const stockOf = async (kode) =>
  (await one(
    `SELECT coalesce(sum(qty_remaining), 0)::int AS qty FROM store_inventory_batches i
     JOIN stores s ON s.id = i.store_id WHERE s.name = $1`,
    [`Toko ${kode}`],
  )).qty;

/** Tunggu pekerjaan di belakang layar selesai sebelum menutup. */
export async function closeApp(app) {
  await app.locals.agent?.idle();
  app.locals.close();
}
