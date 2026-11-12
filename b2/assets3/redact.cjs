// Redacts the sample review (read-only source) in the browser, shoots 3 pages, leak-checks the shot text.
// node b2/assets3/redact.cjs   (needs python + Pillow for the webp/jpg step)
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const SRC = 'file:///D:/AgenticHub/projects/accessibility-gov/haverhill-sample/report/report.html';
const OUT = __dirname;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 900, height: 1100 }, deviceScaleFactor: 900 / 816 });
  const p = await ctx.newPage();
  await p.goto(SRC, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const leaks = await p.evaluate(() => {
    const ids = ['page-1', 'page-3', 'page-5'];
    const slug = (t) => { const s = t.split('/')[0].split('(')[0].replace(/['\u2019]/g, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return s; };
    const fix = (s) => s
      .replace(/City of Haverhill, Massachusetts/g, 'A Massachusetts city')
      .replace(/ The date is April 26, 2027[^)]*\)\./, '')
      .replace(/Haverhill is over 50,000 \(67,800 in the 2020 census\)\./g, 'This city is over 50,000.')
      .replace(/\(all on (www\.)?haverhillma\.gov\)/g, '(all on the city website)')
      .replace(/(www\.)?haverhillma\.gov/g, 'city website')
      .replace(/the City of Haverhill/g, 'the city')
      .replace(/City of Haverhill/g, 'The city')
      .replace(/HAVERHILL/g, 'SAMPLE CITY')
      .replace(/Haverhill/g, 'Sample City')
      .replace(/HAV-(\d+)/g, 'F-$1')
      // 2026-11-12: details that could narrow down which city this is
      .replace(/out of roughly 745 public addresses/g, 'out of several hundred public addresses')
      .replace(/the 63-row permit fee table/g, 'the long permit fee table')
      .replace(/ It returns "Page Not Found" today\./g, ' There is none today.');
    document.querySelectorAll('#page-3 p').forEach((q) => { if (q.textContent.includes('The date is')) q.innerHTML = q.innerHTML.replace(/ The date is[\s\S]*?smaller ones\)\./, ''); });
    for (const id of ids) {
      const root = document.getElementById(id);
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const ns = [];
      while ((n = w.nextNode())) ns.push(n);
      ns.forEach((t) => { t.textContent = fix(t.textContent); });
      root.querySelectorAll('a').forEach((a) => a.removeAttribute('href'));
    }
    // scope table: neutral address cells
    document.getElementById('page-5').querySelectorAll('table tbody tr').forEach((tr) => {
      const c = tr.children; if (c.length < 3) return;
      const type = c[1].textContent.trim();
      c[2].textContent = /^home page/i.test(type) ? '/' : '/' + slug(type) + '/';
    });
    // the sentence about the stated date can be split across nodes: also check by text
    const bad = ['haverhill', '67,800', 'hav-', 'ma.gov'];
    return ids.flatMap((id) => { const t = document.getElementById(id).innerText.toLowerCase(); return bad.filter((s) => t.includes(s)).map((s) => id + ':' + s); });
  });
  const texts = {};
  for (const [id, name] of [['page-1', 'cover'], ['page-3', 'glance'], ['page-5', 'method']]) {
    const el = p.locator('#' + id);
    texts[name] = await el.evaluate((e) => e.innerText);
    await el.screenshot({ path: path.join(OUT, '_' + name + '.png') });
  }
  await b.close();
  execFileSync('python', ['-I', '-c', `
from PIL import Image
import os
o=${JSON.stringify(OUT.split(String.fromCharCode(92)).join('/'))}
ims=[]
for n in ['cover','glance','method']:
    im=Image.open(o+'/_'+n+'.png').convert('RGB'); im=im.resize((900,round(im.height*900/im.width)),Image.LANCZOS); ims.append(im)
    for q in (82,74,66,58,50):
        im.save(o+'/report-'+n+'.webp','WEBP',quality=q,method=6)
        if os.path.getsize(o+'/report-'+n+'.webp')<110000: break
h=max(i.height for i in ims); s=Image.new('RGB',(900*3+40,h+20),(20,19,18))
for k,i in enumerate(ims): s.paste(i,(10+k*910,10))
s.save(o+'/sheet-report.jpg','JPEG',quality=82)
for n in ['cover','glance','method']: os.remove(o+'/_'+n+'.png')
`]);
  const all = Object.values(texts).join('\n').toLowerCase();
  const more = ['haverhill', '67,800', 'hav-', 'ma.gov', '745', '63-row', 'page not found'].filter((s) => all.includes(s));
  const res = { leaks: [...leaks, ...more] };
  console.log(JSON.stringify(res));
  console.log(Object.entries(texts).map(([k, v]) => k + ': ' + v.replace(/\n+/g, ' | ').slice(0, 700)).join('\n'));
  if (res.leaks.length) process.exit(2);
})().catch((e) => { console.error(e); process.exit(1); });
