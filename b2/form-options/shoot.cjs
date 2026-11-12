// node b2/form-options/shoot.cjs  -> sheet-options.png + one PNG per option
const path = require('path');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1740, height: 1200 }, deviceScaleFactor: 2 });
  await p.goto('file:///' + path.join(__dirname, 'options.html').replace(/\\/g, '/'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForLoadState('networkidle');
  const broken = await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
  await p.screenshot({ path: path.join(__dirname, 'sheet-options.png'), fullPage: true });
  for (const id of ['A', 'B', 'C', 'D']) await p.locator('#' + id).screenshot({ path: path.join(__dirname, `option-${id}.png`) });
  console.log(JSON.stringify({ broken }));
  await b.close();
})();
