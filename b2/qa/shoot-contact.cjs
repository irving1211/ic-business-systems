// Serves the project root locally, shoots /contact/ and /es/contacto/, prints the checks as JSON.
// node b2/qa/shoot-contact.cjs   (nothing is sent anywhere: /api/contact is answered locally, other hosts are blocked)
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain' };
const PAGES = [['en', '/contact/'], ['es', '/es/contacto/']];

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      if (!path.extname(p)) p += '.html'; // clean URLs, as on the live host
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

const inspect = (page) => page.evaluate(async () => {
  await document.fonts.ready;
  const de = document.documentElement;
  const overflowX = de.scrollWidth > de.clientWidth || document.body.scrollWidth > de.clientWidth;
  const main = document.querySelector('main');
  let words = 0, perSection = [];
  for (const sec of main.querySelectorAll(':scope > section')) {
    let w = 0;
    const walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      const t = n.textContent.trim(); if (!t) continue;
      const el = n.parentElement;
      if (el.closest('script,style,noscript,[hidden],.hp,.sr') || el.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      w += t.split(/\s+/).filter((x) => /[A-Za-z0-9]/.test(x)).length;
    }
    perSection.push(w); words += w;
  }
  const controls = [...main.querySelectorAll('input:not([type=hidden]):not([tabindex="-1"]),textarea,select')];
  const unlabelled = controls.filter((i) => !((i.id && document.querySelector('label[for="' + i.id + '"]')) || i.closest('label') || i.getAttribute('aria-label'))).map((i) => i.name || i.id);
  const links = [...document.querySelectorAll('link[rel=stylesheet],script[src]')].map((e) => e.getAttribute('href') || e.getAttribute('src'));
  const inline = document.querySelectorAll('main [style], style').length; // main only: the shared marks sprite carries its own hidden-svg style
  return { overflowX, words, perSection, h1Count: document.querySelectorAll('h1').length, controls: controls.length, unlabelled, assets: links, inlineStyleCount: inline, ldJson: document.querySelectorAll('script[type="application/ld+json"]').length, descLen: document.querySelector('meta[name=description]').content.length };
});

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const out = { overflowX: {}, perPage: {} };
  const errors = [], blocked = [];
  const track = (page, label) => {
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_(FAILED|BLOCKED|NAME|INTERNET|CONNECTION)/.test(m.text())) errors.push(label + ' ' + m.text()); });
    page.on('pageerror', (e) => errors.push(label + ' ' + String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) errors.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
  };
  const lock = (page) => page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(base + '/api/contact')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    if (u.startsWith(base)) return route.continue();
    blocked.push(new URL(u).host); return route.abort();
  });

  for (const w of [320, 390, 768, 1024, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w >= 1000 ? 900 : 844 } });
    for (const [lang, url] of PAGES) {
      const page = await ctx.newPage();
      track(page, lang + w); await lock(page);
      await page.goto(base + url, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const m = await inspect(page);
      out.overflowX[w + lang] = m.overflowX;
      if (w === 390) out.perPage[lang] = m;
      await page.close();
    }
    await ctx.close();
  }

  for (const [w, h, dpr, lang, url, name] of [[390, 844, 2, 'en', '/contact/', 'contact-390.png'], [1440, 900, 1, 'en', '/contact/', 'contact-1440.png'], [390, 844, 2, 'es', '/es/contacto/', 'contact-es-390.png']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    track(page, name); await lock(page);
    await page.goto(base + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // walk the page so the lazy image loads and the marks draw on
    const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= H; y += 250) { await page.evaluate((Y) => window.scrollTo({ top: Y, behavior: 'instant' }), y); await page.waitForTimeout(80); }
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(OUT, name.replace('.png', '-top.png')) });
    await page.screenshot({ path: path.join(OUT, name), fullPage: true, timeout: 60000 });
    if (name === 'contact-390.png') {
      // form: local fake send only
      await page.fill('#c-name', 'Maria'); await page.fill('#c-reach', '978 555 0100');
      await page.locator('form.cform button[type=submit]').click();
      // a confirmed note now goes to the thank-you page, which shows the note back
      await page.waitForURL(/[/]thanks/, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(600);
      out.formFakeSendOk = /[/]thanks/.test(page.url()) && await page.locator('[data-note].has-note').count() === 1;
    }
    await ctx.close();
  }
  await browser.close();
  srv.close();
  out.consoleErrors = errors;
  out.blockedExternalRequests = [...new Set(blocked)];
  const en = out.perPage.en, es = out.perPage.es;
  out.checks = {
    noOverflow: Object.values(out.overflowX).every((v) => v === false) && Object.keys(out.overflowX).length === 10,
    zeroConsoleErrors: errors.length === 0,
    oneH1: en.h1Count === 1 && es.h1Count === 1,
    allLabelled: en.unlabelled.length === 0 && es.unlabelled.length === 0,
    wordsEn140: en.words <= 140,
    noOldAssets: [en, es].every((p) => !p.assets.some((a) => /styles\.css|site\.js|fonts\.googleapis/.test(a))),
    noInlineStyle: en.inlineStyleCount === 0 && es.inlineStyleCount === 0,
    formFakeSend: out.formFakeSendOk === true,
  };
  out.pass = Object.values(out.checks).every(Boolean);
  fs.writeFileSync(path.join(OUT, 'shoot-contact.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  if (!out.pass) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
