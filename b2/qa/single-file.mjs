// Builds ONE self-contained file from the built home page: node b2/qa/single-file.mjs
// CSS, JS, fonts and images are inlined as data URIs; analytics tags are removed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'b2', 'qa', 'ICBS-home-en.html');
const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.gif': 'image/gif' };
const uri = (p) => {
  const file = path.join(ROOT, p.split('?')[0].replace(/^\//, ''));
  return 'data:' + (MIME[path.extname(file)] || 'application/octet-stream') + ';base64,' + fs.readFileSync(file).toString('base64');
};

let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// analytics and preloads out
html = html.replace(/\s*<!-- (?:Google Analytics|Plausible)[\s\S]*?-->/g, '');
html = html.replace(/<script\b[^>]*googletagmanager[^>]*><\/script>\s*/g, '');
html = html.replace(/<script\b[^>]*plausible\.io[^>]*><\/script>\s*/g, '');
html = html.replace(/<script>\s*window\.dataLayer[\s\S]*?<\/script>\s*/g, '');
html = html.replace(/<script>\s*window\.plausible[\s\S]*?<\/script>\s*/g, '');
html = html.replace(/<link rel="preload"[^>]*>\s*/g, '');

// css with fonts inlined
const cssHref = html.match(/<link rel="stylesheet" href="(\/ic\.css[^"]*)">/)[1];
let css = fs.readFileSync(path.join(ROOT, 'ic.css'), 'utf8').replace(/url\("(\/fonts\/[^"]+)"\)/g, (m, p) => `url("${uri(p)}")`);
html = html.replace(/<link rel="stylesheet" href="\/ic\.css[^"]*">/, () => `<style>${css}</style>`);

// js inline
html = html.replace(/<script src="(\/ic\.js[^"]*)" defer><\/script>/, () => `<script>${fs.readFileSync(path.join(ROOT, 'ic.js'), 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);

// lazy long captures: real source straight into src, posters not needed
html = html.replace(/src="data:image\/gif;base64,[^"]*" data-src="([^"]+)"/g, (m, p) => `src="${uri(p)}"`);
html = html.replace(/ style="--poster:url\([^)]*\)"/g, '');
// srcset dropped (600 px version is inlined)
html = html.replace(/ srcset="[^"]*"/g, '').replace(/ sizes="[^"]*"/g, '');
// remaining local images
html = html.replace(/(<img\b[^>]*?\bsrc=")(\/[^"]+)(")/g, (m, a, p, z) => a + uri(p) + z);

const left = (html.match(/(?:src|href)="\/(?!\/)[^"]*\.(?:webp|png|jpg|woff2|css|js)/g) || []);
html = html.replace(/ data-thanks="[^"]*"/g, ''); // a preview file has no thank-you page to go to
fs.writeFileSync(OUT, html);
console.log(JSON.stringify({ file: OUT, bytes: Buffer.byteLength(html), unresolvedLocalAssets: left }));
