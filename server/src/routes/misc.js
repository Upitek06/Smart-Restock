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

// Vercel Cron endpoint - triggered by vercel.json crons schedule
// Verified via x-vercel-cron header (set by Vercel)
miscRouter.post('/cron/recalc', async (req, res) => {
  if (req.headers['x-vercel-cron'] !== 'true') {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const updated = await req.app.locals.recalcAll('CRON');
    res.json({ ok: true, updated });
  } catch (e) {
    console.error('Cron recalc failed:', e);
    res.status(500).json({ ok: false, error: e.message });
  }
});
