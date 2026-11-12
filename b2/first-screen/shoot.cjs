// Shoots treatments A and B of the first screen at 390x844 (DPR 3) and 1440x900 (DPR 1),
// prints per-treatment checks as JSON, then builds side-by-side.jpg with magick.
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');

const DIR = __dirname;
const PAGE = 'file:///' + path.join(DIR, 'index.html').replace(/\\/g, '/');

async function measure(page, h) {
  return page.evaluate(async (H) => {
    await document.fonts.ready;
    const de = document.documentElement;
    const overflowX = de.scrollWidth > de.clientWidth || document.body.scrollWidth > de.clientWidth;
    // families actually used by visible elements and loaded
    const used = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (!el.childNodes.length) continue;
      const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!hasText) continue;
      const cs = getComputedStyle(el);
      const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      const spec = `${cs.fontWeight} 16px "${fam}"`;
      if (document.fonts.check(spec) && [...document.fonts].some(f => f.family.replace(/["']/g, '') === fam && f.status === 'loaded')) used.add(fam);
    }
    // visible words in the first H px
    let words = 0;
    const list = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      const t = n.textContent.trim();
      if (!t) continue;
      const el = n.parentElement;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden="true"].sr-skip')) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const rects = [...r.getClientRects()].filter(x => x.width > 0 && x.height > 0);
      if (!rects.some(x => x.top < H && x.bottom > 0 && x.right > 0 && x.left < innerWidth)) continue;
      const toks = t.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w));
      words += toks.length; list.push(t);
    }
    return { overflowX, fontsLoaded: [...used], wordsFirstScreen: words, wordList: list, h1Count: document.querySelectorAll('h1').length };
  }, h);
}

(async () => {
  const browser = await chromium.launch();
  const out = {};
  for (const t of ['a', 'b']) {
    const res = {};
    for (const [w, h, dpr, name] of [[390, 844, 3, `${t}-390.png`], [1440, 900, 1, `${t}-1440.png`]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const page = await ctx.newPage();
      const errors = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', e => errors.push(String(e)));
      page.on('requestfailed', r => errors.push('requestfailed ' + r.url()));
      await page.goto(`${PAGE}?t=${t}`, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(DIR, name), fullPage: false });
      const m = await measure(page, h);
      res[w] = { ...m, consoleErrors: errors };
      if (t === 'a' && w === 390) {
        const hit = await page.evaluate(() => { const el = document.elementFromPoint(358, 470); const p = el && el.closest('.phone'); return p ? p.getAttribute('href') : null; });
        await page.mouse.click(358, 470);
        await page.waitForTimeout(700);
        await page.screenshot({ path: path.join(DIR, 'a-390-rotated.png'), fullPage: false });
        const front = await page.evaluate(() => { const p = document.querySelector('.phone[data-slot="c"]'); return { href: p.getAttribute('href'), target: p.getAttribute('target'), rel: p.getAttribute('rel'), label: p.getAttribute('aria-label'), sides: [...document.querySelectorAll('.phone:not([data-slot="c"])')].map(x => x.getAttribute('role') + ': ' + x.getAttribute('aria-label')) }; });
        res.rotate = { tappedHref: hit, front, pass: front.href === 'https://sigskitchen.com' && front.target === '_blank' };
      }
      await ctx.close();
    }
    out[t] = {
      overflowX: res[390].overflowX || res[1440].overflowX,
      fontsLoaded: res[390].fontsLoaded,
      wordsFirstScreen: res[390].wordsFirstScreen,
      h1Count: res[390].h1Count,
      consoleErrors: [...res[390].consoleErrors, ...res[1440].consoleErrors],
      words1440: res[1440].wordsFirstScreen,
      ...(res.rotate ? { rotateCheck: res.rotate } : {}),
      wordList: res[390].wordList,
    };
  }
  await browser.close();

  const p = f => path.join(DIR, f);
  const label = (src, l, dst) => execFileSync('magick', [
    p(src), '-resize', '780x',
    '(', '-size', '780x48', 'xc:#1a1a1a', '-fill', '#f3efe6', '-font', 'Arial-Bold', '-pointsize', '30', '-gravity', 'center', '-annotate', '+0+0', l, ')',
    '+swap', '-append', p(dst)]);
  label('a-390.png', 'A', 'tmp/sa.png');
  label('b-390.png', 'B', 'tmp/sb.png');
  execFileSync('magick', [p('tmp/sa.png'), '-size', '40x1780', 'xc:#1a1a1a', p('tmp/sb.png'), '-background', '#1a1a1a', '-gravity', 'north', '+append', '-quality', '82', p('side-by-side.jpg')]);

  console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
