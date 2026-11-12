// Header logo close-ups. node b2/qa/shoot-logo.cjs
const path = require('path'); const fs = require('fs'); const http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; if (!path.extname(p)) p += '.html'; fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  for (const [name, url, w] of [['home-320', '/', 320], ['home-360', '/', 360], ['home-390', '/', 390], ['home-1440', '/', 1440], ['contact-390', '/contact/', 390], ['plumbers-1440', '/websites-for-plumbers-hvac/', 1440], ['work-390', '/work/', 390]]) {
    const page = await browser.newPage({ viewport: { width: w, height: 700 }, deviceScaleFactor: 2 });
    await page.route('**/*', (r) => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
    await page.goto(base + url, { waitUntil: 'load' }); await page.waitForTimeout(1750);
    await page.screenshot({ path: path.join(__dirname, 'logo-' + name + '.png'), clip: { x: 0, y: 0, width: Math.min(w, 700), height: 120 } });
    await page.close();
  }
  await browser.close(); srv.close();
})();
