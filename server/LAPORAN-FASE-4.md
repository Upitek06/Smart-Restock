# Laporan Fase 4: status toko dan peta

## Yang jadi

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/map/stores` | Posisi, status, laju jual, DoS, stok bebas |
| `GET /api/stream` | Update peta otomatis (SSE, event `MAP_PIN_UPDATED`) |
| `POST /api/admin/recompute` | Hitung ulang semua toko |

Status dihitung ulang setiap stok berubah, saat server menyala, dan tiap 00.05 WIB.

## Buat frontend

Sambungkan dengan `new EventSource('/api/stream')`. Setelah sambungan putus lalu tersambung lagi, ambil ulang `/api/map/stores`.
