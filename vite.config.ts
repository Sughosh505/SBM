import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { DB_PORT, DEV_PORT, TEST_PORT } from './scripts/ports.mjs';

// A second copy of the project uses its own test database, whatever .env.development says.
if (process.env.SBM_COPY) process.env.VITE_SUPABASE_URL ??= `http://127.0.0.1:${DB_PORT}`;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: DEV_PORT, strictPort: true },
  preview: { port: TEST_PORT, strictPort: true },
  build: { target: 'es2022' },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
