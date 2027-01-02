// Muat satu file .env di root repo (dipakai bersama client dan server).
// Di-import paling awal di server.js supaya process.env sudah terisi
// sebelum modul lain (mis. routes/auth.js) membacanya saat import.
import dotenv from 'dotenv';
import { resolve } from 'node:path';

dotenv.config({ path: resolve(import.meta.dirname, '../.env') });
