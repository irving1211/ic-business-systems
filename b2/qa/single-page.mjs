// One self-contained file from any built page: node b2/qa/single-page.mjs <built html, e.g. work/index.html> <out name, e.g. ICBS-work-en.html>
// All local CSS, JS, fonts and images are inlined as data URIs; analytics tags are removed. Same method as single-file.mjs (home).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [src, outName] = process.argv.slice(2);
if (!src || !outName) { console.error('usage: node b2/qa/single-page.mjs <built html> <out name>'); process.exit(2); }
const OUT = path.join(ROOT, 'b2', 'qa', outName);
const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.gif': 'image/gif' };
const abs = (p) => path.join(ROOT, p.split('?')[0].replace(/^\//, ''));
const uri = (p) => 'data:' + (MIME[path.extname(abs(p))] || 'application/octet-stream') + ';base64,' + fs.readFileSync(abs(p)).toString('base64');

let html = fs.readFileSync(path.join(ROOT, src), 'utf8');
html = html.replace(/\s*<!-- (?:Google Analytics|Plausible)[\s\S]*?-->/g, '');
html = html.replace(/<script\b[^>]*googletagmanager[^>]*><\/script>\s*/g, '');
html = html.replace(/<script\b[^>]*plausible\.io[^>]*><\/script>\s*/g, '');
html = html.replace(/<script>\s*window\.dataLayer[\s\S]*?<\/script>\s*/g, '');
html = html.replace(/<script>\s*window\.plausible[\s\S]*?<\/script>\s*/g, '');
html = html.replace(/<link rel="preload"[^>]*>\s*/g, '');
// every local stylesheet, with fonts and css images inlined
html = html.replace(/<link rel="stylesheet" href="(\/[^"]+\.css[^"]*)">/g, (m, p) => {
  const css = fs.readFileSync(abs(p), 'utf8').replace(/url\(\s*["']?(\/[^"')]+)["']?\s*\)/g, (mm, q) => `url("${uri(q)}")`);
  return `<style>${css}</style>`;
});
// every local script
html = html.replace(/<script\b([^>]*)\bsrc="(\/[^"]+\.js[^"]*)"([^>]*)><\/script>/g, (m, a, p, z) => {
  const type = /type="module"/.test(a + z) ? ' type="module"' : '';
  return `<script${type}>${fs.readFileSync(abs(p), 'utf8').replace(/<\/script/g, '<\/script')}</script>`;
});
html = html.replace(/src="data:image\/gif;base64,[^"]*" data-src="([^"]+)"/g, (m, p) => `src="${uri(p)}"`);
html = html.replace(/ style="--poster:url\([^)]*\)"/g, '');
html = html.replace(/ srcset="[^"]*"/g, '').replace(/ sizes="[^"]*"/g, '');
html = html.replace(/(<img\b[^>]*?\bsrc=")(\/[^"]+)(")/g, (m, a, p, z) => a + uri(p) + z);

const left = (html.match(/(?:src|href)="\/(?!\/)[^"]*\.(?:webp|png|jpg|woff2|css|js)/g) || []);
html = html.replace(/ data-thanks="[^"]*"/g, ''); // a preview file has no thank-you page to go to
fs.writeFileSync(OUT, html);
console.log(JSON.stringify({ file: OUT, bytes: Buffer.byteLength(html), unresolvedLocalAssets: left }));
