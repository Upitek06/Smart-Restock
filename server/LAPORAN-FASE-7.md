# Laporan Fase 7: batch, kiriman pabrik, QR publik

## Yang jadi

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/batches`, `POST /api/batches` | Daftar dan buat batch beserta token QR |
| `POST /api/shipments` | Pabrik mengirim ke toko, tidak bisa melebihi total batch |
| `GET /api/qr/:token` | Halaman pembeli, tanpa login, tanpa jumlah stok |

Isi QR yang dicetak: `https://domain-kalian/qr/<qr_token>`. Halaman `/qr/:token` dibuat di frontend.
