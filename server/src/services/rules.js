// Rumus murni: tidak menyentuh database, jadi gampang dites.
import { selisihHari, tambahHari } from './dates.js';

const BOBOT = [1, 1, 1, 2, 2, 3, 3]; // hari ke-7 lalu sampai kemarin
const TOTAL_BOBOT = 13;

/** penjualan: Map 'YYYY-MM-DD' -> jumlah botol. Hari ini sengaja tidak dihitung. */
export function hitungLaju(penjualan, hari) {
  const total = BOBOT.reduce(
    (jumlah, bobot, i) => jumlah + bobot * (penjualan.get(tambahHari(hari, i - 7)) ?? 0),
    0,
  );
  return total / TOTAL_BOBOT;
}

/**
 * batches: [{ qty, reserved, expiredAt }]
 * Urutan pengecekan penting: yang pertama cocok dipakai.
 */
export function tentukanStatus({ hari, batches, penjualan, tutup = false, minKritis = 1.5, minWarning = 3.5 }) {
  const layak = batches
    .map((b) => ({ bebas: b.qty - b.reserved, sisaHari: selisihHari(hari, b.expiredAt) }))
    .filter((b) => b.sisaHari >= 0);
  const stok = layak.reduce((s, b) => s + b.bebas, 0);
  const laju = hitungLaju(penjualan, hari);
  const hasil = (status, dos = laju > 0 ? stok / laju : null) => ({ status, laju, dos, stok });

  if (tutup) return hasil('ABU_TUTUP_TERJADWAL', null);

  const terakhir = [...penjualan.keys()].filter((t) => t <= hari).sort().at(-1);
  if (terakhir && stok > 0 && selisihHari(terakhir, hari) >= 2) {
    let total14 = 0;
    for (let i = 0; i < 14; i++) total14 += penjualan.get(tambahHari(terakhir, -i)) ?? 0;
    if (total14 / 14 >= 5) return hasil('ABU_PERLU_VERIFIKASI', null);
  }

  const dos = laju > 0 ? stok / laju : null;
  if (stok === 0 || (dos !== null && dos < minKritis)) return hasil('MERAH_KRITIS');

  const hampirBasi = layak.filter((b) => b.sisaHari <= 2).reduce((s, b) => s + b.bebas, 0);
  if (hampirBasi > laju * 2) return hasil('MERAH_OVERSTOCK_NEAR_EXP');
  if (dos !== null && dos <= minWarning) return hasil('KUNING_MENIPIS');
  return hasil('HIJAU_AMAN');
}

/** Jarak garis lurus (Haversine) x 1,25 sebagai perkiraan jarak jalan, dalam km. */
export function jarakJalanKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * 1.25;
}

/**
 * Botol yang diperkirakan tidak laku sebelum basi, untuk satu batch yang sisa harinya 1 atau 2.
 * batches harus urut dari yang paling cepat basi (urutan FEFO).
 */
export function jumlahTerancam({ batches, batchId, laju, hari }) {
  let sampaiBatchIni = 0;
  for (const b of batches) {
    const sisaHari = selisihHari(hari, b.expiredAt);
    if (sisaHari < 0) continue;
    const bebas = b.qty - b.reserved;
    sampaiBatchIni += bebas;
    if (b.batch_id !== batchId) continue;
    if (sisaHari < 1 || sisaHari > 2) return 0;
    return Math.floor(Math.min(bebas, Math.max(0, sampaiBatchIni - Math.floor(laju * sisaHari))));
  }
  return 0;
}

/** Botol yang masih sanggup dijual toko tujuan sebelum batch itu basi. */
export function dayaSerap({ laju, stok, diJalan = 0, sisaHari, hariTiba = 0 }) {
  const diRakSaatTiba = Math.max(0, stok + diJalan - laju * hariTiba);
  return Math.floor(Math.max(0, Math.floor(laju * (sisaHari - hariTiba)) - diRakSaatTiba));
}
