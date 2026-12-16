import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Ambil hanya PORT dari server/.env agar proxy /api menuju port yang benar.
function apiPort() {
  try {
    const env = readFileSync(new URL('../server/.env', import.meta.url), 'utf8');
    return env.match(/^\s*PORT\s*=\s*(\d+)/m)?.[1] ?? '4000';
  } catch {
    return '4000';
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/api': `http://localhost:${apiPort()}` },
  },
});
