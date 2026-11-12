// Serves the project root locally, shoots the inner pages, writes b2/qa/shoot-inner.json.
// node b2/qa/shoot-inner.cjs
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain' };
const PAGES = [
  ['plumbers', '/websites-for-plumbers-hvac/'],
  ['a11y', '/website-accessibility-audit/'],
  ['sm', '/work/s-meredith-plumbing/'],
  ['mia', '/work/mia-beauty-boutique/'],
  ['plumbers-es', '/es/sitios-web-para-plomeros-hvac/'],
];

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

const measure = (page, phone) => page.evaluate((PHONE) => {
  const de = document.documentElement;
  const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const rgb = (s) => (s.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
  const ground = rgb(getComputedStyle(document.documentElement).backgroundColor);
  const lg = lum(ground);
  let minContrast = 99; const lowContrast = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement;
    if (el.closest('script,style,noscript,[hidden],[aria-hidden="true"],.call,.skip,.pg-handle,.pg-tag')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = rgb(cs.color); const a = parseFloat((cs.color.match(/,\s*([\d.]+)\)$/) || [0, 1])[1]);
    const mix = r.map((c, i) => c * a + ground[i] * (1 - a));
    const l = lum(mix); const cr = (Math.max(l, lg) + 0.05) / (Math.min(l, lg) + 0.05);
    if (cr < minContrast) minContrast = cr;
    if (cr < 4.5) lowContrast.push(el.tagName + '.' + el.className + ' ' + t.slice(0, 30) + ' ' + cr.toFixed(2));
  }
  const small = [];
  if (PHONE) {
    for (const el of document.querySelectorAll('a[href],button,summary,input,select,textarea')) {
      if (el.closest('[hidden],.skip')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.height < 43.5) small.push(el.tagName + '.' + el.className + ' "' + (el.textContent || '').trim().slice(0, 24) + '" h=' + r.height.toFixed(1));
    }
  }
  return {
    overflowX: de.scrollWidth > de.clientWidth || document.body.scrollWidth > de.clientWidth,
    h1Count: document.querySelectorAll('h1').length,
    minContrast: Math.round(minContrast * 100) / 100, lowContrast: lowContrast.slice(0, 6),
    smallTargets: small.slice(0, 8), smallCount: small.length,
    oldAssets: [...document.querySelectorAll('link[href],script[src]')].map((e) => e.href || e.src).filter((u) => /styles\.css|\/site\.js|fonts\.googleapis/.test(u)),
  };
}, phone);

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const out = { pages: {}, errors: [] };
  const track = (page, label) => {
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_(FAILED|BLOCKED|NAME|INTERNET|CONNECTION)/.test(m.text())) out.errors.push(label + ' ' + m.text()); });
    page.on('pageerror', (e) => out.errors.push(label + ' ' + String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) out.errors.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
  };

  for (const [name, url] of PAGES) {
    out.pages[name] = {};
    for (const w of [320, 390, 768, 1024, 1440]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w >= 1000 ? 900 : 844 } });
      const page = await ctx.newPage();
      track(page, name + '@' + w);
      await page.goto(base + url, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      out.pages[name][w] = await measure(page, w <= 768);
      await ctx.close();
    }
  }

  // screenshots: 390 sections for each page, 1440 top + full
  const centre = (page, sel) => page.evaluate((S) => { const el = document.querySelector(S); if (!el) return; const r = el.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top - 60, behavior: 'instant' }); }, sel);
  for (const [name, url] of PAGES) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    track(page, name + ' shots390');
    await page.goto(base + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, 'inner-' + name + '-390-top.png') });
    const mid = name === 'sm' ? '.pg-cmp' : name === 'mia' ? '.pg-shots' : '.pg-steps';
    await centre(page, mid); await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(OUT, 'inner-' + name + '-390-mid.png') });
    const faq = name === 'sm' || name === 'mia' ? '.pg-ticks' : '.pg-faq';
    await centre(page, faq); await page.waitForTimeout(1600);
    if (faq === '.pg-faq') { await page.click('.pg-faq summary'); await page.waitForTimeout(300); }
    await page.screenshot({ path: path.join(OUT, 'inner-' + name + '-390-faq.png') });
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(OUT, 'inner-' + name + '-390-bottom.png') });
    await ctx.close();
  }
  for (const [name, url] of PAGES) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    track(page, name + ' shots1440');
    await page.goto(base + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, 'inner-' + name + '-1440-top.png') });
    await page.screenshot({ path: path.join(OUT, 'inner-' + name + '-1440-full.png'), fullPage: true });
    await ctx.close();
  }

  // before/after slider: keyboard operable
  {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 800 } });
    const page = await ctx.newPage();
    track(page, 'slider');
    await page.goto(base + '/work/s-meredith-plumbing/', { waitUntil: 'load' });
    await page.focus('.pg-range');
    const before = await page.evaluate(() => getComputedStyle(document.querySelector('.pg-cmp')).getPropertyValue('--pos').trim());
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    const after = await page.evaluate(() => getComputedStyle(document.querySelector('.pg-cmp')).getPropertyValue('--pos').trim());
    out.slider = { before, after, pass: before === '50%' && after === '55%' };
    await ctx.close();
  }

  await browser.close();
  srv.close();
  // verdict
  let ok = out.errors.length === 0 && out.slider.pass;
  for (const [name, byW] of Object.entries(out.pages)) {
    for (const [w, m] of Object.entries(byW)) {
      if (m.overflowX || m.h1Count !== 1 || m.minContrast < 4.5 || m.smallCount || m.oldAssets.length) { ok = false; out.pages[name][w].FAIL = true; }
    }
  }
  out.pass = ok;
  fs.writeFileSync(path.join(OUT, 'shoot-inner.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(ok ? 'PASS' : 'FAIL', 'errors', out.errors.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
