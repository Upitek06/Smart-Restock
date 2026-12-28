// Pengaman di sekeliling AI. Apa pun yang dilakukan penyedia AI, keluarannya diperiksa di sini.
// Penyedia = modul yang mengekspor pickCandidate(input, { tools, signal }) dan parseChat(input, { signal }).
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { hariIni, selisihHari, tambahHari } from '../services/dates.js';
import { storeStock } from '../services/stock.js';
import * as mock from './mock.js';
import * as nvidia from './nvidia.js';

const PROVIDERS = { mock, nvidia };
const MAKS_PANGGILAN = 4;

const pickOutput = z.strictObject({
  candidate_id: z.string(),
  reason: z.string().min(1).max(300),
  needs_human_check: z.boolean(),
});

const tanggal = z.iso.date();
const chatOutput = z.union([
  z.strictObject({ question: z.string().min(1).max(300) }),
  z.strictObject({
    status_tag: z.enum(['TEMPORARY_CLOSED', 'EQUIPMENT_ISSUE', 'OTHER']),
    valid_from: tanggal.optional(),
    valid_until: tanggal,
    note: z.string().max(200),
  }),
]);

/** Angka hanya boleh datang dari server: teks AI tidak boleh berisi digit sendiri. */
const reasonIsSafe = (text) => !/[\d{}]/.test(text.replace(/\{(qty|hemat|km)\}/g, ''));

async function withTimeout(ms, work) {
  const controller = new AbortController();
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error(`AI lebih dari ${ms} ms`));
    }, ms);
  });
  try {
    return await Promise.race([work(controller.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}

/** Alat baca untuk AI: hanya toko yang ada di daftar kandidat, maksimal 4 panggilan. */
function readTools(storeIds, calls) {
  const guard = (name, fn) => async (storeId) => {
    if (calls.length >= MAKS_PANGGILAN) throw new Error('Batas panggilan alat tercapai');
    calls.push({ tool: name, store_id: storeId });
    if (!storeIds.has(storeId)) throw new Error('Toko di luar daftar kandidat');
    return fn(storeId);
  };
  const rows = async (sql, params) => (await pool.query(sql, params)).rows;
  return {
    getStoreStock: guard('getStoreStock', (id) => storeStock(pool, id, hariIni())),
    getStoreSales: guard('getStoreSales', (id) =>
      rows(
        `SELECT (created_at AT TIME ZONE 'Asia/Jakarta')::date AS day, sum(qty)::int AS qty
         FROM stock_events WHERE store_id = $1 AND event_type = 'TERJUAL' AND created_at >= $2::date
         GROUP BY 1 ORDER BY 1`,
        [id, tambahHari(hariIni(), -7)],
      )),
    getStoreNotes: guard('getStoreNotes', (id) => notesFor([id])),
  };
}

async function notesFor(storeIds) {
  const { rows } = await pool.query(
    `SELECT store_id, status_tag, note, valid_from, valid_until FROM store_context_memory
     WHERE store_id = ANY($1) AND status = 'CONFIRMED' AND valid_until >= $2::date ORDER BY valid_from`,
    [storeIds, hariIni()],
  );
  return rows;
}

export function createAi({ provider = PROVIDERS[process.env.AI_PROVIDER ?? 'mock'], timeoutMs = 8000 } = {}) {
  if (!provider) throw new Error(`AI_PROVIDER "${process.env.AI_PROVIDER}" tidak dikenal`);

  /** options sudah urut dari hemat terbesar. Gagal apa pun = pakai aturan (options[0]). */
  async function pick(options) {
    const calls = [];
    try {
      // Guard defensif: opsi harus berupa array dan tidak kosong (hindari crash di options[0]).
      if (!Array.isArray(options) || options.length === 0) {
        return {
          candidate_id: '',
          reason: 'Tidak ada kandidat yang tersedia untuk dipilih.',
          needs_human_check: false,
          used_fallback: true,
          tool_calls: calls,
        };
      }

      const storeIds = new Set(options.flatMap((o) => [o.from_store_id, o.to_store_id]));
      const input = {
        candidates: options.map(({ candidate_id, from_store_id, to_store_id, qty, hemat, km }) =>
          ({ candidate_id, from_store_id, to_store_id, qty, hemat, km })),
        store_notes: await notesFor([...storeIds]),
      };
      const output = pickOutput.parse(await withTimeout(timeoutMs, (signal) =>
        provider.pickCandidate(input, { tools: readTools(storeIds, calls), signal })));
      if (!options.some((o) => o.candidate_id === output.candidate_id)) throw new Error('candidate_id tidak dikenal');
      if (!reasonIsSafe(output.reason)) throw new Error('Alasan AI berisi angka atau placeholder asing');
      return { ...output, used_fallback: false, tool_calls: calls };
    } catch (e) {
      console.warn('AI dilewati, pakai aturan:', e.message);
      return {
        candidate_id: options[0].candidate_id,
        reason: 'Pindahkan {qty} botol ({km} km) sebelum kedaluwarsa, hemat {hemat}.',
        needs_human_check: false,
        used_fallback: true,
        tool_calls: calls,
      };
    }
  }

  async function parseChat(text) {
    const today = hariIni();
    try {
      const output = chatOutput.parse(await withTimeout(timeoutMs, (signal) =>
        provider.parseChat({ text, today }, { signal })));
      if (output.question) return output;
      const from = output.valid_from ?? today;
      const lama = selisihHari(today, output.valid_until);
      if (from < today || output.valid_until < from || lama > 90) throw new Error('Tanggal dari AI tidak masuk akal');
      return { ...output, valid_from: from };
    } catch (e) {
      console.warn('AI chat gagal:', e.message);
      return { question: 'Belum bisa dipahami. Tulis misalnya: "toko tutup 3 hari" atau "kulkas rusak sampai besok".' };
    }
  }

  return { pick, parseChat };
}
