import { defineConfig } from 'vite';

export default defineConfig({
  // Satu file .env di root repo dipakai bersama client dan server.
  envDir: '..',
  esbuild: {
    jsx: 'automatic',
  },
});
