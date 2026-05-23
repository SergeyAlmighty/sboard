const fs = require('fs');
const path = require('path');

const src = path.join(
  __dirname,
  '..',
  'node_modules',
  'html2pdf-skia',
  'lib',
  'wasm',
  'canvaskit-pdf.wasm'
);
const destDir = path.join(__dirname, '..', 'public');
const dest = path.join(destDir, 'canvaskit-pdf.wasm');

if (!fs.existsSync(src)) {
  console.warn('[copy-wasm] canvaskit-pdf.wasm not found — run npm install first');
  process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log('[copy-wasm] copied canvaskit-pdf.wasm to public/');
