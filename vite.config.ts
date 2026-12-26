import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { DB_PORT, DEV_PORT, TEST_PORT } from './scripts/ports.mjs';
import { version } from './scripts/version.mjs';

process.env.VITE_VERSION ??= version;

// On Vercel a copy without a database can still be tried: it keeps everything on the phone.
if (process.env.VERCEL && !process.env.DATABASE_URL) process.env.VITE_TRY_OUT ??= '1';

// Here, as on Vercel, the app finds its server at its own address, under /api.
const proxy = { '/api': `http://127.0.0.1:${DB_PORT}` };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: DEV_PORT, strictPort: true, proxy },
  preview: { port: TEST_PORT, strictPort: true, proxy },
  build: { target: 'es2022' },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
