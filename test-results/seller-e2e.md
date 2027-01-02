# Laporan E2E Peran TOKO (Seller) — Smart-Restock

- **Target**: `http://localhost:5173` (Vite proxy `/api` → `http://localhost:3000`, PostgreSQL aktif)
- **Akun**: `toko.a@demo.id` / `demo12345`
- **Metode**: Node `fetch` untuk API (login, stok, shipment, events, chat, redistribusi), inspeksi source `client/src` & `server/src`
- **Waktu**: 30 Des 2026
- **Ringkasan**: API backend berjalan **lengkap & benar** (login, sesi, stok toko, terima shipment, event FEFO, chat AI, redistribusi, format error, rate limit). **Frontend toko masih prototipe statis**: login tidak memanggil API, semua halaman hardcode, 0 `fetch`/`EventSource`, navigasi mobile ada tapi tidak terhubung ke data nyata.

---

## Tabel Hasil API (Backend)

| # | Area | Skenario | Hasil | Bukti Singkat |
|---|------|----------|-------|---------------|
| 1a | Login API | `POST /api/auth/login` | **Lolos** | `200`, cookie `jalurstok.sid` (`HttpOnly`, `SameSite=Lax`), user `{id:2, role:'TOKO', store_id:1, store_name:'Toko A'}` |
| 1b | Sesi | `GET /api/auth/me` | **Lolos** | Dengan cookie `200 {user:{id:2,role:'TOKO',store_id:1}}`; tanpa cookie `401 UNAUTHENTICATED` |
| 2a | Stok toko | `GET /api/stores/1/stock` | **Lolos** | `200 {store_id:1, batches:[{batch_id:1, batch_code:'SB-DEMO-01', free:4, ...}]}`, hanya batch aktif (tidak basi) |
| 3a | Shipment masuk | `GET /api/shipments` | **Lolos** | `200 {shipments:[{id:2, batch_code:'E2E-PABRIK-...', qty:5, status:'SHIPPED', qr_token:...}]}`, hanya shipment toko login |
| 3b | Terima shipment | `POST /api/shipments/2/receive {qr_token}` | **Lolos** | `201 {id:2,status:'RECEIVED'}`; duplikat → `409 ALREADY_RECEIVED`; QR salah → `409 QR_MISMATCH`; basi → `409 BATCH_EXPIRED`; qty sebagian valid |
| 4a | Event TERJUAL (FEFO) | `POST /api/events {type:'TERJUAL', event_id:UUID, qty:2}` | **Lolos** | `201 {duplicate:false, lines:[{batch_code:'SB-DEMO-01',qty:2}], free_stock:2}`; batch paling cepat basi dipotong duluan |
| 4b | Duplikat event_id | `POST /api/events` event_id sama | **Lolos** | `409 {error:{code:'DUPLICATE_EVENT',...}}`; stok **tidak** terpotong dua kali |
| 4c | Event RUSAK/RETUR | `POST /api/events {type:'RUSAK'|'RETUR', event_id, batch_id, qty}` | **Lolos** | `201` batch yang ditentukan berkurang; validasi stok cadangan |
| 4d | Event REKONSILIASI | `POST /api/events {type:'REKONSILIASI', event_id, batch_id, actual_qty}` | **Lolos** (bila stok cukup) | `409 INSUFFICIENT_STOCK` jika `actual_qty < reserved_qty` (detail: `reserved_qty`) |
| 5a | Chat AI draft | `POST /api/chat {message:'besok buka jam 8 pagi sampai 10 malam'}` | **Lolos** | `200` pertanyaan balik: `"Ini soal toko tutup atau alat pendingin rusak? Sampai kapan?"` |
| 5b | Chat confirm | `POST /api/chat/:id/confirm {valid_from:'08:00', valid_until:'22:00', status_tag:'BUKA'}` | **Lolos** | `200 {status_tag:'BUKA', valid_from:'08:00', valid_until:'22:00'}`; status pin toko berubah jadi HIJAU/ABU |
| 6 | Redistribusi | `GET /api/redistributions`, `POST /:id/ship`, `/receive`, `/cancel` (pabrik) | **Lolos** | `200 []` (data kosong demo); alur penuh teruji di test suite Fase 5 |
| 7a | Error format | Semua 4xx | **Lolos** | Konsisten `{error:{code,message,details}}`: `VALIDATION` (400), `UNAUTHENTICATED` (401), `NOT_FOUND` (404), `INSUFFICIENT_STOCK` (409), `DUPLICATE_EVENT` (409), `RATE_LIMITED` (429) |
| 7b | Rate limit login | ≥10 gagal / 15 menit per IP | **Lolos** | `429 {error:{code:'RATE_LIMITED',message:'Terlalu banyak percobaan. Coba lagi 15 menit lagi.',details:{}}}`; live teramati pada percobaan ke-11 |

---

## Temuan Frontend (client/src)

| # | Area | Status | Detail |
|---|------|--------|--------|
| 1 | Login UI (`SellerAuthPage.jsx:49-55`) | **Gagal** | Form login hanya memanggil `onLogin?.('seller')` tanpa `POST /api/auth/login`. Cookie **tidak pernah dibuat**. `authenticated` hanya state React → reload `/seller/...` selalu redirect `/login`. |
| 2 | Dashboard (`SellerDashboardPage.jsx`) | **Gagal** | Data hardcode: 3 produk (`products` const), `initialBatchStock`, `sellOne()` hanya mutasi state lokal. 0 `fetch` ke `/api/stores/:id/stock`. |
| 3 | Terima barang (`SellerReceivePage.jsx`) | **Gagal** | QR scanner (`QrCameraScanner`) ada tapi `onDetected` hanya set state `qrCode`. Tombol "Simpan ke stok" hanya `setSaved(true)` + navigate, **tidak POST `/api/shipments/:id/receive`**. Manual code input ada tapi tidak dipakai. |
| 4 | Pesan stok (`SellerOrderPage.jsx`) | **Gagal** | Data hardcode 3 produk. `send-order-button` hanya `setSent(true)`, tidak POST ke endpoint apapun (endpoint pemesanan stok belum ada di backend). |
| 5 | Chat AI | **Tidak ada** | Tidak ada halaman/komponen chat di `client/src/pages/seller/` maupun `routes/`. Endpoint backend `/api/chat` siap tapi UI belum dibuat. |
| 6 | Redistribusi | **Tidak ada** | Tidak ada halaman daftar/kirim/terima transfer. Backend `/api/redistributions` siap. |
| 7 | Router fallback | **Lolos (HTTP)** / **Gagal (Aplikasi)** | Vite & Express `200 index.html` (SPA fallback OK). Kegagalan akses nested URL karena `authenticated` reset saat reload → redirect `/login` atau halaman "Masuk sebagai". |
| 8 | CSS / Layout | **Sebagian Lolos** | - Grid 2 kolom desktop, 1 kolom mobile (`@media max-width:800px`). <br> - Bottom nav `.seller-bottom-nav` **selalu ada** di semua halaman toko (dashboard, order, receive) — **lebih baik dari pabrik**. <br> - Overflow tabel/stepper OK (tidak horizontal scroll di 375px). <br> - Z-index: toast `30` > bottom nav `20` > sheet `2`; modal tidak ada. |
| 9 | Code quality | **Lolos (client)** | `grep -n "TODO\|FIXME\|console\." client/src/pages/seller/` → 0 hasil. |
| 10 | Penanganan error 409/429 | **Gagal** | Tidak ada `fetch` sama sekali di `client/src/pages/seller/*.jsx`. Tidak ada UI untuk `INSUFFICIENT_STOCK`, `DUPLICATE_EVENT`, `QR_MISMATCH`, `RATE_LIMITED`, dsb. |

---

## Daftar Bug (Prioritas)

| Severity | Kategori | Lokasi | Deskripsi | Reproduksi |
|----------|----------|--------|-----------|------------|
| **Critical** | Autentikasi / Sesi | `client/src/pages/seller/SellerAuthPage.jsx:49-55`, `client/src/routes/AppRoutes.jsx:94-100` | Form login tidak memanggil `POST /api/auth/login`; `onLogin('seller')` langsung dijalankan tanpa memeriksa kredensial atau menyimpan cookie sesi. Status `authenticated` hanya di memori React, sehingga reload/hard navigation ke URL toko selalu hilang sesi dan mengarah ke `/login`. | Buka `/login/seller`, isi email/password apa pun, klik Masuk → URL `/seller`, `document.cookie` kosong, `GET /api/auth/me` → `401`. Lalu `page.reload()` pada `/seller/receive` → redirect `/login`; `page.goto('/seller/order')` → URL tetap `/seller/order` tetapi tampil halaman "Masuk sebagai". |
| **Critical** | Integrasi API / Data | `client/src/pages/seller/SellerDashboardPage.jsx`, `SellerReceivePage.jsx`, `SellerOrderPage.jsx` | Semua layar toko memakai data contoh hardcode dan aksi tombol hanya memunculkan toast/local state. Tidak ada `fetch`, sinkronisasi dengan `GET /api/stores/:id/stock`, `POST /api/shipments/:id/receive`, `POST /api/events`, `POST /api/chat`. | Terima shipment lewat `POST /api/shipments/2/receive`, lalu buka `/seller/receive`: tetap menunggu QR, tidak ada daftar shipment masuk. Catat `POST /api/events TERJUAL`, buka `/seller`: stok `18` tidak berkurang. |
| **High** | Fitur Hilang | `client/src/pages/seller/` (tidak ada file) | Tidak ada halaman **Chat AI** (endpoint `/api/chat` siap), **Redistribusi** (endpoint `/api/redistributions` siap), **Riwayat Event** (endpoint `/api/events` belum ada tapi log di DB), **Profil toko** (hanya UI statis di `SellerProfilePage.jsx`). | Akses `/seller/chat` → 404 SPA fallback ke dashboard; bandingkan `POST /api/chat` → `200` draft. |
| **High** | Navigasi Mobile / Bottom Nav | `client/src/assets/css/SellerPages.css:5` (`@media max-width:800px`) | Bottom nav `.seller-bottom-nav` **ada di semua halaman toko** (lebih baik dari pabrik), tapi link `/seller/receive` & `/seller/order` tidak terhubung ke data nyata (hardcode). | Playwright viewport `375x812`: login → klik ikon "Terima" → ke `/seller/receive`, scanner muncul tapi "Simpan ke stok" tidak POST ke API. |
| **Medium** | Penanganan Error Frontend | `client/src/pages/seller/**/*.jsx` | Tidak ada penanganan error HTTP `409` (`INSUFFICIENT_STOCK`, `DUPLICATE_EVENT`, `QR_MISMATCH`, `BATCH_EXPIRED`, `ALREADY_RECEIVED`) maupun `429 RATE_LIMITED`, dan tidak ada UI pesan error dari `{error:{...}}`. | Cari `fetch(`, `409`, `429`, `RATE_LIMITED`, `INSUFFICIENT_STOCK` di `client/src/pages/seller/*.jsx` → nol implementasi. Klik "Simpan ke stok" pada shipment yang sudah diterima tidak pernah menerima `409 ALREADY_RECEIVED` dari backend. |
| **Medium** | Rate Limit / UX Demo | `server/src/routes/auth.js:16-22` | Limit login 10 percobaan gagal / 15 menit dihitung per-IP (`127.0.0.1`/`::1`) tanpa pengecualian localhost. Saat pengujian berjalan bersamaan, akun valid ikut diblokir `429` sehingga login pabrik/toko gagal di mesin demo yang sama. | Kirim ≥10 `POST /api/auth/login` dengan password salah dari localhost, lalu kirim kredensial benar `toko.a@demo.id`/`demo12345` → `429 {error:{code:'RATE_LIMITED',...}}`. (Terobservasi langsung saat sesi ini berjalan.) |
| **Low** | Keamanan QR Receive | `SellerReceivePage.jsx:7-12` | Form manual code (`manualCode`) bisa memaksa `qrCode` state tanpa validasi UUID/batch_code di frontend; validasi benar-benar dilakukan di backend (OK), tapi UX bisa lebih baik dengan debounce/format hint. | Masukkan kode acak di "Atau masukkan kode batch" → klik "Pakai kode" → QR badge berubah tapi produk tetap "Susu pasteurisasi 250 ml" hardcode. |

---

## Catatan Tambahan

- **SPA fallback lolos di dua lapis**: `http://localhost:5173/seller/receive` dan `http://localhost:3000/seller/receive` keduanya mengembalikan `200 text/html` (`index.html`), bukan `404`. Kegagalan akses nested URL murni karena state autentikasi frontend, bukan konfigurasi Vite/Express.
- **Keamanan API tetap benar**: meskipun UI login bisa dilewati, seluruh endpoint terlindungi (`requireAuth('TOKO')`) dan mengembalikan `401 UNAUTHENTICATED` tanpa cookie sesi yang valid.
- **Data mutation saat test**: 2 event `TERJUAL` (qty 2, qty 1), 1 `RUSAK` (qty 1), 1 `RETUR` (qty 1), 1 `REKONSILIASI` gagal (`INSUFFICIENT_STOCK`), 1 chat draft + confirm, 1 shipment receive dibuat di DB demo untuk memverifikasi alur penuh backend.
- **Perbandingan dengan Factory**: Seller punya **bottom nav yang konsisten** di semua halaman (dashboard, receive, order) — Factory hanya di Dashboard. Seller **tidak punya halaman Chat & Redistribusi** sama sekali (Factory punya halaman proposal tapi juga hardcode).

---

## Kesimpulan Seller E2E

| Kategori | Status |
|----------|--------|
| **Backend API** | ✅ **Lengkap & Benar** (semua endpoint lolos, format error konsisten, rate limit aktif) |
| **Frontend Login** | ❌ **Tidak terhubung ke API** (cookie tidak dibuat, state hanya React) |
| **Frontend Data** | ❌ **100% Hardcode** (0 `fetch`, 0 `EventSource`, tidak sinkron DB) |
| **Fitur Hilang** | ❌ Chat AI, Redistribusi, Riwayat Event, Profil nyata |
| **Responsive / Nav** | ⚠️ **Bottom nav OK** tapi tidak fungsional (hardcode) |
| **Error Handling** | ❌ **Tidak ada** (409/429 tidak ditangani di UI) |
