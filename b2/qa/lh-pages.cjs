// node b2/qa/lh-pages.cjs   Lighthouse mobile x3 (via lh.cjs) on Work, Contact and the plumbers page, EN + ES.
// Prints the median performance score and the accessibility score + failed accessibility audits (axe rules) per page.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const PAGES = ['/work/', '/es/trabajos/', '/contact/', '/es/contacto/', '/websites-for-plumbers-hvac/', '/es/sitios-web-para-plomeros-hvac/'];
const out = [];
for (const p of PAGES) {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'lh.cjs'), p], { encoding: 'utf8', timeout: 600000 }));
  const tag = p.includes('es') ? 'es' : 'en';
  let a11y = null, fails = [];
  for (let i = 3; i >= 1 && a11y == null; i--) {
    const f = path.join(__dirname, 'floor', `lh2-${tag}-${i}.json`);
    if (!fs.existsSync(f)) continue;
    const l = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!l.finalDisplayedUrl || !l.finalDisplayedUrl.endsWith(p)) continue;
    a11y = Math.round(l.categories.accessibility.score * 100);
    fails = l.categories.accessibility.auditRefs.map((x) => l.audits[x.id]).filter((a) => a.score === 0).map((a) => a.id + ': ' + (a.details && a.details.items || []).map((it) => it.node && it.node.snippet).filter(Boolean).slice(0, 3).join(' | '));
  }
  const row = { page: p, median: r.median, perf: r.runs.map((x) => x.perf), lcp: r.runs.map((x) => x.lcp), cls: r.runs.map((x) => x.cls), a11y, fails };
  out.push(row); console.log(JSON.stringify(row));
}
fs.writeFileSync(path.join(__dirname, 'floor', 'lh-pages.json'), JSON.stringify(out, null, 1));
