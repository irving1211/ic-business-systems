// node b2/assets2/apply-dental-tour.cjs : dental tab shows the whole page and glides to its best parts; school pricing line in Prices.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'dental-live.json'), 'utf8'));
const GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const edit = (rel, fn) => { const f = path.join(ROOT, rel); let s = fs.readFileSync(f, 'utf8'); const crlf = s.includes('\r\n'); s = fn(s.replace(/\r\n/g, '\n')); fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s); };
const live = (tag, altKey) => `<div class="dimg dlive" data-i="1" data-tour="${m[tag].stops.join(',')}" tabindex="0" aria-hidden="true"><div class="dlong"><img class="dbase" src="${GIF}" data-src="/images/home/dental-live-${tag}.webp" decoding="async" width="${m[tag].px[0]}" height="${m[tag].px[1]}" alt="{{t:home2.${altKey}}}"></div></div>`;
edit('_src/pages/index.html', (s) => {
  const a = /<img class="dimg" data-i="1"[^>]*demo-dental-desktop\.webp"[^>]*>/, b = /<img class="dimg" data-i="1"[^>]*demo-dental-phone\.webp"[^>]*>/;
  if (a.test(s)) s = s.replace(a, () => live('d', 'dA2L')); else if (!s.includes('dental-live-d')) throw new Error('desktop dental img not found');
  if (b.test(s)) s = s.replace(b, () => live('p', 'dA2P')); else if (!s.includes('dental-live-p')) throw new Error('phone dental img not found');
  if (!s.includes('home2.pricesSchool')) {
    const at = '      <p class="p-all">{{t:home2.pricesAll}}<br>{{t:home2.pricesSmall}}</p>\n';
    if (!s.includes(at)) throw new Error('p-all not found');
    const link = s.match(/<a class="quiet" href="\{\{url:a11y\}\}#cost-title" data-track="School Pricing Click">\{\{t:home2\.reviewLink\}\}(<svg class="squiggle"[\s\S]*?<\/svg>)<\/a>/);
    if (!link) throw new Error('review link not found');
    s = s.replace(at, at + `      <p class="p-all p-school">{{t:home2.pricesSchool}} <a class="quiet" href="{{url:a11y}}#cost-title" data-track="School Pricing Click" data-position="prices">{{t:home2.reviewLink}}${link[1]}</a></p>\n`);
  }
  return s;
});
edit('_src/strings.mjs', (s) => {
  if (s.includes('"home2.pricesSchool"')) return s;
  const en = '    "home2.pricesSmall": "Smaller fixed-price jobs from $300.",\n', es = '    "home2.pricesSmall": "Trabajos pequeños de precio fijo desde $300.",\n';
  if (!s.includes(en) || !s.includes(es)) throw new Error('strings anchor missing');
  return s.replace(en, en + '    "home2.pricesSchool": "Schools and towns: accessibility reviews from $3,900.",\n').replace(es, es + '    "home2.pricesSchool": "Escuelas y municipios: revisiones de accesibilidad desde $3,900.", // writer pass pending\n');
});
edit('ic.js', (s) => {
  if (s.includes('data-tour')) return s;
  const a = '      if (focus) t.focus();\n    };\n';
  if (!s.includes(a)) throw new Error('pick end not found');
  s = s.replace(a, '      if (focus) t.focus();\n      tour(i);\n    };\n' +
`    /* a demo with data-tour glides once to its best parts when its tab is picked (about 4 s, then rests there); any touch or wheel stops it */
    var tourT = [];
    var tour = function (i) {
      tourT.forEach(clearTimeout); tourT = [];
      [].slice.call(dm.querySelectorAll(".dlive[data-tour]")).forEach(function (v) {
        if (Number(v.dataset.i) !== i) return;
        var stops = v.dataset.tour.split(",").map(Number);
        var go = function (f, smooth) { var top = Math.max(0, f * v.scrollHeight - v.clientHeight * 0.06); if (smooth && v.scrollTo) v.scrollTo({ top: top, behavior: "smooth" }); else v.scrollTop = top; };
        if (still) { go(stops[0], false); return; }
        v.scrollTop = 0;
        stops.forEach(function (f, k) { tourT.push(setTimeout(function () { go(f, true); }, 900 + k * 1900)); });
      });
    };
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (ev) {
      dm.querySelector("[role=tabpanel]").addEventListener(ev, function () { tourT.forEach(clearTimeout); tourT = []; }, { passive: true });
    });
`);
  // pick() runs once at start for the placed tab: do not tour then
  return s;
});
edit('ic.css', (s) => s.includes('.p-school') ? s : s + '\n/* school pricing line in Prices; dental tour ground */\n.p-school{margin-top:var(--sp-3)}\n.p-school .quiet{margin-top:0;color:var(--paper)}\n.dlive[data-tour]{background:#2a1426}\n');
console.log('ok');
