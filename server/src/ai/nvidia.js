// Penyedia AI untuk NVIDIA NIM (model default: qwen/qwen4-35b-a3b).
// Menggunakan fetch bawaan Node.js ke integrate.api.nvidia.com.

const BASE_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const DEFAULT_MODEL = process.env.NVIDIA_MODEL ?? 'qwen/qwen4-35b-a3b';

function requireApiKey() {
  const key = process.env.NVIDIA_API_KEY;
  if (!key || key.trim() === '') {
    throw new Error('NVIDIA_API_KEY belum diisi. Set di .env atau environment.');
  }
  return key;
}

// Hanya placeholder {qty}, {hemat}, {km} yang diizinkan; tidak ada angka atau {} mentah.
const reasonIsSafe = (text) => !/[\d{}]/.test(text.replace(/\{(qty|hemat|km)\}/g, ''));

const TOOL_DEFS = {
  getStoreStock: {
    type: 'function',
    function: {
      name: 'getStoreStock',
      description: 'Lihat stok per batch di toko pada hari ini',
      parameters: {
        type: 'object',
        properties: { store_id: { type: 'number', description: 'ID toko' } },
        required: ['store_id'],
      },
    },
  },
  getStoreSales: {
    type: 'function',
    function: {
      name: 'getStoreSales',
      description: 'Lihat data penjualan harian 7 hari terakhir di toko',
      parameters: {
        type: 'object',
        properties: { store_id: { type: 'number', description: 'ID toko' } },
        required: ['store_id'],
      },
    },
  },
  getStoreNotes: {
    type: 'function',
    function: {
      name: 'getStoreNotes',
      description: 'Lihat catatan konfirmasi toko yang masih berlaku',
      parameters: {
        type: 'object',
        properties: { store_id: { type: 'number', description: 'ID toko' } },
        required: ['store_id'],
      },
    },
  },
};

async function fetchNvidia(payload, signal) {
  const apiKey = requireApiKey();
  const res = await fetch(BASE_URL, {
    method: 'POST',
    signal,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`NVIDIA API error ${res.status}: ${text}`);
  }
  return res.json();
}

function extractJson(text) {
  // 1. Coba parse seluruh teks langsung.
  try {
    return JSON.parse(text);
  } catch {}

  // 2. Prioritaskan blok fenced ```json ... ```
  const fenced = text.match(/```json\s*\n([\s\S]*?)\n\s*```/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch {}
  }

  // 3. Cari blok JSON objek pertama yang seimbang (brace-matching, waspadai string/escape).
  const startIdx = text.indexOf('{');
  if (startIdx === -1) return null;

  let depth = 0;
  let inString = false;
  let escape = false;
  let endIdx = -1;

  for (let i = startIdx; i < text.length; i++) {
    const ch = text[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
  }

  if (endIdx !== -1) {
    const candidate = text.slice(startIdx, endIdx + 1);
    try {
      return JSON.parse(candidate);
    } catch {}
  }

  return null;
}

function buildPickSystemPrompt() {
  return `Anda adalah asisten pemilihan redistribusi stok. Pilih SATU kandidat terbaik dari daftar.
Kembalikan HANYA JSON ketat tanpa teks lain:
{
  "candidate_id": "id kandidat yang dipilih",
  "reason": "alasan dalam Bahasa Indonesia, 1-300 karakter, TANPA angka mentah dan TANPA kurung kurawal kecuali {qty}, {hemat}, {km}",
  "needs_human_check": true/false
}
Aturan reason:
- Jangan tulis angka apa pun (contoh: 100, 5, 3 dilarang).
- Gunakan placeholder {qty}, {hemat}, {km} jika perlu menyebut jumlah.
- Maksimal 300 karakter. Tulis dalam Bahasa Indonesia.`;
}

function buildParseChatSystemPrompt(today) {
  return `Anda adalah asisten pem-parsing catatan toko. Tanggal hari ini: ${today}.
Kembalikan HANYA JSON ketat, salah satu bentuk berikut:

A) Jika perlu klarifikasi:
{ "question": "pertanyaan pembenah, 1-300 karakter" }

B) Jika dipahami:
{
  "status_tag": "TEMPORARY_CLOSED" | "EQUIPMENT_ISSUE" | "OTHER",
  "valid_from": "YYYY-MM-DD" (opsional),
  "valid_until": "YYYY-MM-DD",
  "note": "maksimal 200 karakter"
}

Aturan:
- TEMPORARY_CLOSED untuk tutup/libur/renovasi.
- EQUIPMENT_ISSUE untuk kulkas/freezer/pendingin rusak/mati.
- OTHER untuk hal lain.
- valid_until wajib, valid_from opsional.
- Jika tidak yakin, pilih bentuk A.`;
}

async function pickCandidate(input, { tools, signal } = {}) {
  const { candidates, store_notes } = input;
  const systemPrompt = buildPickSystemPrompt();
  const userContent = `Daftar kandidat:\n${JSON.stringify(candidates)}\n\nCatatan toko:\n${JSON.stringify(store_notes ?? [])}\n\nPilih satu kandidat dan berikan alasan.`;

  const payload = {
    model: DEFAULT_MODEL,
    stream: false,
    max_tokens: 450,
    chat_template_kwargs: { enable_thinking: false },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  };

  if (tools && Object.keys(tools).length > 0) {
    payload.tools = Object.keys(tools)
      .filter((name) => TOOL_DEFS[name])
      .map((name) => TOOL_DEFS[name]);
  }

  let data = await fetchNvidia(payload, signal);
  let choice = data.choices?.[0]?.message;

  // Eksekusi tool call jika model memintanya
  if (choice?.tool_calls && tools) {
    const toolMessages = [];
    for (const tc of choice.tool_calls) {
      const fn = tools[tc.function.name];
      let result;
      try {
        const args = JSON.parse(tc.function.arguments || '{}');
        result = await fn(args.store_id);
      } catch (e) {
        result = { error: e.message };
      }
      toolMessages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(result) });
    }

    const payload2 = {
      ...payload,
      messages: [
        ...payload.messages,
        choice,
        ...toolMessages,
      ],
    };
    data = await fetchNvidia(payload2, signal);
    choice = data.choices?.[0]?.message;
    if (!choice) throw new Error('NVIDIA tidak mengembalikan balasan setelah tool call');
  }

  if (!choice) throw new Error('NVIDIA tidak mengembalikan pilihan');

  const parsed = extractJson(choice.content || '');
  if (!parsed) throw new Error('Balasan NVIDIA bukan JSON yang valid');

  const { candidate_id, reason, needs_human_check } = parsed;
  if (!candidate_id || typeof reason !== 'string' || reason.length < 1 || reason.length > 300) {
    throw new Error('Format JSON pickCandidate tidak lengkap');
  }
  if (!reasonIsSafe(reason)) {
    throw new Error('Alasan AI berisi angka atau placeholder asing');
  }
  if (typeof needs_human_check !== 'boolean') {
    throw new Error('needs_human_check wajib berupa boolean');
  }

  return { candidate_id, reason, needs_human_check };
}

export async function parseChat({ text, today }, { signal } = {}) {
  const systemPrompt = buildParseChatSystemPrompt(today);
  const userContent = `Pesan toko: "${text}"`;

  const payload = {
    model: DEFAULT_MODEL,
    stream: false,
    max_tokens: 450,
    chat_template_kwargs: { enable_thinking: false },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ],
  };

  const data = await fetchNvidia(payload, signal);
  const choice = data.choices?.[0]?.message;
  if (!choice) throw new Error('NVIDIA tidak mengembalikan balasan');

  const parsed = extractJson(choice.content || '');
  if (!parsed) throw new Error('Balasan NVIDIA bukan JSON yang valid');

  // Bentuk A: question
  if (parsed.question) {
    if (typeof parsed.question !== 'string' || parsed.question.length < 1 || parsed.question.length > 300) {
      throw new Error('Format question tidak valid');
    }
    return { question: parsed.question };
  }

  // Bentuk B: status_tag + tanggal + note
  const validTags = ['TEMPORARY_CLOSED', 'EQUIPMENT_ISSUE', 'OTHER'];
  if (!validTags.includes(parsed.status_tag)) {
    throw new Error('status_tag tidak valid');
  }
  if (!parsed.valid_until || typeof parsed.valid_until !== 'string') {
    throw new Error('valid_until wajib diisi');
  }
  if (parsed.note == null || typeof parsed.note !== 'string' || parsed.note.length > 200) {
    throw new Error('note wajib diisi maksimal 200 karakter');
  }
  if (parsed.valid_from != null && typeof parsed.valid_from !== 'string') {
    throw new Error('valid_from harus berupa string tanggal');
  }

  return {
    status_tag: parsed.status_tag,
    valid_from: parsed.valid_from ?? undefined,
    valid_until: parsed.valid_until,
    note: parsed.note,
  };
}

export { extractJson, pickCandidate };
