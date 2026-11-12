// Re-runnable. node capture2.cjs probe   -> temp industrial probes
//              node capture2.cjs all <rigging|marine>
const { chromium, devices } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const sharp = require('D:/AgenticHub/tools/worldgen/node_modules/sharp');
const http = require('http'), fs = require('fs'), path = require('path');
const OUT = __dirname;
const TMP = 'C:/Users/Irving/AppData/Local/Temp/claude/87a71c8df9150d8f/df5be92f-db22-4bc8-981f-262b1d8716fe/scratchpad/t';
fs.mkdirSync(TMP, { recursive: true });
const P = 'D:/AgenticHub/projects';
const ROOT = P + '/icbs-site-2026-11';
const mounts = [
  ['/school-demos-5d1634/r4/merrimack/', P + '/school-demos-preview/r4/merrimack/'],
  ['/niche-demos-39b173/dental-v3/', P + '/niche-demos-preview-39b173/dental-v3/'],
  ['/niche-demos-39b173/', P + '/niche-demos-preview-39b173/'],
  ['/', ROOT + '/'],
];
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.woff2':'font/woff2','.woff':'font/woff','.xml':'text/xml','.txt':'text/plain'};
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  for (const [pre, dir] of mounts) {
    if (u.startsWith(pre)) {
      let f = path.join(dir, u.slice(pre.length));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (fs.existsSync(f) && fs.statSync(f).isFile()) {
        res.writeHead(200, {'content-type': mime[path.extname(f).toLowerCase()] || 'application/octet-stream'});
        return fs.createReadStream(f).pipe(res);
      }
    }
  }
  res.writeHead(404); res.end('nf');
});
const blocked = new Set();
async function mk(b, w, h, dpr, mobile) {
  const ctx = await b.newContext(mobile ? {...devices['iPhone 13'], viewport:{width:w,height:h}, deviceScaleFactor:dpr} : {viewport:{width:w,height:h}, deviceScaleFactor:dpr});
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname === '127.0.0.1' || u.hostname === 'localhost') return r.continue();
    blocked.add(u.hostname); return r.abort();
  });
  return ctx;
}
async function load(ctx, url) {
  const p = await ctx.newPage();
  try { await p.goto(url, {waitUntil:'load', timeout:30000}); } catch (e) { console.log('goto', url, e.message); }
  await p.waitForTimeout(1200);
  await p.evaluate(async () => { for (let y = 0; y < 3400; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await p.waitForTimeout(700);
  return p;
}
async function save(buf, name, limit) {
  for (const q of [72,66,60,54,48,42,36,30]) {
    const o = await sharp(buf).webp({quality:q}).toBuffer();
    if (o.length < limit || q === 30) { fs.writeFileSync(name, o); console.log(path.basename(name), q, o.length); return o.length; }
  }
}
async function hideBars(p) {
  await p.evaluate(() => { document.querySelectorAll('*').forEach(e => { const s = getComputedStyle(e); if (s.position === 'fixed' || s.position === 'sticky') { const bb = e.getBoundingClientRect(); const top = (s.position === 'fixed' && bb.top < 100 && bb.height < 200) || (s.position === 'sticky' && bb.top < 200); if (top) { e.style.position = s.position === 'fixed' ? 'absolute' : 'relative'; } else e.style.display = 'none'; } }); });
}
async function trio(b, url) {
  let c = await mk(b, 1440, 900, 1.5, false), p = await load(c, url);
  const d = await p.screenshot(); await c.close();
  c = await mk(b, 390, 844, 2, true); p = await load(c, url);
  const ph = await p.screenshot();
  await hideBars(p); await p.waitForTimeout(300);
  const h = Math.min(3200, await p.evaluate(() => document.documentElement.scrollHeight));
  const lg = await p.screenshot({fullPage:true, clip:{x:0,y:0,width:390,height:h}}); await c.close();
  return {d, ph, lg};
}
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const B = 'http://127.0.0.1:' + server.address().port;
  const b = await chromium.launch();
  const mode = process.argv[2];
  const urls = { school: B + mounts[0][0], dental: B + mounts[1][0], rigging: B + '/niche-demos-39b173/rigging/a.html', marine: B + '/niche-demos-39b173/marine/a.html' };
  if (mode === 'probe') {
    for (const k of ['rigging', 'marine']) {
      const r = await trio(b, urls[k]);
      fs.writeFileSync(`${TMP}/${k}-d.png`, await sharp(r.d).resize(1000).png().toBuffer());
      fs.writeFileSync(`${TMP}/${k}-p.png`, await sharp(r.ph).resize(390).png().toBuffer());
    }
  } else {
    const ind = process.argv[3];
    for (const [k, u] of [['school', urls.school], ['dental', urls.dental], ['industrial', urls[ind]]]) {
      const r = await trio(b, u);
      await save(r.d, `${OUT}/demo-${k}-desktop.webp`, 220000);
      await save(r.ph, `${OUT}/demo-${k}-phone.webp`, 120000);
      await save(r.lg, `${OUT}/demo-${k}-long.webp`, 260000);
      if (k === 'school') fs.writeFileSync(`${TMP}/school-d.png`, r.d);
    }
    let c = await mk(b, 1440, 900, 1.5, false), p = await load(c, urls.school + 'admissions/');
    await save(await p.screenshot(), `${OUT}/demo-school-inner.webp`, 200000); await c.close();
    // macbook composite
    const W = 1400, sc = W / 1536;
    const fr = await sharp('C:/Users/Irving/.agents/tools/video-pipeline/assets/devices/macbook.png').resize(W).png().toBuffer();
    const fm = await sharp(fr).metadata();
    const [sx, sy, sw, sh] = [144, 28, 1248, 797].map(v => Math.round(v * sc));
    const shot = await sharp(`${TMP}/school-d.png`).resize(sw, sh, {fit:'cover', position:'top'}).png().toBuffer();
    const mid = await sharp(fr).extract({left: sx + Math.round(sw / 2), top: sy + Math.round(sh / 2), width:1, height:1}).raw().toBuffer();
    console.log('frame alpha at screen centre', mid[3]);
    const rx = Math.round(8 * sc);
    const nx = Math.round(697 * sc), nx2 = Math.round(839 * sc), ny2 = Math.round(53 * sc);
    let comp;
    if (mid[3] < 20) {
      comp = await sharp({create:{width:fm.width, height:fm.height, channels:4, background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:shot, left:sx, top:sy}, {input:fr, left:0, top:0}]).png().toBuffer();
    } else {
      const mask = Buffer.from(`<svg width="${sw}" height="${sh}"><rect width="${sw}" height="${sh}" rx="${rx}" fill="#fff"/><rect x="${nx - sx}" y="0" width="${nx2 - nx}" height="${ny2 - sy}" rx="${rx}" fill="#000"/></svg>`);
      const masked = await sharp(shot).composite([{input: await sharp(mask).png().toBuffer(), blend:'dest-in'}]).png().toBuffer();
      comp = await sharp(fr).composite([{input:masked, left:sx, top:sy}]).png().toBuffer();
    }
    await save(comp, `${OUT}/demo-school-macbook.webp`, 200000);
    // checker
    const aURL = B + '/audit.html';
    c = await mk(b, 390, 844, 2, true); p = await load(c, aURL);
    await save(await p.screenshot(), `${OUT}/checker-start-phone.webp`, 120000);
    let n = 1;
    const step = async () => { await p.waitForTimeout(500); await save(await p.screenshot(), `${OUT}/checker-step-${n}-phone.webp`, 120000); n++; };
    await p.fill('#a-biz', 'Sample Plumbing Co'); await p.fill('#a-url', 'https://sample-plumbing.example'); await p.selectOption('#a-niche', 'plumbing');
    await p.evaluate(() => document.querySelector('#a-biz').scrollIntoView({block:'start'})); await step();
    await p.check('input[name=phoneVisible]'); await p.check('input[name=trustProof]'); await p.check('input[name=formFriction][value=medium]');
    await p.evaluate(() => document.querySelector('input[name=phoneVisible]').scrollIntoView({block:'start'})); await step();
    await p.evaluate(() => document.querySelector('#audit-form button[type=submit]').scrollIntoView({block:'center'})); await step();
    await p.click('#audit-form button[type=submit]'); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelector('#audit-results').scrollIntoView({block:'start'})); await step();
    await p.evaluate(() => document.querySelector('#result-findings').scrollIntoView({block:'start'})); await step();
    await c.close();
    c = await mk(b, 1440, 900, 1, false); p = await load(c, aURL);
    await save(await p.screenshot(), `${OUT}/checker-start-desktop.webp`, 200000); await c.close();
    c = await mk(b, 390, 844, 2, true); p = await load(c, urls.school);
    await save(await p.screenshot(), `${OUT}/checker-school-phone.webp`, 120000); await c.close();
    // axe
    const axeSrc = fs.readFileSync('D:/AgenticHub/tools/node/node_modules/axe-core/axe.min.js', 'utf8');
    const res = {};
    for (const [w, h, mob] of [[390, 844, true], [1440, 900, false]]) {
      c = await mk(b, w, h, 1, mob); p = await load(c, urls.school);
      await p.addScriptTag({content: axeSrc});
      const r = await p.evaluate(() => axe.run(document, {resultTypes:['violations', 'passes']}));
      const box = async sel => { try { return await p.$eval(sel, e => { const bb = e.getBoundingClientRect(); return {x:Math.round(bb.x + scrollX), y:Math.round(bb.y + scrollY), w:Math.round(bb.width), h:Math.round(bb.height)}; }); } catch (e) { return null; } };
      const o = {viewport:`${w}x${h}`, violations:[], passes:[]};
      for (const v of r.violations) o.violations.push({id:v.id, impact:v.impact, help:v.help, nodes:v.nodes.length, samples: w === 390 ? await Promise.all(v.nodes.slice(0, 3).map(async nd => ({selector:nd.target.join(' '), box: await box(nd.target[0])}))) : undefined});
      for (const v of r.passes) o.passes.push({id:v.id, impact:v.impact, help:v.help, nodes:v.nodes.length});
      if (w === 390) {
        o.passedWithBoxes = [];
        for (const v of r.passes) { for (const nd of v.nodes) { const bx = await box(nd.target[0]); if (bx && bx.w > 20 && bx.h > 10 && bx.y < 2500) { o.passedWithBoxes.push({id:v.id, help:v.help, selector:nd.target.join(' '), box:bx}); break; } } }
        const want = ['image-alt', 'color-contrast', 'link-name', 'html-has-lang', 'heading-order', 'landmark-one-main', 'region'];
        const rk = x => want.indexOf(x) < 0 ? 99 : want.indexOf(x);
        o.passedWithBoxes.sort((a, b2) => rk(a.id) - rk(b2.id));
        o.passedWithBoxes = o.passedWithBoxes.slice(0, 12);
        o.note = 'box coords are CSS px in page space at 390 wide';
      }
      res['w' + w] = o; await c.close();
    }
    fs.writeFileSync(`${OUT}/axe-school.json`, JSON.stringify(res, null, 1));
    console.log('axe violations', JSON.stringify(res.w390.violations.map(v => v.id + ':' + v.nodes)), JSON.stringify(res.w1440.violations.map(v => v.id + ':' + v.nodes)));
    console.log('passed with boxes', res.w390.passedWithBoxes.map(x => x.id).join(','));
    // sheets
    const lab = async (file, label, bw, bh) => {
      const im = await sharp(file).resize(bw, bh, {fit:'contain', background:'#222'}).flatten({background:'#222'}).jpeg({quality:85}).toBuffer();
      return sharp({create:{width:bw, height:bh + 26, channels:3, background:'#111'}}).composite([{input:im, left:0, top:0}, {input:Buffer.from(`<svg width="${bw}" height="26"><text x="4" y="18" font-family="Arial" font-size="15" fill="#fff">${label}</text></svg>`), left:0, top:bh}]).png().toBuffer();
    };
    const sheet = async (items, cols, bw, bh, name) => {
      const rows = Math.ceil(items.length / cols); const comps = [];
      for (let i = 0; i < items.length; i++) comps.push({input: await lab(`${OUT}/${items[i]}`, items[i].replace('.webp', ''), bw, bh), left: (i % cols) * (bw + 4), top: Math.floor(i / cols) * (bh + 30)});
      await sharp({create:{width:cols * (bw + 4), height:rows * (bh + 30), channels:3, background:'#111'}}).composite(comps).jpeg({quality:80}).toFile(`${OUT}/${name}`);
    };
    await sheet(['demo-school-desktop.webp','demo-school-inner.webp','demo-school-phone.webp','demo-school-long.webp','demo-school-macbook.webp','demo-dental-desktop.webp','demo-dental-phone.webp','demo-dental-long.webp','demo-industrial-desktop.webp','demo-industrial-phone.webp','demo-industrial-long.webp'], 4, 396, 420, 'sheet-demos.jpg');
    const ck = ['checker-start-phone.webp', 'checker-start-desktop.webp', 'checker-school-phone.webp'].concat(fs.readdirSync(OUT).filter(f => /^checker-step-\d-phone/.test(f)).sort());
    await sheet(ck, 4, 396, 420, 'sheet-checker.jpg');
  }
  console.log('blocked hosts', [...blocked].join(', '));
  await b.close(); server.close();
})();
