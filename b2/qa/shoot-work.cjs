// Serves the project root, shoots /work/ and /es/trabajos/, prints the checks as JSON (b2/qa/shoot-work.json).
// node b2/qa/shoot-work.cjs
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain' };
const PAGES = { en: '/work/', es: '/es/trabajos/' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.normalize(path.join(ROOT, p));
      if (!file.startsWith(ROOT) || /[\\/](_src|\.git|node_modules)([\\/]|$)/.test(file.slice(ROOT.length))) { res.writeHead(404).end('not found'); return; }
      fs.readFile(file, (err, buf) => {
        if (err) { res.writeHead(404).end('not found'); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        res.end(buf);
      });
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

const words = (page) => page.evaluate(() => {
  const count = (root) => {
    let w = 0; const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      const t = n.textContent.trim(); if (!t) continue;
      const el = n.parentElement;
      if (el.closest('script,style,noscript,[hidden]') || el.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      w += t.split(/\s+/).filter((x) => /[A-Za-z0-9]/.test(x)).length;
    }
    return w;
  };
  const per = {};
  document.querySelectorAll('main > section').forEach((s, i) => { per[(i + 1) + ' ' + (s.id || s.className.split(' ')[0])] = count(s); });
  return { main: count(document.querySelector('main')), per };
});

const slowScroll = async (page) => {
  const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; y <= H; y += 260) { await page.evaluate((Y) => window.scrollTo({ top: Y, behavior: 'instant' }), y); await page.waitForTimeout(80); }
  await page.waitForTimeout(900);
};

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const out = { overflowX: {}, h1Count: {}, imgsMissingAlt: {}, brokenImages: {}, words: {}, cls: {} };
  const errors = [];
  const track = (page, label) => {
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_(FAILED|BLOCKED|NAME|INTERNET|CONNECTION)/.test(m.text())) errors.push(label + ' ' + m.text()); });
    page.on('pageerror', (e) => errors.push(label + ' ' + String(e)));
    page.on('requestfailed', (r) => { if (r.url().startsWith(base)) errors.push(label + ' requestfailed ' + r.url()); });
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) errors.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
  };
  const clsInit = () => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { /* none */ } };

  for (const [lang, url] of Object.entries(PAGES)) {
    for (const w of [320, 390, 768, 1024, 1440]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w >= 1000 ? 900 : 844 } });
      await ctx.addInitScript(clsInit);
      const page = await ctx.newPage();
      track(page, lang + w);
      await page.goto(base + url, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      await slowScroll(page);
      const r = await page.evaluate(() => {
        const de = document.documentElement;
        const imgs = [...document.querySelectorAll('img')];
        return {
          overflowX: de.scrollWidth > de.clientWidth || document.body.scrollWidth > de.clientWidth,
          h1: document.querySelectorAll('h1').length,
          noAlt: imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.src.split('/').pop()),
          broken: imgs.filter((i) => i.src.startsWith(location.origin) && !(i.complete && i.naturalWidth > 0)).map((i) => i.src.split('/').pop()),
          cls: window.__cls,
        };
      });
      out.overflowX[lang + w] = r.overflowX;
      out.cls[lang + w] = Number(r.cls.toFixed(4));
      if (w === 390) { out.h1Count[lang] = r.h1; out.imgsMissingAlt[lang] = r.noAlt; out.brokenImages[lang] = r.broken; out.words[lang] = await words(page); }
      await ctx.close();
    }
  }

  // screenshots: 390 each section, 1440 top + sections
  const shootSections = async (w, h, tag, lang) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 700 ? 2 : 1 });
    const page = await ctx.newPage();
    track(page, 'shoot' + w);
    await page.goto(base + PAGES[lang], { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, 'work-' + tag + '-top.png') });
    const n = await page.evaluate(() => document.querySelectorAll('main > section').length);
    for (let i = 0; i < n; i++) {
      await page.evaluate((I) => { const s = document.querySelectorAll('main > section')[I]; const r = s.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top - (w => 0)(0), behavior: 'instant' }); }, i);
      await page.waitForTimeout(1800);
      if (w < 700) {
        const el = (await page.$$('main > section'))[i];
        await el.screenshot({ path: path.join(OUT, 'work-' + tag + '-s' + (i + 1) + '.png') });
      } else {
        await page.screenshot({ path: path.join(OUT, 'work-' + tag + '-s' + (i + 1) + '.png') });
      }
    }
    await ctx.close();
  };
  await shootSections(390, 844, '390', 'en');
  await shootSections(1440, 900, '1440', 'en');
  await shootSections(390, 844, 'es-390', 'es');

  await browser.close();
  srv.close();
  out.consoleErrors = errors;
  out.pass = {
    overflow: Object.values(out.overflowX).every((v) => v === false),
    consoleErrors: errors.length === 0,
    oneH1: out.h1Count.en === 1 && out.h1Count.es === 1,
    alt: out.imgsMissingAlt.en.length === 0 && out.imgsMissingAlt.es.length === 0,
    noBroken: out.brokenImages.en.length === 0 && out.brokenImages.es.length === 0,
    words230: out.words.en.main <= 230,
    cls: Object.values(out.cls).every((v) => v < 0.05),
  };
  fs.writeFileSync(path.join(OUT, 'shoot-work.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
