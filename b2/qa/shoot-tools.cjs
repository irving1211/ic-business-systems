// Serves the project root locally, checks and shoots the tool pages, writes b2/qa/shoot-tools.json.
// Every network call that leaves localhost is intercepted: the guide endpoint gets a fake 200 JSON, everything else is aborted.
// node b2/qa/shoot-tools.cjs
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain' };
const PAGES = [
  ['audit', '/audit.html'],
  ['audit-es', '/es/audit.html'],
  ['thanks', '/thanks.html'],
  ['404', '/404.html'],
  ['guide', '/guides/google-profile-checklist.html'],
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
  const paper = [239, 233, 218];
  let minContrast = 99; const lowContrast = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement;
    if (el.closest('script,style,noscript,[hidden],[aria-hidden="true"],.call,.skip,option')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const bg = el.closest('.cnote') ? paper : ground;
    const lg = lum(bg);
    const r = rgb(cs.color); const am = cs.color.match(/^rgba\(.*,\s*([\d.]+)\)$/); const a = am ? parseFloat(am[1]) : 1;
    const mix = r.map((c, i) => c * a + bg[i] * (1 - a));
    const l = lum(mix); const cr = (Math.max(l, lg) + 0.05) / (Math.min(l, lg) + 0.05);
    if (cr < minContrast) minContrast = cr;
    if (cr < 4.5) lowContrast.push(el.tagName + '.' + el.className + ' ' + t.slice(0, 30) + ' ' + cr.toFixed(2));
  }
  const small = [];
  if (PHONE) {
    for (const el of document.querySelectorAll('a[href],button,summary,input,select,textarea')) {
      if (el.closest('[hidden],.skip,.hp')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.height < 43.5) small.push(el.tagName + '.' + el.className + ' "' + (el.textContent || '').trim().slice(0, 24) + '" h=' + r.height.toFixed(1));
    }
  }
  const unlabelled = [];
  for (const el of document.querySelectorAll('input:not([type=hidden]),select,textarea')) {
    const ok = (el.labels && el.labels.length) || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
    if (!ok) unlabelled.push(el.tagName + '#' + el.id + '[' + el.name + ']');
  }
  return {
    overflowX: de.scrollWidth > de.clientWidth || document.body.scrollWidth > de.clientWidth,
    h1Count: document.querySelectorAll('h1').length,
    minContrast: Math.round(minContrast * 100) / 100, lowContrast: lowContrast.slice(0, 6),
    smallTargets: small.slice(0, 8), smallCount: small.length,
    unlabelled,
    oldAssets: [...document.querySelectorAll('link[href],script[src]')].map((e) => e.href || e.src).filter((u) => /styles\.css|\/site\.js|audit\.css|fonts\.googleapis/.test(u)),
  };
}, phone);

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const out = { pages: {}, behaviour: {}, errors: [], externalHits: [], guideRequests: [] };

  // network guard: nothing leaves localhost. The guide endpoint answers a fake 200 JSON.
  const guard = async (ctx) => {
    await ctx.route('**/*', async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.startsWith(base) || url.startsWith('data:')) return route.continue();
      if (/\/api\/leads\/public/.test(url)) {
        out.guideRequests.push({ method: req.method(), url, body: req.postData() ? req.postData().slice(0, 400) : null });
        const cors = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        return route.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ ok: true }) });
      }
      out.externalHits.push(req.method() + ' ' + url.slice(0, 80));
      return route.abort();
    });
  };
  const track = (page, label) => {
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_(FAILED|BLOCKED|NAME|INTERNET|CONNECTION)|Failed to load resource: net::/.test(m.text())) out.errors.push(label + ' ' + m.text()); });
    page.on('pageerror', (e) => out.errors.push(label + ' ' + String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) out.errors.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
  };
  const open = async (browser, w, url, label, extra = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: w >= 1000 ? 900 : 844 }, ...extra });
    await guard(ctx);
    const page = await ctx.newPage();
    track(page, label);
    await page.goto(base + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    return { ctx, page };
  };

  for (const [name, url] of PAGES) {
    out.pages[name] = {};
    for (const w of [320, 390, 768, 1024, 1440]) {
      const { ctx, page } = await open(browser, w, url, name + '@' + w);
      out.pages[name][w] = await measure(page, w <= 768);
      await ctx.close();
    }
  }

  // ---- behaviour (a): self-check, EN and ES, fully in the browser ----
  const runAudit = async (key, url, w, shotPrefix) => {
    const { ctx, page } = await open(browser, w, url, key + ' audit@' + w, w >= 1000 ? { reducedMotion: 'reduce' } : { deviceScaleFactor: 2 });
    if (shotPrefix && w < 1000) { await page.waitForTimeout(1200); await page.screenshot({ path: path.join(OUT, 'tools-' + shotPrefix + '-top.png') }); }
    // empty submit first: errors list shows, results stay hidden
    await page.click('#audit-form button[type=submit]');
    const errShown = await page.evaluate(() => !document.getElementById('audit-errors').hidden && document.querySelectorAll('#audit-errors li').length);
    await page.fill('#a-biz', 'Test Plumbing Co');
    await page.fill('#a-url', 'https://example.com');
    await page.selectOption('#a-niche', 'plumbing');
    await page.check('input[name=phoneVisible]');
    await page.check('input[name=trustProof]');
    await page.check('input[name=formFriction][value=medium]');
    if (shotPrefix && w < 1000) {
      await page.evaluate(() => document.getElementById('audit-form').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, 'tools-' + shotPrefix + '-form.png') });
      await page.evaluate(() => document.querySelector('.tl-set').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, 'tools-' + shotPrefix + '-checks.png') });
    }
    await page.click('#audit-form button[type=submit]');
    await page.waitForFunction(() => !document.getElementById('audit-results').hidden);
    await page.waitForTimeout(1800);
    const res = await page.evaluate(() => ({
      score: document.getElementById('result-score').textContent,
      priority: document.getElementById('result-priority').textContent,
      leak: document.getElementById('result-top-leak-issue').textContent.slice(0, 60),
      findings: document.querySelectorAll('#result-findings li').length,
      sendHref: document.getElementById('cta-send').getAttribute('href'),
      errorsHidden: document.getElementById('audit-errors').hidden,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    }));
    res.emptySubmitErrors = errShown;
    if (shotPrefix) {
      await page.evaluate(() => document.getElementById('audit-results').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(OUT, 'tools-' + shotPrefix + '-results.png') });
      if (w < 1000) {
        await page.evaluate(() => document.getElementById('result-findings').scrollIntoView({ block: 'center' }));
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(OUT, 'tools-' + shotPrefix + '-findings.png') });
        await page.evaluate(() => document.querySelector('.tl-cta').scrollIntoView({ block: 'center' }));
        await page.waitForTimeout(1200);
        await page.screenshot({ path: path.join(OUT, 'tools-' + shotPrefix + '-cta.png') });
      }
    }
    await ctx.close();
    return res;
  };
  out.behaviour.auditEn = await runAudit('en', '/audit.html', 390, 'audit-390');
  out.behaviour.auditEs = await runAudit('es', '/es/audit.html', 390, 'audit-es-390');
  out.behaviour.auditEn1440 = await runAudit('en1440', '/audit.html', 1440, 'audit-1440');

  // ---- behaviour (b): guide form, endpoint intercepted ----
  const runGuide = async (w, shots) => {
    const { ctx, page } = await open(browser, w, '/guides/google-profile-checklist.html', 'guide form@' + w, w >= 1000 ? { reducedMotion: 'reduce' } : { deviceScaleFactor: 2 });
    const before = out.guideRequests.length;
    await page.fill('#g-name', 'Test Person');
    await page.fill('#g-email', 'not-an-email');
    await page.fill('#g-phone', '978-555-0100');
    await page.click('.guide-form button[type=submit]');
    const bad = await page.evaluate(() => { const e = document.getElementById('g-email-err'); return { visible: !e.hidden, text: e.textContent, invalid: document.getElementById('g-email').getAttribute('aria-invalid'), formHidden: document.querySelector('[data-guide-form]').hidden, doneHidden: document.querySelector('[data-guide-done]').hidden }; });
    const sentOnBad = out.guideRequests.length - before;
    if (shots) {
      await page.evaluate(() => document.querySelector('.tl-gcard').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, 'tools-guide-390-error.png') });
    }
    await page.fill('#g-email', 'test@example.com');
    await page.click('.guide-form button[type=submit]');
    await page.waitForFunction(() => !document.querySelector('[data-guide-done]').hidden, null, { timeout: 8000 });
    await page.waitForTimeout(500);
    const done = await page.evaluate(() => { const a = document.querySelector('[data-guide-download]'); return { formHidden: document.querySelector('[data-guide-form]').hidden, doneVisible: !document.querySelector('[data-guide-done]').hidden, href: a.getAttribute('href'), file: a.dataset.file, hrefMatches: a.getAttribute('href') === a.dataset.file, cls: a.className, h: Math.round(a.getBoundingClientRect().height) }; });
    if (shots) {
      await page.evaluate(() => document.querySelector('.tl-gcard').scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, 'tools-guide-390-done.png') });
    }
    await ctx.close();
    return { bad, sentOnBad, done, requestsSent: out.guideRequests.length - before };
  };
  out.behaviour.guide = await runGuide(390, true);
  out.behaviour.guide1440 = await runGuide(1440, false);

  // ---- behaviour (c): thank-you topic swap ----
  {
    const { ctx, page } = await open(browser, 390, '/thanks.html', 'thanks default');
    const h1a = await page.textContent('h1');
    await page.goto(base + '/thanks.html?topic=project', { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const h1b = await page.textContent('h1');
    const lede = await page.textContent('.thanks-lede');
    const es = await page.goto(base + '/es/gracias.html?topic=project', { waitUntil: 'load' });
    await page.waitForTimeout(300);
    out.behaviour.thanks = { defaultH1: h1a, projectH1: h1b, swapped: h1a !== h1b, lede: lede.slice(0, 80), esStatus: es.status(), esProjectH1: await page.textContent('h1') };
    await ctx.close();
  }

  // ---- screenshots: 390 for thanks, 404, guide; 1440 for guide and 404 ----
  const shot390 = async (name, url, steps) => {
    const { ctx, page } = await open(browser, 390, url, name + ' shots390', { deviceScaleFactor: 2 });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, 'tools-' + name + '-390-top.png') });
    for (const [label, sel] of steps) {
      await page.evaluate((S) => { const el = document.querySelector(S); const r = el.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top - 40, behavior: 'instant' }); }, sel);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(OUT, 'tools-' + name + '-390-' + label + '.png') });
    }
    await ctx.close();
  };
  await shot390('thanks', '/thanks.html', []);
  await shot390('404', '/404.html', []);
  await shot390('guide', '/guides/google-profile-checklist.html', [['cover', '.tl-cover'], ['form', '.tl-gcard'], ['inside', '.tl-copy'], ['who', '.tl-who']]);
  for (const [name, url] of [['guide', '/guides/google-profile-checklist.html'], ['thanks', '/thanks.html'], ['404', '/404.html']]) {
    const { ctx, page } = await open(browser, 1440, url, name + ' shots1440', { reducedMotion: 'reduce' });
    await page.screenshot({ path: path.join(OUT, 'tools-' + name + '-1440-top.png') });
    if (name === 'guide') await page.screenshot({ path: path.join(OUT, 'tools-guide-1440-full.png'), fullPage: true });
    await ctx.close();
  }
  { // audit 1440 top
    const { ctx, page } = await open(browser, 1440, '/audit.html', 'audit shots1440', { reducedMotion: 'reduce' });
    await page.screenshot({ path: path.join(OUT, 'tools-audit-1440-top.png') });
    await ctx.close();
  }

  await browser.close();
  srv.close();

  // verdict
  let ok = out.errors.length === 0;
  const b = out.behaviour;
  const checks = {
    auditEn: b.auditEn.score && /^\d+$/.test(b.auditEn.score) && b.auditEn.findings === 5 && b.auditEn.emptySubmitErrors > 0,
    auditEs: b.auditEs.score && /^\d+$/.test(b.auditEs.score) && b.auditEs.findings === 5,
    audit1440: /^\d+$/.test(b.auditEn1440.score) && b.auditEn1440.findings === 5,
    guideBad: b.guide.bad.visible && b.guide.bad.invalid === 'true' && b.guide.sentOnBad === 0 && !b.guide.bad.formHidden,
    guideDone: b.guide.done.doneVisible && b.guide.done.formHidden && b.guide.done.hrefMatches && !!b.guide.done.href,
    guide1440: b.guide1440.done.doneVisible && b.guide1440.done.hrefMatches,
    thanksSwap: b.thanks.swapped,
  };
  out.checks = checks;
  for (const [k, v] of Object.entries(checks)) if (!v) ok = false;
  for (const [name, byW] of Object.entries(out.pages)) {
    for (const [w, m] of Object.entries(byW)) {
      if (m.overflowX || m.h1Count !== 1 || m.minContrast < 4.5 || m.smallCount || m.oldAssets.length || m.unlabelled.length) { ok = false; out.pages[name][w].FAIL = true; }
    }
  }
  out.pass = ok;
  fs.writeFileSync(path.join(OUT, 'shoot-tools.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(ok ? 'PASS' : 'FAIL', 'errors', out.errors.length);
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
