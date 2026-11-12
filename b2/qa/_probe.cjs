// one-off: iPhone-size WebKit with touch. Tap the demo phone, scroll inside it, shoot; then the dental tab tour; then Prices.
const { webkit, devices } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await webkit.launch(); const c = await b.newContext({ ...devices['iPhone 13'] }); const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/');
  await p.evaluate(() => document.querySelector('#demos .d-stage').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(5600);
  const out = {};
  await p.tap('.dph .dlive.on');
  await p.waitForTimeout(300);
  out.free = await p.evaluate(() => document.querySelector('.dph .dlive.on').classList.contains('is-free'));
  for (const y of [300, 900, 1500]) { await p.evaluate((Y) => { document.querySelector('.dph .dlive.on').scrollTop = Y; }, y); await p.waitForTimeout(350); }
  out.schoolScrollTop = await p.evaluate(() => document.querySelector('.dph .dlive.on').scrollTop);
  await p.screenshot({ path: path.join(__dirname, 'wk-390-school-scrolled.png') });
  await p.tap('#dt1'); await p.waitForTimeout(2200);
  out.dentalAt2s = await p.evaluate(() => [...document.querySelectorAll('.dlive.on')].map((v) => Math.round(v.scrollTop)));
  await p.screenshot({ path: path.join(__dirname, 'wk-390-dental-stop1.png') });
  await p.waitForTimeout(2200);
  out.dentalAt4s = await p.evaluate(() => [...document.querySelectorAll('.dlive.on')].map((v) => Math.round(v.scrollTop)));
  await p.screenshot({ path: path.join(__dirname, 'wk-390-dental-stop2.png') });
  await p.evaluate(() => document.querySelector('.p-school').scrollIntoView({ block: 'center' })); await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(__dirname, 'wk-390-prices-school.png') });
  out.errs = errs; console.log(JSON.stringify(out));
  await b.close(); srv.close();
});
