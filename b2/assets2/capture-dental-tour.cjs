// node b2/assets2/capture-dental-tour.cjs
// Dental demo as a long page capture for the laptop and the phone, plus where its two best parts sit
// (the implant model and the open-chairs board), so the home page can glide to them.
const { chromium, devices } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const sharp = require('D:/AgenticHub/tools/worldgen/node_modules/sharp');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), OUT = path.join(ROOT, 'images', 'home');
const PRE = '/niche-demos-39b173/', DIR = 'D:/AgenticHub/projects/niche-demos-preview-39b173/';
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith(PRE)) { let f = path.join(DIR, u.slice(PRE.length)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (fs.existsSync(f)) { res.writeHead(200, { 'content-type': mime[path.extname(f).toLowerCase()] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); } }
  res.writeHead(404); res.end('nf');
});
async function one(b, tag, opt, maxH, limit) {
  const ctx = await b.newContext({ ...opt, reducedMotion: 'reduce' });
  await ctx.route('**/*', (r) => (new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort()));
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:' + server.address().port + PRE + 'dental-v3/', { waitUntil: 'load' });
  await p.evaluate(async () => { await document.fonts.ready; for (let y = 0; y < 5000; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(1200);
  await p.evaluate(() => { document.querySelectorAll('*').forEach((e) => { const s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'sticky') e.style.position = s.position === 'fixed' ? 'absolute' : 'relative'; }); });
  const W = opt.viewport.width, full = await p.evaluate(() => document.documentElement.scrollHeight), H = Math.min(maxH, full);
  const stops = await p.evaluate(() => [/new tooth/i, /chairs? open/i].map((re) => { const h = [...document.querySelectorAll('h1,h2,h3')].find((e) => re.test(e.textContent)); if (!h) return null; const s = h.closest('section') || h; return Math.round(s.getBoundingClientRect().top + scrollY); }));
  const long = await p.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: W, height: H } });
  let size = 0;
  for (const q of [68, 60, 52, 46, 40, 34]) { const o = await sharp(long).webp({ quality: q }).toBuffer(); size = o.length; fs.writeFileSync(path.join(OUT, `dental-live-${tag}.webp`), o); if (size < limit) break; }
  const m = await sharp(long).metadata(); await ctx.close();
  return { w: W, h: H, full, px: [m.width, m.height], bytes: size, stopsPx: stops, stops: stops.map((y) => (y == null ? null : Math.round((y / H) * 10000) / 10000)) };
}
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch();
  const out = { d: await one(b, 'd', { viewport: { width: 1440, height: 920 }, deviceScaleFactor: 1.25 }, 3600, 320000), p: await one(b, 'p', { ...devices['iPhone 13'], viewport: { width: 390, height: 880 }, deviceScaleFactor: 2 }, 3600, 280000) };
  await b.close(); server.close();
  fs.writeFileSync(path.join(__dirname, 'dental-live.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
})();
