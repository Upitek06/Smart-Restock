# Laporan Fase 5: usulan dan transfer

## Yang jadi

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/proposals` | Usulan yang menunggu keputusan |
| `POST /api/proposals/:id/decision` | Setujui, ubah jumlah, atau tolak |
| `GET /api/redistributions` | Daftar transfer (toko: hanya miliknya yang sudah disetujui) |
| `POST /api/redistributions/:id/ship`, `/receive`, `/cancel` | Kirim, terima, batal |

Contoh demo: Toko A ke Toko B menghasilkan 20 botol, hemat Rp215.000. Alur ini jalan tanpa AI.

## Perilaku tambahan

Usulan yang angkanya sudah tidak benar (stok sudah terjual, toko tujuan tutup) dibatalkan otomatis lalu dihitung ulang, supaya manajer tidak menyetujui data lama.
