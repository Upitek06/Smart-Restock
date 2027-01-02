import { defineConfig } from 'vite';

export default defineConfig({
  // Satu file .env di root repo dipakai bersama client dan server.
  envDir: '..',
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:3000',
    },
    // SPA fallback: serve index.html for non-asset routes on refresh
    historyApiFallback: true,
  },
  esbuild: {
    jsx: 'automatic',
  },
});
