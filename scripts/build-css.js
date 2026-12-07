'use strict';

/**
 * Minify CSS tanpa dependensi: src/css/styles.css -> public/css/styles.min.css
 * Pemakaian: node scripts/build-css.js
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(ROOT, 'src', 'css', 'styles.css');
const TARGET = path.join(ROOT, 'public', 'css', 'styles.min.css');

function minify(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')          // hapus komentar
    .replace(/\s+/g, ' ')                      // rapatkan spasi dan baris baru
    .replace(/\s*([{}:;,>])\s*/g, '$1')        // hapus spasi di sekitar simbol
    .replace(/;}/g, '}')                       // hapus titik koma terakhir
    .trim();
}

const source = fs.readFileSync(SOURCE, 'utf8');
const output = minify(source);
fs.mkdirSync(path.dirname(TARGET), { recursive: true });
fs.writeFileSync(TARGET, output);

console.log(`styles.css ${source.length} B -> styles.min.css ${output.length} B`);
