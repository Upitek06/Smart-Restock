# Laporan Fase 6: pengaman AI, chat, ringkasan, jejak keputusan

## Yang jadi

| Endpoint | Fungsi |
| --- | --- |
| `POST /api/chat` | Toko menulis catatan, dibuatkan draf |
| `POST /api/chat/:id/confirm` | Draf baru berlaku setelah dikonfirmasi |
| `GET /api/brief/daily` | Ringkasan harian pabrik |
| `GET /api/agent/logs` | Jejak usulan dan keputusan |

## Pengaman AI (`src/ai/index.js`)

Jawaban AI dibuang dan diganti aturan kalau: lebih dari 8 detik, error, formatnya salah, memilih kandidat yang tidak ada, atau menulis angka sendiri. Alat baca dibatasi 4 panggilan dan hanya untuk toko kandidat.

## Penting

Belum ada LLM asli. `src/ai/mock.js` adalah aturan sederhana sebagai pengganti, jadi `used_fallback: false` di sini bukan berarti AI sungguhan sudah memilih.
