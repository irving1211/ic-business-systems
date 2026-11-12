const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const path = require('path');
const dir = __dirname;
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) errors.push('external: ' + r.url()); });
  await page.goto('file:///' + path.join(dir, 'sitting-1.html').split(path.sep).join('/'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(300);
  const sections = await page.locator('section[data-key]').count();
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  const imgsBroken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).length);
  await page.screenshot({ path: path.join(dir, 'test-top.png') });
  // radio behaviour
  const s1 = page.locator('section[data-key="promise"]');
  await s1.locator('[role=radio]').nth(0).click();
  await s1.locator('[role=radio]').nth(1).click();
  const selectedInS1 = await s1.locator('[role=radio][aria-checked=true]').count();
  // pick the rest
  const picks = { promise: 0, tone: 0, proof: 1, headline: 0, languages: 0, scope: 1, photos: 0, deadline: 0 };
  let selected = 0;
  for (const [k, i] of Object.entries(picks)) {
    const sec = page.locator(`section[data-key="${k}"]`);
    const c = sec.locator('[role=radio]').nth(i);
    await c.scrollIntoViewIfNeeded();
    if (k === 'promise') { await sec.locator('[role=radio]').nth(0).click(); } else await c.click();
    selected++;
  }
  // deselect toggle check
  const t = page.locator('section[data-key="deadline"] [role=radio]').nth(0);
  await t.click();
  const afterToggle = await page.locator('[role=radio][aria-checked=true]').count();
  await t.click();
  await page.fill('#note', 'none needed');
  await page.click('#copy');
  const out = await page.inputValue('#out');
  await page.reload();
  await page.waitForTimeout(300);
  const keptAfterReload = await page.locator('[role=radio][aria-checked=true]').count();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(dir, 'test-full.png'), fullPage: true });
  const fmt = /^SITTING 1: promise=[a-c]|lead|-; tone=.*; note=.+$/;
  const res = { sections, overflowX, imgsBroken, errors, selectedInS1, radioOk: selectedInS1 === 1, afterToggleDeselect: afterToggle, selected, keptAfterReload, out, outFormatOk: /^SITTING 1: promise=(a|b|c|lead|-); tone=(a|b|c|lead|-); proof=(a|b|c|lead|-); headline=(a|b|c|lead|-); languages=(a|b|c|lead|-); scope=(a|b|c|lead|-); photos=(a|b|c|lead|-); deadline=(a|b|c|lead|-); note=.+$/.test(out) };
  console.log(JSON.stringify(res, null, 1));
  await browser.close();
})();
