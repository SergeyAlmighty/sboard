import path from 'path';
import { defineConfig } from 'vite';

const rollerbird = path.resolve(
  'node_modules/html2pdf-skia/node_modules/@rollerbird/canvaskit-wasm-pdf'
);

export default defineConfig({
  resolve: {
    alias: {
      '@rollerbird/canvaskit-wasm-pdf': rollerbird,
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  build: {
    target: 'es2020',
  },
});
