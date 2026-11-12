// Final pass over every built page on a deployed address (so the real security headers apply).
// node b2/qa/crawl-all.cjs [base]   default base = the preview. Read-only: loads pages, submits nothing.
const path = require('path');
const fs = require('fs');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const BASE = (process.argv[2] || 'https://redesign-preview.icbusinesssystems.pages.dev').replace(/\/$/, '');
const walk = (d, out = []) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p, out); else if (f.name.endsWith('.html')) out.push(p); } return out; };
const pages = walk(path.join(ROOT, 'dist')).map((p) => '/' + path.relative(path.join(ROOT, 'dist'), p).replace(/\\/g, '/').replace(/index\.html$/, '').replace(/\.html$/, '')).sort();
(async () => {
  const browser = await chromium.launch();
  const report = []; const links = new Map(); const assets = new Set();
  for (const w of [390, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 900 } });
    for (const p of pages) {
      const page = await ctx.newPage(); const errs = [];
      page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 220)); });
      page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 220)));
      page.on('requestfailed', (r) => { const u = r.url(); if (!/google-analytics|googletagmanager|plausible|cloudflareinsights/.test(u)) errs.push('failed: ' + u + ' ' + (r.failure() || {}).errorText); });
      page.on('response', (r) => { if (r.status() >= 400 && !/google-analytics|plausible/.test(r.url())) errs.push('http ' + r.status() + ': ' + r.url()); });
      const resp = await page.goto(BASE + p, { waitUntil: 'load', timeout: 60000 }).catch((e) => { errs.push('goto: ' + e.message.slice(0, 120)); });
      const want404 = p === '/404';
      if (resp && resp.status() !== 200 && !want404) errs.push('status ' + resp.status());
      // scroll through so lazy images load
      await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
      await page.waitForTimeout(500);
      const info = await page.evaluate(() => {
        const de = document.documentElement;
        const over = de.scrollWidth - de.clientWidth;
        const wide = []; if (over > 1) for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.right > de.clientWidth + 1 && getComputedStyle(el).position !== 'fixed') { wide.push((el.tagName + '.' + String(el.className).slice(0, 40) + ' right=' + Math.round(r.right))); if (wide.length > 4) break; } }
        const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc);
        const hrefs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'));
        const fontsBad = [...document.fonts].filter((f) => f.status === 'error').map((f) => f.family);
        const fontsOk = [...document.fonts].filter((f) => f.status === 'loaded').length;
        const h1 = document.querySelectorAll('h1').length;
        const raw = (document.body.innerText.match(/\{\{[^}]*\}\}|undefined|\[object Object\]|NaN/g) || []).slice(0, 5);
        return { over, wide, imgs, hrefs, fontsBad, fontsOk, h1, raw, title: document.title, lang: de.lang, canon: (document.querySelector('link[rel=canonical]') || {}).href || '' };
      });
      for (const h of info.hrefs) { if (!links.has(h)) links.set(h, p); }
      const bad = [...errs];
      if (info.over > 1) bad.push('overflow ' + info.over + 'px: ' + info.wide.join(' | '));
      if (info.imgs.length) bad.push('broken images: ' + info.imgs.join(', '));
      if (info.fontsBad.length) bad.push('fonts failed: ' + info.fontsBad.join(', '));
      if (!info.fontsOk) bad.push('no web font loaded');
      if (info.h1 !== 1) bad.push('h1 count ' + info.h1);
      if (info.raw.length) bad.push('raw text: ' + info.raw.join(' '));
      if (!info.title) bad.push('no title');
      report.push({ w, p, lang: info.lang, title: info.title, canon: info.canon, bad: [...new Set(bad)] });
      await page.close();
    }
    await ctx.close();
  }
  // every internal link answers 200
  const ctx = await browser.newContext(); const linkBad = [];
  for (const [h, from] of links) {
    if (/^(mailto:|tel:|sms:|#)/.test(h)) continue;
    let u; try { u = new URL(h, BASE + from); } catch { linkBad.push('unparsable ' + h + ' on ' + from); continue; }
    const internal = u.origin === BASE || u.hostname === 'icbusinesssystems.com' || u.hostname === 'www.icbusinesssystems.com';
    if (!internal) { assets.add(u.href); continue; }
    const t = BASE + u.pathname + u.search;
    const r = await ctx.request.get(t, { maxRedirects: 5 }).catch((e) => ({ status: () => 0 }));
    if (r.status() !== 200) linkBad.push(r.status() + ' ' + h + ' (on ' + from + ')');
    else if (u.hash && /text\/html/.test(r.headers()['content-type'] || '')) { const body = await r.text(); const id = u.hash.slice(1); if (!new RegExp('id="' + id + '"').test(body)) linkBad.push('missing anchor ' + h + ' (on ' + from + ')'); }
  }
  await browser.close();
  const failing = report.filter((r) => r.bad.length);
  console.log(JSON.stringify({ base: BASE, pages: pages.length, checked: report.length, failing, linkBad, external: [...assets].sort() }, null, 1));
  process.exit(failing.length || linkBad.length ? 1 : 0);
})();
