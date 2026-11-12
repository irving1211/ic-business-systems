// The note form when the mail path is slow or dead. Nothing leaves localhost: every outside request is faked or held.
// node b2/qa/shoot-slow-send.cjs   (takes about a minute: one case waits out the 45 s limit)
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
    if (!path.extname(p)) p += '.html';
    fs.readFile(path.join(ROOT, p), (err, buf) => { if (err) { res.writeHead(404).end('not found'); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf); });
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  // api: 'missing' (503 not_configured) | 'hang'.  backup: ms before it answers ok, or 'hang'
  const run = async ({ api, backup, watchMs }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.route('**/*', async (route) => {
      const u = new URL(route.request().url());
      if (u.origin === base && u.pathname === '/api/contact') {
        if (api === 'hang') return; // never answered
        return route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"error":"not_configured"}' });
      }
      if (u.hostname === 'formsubmit.co') {
        if (backup === 'hang') return;
        await wait(backup);
        return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"success":"true"}' });
      }
      if (u.origin !== base) return route.abort();
      return route.continue();
    });
    await page.goto(base + '/contact/index.html', { waitUntil: 'load' });
    await page.locator('#c-name').click(); await page.keyboard.type('Maria');
    await page.locator('#c-reach').click(); await page.keyboard.type('maria@example.com');
    const t0 = Date.now();
    await page.locator('.cform .send').click();
    const r = { labels: [] };
    while (Date.now() - t0 < watchMs) {
      await wait(1000);
      if (/thanks/.test(page.url())) { r.thanksAfterS = Math.round((Date.now() - t0) / 1000); break; }
      const label = (await page.locator('.cform .send span').textContent({ timeout: 500 }).catch(() => '')).trim();
      if (label && r.labels[r.labels.length - 1] !== label) r.labels.push(label);
      if (await page.locator('.cform .bad').isVisible({ timeout: 500 }).catch(() => false)) { r.errorAfterS = Math.round((Date.now() - t0) / 1000); r.buttonUsable = !(await page.locator('.cform .send').isDisabled()); break; }
    }
    await ctx.close(); return r;
  };
  const out = {};
  out.slowBackup = await run({ api: 'missing', backup: 8000, watchMs: 30000 });
  out.deadFunction = await run({ api: 'hang', backup: 500, watchMs: 30000 });
  out.deadBackup = await run({ api: 'missing', backup: 'hang', watchMs: 60000 });
  await browser.close(); srv.close();
  out.checks = {
    slowShowsStillSending: out.slowBackup.labels.includes('Still sending, hold on') && out.slowBackup.thanksAfterS >= 8,
    deadFunctionFallsBack: out.deadFunction.thanksAfterS >= 12 && out.deadFunction.thanksAfterS <= 20,
    deadBackupShowsError: out.deadBackup.errorAfterS >= 44 && out.deadBackup.errorAfterS <= 52 && out.deadBackup.buttonUsable === true,
  };
  console.log(JSON.stringify(out, null, 1));
  process.exit(Object.values(out.checks).every(Boolean) ? 0 : 1);
})();
