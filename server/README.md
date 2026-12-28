# Backend JalurStok (Smart Restock)

Node 22, Express 5, PostgreSQL 16.

## Jalanin

    cd server
    ./siapkan.sh    # database, dependensi, data contoh, semua tes
    npm run dev     # http://localhost:3000

`siapkan.sh` dan `npm test` **menghapus lalu mengisi ulang** database `jalurstok`. Jangan arahkan ke database yang datanya penting.

Akun contoh: `pabrik@demo.id` dan `toko.a@demo.id` sampai `toko.j@demo.id`. Password = `SEED_PASSWORD` di `.env`.

## Endpoint

Semua di bawah `/api`. Login memakai cookie sesi.

| Endpoint | Siapa | Isi / fungsi |
| --- | --- | --- |
| `POST /auth/login` | semua | `{email, password}` |
| `POST /auth/register` | publik | `{role, full_name, email, password, ...}`; mendukung `PABRIK`, `TOKO`, dan `PEMBELI` |
| `POST /auth/logout`, `GET /auth/me` | login | |
| `GET /account`, `PATCH /account/profile` | login | profil akun dan toko |
| `PATCH /account/password`, `PATCH /account/preferences` | login | ganti kata sandi dan simpan preferensi |
| `GET /health` | publik | cek server dan database |
| `GET /qr/:token` | publik | halaman pembeli, tanpa jumlah stok |
| `GET /map/stores` | pabrik | toko beserta status dan stok bebas |
| `GET /stream` | pabrik | SSE: `MAP_PIN_UPDATED`, `PROPOSALS_CHANGED` |
| `GET /batches`, `POST /batches` | pabrik | `{batch_code, produced_at, expired_at, total_qty}` |
| `GET /shipments` | login | toko hanya melihat miliknya |
| `POST /shipments` | pabrik | `{batch_id, store_id, qty}` |
| `POST /shipments/:id/receive` | toko | `{qr_token}` atau `{batch_code}`, opsional `qty` |
| `POST /events` | toko | `{type, event_id, ...}`, lihat di bawah |
| `GET /stores/:id/stock` | login | toko hanya miliknya |
| `GET /stores/:id/summary` | toko/pabrik | penjualan dan barang rusak hari ini |
| `GET /stores/nearby?lat=...&lon=...` | pembeli | toko terdekat beserta stok bebas |
| `GET /products` | login | katalog produk |
| `GET /proposals` | pabrik | usulan menunggu keputusan |
| `POST /proposals/:id/decision` | pabrik | `{decision: APPROVED / MODIFIED / REJECTED, adjusted_qty?, note?}` |
| `GET /redistributions` | login | transfer |
| `POST /redistributions/:id/ship` | toko asal | |
| `POST /redistributions/:id/receive` | toko tujuan | `{qr_token}` atau `{batch_code}` |
| `POST /redistributions/:id/cancel` | pabrik | |
| `POST /chat` | toko | `{message}` menghasilkan `draft` atau `question` |
| `POST /chat/:id/confirm` | toko | `{valid_from?, valid_until?, status_tag?}` |
| `GET /buyer/scans`, `POST /buyer/scans` | pembeli | riwayat cek QR dan simpan scan |
| `GET /buyer/messages`, `POST /buyer/messages` | pembeli | riwayat pesan bantuan |
| `GET/POST /restock-orders` | toko/pabrik | permintaan restok dan daftar permintaan |
| `PATCH /restock-orders/:id` | pabrik | `{status: APPROVED / REJECTED}` |
| `GET /brief/daily` | pabrik | ringkasan |
| `GET /agent/logs` | pabrik | jejak usulan dan keputusan |
| `POST /admin/recompute` | pabrik | hitung ulang sekarang |

`POST /events`: `event_id` adalah UUID buatan frontend. Kalau kirim ulang, pakai UUID yang sama supaya stok tidak terpotong dua kali.

- `TERJUAL`: `{qty}` (batch dipilih server, yang paling cepat basi duluan)
- `RUSAK`, `RETUR`: `{batch_id, qty}`
- `REKONSILIASI`: `{batch_id, actual_qty}`

Error selalu berbentuk `{"error": {"code", "message", "details"}}`.

| Status | Code |
| --- | --- |
| 400, 413 | `VALIDATION` |
| 401 / 403 / 404 | `UNAUTHENTICATED` / `FORBIDDEN` / `NOT_FOUND` |
| 409 | `INSUFFICIENT_STOCK`, `ALREADY_RECEIVED`, `INVALID_STATUS`, `BATCH_EXPIRED`, `QR_MISMATCH`, `DUPLICATE_BATCH_CODE`, `DUPLICATE_EVENT`, `CONFLICT` |
| 429 | `RATE_LIMITED` |

## Untuk frontend

1. Saat development, tambahkan proxy di `client/vite.config.js` supaya cookie jalan:

       server: { proxy: { '/api': 'http://localhost:3000' } },

2. Panggil pakai alamat relatif, contoh `fetch('/api/auth/me')`.
3. Untuk update otomatis di dashboard: `new EventSource('/api/stream')`.
4. Halaman publik `/qr/:token` memanggil `GET /api/qr/:token`. Isi QR: `https://domain/qr/<qr_token>`.
5. Saat produksi, `npm run build` di `client`, lalu server ini menyajikan `client/dist` sendiri.

Untuk menerapkan perubahan skema pada database yang sudah ada, jalankan `npm run db:migrate`. Perintah ini mempertahankan data yang sudah tersimpan.

## Untuk AI engineer

Buat file di `src/ai/` yang mengekspor dua fungsi seperti `mock.js`, daftarkan di `PROVIDERS` pada `src/ai/index.js`, lalu set `AI_PROVIDER` di `.env`.

| Fungsi | Masukan | Keluaran |
| --- | --- | --- |
| `pickCandidate(input, {tools, signal})` | `{candidates, store_notes}` | `{candidate_id, reason, needs_human_check}` |
| `parseChat({text, today}, {signal})` | | `{status_tag, valid_from?, valid_until, note}` atau `{question}` |

- `reason` tidak boleh berisi angka. Pakai `{qty}`, `{km}`, `{hemat}`.
- Alat baca: `getStoreStock(id)`, `getStoreSales(id)`, `getStoreNotes(id)`, maksimal 4 panggilan.
- Lebih dari 8 detik atau format salah berarti jawaban dibuang dan diganti aturan.
- API key taruh di `.env`, jangan di-commit.

## Deploy

1. Siapkan hosting yang menjalankan Node 22 dan PostgreSQL.
2. Isi `DATABASE_URL`, `SESSION_SECRET` (acak dan panjang), dan `NODE_ENV=production`. Cookie hanya terkirim lewat HTTPS.
3. Build frontend, lalu `npm install --omit=dev` dan `npm start` (`start` tidak membaca file `.env`, isi variabel di panel hosting).
4. Isi data: `npm run db:setup` menolak jalan saat `NODE_ENV=production`. Untuk demo, jalankan sekali dari laptop dengan `DATABASE_URL` hosting.

Jalankan **satu instance saja**: antrean agent dan SSE disimpan di memori proses.

## Yang belum ada

- LLM asli.
- Membatalkan catatan toko yang sudah dikonfirmasi (misalnya toko buka lebih cepat).
- Perlindungan klik dua kali pada `POST /shipments` (frontend sebaiknya mematikan tombol selagi mengirim).
- Kirim kode reset lewat email/WhatsApp, login OTP, OAuth Google/Apple, dan notifikasi push memerlukan kredensial penyedia yang belum dikonfigurasi.
- Kelola katalog produk belum memiliki halaman admin; frontend membaca produk lewat `GET /api/products`.
