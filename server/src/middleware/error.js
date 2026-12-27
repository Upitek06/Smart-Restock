// Semua error keluar dalam satu bentuk: { error: { code, message, details } }
import { z } from 'zod';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (message = 'Tidak ditemukan') => new ApiError(404, 'NOT_FOUND', message);
export const forbidden = (message = 'Tidak punya akses') => new ApiError(403, 'FORBIDDEN', message);
export const conflict = (code, message, details) => new ApiError(409, code, message, details);

/** Cek isian dengan skema zod. Gagal = 400 VALIDATION. */
export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  throw new ApiError(400, 'VALIDATION', 'Isian tidak valid', {
    fields: result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
  });
}

/** :id di URL. Yang bukan angka positif dianggap tidak ada. */
export function idParam(value) {
  const result = z.coerce.number().int().positive().max(2_147_483_647).safeParse(value);
  if (!result.success) throw notFound();
  return result.data;
}

export function errorHandler(err, req, res, next) {
  // Jawaban sudah terlanjur dikirim: serahkan ke Express, jangan kirim dua kali.
  if (res.headersSent) return next(err);
  let e = err;
  if (err.type === 'entity.parse.failed') e = new ApiError(400, 'VALIDATION', 'JSON tidak valid');
  else if (err.type === 'entity.too.large') e = new ApiError(413, 'VALIDATION', 'Isian terlalu besar');
  // Bentrok kunci unik, misalnya event_id yang sama datang bersamaan dari dua toko.
  else if (err.code === '23505') e = new ApiError(409, 'CONFLICT', 'Data yang sama sudah tercatat');
  // Error bawaan Express, misalnya alamat URL yang rusak.
  else if (err.status >= 400 && err.status < 500 && !(err instanceof ApiError)) {
    e = new ApiError(err.status, 'VALIDATION', 'Permintaan tidak valid');
  }
  if (!(e instanceof ApiError)) {
    console.error(err);
    e = new ApiError(500, 'INTERNAL', 'Terjadi kesalahan di server');
  }
  res.status(e.status).json({ error: { code: e.code, message: e.message, details: e.details ?? {} } });
}
