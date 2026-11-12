// Captures the live Mia Beauty Boutique home page, English version, for the laptop and phone frames on Work.
// Run it during the salon's open hours so the card reads "Open now" (the site works that out from the clock).
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const sharp = require('D:/AgenticHub/tools/worldgen/node_modules/sharp');
const URL_EN = 'https://miabeautyboutique.com/en/';
const OUT = __dirname + '/../../images/work2/';
(async () => {
  const b = await chromium.launch();
  const opts = { locale: 'en-US', timezoneId: 'America/New_York' };
  const d = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...opts })).newPage();
  await d.goto(URL_EN, { waitUntil: 'networkidle', timeout: 45000 });
  await d.waitForTimeout(2500);
  const buf = await d.screenshot({ path: __dirname + '/mia-raw.png' });
  await sharp(buf).resize(1600, 1000).webp({ quality: 80 }).toFile(OUT + 'mia-desktop-1600.webp');
  await sharp(buf).resize(800, 500).webp({ quality: 78 }).toFile(OUT + 'mia-desktop-800.webp');
  const m = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...opts })).newPage();
  await m.goto(URL_EN, { waitUntil: 'networkidle', timeout: 45000 });
  await m.waitForTimeout(2500);
  const pb = await m.screenshot({ path: __dirname + '/mia-phone-raw.png' });
  for (const f of process.argv.slice(2)) { const [name, w, h] = f.split(':'); await sharp(pb).resize(Number(w), Number(h)).webp({ quality: 80 }).toFile(OUT + name); }
  console.log(await d.evaluate(() => (document.body.innerText.match(/open now|closed now/i) || [''])[0]));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
