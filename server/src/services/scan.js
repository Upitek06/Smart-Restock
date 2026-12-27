// Isi scan QR. Frontend boleh mengirim token saja, alamat lengkap dari QR,
// atau kode batch yang diketik manual kalau kamera tidak bisa dipakai.
import { z } from 'zod';

export function scanBody(extra = {}) {
  return z
    .object({ qr_token: z.string().max(500).optional(), batch_code: z.string().max(60).optional(), ...extra })
    .refine((b) => b.qr_token || b.batch_code, { message: 'Isi qr_token atau batch_code' });
}

const tokenFrom = (value) => value.trim().split(/[?#]/)[0].split('/').filter(Boolean).at(-1);

export function matchesBatch(body, batch) {
  if (body.qr_token) return tokenFrom(body.qr_token) === batch.qr_token;
  return body.batch_code.trim().toUpperCase() === batch.batch_code.toUpperCase();
}
