import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { pool } from './db/pool.js';
import { errorHandler, notFound } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { eventsRouter } from './routes/events.js';
import { miscRouter } from './routes/misc.js';
import { monitoringRouter } from './routes/monitoring.js';
import { shipmentsRouter } from './routes/shipments.js';
import { storesRouter } from './routes/stores.js';
import { proposalsRouter, redistributionsRouter } from './routes/transfers.js';
import { createAgent } from './services/agent.js';
import { createAi } from './ai/index.js';
import { chatRouter } from './routes/chat.js';
import { batchesRouter } from './routes/batches.js';
import { qrRouter } from './routes/qr.js';
import { agentRouter, briefRouter } from './routes/reports.js';
import { traceabilityRouter } from './routes/traceability.js';
import { feedbackRouter } from './routes/feedback.js';
import { createHub } from './services/sse.js';
import { recalcStores } from './services/status.js';
import { accountRouter } from './routes/account.js';
import { buyerRouter } from './routes/buyer.js';
import { restockRouter } from './routes/restock.js';
import { productsRouter } from './routes/products.js';

const DEFAULT_CLIENT_DIR = resolve(import.meta.dirname, '../../client/dist');
const PgStore = connectPgSimple(session);

function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  const weak = !secret || secret.length < 32 || secret.startsWith('ganti-');
  if (weak && process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET wajib diisi teks acak minimal 32 karakter di production.');
  }
  if (!secret) throw new Error('SESSION_SECRET belum diisi. Lihat .env.example.');
  return secret;
}

export function createApp({ clientDir = DEFAULT_CLIENT_DIR, ai = createAi() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  // Di hosting, HTTPS diurus proxy di depan server.
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
    });
    next();
  });
  app.use(express.json({ limit: '20kb' }));

  const hub = createHub();
  app.locals.hub = hub;

  async function recalc(storeIds) {
    const pins = await recalcStores(storeIds);
    pins.forEach((pin) => hub.broadcast('MAP_PIN_UPDATED', pin));
    return pins.length;
  }
  app.locals.ai = ai;
  const agent = createAgent({ pick: ai.pick, onChange: () => hub.broadcast('PROPOSALS_CHANGED', {}) });
  app.locals.agent = agent;
  // Hitung ulang manual dan harian menunggu usulan selesai dibuat.
  app.locals.recalcAll = async (trigger = 'HARIAN') => {
    const updated = await recalc(null);
    await agent.schedule(trigger);
    return updated;
  };
  // Dipanggil setelah stok berubah dan transaksinya sudah tersimpan.
  // Gagal hitung ulang tidak boleh membuat penjualan terlihat gagal.
  app.locals.stockChanged = async (storeIds, trigger) => {
    try {
      await recalc(storeIds);
      hub.broadcast('TRACEABILITY_UPDATED', {});
      agent.schedule(trigger); // tidak ditunggu: toko tidak perlu menunggu AI
    } catch (e) {
      console.error('Gagal menghitung ulang status:', e);
    }
  };

  app.use('/api', miscRouter);
  app.use('/api/qr', qrRouter()); // publik, tanpa sesi

  const sessionStore = new PgStore({ pool, createTableIfMissing: true });
  app.locals.close = () => {
    hub.close();
    sessionStore.close();
  };
  app.use(
    '/api',
    session({
      name: 'jalurstok.sid',
      store: sessionStore,
      secret: sessionSecret(),
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 12 * 60 * 60 * 1000,
      },
    }),
  );
  app.use('/api/auth', authRouter());
  app.use('/api/account', accountRouter);
  app.use('/api/buyer', buyerRouter);
  app.use('/api/restock-orders', restockRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/shipments', shipmentsRouter);
  app.use('/api/stores', storesRouter);
  app.use('/api/proposals', proposalsRouter);
  app.use('/api/redistributions', redistributionsRouter);
  app.use('/api/chat', chatRouter());
  app.use('/api/brief', briefRouter);
  app.use('/api/agent', agentRouter);
  app.use('/api/traceability', traceabilityRouter);
  app.use('/api/feedback', feedbackRouter);
  app.use('/api/batches', batchesRouter);
  app.use('/api/products', productsRouter);
  app.use('/api', monitoringRouter);
  app.use('/api', (req, res, next) => next(notFound('Endpoint tidak ada')));

  // Frontend hasil `vite build` disajikan dari server yang sama (satu domain).
  const indexHtml = join(clientDir, 'index.html');
  if (existsSync(indexHtml)) {
    app.use(express.static(clientDir));
    app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(indexHtml) : next()));
  }

  app.use((req, res, next) => next(notFound()));
  app.use(errorHandler);
  return app;
}
