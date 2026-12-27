# Laporan Fase 8: tes menyeluruh dan review

## Hasil

`npm test`: 61 tes, semuanya lolos, di PostgreSQL 16 sungguhan.

- `test/alur-demo.test.js`: cerita demo utuh lewat HTTP dan SSE (usulan, setujui, kirim, terima, jual, halaman QR, log).
- Frontend di `main` (commit 622a1c0) bisa di-build dan disajikan server ini. Frontend-nya sendiri belum memanggil API.

## Bug yang ketemu saat review, sudah diperbaiki

| Masalah | Akibatnya kalau dibiarkan |
| --- | --- |
| Koneksi database putus tidak ditangani | Server mati |
| Alamat URL rusak | Dijawab 500 |
| `event_id` sama dari dua toko bersamaan | Dijawab 500 |
| Sambungan SSE menyimpan sesi saat ditutup | Error saat server dimatikan |

Review ini dilakukan sendiri oleh pembuat kode. Belum ada review dari orang lain, jadi sebaiknya teman tim (QA) ikut mencoba.

## Belum dilakukan

Server belum di-deploy, belum tersambung ke LLM asli, dan belum dites bersama frontend yang sudah memanggil API. Daftar batasan ada di `README.md`.
