# Laporan Fase 3: login, terima, jual

Jalankan `npm install`, tambahkan `SESSION_SECRET` ke `.env` (lihat `.env.example`), lalu `npm test`.

## Yang jadi

| Endpoint | Fungsi |
| --- | --- |
| `POST /api/auth/login`, `/logout`, `GET /api/auth/me` | Masuk, keluar, cek sesi |
| `POST /api/events` | Jual (FEFO), rusak, retur, koreksi stok |
| `GET /api/shipments`, `POST /api/shipments/:id/receive` | Lihat dan terima kiriman |
| `GET /api/stores/:id/stock` | Stok per batch |

## Yang sudah dites

20 penjualan bersamaan tidak membuat stok minus, kiriman ulang tidak memotong dua kali, stok cadangan tidak bisa dijual, dan toko tidak bisa mengakses data toko lain.

## Tambahan di luar rancangan

Terima kiriman boleh memakai `batch_code` (ketik manual) dan `qty` lebih kecil dari yang dikirim, karena layar terima di frontend punya dua isian itu.
