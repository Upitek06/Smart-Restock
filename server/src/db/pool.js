import pg from 'pg';

// DATE dibiarkan teks 'YYYY-MM-DD' supaya tidak bergeser sehari karena zona waktu.
pg.types.setTypeParser(1082, (v) => v);
// NUMERIC jadi angka biasa (bawaan pg: teks).
pg.types.setTypeParser(1700, Number);

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL belum diisi. Salin .env.example jadi .env dulu.');
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  options: '-c TimeZone=Asia/Jakarta',
});

// Database restart atau jaringan putus: tanpa ini proses Node langsung mati.
// Pool membuang koneksi yang rusak dan membuat yang baru saat diperlukan.
pool.on('error', (e) => console.error('Koneksi database putus:', e.message));
