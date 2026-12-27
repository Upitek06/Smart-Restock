import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import express from 'express';
import { errorHandler, notFound } from './middleware/error.js';
import { miscRouter } from './routes/misc.js';

const DEFAULT_CLIENT_DIR = resolve(import.meta.dirname, '../../client/dist');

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

  app.use('/api', miscRouter);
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
