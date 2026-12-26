# Laporan Fase 1: database dan data contoh

## Cara jalanin (Ubuntu)

Jalankan dari folder utama repo, satu per satu.

1. Kode sudah ada di branch `backend`:

       git checkout backend

2. Cek versi Node. Harus 22 atau lebih baru (`node -v`). Kalau belum, pasang lewat nvm.

3. Pasang PostgreSQL dan buat database:

       sudo apt install postgresql
       sudo -u postgres psql -c "CREATE USER jalurstok WITH PASSWORD 'jalurstok';"
       sudo -u postgres createdb -O jalurstok jalurstok

4. Siapkan dan jalankan:

       cd server
       cp .env.example .env
       npm install
       npm run db:setup
       npm test

## Tanda berhasil

- `npm run db:setup` menampilkan tabel 10 toko beserta statusnya.
- `npm test` berakhir dengan `pass 14` dan `fail 0`.

Kedua perintah itu **menghapus lalu mengisi ulang** data di database pada `DATABASE_URL`.

## Akun contoh

`pabrik@demo.id` dan `toko.a@demo.id` sampai `toko.j@demo.id`. Password ikut `SEED_PASSWORD` di `.env`.

## Yang sudah jadi

| File | Isi |
| --- | --- |
| `src/db/schema.sql` | 10 tabel dan aturan yang dijaga database |
| `src/db/pool.js` | Sambungan database, zona Asia/Jakarta |
| `src/db/seed.js` | 10 toko, 2 batch aktif, riwayat jual 14 hari, 1 kiriman belum diterima |
| `src/db/setup.js` | Bikin ulang tabel lalu isi data contoh |
| `src/services/rules.js` | Laju jual, DoS, 6 status, jarak |
| `src/services/dates.js` | Tanggal zona Jakarta |
| `test/fase1.test.js` | 14 tes |

`rules.js` dimajukan dari Fase 4, karena data contoh butuh status yang benar.

## Yang perlu diketahui

- Tanggal data contoh dihitung dari hari seed dijalankan. **Sebelum demo, jalankan `npm run db:setup` lagi.**
- `qr_token` berubah setiap seed, jadi cetak QR sesudah seed terakhir.
- Status toko tersimpan saat seed. Hitung ulang otomatis baru ada di Fase 4.

## Belum ada

Server, login, dan API. Itu mulai Fase 2.
