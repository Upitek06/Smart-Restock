# Laporan Fase 2: kerangka server

## Jalanin

    cd server
    npm install
    npm run dev

Buka `http://localhost:3000/api/health`. Tanda berhasil: `{"ok":true,"db":true}`.

## Yang jadi

- Server Express dengan satu bentuk error untuk semua endpoint.
- `GET /api/health`.
- Kalau `client/dist` ada, frontend disajikan dari server yang sama. Bangun dulu: `npm --prefix client install && npm --prefix client run build`.

## Belum

Server belum online. Itu butuh akun hosting punyamu; langkahnya ada di `README.md` pada fase terakhir.
