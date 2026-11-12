// Compares the {{t:key}} strings used by the old templates (git HEAD / saved copy) with the new ones.
// node b2/inner/parity.cjs
const fs = require('fs'); const path = require('path'); const cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const git = (p) => cp.execSync('git show HEAD:' + p, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const keys = (s) => new Set([...s.matchAll(/\{\{t:((?:[^{}]|\{\{[^{}]*\}\})+?)\}\}/g)].map((m) => m[1]));
const ALLOWED = new Set(['cta.primary', 'nav.build']);
// deadline and price.* keys were already in the uncommitted working copy of service.html, not in HEAD
const NEW_OK = new Set(['inner2.note', 'home2.action', 'contact.phone']);
const old = {
  service: git('_src/pages/service.html') + git('_src/partials/byline.html'),
  case: git('_src/pages/case.html') + git('_src/partials/byline.html') + git('_src/partials/compare-sm.html'),
  mia: fs.readFileSync(path.join(__dirname, 'case-mia.orig.html'), 'utf8') + git('_src/partials/byline.html'),
};
const cur = {
  service: rd('_src/pages/service.html') + rd('_src/partials/byline.html'),
  case: rd('_src/pages/case.html') + rd('_src/partials/byline.html') + rd('_src/partials/compare-sm.html'),
  mia: rd('_src/pages/case-mia.html') + rd('_src/partials/byline.html'),
};
let bad = 0;
for (const k of Object.keys(old)) {
  const a = keys(old[k]), b = keys(cur[k]);
  const missing = [...a].filter((x) => !b.has(x) && !ALLOWED.has(x));
  const added = [...b].filter((x) => !a.has(x));
  const allowed = [...a].filter((x) => !b.has(x) && ALLOWED.has(x));
  console.log(k, 'old', a.size, 'new', b.size, 'missing', JSON.stringify(missing), 'allowedRemoved', JSON.stringify(allowed), 'added', JSON.stringify(added));
  if (missing.length || added.some((x) => !NEW_OK.has(x) && !/^svc.{{svc}}.(deadline|price.)/.test(x))) bad++;
}
// rendered check: every distinct rendered key text appears in the built pages
console.log(bad ? 'PARITY FAIL' : 'PARITY OK');
process.exit(bad ? 1 : 0);
