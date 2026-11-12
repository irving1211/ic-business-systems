// node b2/assets2/capture-school-live.cjs
// The charter school demo, captured so the home page can PLAY it inside the laptop and phone:
//   images/home/school-live-{d,p}.webp      long page capture with the headline removed
//   images/home/school-h-{d,p}-{1,2}-{en,es,ht,pt}.webp   each headline line, per language, transparent
//   b2/assets2/school-live.json             where each line sits, as % of the long capture
// Nothing leaves this machine: the demo is served locally and outside requests are blocked.
const { chromium, devices } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const sharp = require('D:/AgenticHub/tools/worldgen/node_modules/sharp');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'images', 'home');
const PRE = '/school-demos-5d1634/r4/merrimack/', DIR = 'D:/AgenticHub/projects/school-demos-preview/r4/merrimack/';
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith(PRE)) {
    let f = path.join(DIR, u.slice(PRE.length));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (fs.existsSync(f)) { res.writeHead(200, { 'content-type': mime[path.extname(f).toLowerCase()] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); }
  }
  res.writeHead(404); res.end('nf');
});
const LANGS = ['en', 'es', 'ht', 'pt'];
const pct = (n) => Math.round(n * 10000) / 100;

async function one(b, tag, opt, maxH, limit) {
  const ctx = await b.newContext({ ...opt, reducedMotion: 'reduce' }); // reduce: the demo's own language cycle stays on EN
  await ctx.route('**/*', (r) => (new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort()));
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:' + server.address().port + PRE, { waitUntil: 'load' });
  await p.evaluate(async () => { await document.fonts.ready; for (let y = 0; y < 4000; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(600);
  // bars that would repeat down a long capture go back into the flow
  await p.evaluate(() => { document.querySelectorAll('*').forEach((e) => { const s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'sticky') e.style.position = s.position === 'fixed' ? 'absolute' : 'relative'; }); });
  const W = opt.viewport.width;
  const H = Math.min(maxH, await p.evaluate(() => document.documentElement.scrollHeight));
  const rects = await p.evaluate(() => [...document.querySelectorAll('.sig .ln')].map((l) => { const r = l.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; }));
  // headline lines alone, on a transparent ground
  const only = await p.addStyleTag({ content: 'html,body{background:transparent!important}body *{visibility:hidden!important}.sig,.sig .ln,.sig .v.is-on,.sig .v.is-on *{visibility:visible!important}' });
  for (const lang of LANGS) {
    await p.evaluate((L) => document.querySelectorAll('.sig .v').forEach((v) => v.classList.toggle('is-on', v.lang === L)), lang);
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const buf = await p.screenshot({ omitBackground: true, fullPage: true, clip: { x: r.x, y: r.y, width: r.w, height: r.h } });
      const o = await sharp(buf).webp({ quality: 80, alphaQuality: 90 }).toBuffer();
      fs.writeFileSync(path.join(OUT, `school-h-${tag}-${i + 1}-${lang}.webp`), o);
    }
  }
  await only.evaluate((n) => n.remove());
  await p.addStyleTag({ content: '.sig,.sig *{visibility:hidden!important}' });
  const long = await p.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: W, height: H } });
  let size = 0;
  for (const q of [70, 62, 54, 46, 40, 34]) { const o = await sharp(long).webp({ quality: q }).toBuffer(); size = o.length; fs.writeFileSync(path.join(OUT, `school-live-${tag}.webp`), o); if (size < limit) break; }
  const meta = await sharp(long).metadata();
  await ctx.close();
  return { w: W, h: H, px: [meta.width, meta.height], bytes: size, lines: rects.map((r) => ({ left: pct(r.x / W), top: pct(r.y / H), width: pct(r.w / W), height: pct(r.h / H) })) };
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch();
  const out = {
    d: await one(b, 'd', { viewport: { width: 1440, height: 920 }, deviceScaleFactor: 1.25 }, 3000, 300000),
    p: await one(b, 'p', { ...devices['iPhone 13'], viewport: { width: 390, height: 880 }, deviceScaleFactor: 2 }, 3200, 260000),
  };
  await b.close(); server.close();
  fs.writeFileSync(path.join(__dirname, 'school-live.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out));
  console.log(fs.readdirSync(OUT).filter((f) => f.startsWith('school-')).map((f) => f + ' ' + fs.statSync(path.join(OUT, f)).size).join('\n'));
})();
