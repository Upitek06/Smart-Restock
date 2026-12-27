import { createApp } from './src/app.js';
import { pool } from './src/db/pool.js';

const port = Number(process.env.PORT) || 3000;
const app = createApp();
const server = app.listen(port, () => console.log(`JalurStok jalan di http://localhost:${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => {
      app.locals.close();
      pool.end();
    });
    server.closeAllConnections();
  });
}
