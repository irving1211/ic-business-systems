// node b2/qa/lh.cjs [/es/]
// Lighthouse mobile x3 on the built home page, served locally WITH gzip (the live host compresses text,
// so an uncompressed local server understates the score). Prints each run and the median.
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const { execFile } = require('child_process');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(__dirname, 'floor');
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(ROOT, p), (e, b) => {
    if (e) { res.writeHead(404).end('nf'); return; }
    const ext = path.extname(p), h = { 'Content-Type': T[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=3600' };
    if (/\.(html|css|js|svg)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { h['Content-Encoding'] = 'gzip'; b = zlib.gzipSync(b); }
    res.writeHead(200, h); res.end(b);
  });
});
srv.listen(0, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:' + srv.address().port + (process.argv[2] || '/');
  const tag = (process.argv[2] || '/').includes('es') ? 'es' : 'en';
  const runs = [];
  for (let i = 1; i <= 3; i++) {
    const out = path.join(OUT, `lh2-${tag}-${i}.json`);
    // async on purpose: a blocking call here would freeze the server in this same process
    await new Promise((done) => execFile(process.execPath, ['D:/AgenticHub/tools/node/node_modules/lighthouse/cli/index.js', url, '--form-factor=mobile', '--output=json', '--output-path=' + out, '--quiet',
      '--blocked-url-patterns=*googletagmanager*', '--blocked-url-patterns=*plausible*', '--chrome-flags=--headless=new'],
      { env: { ...process.env, CHROME_PATH: chromium.executablePath() }, timeout: 150000 }, () => done())); // exit code ignored: the JSON decides
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs < Date.now() - 200000) fs.unlinkSync(out);
    if (!fs.existsSync(out)) { runs.push({ i, error: 'no report' }); continue; }
    const l = JSON.parse(fs.readFileSync(out, 'utf8'));
    runs.push({ i, perf: Math.round(l.categories.performance.score * 100), lcp: l.audits['largest-contentful-paint'].displayValue, fcp: l.audits['first-contentful-paint'].displayValue, tbt: l.audits['total-blocking-time'].displayValue, cls: l.audits['cumulative-layout-shift'].displayValue });
  }
  const ok = runs.filter((r) => r.perf != null).map((r) => r.perf).sort((a, b) => a - b);
  console.log(JSON.stringify({ url, runs, median: ok.length ? ok[Math.floor(ok.length / 2)] : null }, null, 1));
  srv.close();
});
