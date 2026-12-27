import { Router } from 'express';
import { pool } from '../db/pool.js';

export const miscRouter = Router();

miscRouter.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: true });
  } catch {
    res.status(503).json({ ok: false, db: false });
  }
});
