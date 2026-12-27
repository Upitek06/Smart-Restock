import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { idParam, parse } from '../middleware/error.js';
import { scanBody } from '../services/scan.js';
import { cancel, decide, listTransfers, receive, ship } from '../services/transfers.js';

const note = z.string().max(300).optional();
const decisionBody = z.discriminatedUnion('decision', [
  z.object({ decision: z.literal('APPROVED'), note }),
  z.object({ decision: z.literal('REJECTED'), note }),
  z.object({ decision: z.literal('MODIFIED'), adjusted_qty: z.number().int().min(1), note }),
]);

/** Setelah transfer berubah: perbarui status toko dan beri tahu layar pabrik. */
async function changed(req, storeIds, trigger) {
  req.app.locals.hub.broadcast('PROPOSALS_CHANGED', {});
  await req.app.locals.stockChanged(storeIds, trigger);
}

export const proposalsRouter = Router();

proposalsRouter.get('/', requireAuth('PABRIK'), async (req, res) => {
  res.json({ proposals: await listTransfers({ statuses: ['PROPOSED'] }) });
});

proposalsRouter.post('/:id/decision', requireAuth('PABRIK'), async (req, res) => {
  const body = parse(decisionBody, req.body);
  const { from, ...result } = await decide(idParam(req.params.id), body, req.user.id);
  await changed(req, [from], body.decision);
  res.json(result);
});

export const redistributionsRouter = Router();

redistributionsRouter.get('/', requireAuth(), async (req, res) => {
  const storeId = req.user.store_id;
  // Toko hanya melihat transfer yang sudah disetujui; usulan urusan pabrik.
  const statuses = storeId ? ['APPROVED', 'SHIPPED', 'RECEIVED'] : null;
  res.json({ redistributions: await listTransfers({ statuses, storeId }) });
});

redistributionsRouter.post('/:id/ship', requireAuth('TOKO'), async (req, res) => {
  const result = await ship(idParam(req.params.id), { storeId: req.user.store_id, userId: req.user.id });
  await changed(req, [req.user.store_id], 'TRANSFER_KIRIM');
  res.json(result);
});

redistributionsRouter.post('/:id/receive', requireAuth('TOKO'), async (req, res) => {
  const scan = parse(scanBody(), req.body);
  const result = await receive(idParam(req.params.id), scan, { storeId: req.user.store_id, userId: req.user.id });
  await changed(req, [req.user.store_id], 'TRANSFER_TERIMA');
  res.json(result);
});

redistributionsRouter.post('/:id/cancel', requireAuth('PABRIK'), async (req, res) => {
  const { from, ...result } = await cancel(idParam(req.params.id), req.user.id);
  await changed(req, [from], 'TRANSFER_BATAL');
  res.json(result);
});
