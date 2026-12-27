// Pengganti AI berbasis aturan, supaya backend bisa jalan dan dites tanpa LLM.
// AI engineer mengganti file ini dengan penyedia asli (dua fungsi yang sama).
import { selisihHari, tambahHari } from '../services/dates.js';

export async function pickCandidate({ candidates, store_notes }) {
  const best = candidates.reduce((a, b) => (b.hemat > a.hemat ? b : a));
  return {
    candidate_id: best.candidate_id,
    reason: 'Toko tujuan stoknya menipis dan sanggup menjual {qty} botol ({km} km), hemat {hemat}.',
    needs_human_check: store_notes.some((n) => n.store_id === best.to_store_id && n.status_tag === 'OTHER'),
  };
}

const ANGKA = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7 };
const BULAN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september',
  'oktober', 'november', 'desember'];

const jumlah = (text) => (text === undefined ? null : ANGKA[text] ?? Number(text));

/** "sampai tanggal 3" = tanggal 3 terdekat ke depan. */
function tanggalTerdekat(today, day, month) {
  for (let i = 0; i <= 366; i++) {
    const d = tambahHari(today, i);
    const [, m, dd] = d.split('-').map(Number);
    if (dd === day && (month === undefined || m === month)) return d;
  }
  return null;
}

function rentang(text, today) {
  const mulai = /\b(mulai )?lusa\b/.test(text) && !/sampai lusa/.test(text) ? tambahHari(today, 2)
    : /\b(mulai )?besok\b/.test(text) && !/sampai besok/.test(text) ? tambahHari(today, 1)
    : today;

  const tgl = text.match(new RegExp(`(?:sampai|sampe|hingga|s/d) (?:tanggal |tgl )?(\\d{1,2})(?: (${BULAN.join('|')}))?`));
  if (tgl) {
    const sampai = tanggalTerdekat(today, Number(tgl[1]), tgl[2] ? BULAN.indexOf(tgl[2]) + 1 : undefined);
    return sampai && selisihHari(mulai, sampai) >= 0 ? { mulai, sampai } : null;
  }
  const angka = `(\\d{1,2}|${Object.keys(ANGKA).join('|')})`;
  const hari = text.match(new RegExp(`${angka} hari`));
  if (hari && jumlah(hari[1]) > 0) return { mulai, sampai: tambahHari(mulai, jumlah(hari[1]) - 1) };
  const minggu = text.match(new RegExp(`${angka} minggu`));
  if (minggu && jumlah(minggu[1]) > 0) return { mulai, sampai: tambahHari(mulai, jumlah(minggu[1]) * 7 - 1) };
  if (/seminggu/.test(text)) return { mulai, sampai: tambahHari(mulai, 6) };
  if (/sampai lusa/.test(text)) return { mulai, sampai: tambahHari(today, 2) };
  if (/sampai besok/.test(text)) return { mulai, sampai: tambahHari(today, 1) };
  if (/lusa|besok/.test(text)) return { mulai, sampai: mulai };
  if (/hari ini/.test(text)) return { mulai: today, sampai: today };
  return null;
}

export async function parseChat({ text, today }) {
  const t = text.toLowerCase();
  const alat = /(kulkas|freezer|chiller|pendingin|listrik|lampu)/;
  const status_tag = alat.test(t) && /(rusak|mati|bocor|padam|bermasalah)/.test(t) ? 'EQUIPMENT_ISSUE'
    : /(tutup|libur|renovasi)/.test(t) ? 'TEMPORARY_CLOSED'
    : null;
  if (!status_tag) return { question: 'Ini soal toko tutup atau alat pendingin rusak? Sampai kapan?' };

  const range = rentang(t, today);
  if (!range) return { question: 'Sampai kapan? Misalnya "3 hari" atau "sampai tanggal 30".' };
  return { status_tag, valid_from: range.mulai, valid_until: range.sampai, note: text.slice(0, 200) };
}
