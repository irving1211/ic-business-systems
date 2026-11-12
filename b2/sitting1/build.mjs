import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const dir = 'D:/AgenticHub/projects/icbs-site-2026-11/b2/sitting1';
const cap = 'D:/AgenticHub/projects/icbs-site-2026-11/b2/captures/';
const tmp = dir + '/_tmp/';
fs.mkdirSync(tmp, { recursive: true });
const srcs = {
  mia: [cap + 'mia-390.png', ''],
  sm: [cap + 'smeredith-390.png', ''],
  sigs: [cap + 'sigs-390.png', ''],
  before: ['D:/AgenticHub/projects/icbs-site-2026-11/images/work/smeredith-before-828.webp', '-crop 398x240+215+206 +repage'],
};
const b64 = {};
for (const [k, [src, pre]] of Object.entries(srcs)) {
  if (!fs.existsSync(src)) throw new Error('missing ' + src);
  const outp = tmp + k + '.jpg';
  const args = [src + (src.endsWith('.png') ? '[0]' : '')].concat(pre ? pre.split(' ') : [], ['-resize', '300x', '-quality', '70', '-strip', outp]);
  execFileSync('magick', args);
  b64[k] = 'data:image/jpeg;base64,' + fs.readFileSync(outp).toString('base64');
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const phone = (k, cls, extra = '') => `<div class="phone ${cls}"><img data-k="${k}" alt="">${extra}</div>`;
const THREE = () => `<div class="art">${phone('mia', 'pl')}${phone('sigs', 'pr')}${phone('sm', 'pc')}</div>`;
const ONE = () => `<div class="art">${phone('sm', 'p1')}</div>`;
const BA = () => `<div class="art">${phone('before', 'pb', '<span class="lbl">Before</span>')}${phone('sm', 'pa', '<span class="lbl">Today</span>')}</div>`;

const S = [
  { key: 'promise', h: '1. The promise', mock: 'mock', opts: [
    { rec: 1, eye: 'For local owners: trades, salons, food', head: 'A website that gets you the call, and the job details with it.', art: THREE(), cap: 'What all three live sites already do.' },
    { eye: 'For owners with a dated site', head: 'Look as good online as your work is.', art: THREE(), cap: 'Leads with looks.' },
    { eye: 'For trades, schools and towns', head: 'One person builds it, tests it and answers.', art: THREE(), cap: 'Leads with you.' } ] },
  { key: 'tone', h: '2. The voice', mock: 'mock', opts: [
    { rec: 1, head: 'I build websites for local businesses. Three are live.', sup: 'A plumber, a salon and a BBQ truck. Tap one and look.', art: THREE(), cap: 'Plain trade talk.' },
    { head: 'Local business websites, built to big-brand standard.', sup: 'Three live sites: a plumber, a salon and a BBQ truck.', art: THREE(), cap: 'Confident studio.' },
    { head: 'Your neighbor in Lawrence builds websites that work.', sup: "See the plumber's, the salon's and the BBQ truck's.", art: THREE(), cap: 'Friendly neighbor.' } ] },
  { key: 'proof', h: '3. What opens the page', mock: 'mock small', opts: [
    { head: '3 local businesses run on websites I built.', art: ONE(), cap: 'One client site, shown big.' },
    { rec: 1, head: '3 local businesses run on websites I built.', art: THREE(), cap: 'Three real sites at a glance: plumber, salon, BBQ.' },
    { head: '3 local businesses run on websites I built.', art: BA(), cap: "The plumber's old page next to today's." } ] },
  { key: 'headline', h: '4. The headline', mock: 'mock', opts: [
    { rec: 1, head: '3 local businesses run on websites I built.', art: THREE(), cap: 'The number sits right over the three phones.' },
    { head: 'Websites for local businesses, built in Lawrence.', art: THREE(), cap: 'Says what and where.' },
    { head: 'Lawrence-built websites that get you the call.', art: THREE(), cap: 'Leads with the result.' } ] },
  { key: 'languages', h: '5. Languages', plain: 1, opts: [
    { rec: 1, t: 'English and Spanish', s: 'Spanish written fresh, not translated.' },
    { t: 'English now, Spanish after', s: 'Spanish once you approve the English.' },
    { t: 'English only', s: '' } ] },
  { key: 'scope', h: '6. How much gets rebuilt', plain: 1, opts: [
    { t: 'Home page only', s: '' },
    { rec: 1, t: 'New Home, Work and Contact', s: 'Service pages keep their facts and take the new look.' },
    { t: 'Every page rewritten', s: '' } ] },
  { key: 'photos', h: '7. Photos', plain: 1, opts: [
    { rec: 1, t: 'Captures of the live client sites + your current portrait', s: '' },
    { t: "I'll send new photos of me at work", s: '' },
    { t: 'No photos of me', s: '' } ] },
  { key: 'deadline', h: '8. Links I still need (Upwork, LinkedIn, booking link)', plain: 1, opts: [
    { rec: 1, t: "Build now, I'll send them later", s: '' },
    { t: "I'll send them now", s: '' },
    { t: 'Leave them off the site', s: '' } ] },
];
const L = ['a', 'b', 'c'];
const check = '<span class="chk" aria-hidden="true">&#10003;</span>';
const rec = '<span class="rec">recommended</span>';
let body = '';
for (const s of S) {
  let cards = '';
  s.opts.forEach((o, i) => {
    let inner;
    if (s.plain) {
      inner = `<div class="plain"><b>${esc(o.t)}</b>${o.s ? `<span>${esc(o.s)}</span>` : ''}</div>`;
    } else {
      inner = `<div class="${s.mock}"><div class="txt">${o.eye ? `<small class="eye">${esc(o.eye)}</small>` : ''}<div class="hd">${esc(o.head)}</div>${o.sup ? `<div class="sup">${esc(o.sup)}</div>` : ''}</div>${o.art}</div><div class="cap">${esc(o.cap)}</div>`;
    }
    cards += `<div class="opt" role="radio" aria-checked="false" tabindex="0" data-v="${L[i]}" aria-label="Option ${L[i]}">${o.rec ? rec : ''}${check}${inner}</div>`;
  });
  cards += `<div class="opt lead" role="radio" aria-checked="false" tabindex="0" data-v="lead">${check}<div class="plain"><b>Lead decides</b></div></div>`;
  body += `<section data-key="${s.key}"><h2>${esc(s.h)}</h2><div class="grid ${s.plain ? 'gp' : ''}" role="radiogroup" aria-label="${esc(s.h)}">${cards}</div></section>\n`;
}
const keys = S.map((s) => s.key);
const css = `
*{box-sizing:border-box}
body{margin:0;background:#f4f3ef;color:#1a1a1a;font:16px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:0 14px 150px}
main{max-width:1100px;margin:0 auto}
h1{font-size:24px;line-height:1.2;margin:18px 0 6px}
p.h{margin:0 0 6px;color:#555;font-size:15px}
h2{font-size:20px;margin:30px 0 12px}
.grid{display:grid;grid-template-columns:1fr;gap:16px;align-items:start}
@media(min-width:760px){.grid{grid-template-columns:repeat(3,1fr)}}
.grid.gp{align-items:stretch}
.opt{position:relative;border:4px solid transparent;border-radius:16px;cursor:pointer;padding:4px;-webkit-tap-highlight-color:transparent;outline:0}
.opt:focus-visible{border-color:#2a7fff}
.opt[aria-checked=true]{border-color:#B8860B;background:#fff}
.chk{display:none;position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;background:#B8860B;color:#fff;font-size:22px;font-weight:700;align-items:center;justify-content:center;z-index:5;box-shadow:0 1px 4px rgba(0,0,0,.4)}
.opt[aria-checked=true] .chk{display:flex}
.rec{position:absolute;top:10px;left:10px;z-index:5;background:#B8860B;color:#fff;font-size:12px;font-weight:600;padding:3px 8px;border-radius:999px;letter-spacing:.02em}
.cap{padding:8px 6px 4px;font-size:15px;color:#333}
.plain{background:#fff;border:1px solid #d9d7cf;border-radius:10px;padding:34px 14px 14px;min-height:88px;display:flex;flex-direction:column;gap:4px;justify-content:center}
.plain b{font-size:18px;line-height:1.25}
.plain span{font-size:14px;color:#555}
.opt[aria-checked=true] .plain{border-color:transparent}
.opt.lead{grid-column:1/-1;max-width:300px;width:100%}
.opt.lead .plain{min-height:56px;padding:12px 14px;background:#ebe9e2}
.opt.lead .plain b{font-size:15px;font-weight:600}
.mock{container-type:inline-size;width:100%;aspect-ratio:390/700;background:#0c0c0c;color:#f2efe6;border-radius:12px;overflow:hidden;display:flex;flex-direction:column}
.txt{padding:11cqw 7cqw 3cqw;flex:none}
.eye{display:block;font:600 3.3cqw/1.3 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#bdb8a8;margin-bottom:2.5cqw}
.hd{font:700 8.8cqw/1.1 Georgia,'Times New Roman',serif;letter-spacing:-.01em}
.mock.small .hd{font-size:5.9cqw;line-height:1.2}
.mock.small .txt{padding-top:12cqw}
.sup{font:4.1cqw/1.35 system-ui,sans-serif;color:#cfcabb;margin-top:3cqw}
.art{position:relative;flex:1;overflow:hidden}
.phone{position:absolute;aspect-ratio:390/844;border:6px solid #222;border-radius:28px;box-shadow:0 0 0 1.5px #5a5a5a;overflow:hidden;background:#222}
.phone img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.pc{width:50cqw;left:25cqw;top:3cqw;z-index:3;box-shadow:0 0 0 1.5px #6a6a6a,0 6px 20px rgba(0,0,0,.6)}
.pl{width:40cqw;left:2cqw;top:14cqw;transform:rotate(-7deg);z-index:1}
.pr{width:40cqw;right:2cqw;top:14cqw;transform:rotate(7deg);z-index:2}
.p1{width:64cqw;left:18cqw;top:3cqw}
.pb,.pa{width:42cqw;top:5cqw}
.pb{left:4cqw;width:46cqw;aspect-ratio:398/240;border-radius:8px;border-width:4px;top:30cqw}.pa{right:5cqw}
.pb img{object-position:left top}
.lbl{position:absolute;left:6px;top:6px;background:rgba(0,0,0,.75);color:#fff;font:600 12px system-ui,sans-serif;padding:2px 7px;border-radius:4px;z-index:2}
#bar{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #d9d7cf;padding:10px 14px calc(10px + env(safe-area-inset-bottom));z-index:20;box-shadow:0 -4px 14px rgba(0,0,0,.08)}
#bar .in{max-width:1100px;margin:0 auto}
#bar .row{display:flex;gap:10px;align-items:center;margin-bottom:8px}
#count{flex:1;font-size:17px}
#copy{border:0;border-radius:10px;padding:0 22px;min-height:48px;font-size:17px;font-weight:700;background:#B8860B;color:#fff}
#note{width:100%;min-height:44px;font:16px system-ui,sans-serif;border:1px solid #cfcdc4;border-radius:10px;padding:8px 10px}
#out{position:absolute;left:-9999px;top:0;width:1px;height:1px;opacity:0}
`;
const js = `const IM=${JSON.stringify(b64)};for(const i of document.images)i.src=IM[i.dataset.k];
const KEY='icbs-sitting-1';const KEYS=${JSON.stringify(keys)};
let st={};let note='';
try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');st=o.a||{};note=o.n||'';}catch(e){}
const out=document.getElementById('out'),count=document.getElementById('count'),btn=document.getElementById('copy'),noteEl=document.getElementById('note');
function render(){
 for(const sec of document.querySelectorAll('section[data-key]')){
  for(const o of sec.querySelectorAll('[role=radio]'))o.setAttribute('aria-checked',String(st[sec.dataset.key]===o.dataset.v));
 }
 const n=KEYS.filter(k=>st[k]).length;
 count.textContent=n+' of 8 picked';
 const t=noteEl.value.trim();
 out.value='SITTING 1: '+KEYS.map(k=>k+'='+(st[k]||'-')).join('; ')+'; note='+(t||'none');
}
function save(){try{localStorage.setItem(KEY,JSON.stringify({a:st,n:noteEl.value}));}catch(e){}render();}
function pick(o){const k=o.closest('section').dataset.key;if(st[k]===o.dataset.v)delete st[k];else st[k]=o.dataset.v;btn.textContent='Copy';save();}
for(const o of document.querySelectorAll('[role=radio]')){
 o.addEventListener('click',()=>pick(o));
 o.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();pick(o);}});
}
noteEl.value=note;
noteEl.addEventListener('input',()=>{btn.textContent='Copy';save();});
btn.onclick=async()=>{
 render();out.focus();out.select();
 try{await navigator.clipboard.writeText(out.value);}catch(e){try{document.execCommand('copy');}catch(e2){}}
 btn.textContent='Copied';
};
render();
`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sitting 1</title><style>${css}</style></head><body><main><h1>Sitting 1: tap one in each section</h1><p class="h">Tap a card to pick it. One per section. Then press Copy and paste the text into the chat.</p>
${body}</main><div id="bar"><div class="in"><div class="row"><b id="count">0 of 8 picked</b><button id="copy" type="button">Copy</button></div><input id="note" type="text" placeholder="Anything to change? optional" aria-label="Note"></div><textarea id="out" readonly aria-hidden="true" tabindex="-1"></textarea></div><script>${js}</script></body></html>`;
fs.writeFileSync(dir + '/sitting-1.html', html);
console.log('wrote', html.length);
