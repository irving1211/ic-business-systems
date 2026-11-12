// Serves the project root on a local port, shoots / and /es/, prints the checks as JSON.
// node b2/qa/shoot-home.cjs
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain' };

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

async function measure(page, h) {
  return page.evaluate(async (H) => {
    await document.fonts.ready;
    const de = document.documentElement;
    const overflowX = de.scrollWidth > de.clientWidth || document.body.scrollWidth > de.clientWidth;
    const used = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const fam = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
      if ([...document.fonts].some((f) => f.family.replace(/["']/g, '') === fam && f.status === 'loaded')) used.add(fam);
    }
    let words = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      const t = n.textContent.trim();
      if (!t) continue;
      const el = n.parentElement;
      if (el.closest('script,style,[hidden]')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden="true"]')) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      if (![...r.getClientRects()].some((x) => x.width > 0 && x.height > 0 && x.top < H && x.bottom > 0 && x.right > 0 && x.left < innerWidth)) continue;
      words += t.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
    }
    // the handwritten note is outlines; count its words from its label
    const note = document.querySelector('.note-text');
    if (note) words += note.getAttribute('aria-label').split(/\s+/).length;
    return { overflowX, fontsLoaded: [...used].sort(), wordsFirstScreen: words, h1Count: document.querySelectorAll('h1').length };
  }, h);
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch();
  const out = { overflowX: {} };
  const errors = [], blocked = [];
  const track = (page, label) => {
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_(FAILED|BLOCKED|NAME|INTERNET|CONNECTION)/.test(m.text())) errors.push(label + ' ' + m.text()); });
    page.on('pageerror', (e) => errors.push(label + ' ' + String(e)));
    page.on('requestfailed', (r) => {
      if (!r.url().startsWith(base)) blocked.push(r.url().slice(0, 90));
      else errors.push(label + ' requestfailed ' + r.url());
    });
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) errors.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
  };

  for (const w of [320, 390, 768, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w >= 1000 ? 900 : 844 } });
    const page = await ctx.newPage();
    track(page, 'ov' + w);
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    out.overflowX[w] = (await measure(page, 900)).overflowX;
    const es = await ctx.newPage();
    track(es, 'ov' + w + 'es');
    await es.goto(base + '/es/', { waitUntil: 'load' });
    await es.evaluate(() => document.fonts.ready);
    out.overflowX[w + 'es'] = (await measure(es, 900)).overflowX;
    await ctx.close();
  }

  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    track(page, '390');
    const res = [];
    page.on('response', async (r) => {
      const u = r.url(); const ct = r.headers()['content-type'] || '';
      let len = 0; try { len = (await r.body()).length; } catch (e) { /* aborted */ }
      res.push({ u, ct, len });
    });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1900);
    await page.screenshot({ path: path.join(OUT, 'home-390.png') });
    const m = await measure(page, 844);
    out.h1Count = m.h1Count; out.fontsLoaded = m.fontsLoaded; out.wordsFirstScreen = m.wordsFirstScreen;
    const js = res.filter((x) => /javascript/.test(x.ct));
    out.jsBytesFirstLoad = js.filter((x) => x.u.startsWith(base)).reduce((a, x) => a + x.len, 0);
    out.jsExcluded = js.filter((x) => !x.u.startsWith(base)).map((x) => x.u.split('?')[0] + ' ' + x.len);
    out.fontBytes = res.filter((x) => /font/.test(x.ct)).reduce((a, x) => a + x.len, 0);
    out.imageBytesFirstScreen = res.filter((x) => /image\//.test(x.ct) && x.u.startsWith(base)).reduce((a, x) => a + x.len, 0);
    const hit = await page.evaluate(() => { const el = document.elementFromPoint(340, 500); const p = el && el.closest('.phone'); return p ? p.getAttribute('href') : null; });
    await page.mouse.click(340, 500);
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, 'home-390-rotated.png') });
    const front = await page.evaluate(() => { const p = document.querySelector('.phone[data-slot="c"]'); return { href: p.getAttribute('href'), target: p.getAttribute('target'), rel: p.getAttribute('rel'), label: p.getAttribute('aria-label'), track: p.dataset.track, site: p.dataset.site }; });
    out.rotateCheck = { tappedHref: hit, front, pass: front.href === 'https://sigskitchen.com' && front.target === '_blank' };
    await page.click('.menu-btn');
    out.menuOpen = await page.evaluate(() => ({ expanded: document.querySelector('.menu-btn').getAttribute('aria-expanded'), links: [...document.querySelectorAll('#menu a')].map((a) => a.textContent.trim()) }));
    await ctx.close();
  }
  for (const [w, h, dpr, url, name] of [[1440, 900, 1, '/', 'home-1440.png'], [390, 844, 3, '/es/', 'home-es-390.png'], [768, 1024, 1, '/', 'home-768.png']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    track(page, name);
    await page.goto(base + url, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1900);
    await page.screenshot({ path: path.join(OUT, name) });
    if (name === 'home-1440.png') out.words1440 = (await measure(page, h)).wordsFirstScreen;
    await ctx.close();
  }
  // ---------- scenes 3-6: shots after the motion finished, and their checks ----------
  const centreSel = (page, sel) => page.evaluate((S) => { const el = document.querySelector(S); const r = el.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); }, sel);
  const pageWords = (page) => page.evaluate(() => {
    let words = 0; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = walker.nextNode())) {
      const t = n.textContent.trim(); if (!t) continue;
      const el = n.parentElement;
      if (el.closest('script,style,noscript,[hidden],.hp') || el.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      words += t.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
    }
    const note = document.querySelector('.note-text'); if (note) words += note.getAttribute('aria-label').split(/\s+/).length;
    return words;
  });
  for (const [w, h, dpr, tag] of [[390, 844, 2, '390'], [1440, 900, 1, '1440']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    const page = await ctx.newPage();
    track(page, 'scenes' + tag);
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    for (const [name, sel, wait] of [['demos', '#demos .d-stage', 2000], ['review', '#review .stack', 2800], ['how', '#how .route', 4300], ['prices', '#prices .ladder', 2600], ['about', '#about .about-stage', 2200], ['contact', '#contact .dial', 2400]]) {
      await centreSel(page, sel);
      if (name === 'demos') {
        // the school headline plays EN, ES, HT, PT, EN once: sample which language is up, shoot ES, then shoot the rest state
        const lang = () => page.evaluate(() => [...document.querySelectorAll('.dln')].map((l) => [...l.children].findIndex((c) => c.classList.contains('on'))).join(''));
        const seq = [await lang()];
        await page.waitForTimeout(1750); seq.push(await lang());
        await page.screenshot({ path: path.join(OUT, 'home-' + tag + '-demos-es.png') });
        await page.waitForTimeout(1150); seq.push(await lang());
        await page.waitForTimeout(1150); seq.push(await lang());
        await page.waitForTimeout(1600); seq.push(await lang());
        const loaded = await page.evaluate(() => [...document.querySelectorAll('.dln img, .dbase')].every((i) => i.complete && i.naturalWidth > 1));
        out['liveLang' + tag] = { seq, loaded, pass: seq.join() === '0000,1111,2222,3333,0000' && loaded };
        if (tag === '1440') {
          const b = await page.locator('.mac .dlive.on').boundingBox();
          await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.wheel(0, 500); await page.waitForTimeout(500);
          const st = await page.evaluate(() => [document.querySelector('.mac .dlive.on').scrollTop, window.scrollY]);
          await page.screenshot({ path: path.join(OUT, 'home-1440-demos-scrolled.png') });
          await page.evaluate(() => { document.querySelector('.mac .dlive.on').scrollTop = 0; }); await page.mouse.move(5, 5);
          out.liveWheel = { insideScrollTop: st[0], pass: st[0] > 100 };
        }
      } else await page.waitForTimeout(wait);
      await page.screenshot({ path: path.join(OUT, 'home-' + tag + '-' + name + '.png') });
      if (name === 'demos' && tag === '390') {
        const snap = () => page.evaluate(() => { const o = document.querySelector('.dimg.on'); const i = o.tagName === 'IMG' ? o : o.querySelector('.dbase'); const t = document.querySelector('[role=tab][aria-selected=true]'); return { id: t.id, src: i.src.split('/').pop(), current: i.currentSrc.split('/').pop(), line: document.querySelector('.d-line span:not([hidden])').textContent }; });
        const before = await snap();
        await page.click('#dt1');
        await page.waitForTimeout(900);
        const after = await snap();
        await page.screenshot({ path: path.join(OUT, 'home-390-demos-2.png') });
        const sel = await page.evaluate(() => [...document.querySelectorAll('[role=tab]')].map((t) => t.getAttribute('aria-selected')));
        await page.focus('#dt1'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
        const kb = await page.evaluate(() => document.activeElement.id);
        await page.click('#dt0'); await page.waitForTimeout(500);
        out.demoSwitch = { before, after, ariaSelected: sel, arrowKeyFocus: kb, pass: before.src !== after.src && after.id === 'dt1' && sel.join() === 'false,true,false' && kb === 'dt2' };
      }
      if (name === 'review' && tag === '390') {
        const top = () => page.evaluate(() => document.querySelector('.sheet[data-slot="0"]').getAttribute('aria-label'));
        const t0 = await top();
        const tapEdge = async (slot) => {
          const b = await page.locator('.sheet[data-slot="' + slot + '"]').boundingBox();
          const x = b.x + b.width * 0.08, y = b.y + b.height * 0.5; // 8%: the sliver of a tilted back sheet at mid-height
          const hit = await page.evaluate(([X, Y]) => { const e = document.elementFromPoint(X, Y); const sh = e && e.closest('.sheet'); return sh ? sh.getAttribute('aria-label') : null; }, [x, y]);
          await page.mouse.click(x, y);
          await page.waitForTimeout(800);
          return hit;
        };
        const hit1 = await tapEdge(1);
        const t1 = await top();
        const hit2 = await tapEdge(2);
        out.stackSwap = { first: t0, hit1, afterTap: t1, hit2, third: await top(), pass: t0 !== t1 };
      }
      if (tag === '390' && name === 'how') {
        const k = await page.evaluate(() => document.querySelector('.f1').getAnimations().map((a) => a.currentTime));
        await page.click('[data-replay]');
        await page.waitForTimeout(120);
        const k2 = await page.evaluate(() => ({ go: document.querySelector('.how').classList.contains('go'), t: document.querySelector('.f1').getAnimations().map((a) => a.currentTime) }));
        out.howReplay = { timesBefore: k, after: k2, pass: k2.go && k2.t.length > 0 && Math.max(...k2.t) < 400 && (k.length === 0 || Math.min(...k) > 400) };
      }
      if (tag === '390' && name === 'prices') {
        const btn = page.locator('.rung-btn').nth(2);
        const e0 = await btn.getAttribute('aria-expanded');
        await btn.click();
        const e1 = await btn.getAttribute('aria-expanded');
        const vis = await page.evaluate(() => !document.getElementById('rt3').hidden);
        await btn.click();
        const e2 = await btn.getAttribute('aria-expanded');
        out.pricesOpen = { before: e0, afterTap: e1, termsVisible: vis, afterSecondTap: e2, pass: e0 === 'false' && e1 === 'true' && vis && e2 === 'false' };
      }
      if (tag === '390' && name === 'contact') {
        out.formCheck = await page.evaluate(() => {
          const f = document.querySelector('[data-contact-form]');
          const fields = [...f.querySelectorAll('input:not([type=hidden]):not([tabindex="-1"]),textarea')];
          // note form: 3 blanks (label for) + 5 need choices (wrapping label)
          const labelled = fields.map((i) => !!(i.id && document.querySelector('label[for="' + i.id + '"]')) || !!i.closest('label'));
          const text = fields.filter((i) => i.type === 'text').length, radios = fields.filter((i) => i.type === 'radio').length;
          const btn = f.querySelector('[type=submit]');
          const hidden = [...f.querySelectorAll('input[type=hidden]')].map((i) => i.name);
          return { fields: fields.length, text, radios, allLabelled: labelled.every(Boolean), submitText: btn.textContent.trim(), submitNotGeneric: !/^submit$/i.test(btn.textContent.trim()), hiddenFields: hidden, postingPerformedByTest: false };
        });
        out.formCheck.pass = out.formCheck.text === 3 && out.formCheck.radios === 5 && out.formCheck.allLabelled && out.formCheck.submitNotGeneric && out.formCheck.hiddenFields.includes('_subject');
      }
    }
    if (tag === '1440') out.wordsTotal = await pageWords(page);
    await ctx.close();
  }
  {
    out.anchorsResolve = {};
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    for (const [key, url] of [['en', '/'], ['es', '/es/']]) {
      const page = await ctx.newPage();
      await page.goto(base + url, { waitUntil: 'load' });
      const r = await page.evaluate((U) => {
        const ids = new Set([...document.querySelectorAll('[id]')].map((e) => e.id));
        const hs = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith('#') || h.startsWith(U + '#'));
        const miss = hs.filter((h) => { const id = h.slice(h.indexOf('#') + 1); return !id || !ids.has(id); });
        return { count: hs.length, missing: miss };
      }, url);
      out.anchorsResolve[key] = r.missing.length === 0 && r.count > 0;
      if (r.missing.length) out.anchorsResolve[key + 'Missing'] = r.missing;
      out.anchorsResolve[key + 'Count'] = r.count;
      await page.close();
    }
    await ctx.close();
  }
  // ---------- scene 2, life, and the extra checks ----------
  const EXPECT = [27, 35, 86, 22, 2, 8, 7, 1, 2, 15, 6, 8, 3];
  const readCounts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-count]')].map((e) => Number(e.textContent)));
  const instant = (page, y) => page.evaluate((Y) => window.scrollTo({ top: Y, behavior: 'instant' }), y);
  const centreBlock = (page, i) => page.evaluate((I) => { const el = document.querySelectorAll('.biz')[I]; const r = el.getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); }, i);
  const clsInit = () => { window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { /* none */ } };
  const slowScroll = async (page) => {
    const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= H; y += 220) { await instant(page, y); await page.waitForTimeout(70); }
    await instant(page, H); await page.waitForTimeout(900);
  };
  for (const [w, h, dpr, tag] of [[390, 844, 2, '390'], [1440, 900, 1, '1440']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    await ctx.addInitScript(clsInit);
    const page = await ctx.newPage();
    track(page, 'life' + tag);
    const longReq = [];
    page.on('request', (r) => { if (/\/long-/.test(r.url())) longReq.push(r.url().split('/').pop()); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1900);
    if (tag === '390') out.lazyImages = { beforeScroll: [...longReq] };
    if (tag === '1440') {
      await page.evaluate(() => window.scrollTo({ top: document.getElementById('work').getBoundingClientRect().top + scrollY, behavior: 'instant' }));
      await page.waitForTimeout(1800);
      await page.screenshot({ path: path.join(OUT, 'home-1440-s2.png') });
      await instant(page, 0);
    }
    await slowScroll(page);
    if (tag === '390') {
      out.lazyImages.afterScroll = [...new Set(longReq)];
      out.lazyImages.pass = out.lazyImages.beforeScroll.length === 0 && out.lazyImages.afterScroll.length === 3;
      for (const [i, n] of ['a', 'b', 'c'].entries()) {
        await centreBlock(page, i);
        await page.waitForTimeout(1800);
        await page.screenshot({ path: path.join(OUT, 'home-390-s2' + n + '.png') });
      }
    }
    out['countersFinal' + tag] = { values: await readCounts(page) };
    out['countersFinal' + tag].pass = JSON.stringify(out['countersFinal' + tag].values) === JSON.stringify(EXPECT);
    out['cls' + tag] = await page.evaluate(() => window.__cls);
    await instant(page, 0);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, 'home-' + tag + '-full.png'), fullPage: true, timeout: 60000 });
    await ctx.close();
  }
  out.noLayoutShift = { cls390: out.cls390, cls1440: out.cls1440, pass: out.cls390 < 0.05 && out.cls1440 < 0.05 };
  out.countersFinal = { final: out.countersFinal390.pass && out.countersFinal1440.pass };
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    track(page, 'reduced');
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForTimeout(60);
    await page.screenshot({ path: path.join(OUT, 'home-390-reduced.png') });
    const vals = await readCounts(page);
    await instant(page, 3000);
    await page.waitForTimeout(150);
    const st = await page.evaluate(() => ({ tf: getComputedStyle(document.querySelector('.shot')).transform, dash: getComputedStyle(document.querySelector('.ringmk use')).strokeDashoffset }));
    out.countersFinal.reducedImmediate = { values: vals, pass: JSON.stringify(vals) === JSON.stringify(EXPECT) };
    out.reducedState = st;
    await ctx.close();
  }
  // ---------- the phones rest still ----------
  out.phoneStill = {};
  const wk = require('D:/AgenticHub/tools/worldgen/node_modules/playwright').webkit;
  for (const [name, type] of [['chromium', chromium], ['webkit', wk]]) {
    try {
      const b = name === 'chromium' ? browser : await type.launch();
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(base + '/', { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const st = () => page.evaluate(() => { const sc = document.querySelector('.scr'); return { top: sc.scrollTop, tf: getComputedStyle(document.querySelector('.shot')).transform }; });
      const at = async (frac) => {
        await page.evaluate((F) => { const r = document.querySelector('.ph').getBoundingClientRect(); window.scrollTo({ top: scrollY + r.top - innerHeight * F, behavior: 'instant' }); }, frac);
        await page.waitForTimeout(1000);
        return st();
      };
      const a1 = await at(0.85), a2 = await at(0.1);
      out.phoneStill[name] = { a: a1, b: a2, pass: a1.top === a2.top && a1.tf === a2.tf };
      if (name === 'webkit') await b.close(); else await ctx.close();
    } catch (e) { out.phoneStill[name] = { error: String(e).slice(0, 200), pass: false }; }
  }
  out.phoneStill.pass = !!(out.phoneStill.chromium && out.phoneStill.chromium.pass && out.phoneStill.webkit && out.phoneStill.webkit.pass);
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    track(page, 'wheel');
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await centreBlock(page, 0);
    await page.waitForTimeout(1500);
    const box = await page.evaluate(() => { const r = document.querySelector('.biz .scr').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const y0 = await page.evaluate(() => scrollY);
    await page.mouse.move(box.x, box.y);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => ({ top: document.querySelector('.biz .scr').scrollTop, y: scrollY }));
    out.phoneWheel = { scrollTop: r.top, pageYBefore: y0, pageYAfter: r.y, pass: r.top > 400 && Math.abs(r.y - y0) < 2 };
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    track(page, 'tap');
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await centreBlock(page, 0);
    await page.waitForTimeout(1200);
    const free = () => page.evaluate(() => document.querySelector('.biz .scr').classList.contains('is-free'));
    const before = await free();
    await page.tap('.biz .scr');
    const afterTap = await free();
    const ov = await page.evaluate(() => getComputedStyle(document.querySelector('.biz .scr')).overflowY);
    await page.touchscreen.tap(6, 300);
    const afterOutside = await free();
    out.phoneTapTouch = { before, afterTap, overflowWhileOn: ov, afterOutside, pass: !before && afterTap && ov === 'auto' && !afterOutside };
    await ctx.close();
  }
  await browser.close();
  srv.close();
  out.consoleErrors = errors;
  out.blockedExternalRequests = [...new Set(blocked)];
  fs.writeFileSync(path.join(OUT, 'shoot-home.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
