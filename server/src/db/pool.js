import pg from 'pg';

// DATE dibiarkan teks 'YYYY-MM-DD' supaya tidak bergeser sehari karena zona waktu.
pg.types.setTypeParser(1082, (v) => v);
// NUMERIC jadi angka biasa (bawaan pg: teks).
pg.types.setTypeParser(1700, Number);

let poolInstance = null;

export function getPool() {
  if (!poolInstance) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('DATABASE_URL belum diisi. Pastikan .env sudah benar.');
    }
    poolInstance = new pg.Pool({
      connectionString: databaseUrl,
      options: '-c TimeZone=Asia/Jakarta',
    });
    // Database restart atau jaringan putus: tanpa ini proses Node langsung mati.
    // Pool membuang koneksi yang rusak dan membuat yang baru saat diperlukan.
    poolInstance.on('error', (e) => console.error('Koneksi database putus:', e.message));
  }
  return poolInstance;
}

// For backwards compatibility - lazy proxy
export const pool = new Proxy({}, {
  get(target, prop) {
    return getPool()[prop];
  }
});