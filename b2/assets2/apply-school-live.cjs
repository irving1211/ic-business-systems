// node b2/assets2/apply-school-live.cjs : swaps the still school capture in the Demos scene for the playing one.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const f = path.join(ROOT, '_src/pages/index.html');
let s = fs.readFileSync(f, 'utf8');
const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'school-live.json'), 'utf8'));
const GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const LANGS = ['en', 'es', 'ht', 'pt'];
const live = (tag, altKey) => {
  const d = m[tag];
  const lines = [1, 2].map((n) => `<span class="dln dln-${tag}${n}" aria-hidden="true">` + LANGS.map((l, i) => i === 0
    ? `<img class="on" src="/images/home/school-h-${tag}-${n}-${l}.webp" loading="lazy" decoding="async" alt="">`
    : `<img src="${GIF}" data-src="/images/home/school-h-${tag}-${n}-${l}.webp" decoding="async" alt="">`).join('') + '</span>').join('');
  return `<div class="dimg dlive on" data-i="0" data-live tabindex="0"><div class="dlong"><img class="dbase" src="/images/home/school-live-${tag}.webp" loading="lazy" decoding="async" width="${d.px[0]}" height="${d.px[1]}" alt="{{t:home2.${altKey}}}">${lines}</div></div>`;
};
const swap = (re, html) => { if (!re.test(s)) { if (s.includes(html.slice(0, 60))) return; throw new Error('not found: ' + re); } s = s.replace(re, () => html); };
swap(/<img class="dimg on" data-i="0" src="\/images\/home\/demo-school-desktop\.webp"[^>]*>/, live('d', 'dA1L'));
swap(/<img class="dimg on" data-i="0" src="\/images\/home\/demo-school-phone\.webp"[^>]*>/, live('p', 'dA1P'));
fs.writeFileSync(f, s);
const css = ['d', 'p'].map((t) => m[t].lines.map((r, i) => `.dln-${t}${i + 1}{left:${r.left}%;top:${r.top}%;width:${r.width}%;height:${r.height}%}`).join('')).join('');
console.log(css);
