import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

/** Puts the script and the styles into the page, so the board is one file that opens anywhere. */
const oneFile: Plugin = {
  name: 'one-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const files = Object.values(bundle);
    const page = files.find((f) => f.fileName.endsWith('.html'));
    if (page?.type !== 'asset') return;
    let html = String(page.source).replace(/<script type="module"[^>]*><\/script>|<link rel="stylesheet"[^>]*>/g, '');
    for (const f of files) {
      if (f.type === 'chunk') html = html.replace('</body>', () => `<script type="module">${f.code.replaceAll('</script', '<\\/script').replace(/__VITE_PRELOAD__\w*/g, 'void 0')}</script></body>`);
      else if (f.fileName.endsWith('.css')) html = html.replace('</head>', () => `<style>${String(f.source)}</style></head>`);
      if (f !== page) delete bundle[f.fileName];
    }
    page.source = html;
  },
};

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [react(), tailwindcss(), oneFile],
  resolve: { alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) } },
  server: { port: 5290, strictPort: true },
  build: { outDir: fileURLToPath(new URL('dist', import.meta.url)), emptyOutDir: true, assetsInlineLimit: 10_000_000, modulePreload: false, target: 'es2022', rolldownOptions: { output: { codeSplitting: false } } },
});
