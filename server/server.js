import 'dotenv/config';
import cron from 'node-cron';
import { createApp } from './src/app.js';
import { pool } from './src/db/pool.js';

const app = createApp();

// Export for Vercel serverless functions
export default app;

// Only start the server locally (not on Vercel)
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  const server = app.listen(port, () => console.log(`JalurStok jalan di http://localhost:${port}`));

  const recalc = () => app.locals.recalcAll().catch((e) => console.error('Hitung ulang gagal:', e.message));
  recalc(); // server bisa saja mati saat jadwal tengah malam terlewat
  const daily = cron.schedule('5 0 * * *', recalc, { timezone: 'Asia/Jakarta' });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      daily.stop();
      app.locals.close();
      // Tunggu agent selesai menulis sebelum koneksi database ditutup.
      server.close(async () => {
        await app.locals.agent.idle();
        await pool.end();
      });
      server.closeAllConnections();
    });
  }
}