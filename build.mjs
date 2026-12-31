import fs from 'fs';
import { build } from 'esbuild';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'esm', minify: true, write: false, target: ['chrome110', 'firefox115', 'safari16'], legalComments: 'none' });
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/index.html', 'utf8').replace('/*APP*/', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);

// trang đổi công thức cho file Word có sẵn: /doi-cong-thuc/
const r2 = await build({ entryPoints: ['src/congthuc/trang.js'], bundle: true, format: 'iife', minify: true, charset: 'utf8', write: false, target: ['chrome110', 'firefox115', 'safari16'], legalComments: 'none' });
const trang = fs.readFileSync('src/congthuc/trang.html', 'utf8').replace('/*MA*/', () => r2.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
fs.mkdirSync('dist/doi-cong-thuc', { recursive: true });
fs.writeFileSync('dist/doi-cong-thuc/index.html', trang);
console.log('dist/index.html', (html.length / 1024 / 1024).toFixed(2), 'MB');
