import { ApiError } from '../middleware/error.js';

/** Sends through the configured JSON mail gateway; never reports delivery without a provider. */
export async function sendEmail({ to, subject, text }) {
  const endpoint = process.env.EMAIL_DELIVERY_URL;
  const apiKey = process.env.EMAIL_DELIVERY_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!endpoint || !apiKey || !from) {
    throw new ApiError(503, 'DELIVERY_UNAVAILABLE', 'Layanan email belum dikonfigurasi. Hubungi dukungan untuk memulihkan akun.');
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`mail gateway returned ${response.status}`);
  } catch {
    throw new ApiError(503, 'DELIVERY_UNAVAILABLE', 'Email pemulihan belum dapat dikirim. Coba lagi nanti atau hubungi dukungan.');
  }
}
