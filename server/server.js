import { createApp } from './src/app.js';
import { pool } from './src/db/pool.js';

const port = Number(process.env.PORT) || 3000;
const server = createApp().listen(port, () => console.log(`JalurStok jalan di http://localhost:${port}`));

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => pool.end());
    server.closeAllConnections();
  });
}
