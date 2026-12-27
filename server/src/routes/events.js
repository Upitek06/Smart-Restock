import { Router } from 'express';
import { z } from 'zod';
import { lockStores, tx } from '../db/tx.js';
import { requireAuth } from '../middleware/auth.js';
import { parse } from '../middleware/error.js';
import { hariIni } from '../services/dates.js';
import { applyEvent, freeStock } from '../services/stock.js';

const event_id = z.uuid();
const batch_id = z.number().int().positive();
const qty = z.number().int().min(1).max(10_000);
const eventBody = z.discriminatedUnion('type', [
  z.object({ type: z.literal('TERJUAL'), event_id, qty }),
  z.object({ type: z.literal('RUSAK'), event_id, batch_id, qty }),
  z.object({ type: z.literal('RETUR'), event_id, batch_id, qty }),
  z.object({ type: z.literal('REKONSILIASI'), event_id, batch_id, actual_qty: z.number().int().min(0).max(100_000) }),
]);

export const eventsRouter = Router();

eventsRouter.post('/', requireAuth('TOKO'), async (req, res) => {
  const body = parse(eventBody, req.body);
  const storeId = req.user.store_id; // selalu dari sesi, bukan dari kiriman
  const today = hariIni();
  const result = await tx(async (db) => {
    await lockStores(db, storeId);
    const applied = await applyEvent(db, { ...body, storeId, userId: req.user.id }, today);
    return { ...applied, free_stock: await freeStock(db, storeId, today) };
  });
  if (!result.duplicate) await req.app.locals.stockChanged([storeId], body.type);
  res.status(result.duplicate ? 200 : 201).json(result);
});
