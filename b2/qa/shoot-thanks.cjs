// The note form's hand-off to the thank-you page, end to end on built files. Nothing leaves localhost:
// /api/contact is answered by a fake ({ ok, redirect }) and every outside request is aborted.
// node b2/qa/shoot-thanks.cjs   -> b2/qa/shoot-thanks.json + thanks-*.png, exit 1 on any failed check
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    if (!path.extname(p)) p += '.html'; // clean URLs, as on the live host
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) { res.writeHead(404).end(); return; }
    fs.readFile(file, (err, buf) => { if (err) { res.writeHead(404).end('not found'); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf); });
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});
(async () => {
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const out = { runs: {}, errors: [] };
  const run = async (key, { width, start, redirect, name, biz, reach, need, shot, mode }) => {
    const ctx = await browser.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, deviceScaleFactor: width < 600 ? 2 : 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const posts = [];
    await page.addInitScript(() => { window.__ev = JSON.parse(sessionStorage.getItem('__ev') || '[]'); window.plausible = (n, o) => { window.__ev.push([n, o && o.props]); sessionStorage.setItem('__ev', JSON.stringify(window.__ev)); }; });
    page.on('pageerror', (e) => out.errors.push(key + ': ' + e.message));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== base) return route.abort();
      if (u.pathname === '/api/contact') {
        posts.push(route.request().postData() || '');
        if (mode === 'fallback') return route.fulfill({ status: 404, body: 'nope' });
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, redirect }) });
      }
      return route.continue();
    });
    const r = {};
    await page.goto(base + start, { waitUntil: 'load' });
    if (mode !== 'direct') {
      await page.locator('#c-name').scrollIntoViewIfNeeded();
      await page.locator('#c-name').click(); await page.keyboard.type(name);
      if (biz) { await page.locator('#c-biz').click(); await page.keyboard.type(biz); }
      if (need) await page.locator('.needs .pick').nth(need).click();
      await page.locator('#c-reach').click(); await page.keyboard.type(reach);
      await page.waitForTimeout(700);
      await page.locator('.cform .send').click();
      if (mode === 'fallback') {
        // the function is missing and the outside fallback is aborted here: the form must show its error and stay put
        await page.waitForTimeout(2500);
        out.runs[key] = { stayed: !/thanks|gracias/.test(page.url()), errorShown: await page.locator('.cform .bad').isVisible() };
        await ctx.close(); return;
      }
      await page.waitForURL(/thanks|gracias/, { timeout: 15000 });
      r.posted = posts.length; r.postHasMessage = /name="message"/.test(posts[0] || '');
    }
    await page.waitForTimeout(900);
    r.url = page.url().replace(base, '');
    r.h1 = (await page.textContent('h1')).trim();
    r.note = (await page.textContent('[data-note-text]')).trim();
    r.hasNote = await page.locator('[data-note].has-note').count() === 1;
    r.cleared = await page.evaluate(() => sessionStorage.getItem('ic-note') === null);
    r.events = await page.evaluate(() => window.__ev);
    r.overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    r.telHref = await page.getAttribute('.tl-thx .call', 'href');
    r.callBottom = Math.round(await page.evaluate(() => document.querySelector('.tl-thx .call').getBoundingClientRect().bottom));
    r.noteBottom = Math.round(await page.evaluate(() => document.querySelector('.tl-got').getBoundingClientRect().bottom));
    r.viewportH = page.viewportSize().height;
    if (shot) { await page.screenshot({ path: path.join(__dirname, 'thanks-' + shot + '-top.png') }); await page.screenshot({ path: path.join(__dirname, 'thanks-' + shot + '-full.png'), fullPage: true }); }
    out.runs[key] = r; await ctx.close();
  };
  await run('en390', { width: 390, start: '/index.html', redirect: '/thanks?topic=project', name: 'Maria', biz: 'Lopez Hair Studio', reach: 'maria@example.com', need: 0, shot: 'note-390' });
  await run('en1440', { width: 1440, start: '/contact/index.html', redirect: '/thanks?topic=project', name: 'Dave', biz: 'Dave Heating', reach: '978 555 0100', need: 2, shot: 'note-1440' });
  await run('es390', { width: 390, start: '/es/contacto/index.html', redirect: '/es/gracias?topic=project', name: 'Ana', biz: '', reach: 'ana@example.com', need: 1, shot: 'note-es-390' });
  await run('long390', { width: 390, start: '/index.html', redirect: '/thanks?topic=project', name: 'Christopher Montgomery-Fitzgerald', biz: 'Montgomery-Fitzgerald Plumbing, Heating and Air Conditioning', reach: 'c@example.com', need: 3, shot: 'note-long-390' });
  await run('fallback', { width: 390, start: '/index.html', mode: 'fallback', name: 'Sam', biz: '', reach: 'sam@example.com', need: 0 });
  await run('direct', { width: 390, start: '/thanks', mode: 'direct', shot: 'plain-390' });
  await run('directPaid', { width: 390, start: '/thanks?topic=support', mode: 'direct' });
  await browser.close(); srv.close();
  const R = out.runs;
  const quote = (r) => (r.events || []).filter((e) => e[0] === 'Quote Submitted').length === 1;
  out.checks = {
    noteShownEn: R.en390.hasNote && /Maria/.test(R.en390.note) && /Lopez Hair Studio/.test(R.en390.note) && R.en390.cleared,
    noteShownDesktop: R.en1440.hasNote && /Dave/.test(R.en1440.note),
    noteShownEs: R.es390.hasNote && /Ana/.test(R.es390.note) && /gracias/.test(R.es390.url),
    titleStaysDefaultWithNote: R.en390.h1 === R.direct.h1,
    plainFallbackText: !R.direct.hasNote && R.direct.note.length > 5,
    paidSwapStillWorks: R.directPaid.h1 !== R.direct.h1,
    oneConversionEach: quote(R.en390) && quote(R.en1440) && quote(R.es390) && quote(R.direct),
    failedSendStaysOnForm: R.fallback.stayed && R.fallback.errorShown,
    noOverflow: Object.values(R).every((r) => r.overflow === undefined || r.overflow <= 0),
    phoneLink: R.en390.telHref === 'tel:+19782281183',
    noPageErrors: out.errors.length === 0,
  };
  fs.writeFileSync(path.join(__dirname, 'shoot-thanks.json'), JSON.stringify(out, null, 1));
  const bad = Object.entries(out.checks).filter(([, v]) => !v).map(([k]) => k);
  console.log(JSON.stringify({ checks: out.checks, failed: bad, errors: out.errors, fold390: { call: R.en390.callBottom, note: R.en390.noteBottom, h: R.en390.viewportH } }, null, 1));
  process.exit(bad.length ? 1 : 0);
})();
