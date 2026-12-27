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
import { createHub } from './services/sse.js';
import { recalcStores } from './services/status.js';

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

export function createApp({ clientDir = DEFAULT_CLIENT_DIR } = {}) {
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
  app.locals.recalcAll = () => recalc(null);
  // Dipanggil setelah stok berubah dan transaksinya sudah tersimpan.
  // Gagal hitung ulang tidak boleh membuat penjualan terlihat gagal.
  app.locals.stockChanged = async (storeIds) => {
    try {
      await recalc(storeIds);
    } catch (e) {
      console.error('Gagal menghitung ulang status:', e);
    }
  };

  app.use('/api', miscRouter);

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
  app.use('/api/events', eventsRouter);
  app.use('/api/shipments', shipmentsRouter);
  app.use('/api/stores', storesRouter);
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
