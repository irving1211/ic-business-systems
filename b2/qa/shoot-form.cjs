// node b2/qa/shoot-form.cjs
// Shoots the note form (EN 390 + 1440, ES 390), runs axe on the whole page, and checks the message the form
// would send. Nothing leaves the machine: /api/contact is answered locally, every other host is blocked.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const axeSrc = fs.readFileSync('D:/AgenticHub/tools/worldgen/node_modules/axe-core/axe.min.js', 'utf8');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404).end('nf'); return; } res.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); res.end(b); });
});
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch();
  const out = { axe: [], sent: null, blocked: [], overflow: [] };
  for (const [lang, url, w] of [['en', '/', 390], ['en', '/', 1440], ['es', '/es/', 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.route('**/*', (route) => {
      const u = route.request().url();
      if (u.startsWith(base + '/api/contact')) { out.sent = route.request().postData(); return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); }
      if (u.startsWith(base)) return route.continue();
      out.blocked.push(new URL(u).host); return route.abort();
    });
    await p.goto(base + url); await p.evaluate(() => document.fonts.ready);
    await p.locator('#contact form').scrollIntoViewIfNeeded();
    await p.fill('#c-name', 'Maria'); await p.fill('#c-biz', 'Lopez Tile');
    await p.locator('.pick').nth(1).click();
    await p.locator('#contact form').screenshot({ path: path.join(__dirname, `form-${lang}-${w}.png`) });
    out.overflow.push({ lang, w, x: await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth) });
    await p.evaluate(axeSrc);
    const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }));
    out.axe.push({ lang, w, violations: r.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(' ')) })) });
    if (lang === 'en' && w === 390) {
      // empty reach -> error shows; then a phone number -> local fake send
      await p.locator('#contact form button[type=submit]').click();
      out.errShown = await p.locator('#c-reach-err').isVisible();
      await p.locator('#contact form').screenshot({ path: path.join(__dirname, 'form-en-390-error.png') });
      await p.fill('#c-reach', '978 555 0100');
      await p.locator('#contact form button[type=submit]').click();
      await p.locator('#contact form .ok').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
      out.okShown = await p.locator('#contact form .ok').isVisible();
    }
    await ctx.close();
  }
  out.blocked = [...new Set(out.blocked)];
  console.log(JSON.stringify(out, null, 1));
  await b.close(); srv.close();
})();
