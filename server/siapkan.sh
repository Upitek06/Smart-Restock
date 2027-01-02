#!/usr/bin/env bash
# Sekali jalan: siapkan database, pasang dependensi, isi data contoh, jalankan semua tes.
# Untuk laptop sendiri (Ubuntu). Data di database "jalurstok" akan DIHAPUS dan diisi ulang.
set -euo pipefail
cd "$(dirname "$0")"

gagal() { echo "GAGAL: $1" >&2; exit 1; }
command -v node >/dev/null || gagal "Node belum terpasang (butuh versi 22 ke atas)."
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || gagal "Node harus 22 ke atas. Sekarang: $(node -v)"
command -v psql >/dev/null || gagal "PostgreSQL belum terpasang. Jalankan: sudo apt install postgresql"

pg() { sudo -u postgres psql -tAc "$1"; }
if [ "$(pg "SELECT 1 FROM pg_roles WHERE rolname='jalurstok'")" != "1" ]; then
  pg "CREATE USER jalurstok WITH PASSWORD 'jalurstok'"
fi
if [ "$(pg "SELECT 1 FROM pg_database WHERE datname='jalurstok'")" != "1" ]; then
  pg "CREATE DATABASE jalurstok OWNER jalurstok"
fi

if [ ! -f ../.env ]; then
  rahasia=$(node -p 'require("crypto").randomBytes(32).toString("hex")')
  sed "s/^SESSION_SECRET=.*/SESSION_SECRET=$rahasia/" .env.example > ../.env
  echo "File .env dibuat di root repo."
fi

npm install --no-audit --no-fund
npm run db:setup
npm test
# Tes meninggalkan data bekas, jadi diisi ulang supaya siap dipakai demo.
npm run db:setup

echo
echo "BERES. Jalankan server dengan: npm run dev"
