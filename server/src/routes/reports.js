// Ringkasan harian dan jejak keputusan untuk pabrik.
import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { hariIni } from '../services/dates.js';
import { fillReason } from '../services/text.js';

const KALIMAT = [
  ['MERAH_KRITIS', 'kritis'],
  ['MERAH_OVERSTOCK_NEAR_EXP', 'menumpuk hampir basi'],
  ['KUNING_MENIPIS', 'menipis'],
  ['ABU_PERLU_VERIFIKASI', 'perlu dicek'],
  ['ABU_TUTUP_TERJADWAL', 'tutup terjadwal'],
];

export const briefRouter = Router();

briefRouter.get('/daily', requireAuth('PABRIK'), async (req, res) => {
  const { rows } = await pool.query('SELECT status_pin, count(*)::int AS n FROM stores GROUP BY 1');
  const { rows: [{ n: pending }] } = await pool.query(
    `SELECT count(*)::int AS n FROM redistributions WHERE status = 'PROPOSED'`,
  );
  const counts = Object.fromEntries(rows.map((r) => [r.status_pin, r.n]));
  const parts = KALIMAT.filter(([k]) => counts[k]).map(([k, label]) => `${counts[k]} toko ${label}`);
  if (pending) parts.push(`${pending} usulan menunggu`);
  res.json({
    date: hariIni(),
    counts,
    pending_proposals: pending,
    text: parts.length ? `${parts.join(', ')}.` : 'Semua toko aman.',
  });
});

export const agentRouter = Router();

agentRouter.get('/logs', requireAuth('PABRIK'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT l.id, l.trigger_event, l.reasoning, l.used_fallback, l.decision, l.created_at,
            r.qty, r.saved_value, r.road_km
     FROM agent_actions_log l LEFT JOIN redistributions r ON r.id = l.redistribution_id
     ORDER BY l.id DESC LIMIT 100`,
  );
  res.json({
    logs: rows.map(({ qty, saved_value, road_km, reasoning, ...log }) => ({
      ...log,
      reasoning: qty === null ? reasoning : fillReason(reasoning, { qty, saved_value, road_km }),
    })),
  });
});
