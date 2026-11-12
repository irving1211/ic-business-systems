// One-off: adds the note-form strings, the message composer and the note styles. Run once from the project root.
const fs = require('fs');
const once = (s, a, b, what) => { if (s.split(a).length !== 2) throw new Error('expected exactly one: ' + what); return s.split(a).join(b); };

// ---- strings
let s = fs.readFileSync('_src/strings.mjs', 'utf8');
const E = s.includes('\r\n') ? '\r\n' : '\n';
const en = { noteH: 'Or leave me a note', noteHi: 'Hi Irving, I’m', noteFrom: 'from', notePhName: 'your name', notePhBiz: 'your business', noteNeed: 'I need', need1: 'a new website', need2: 'my site fixed', need3: 'Google profile help', need4: 'a school or town review', need5: 'something else', noteReach: 'Reach me at', noteTpl: 'Hi Irving, I’m {name}{from}. I need {need}.', noteTplFrom: ' from {business}' };
const es = { noteH: 'O déjame una nota', noteHi: 'Hola Irving, soy', noteFrom: 'de', notePhName: 'tu nombre', notePhBiz: 'tu negocio', noteNeed: 'Necesito', need1: 'un sitio web nuevo', need2: 'arreglar mi sitio', need3: 'ayuda con mi perfil de Google', need4: 'una revisión para escuela o municipio', need5: 'otra cosa', noteReach: 'Respóndeme al', noteTpl: 'Hola Irving, soy {name}{from}. Necesito {need}.', noteTplFrom: ' de {business}' };
const block = (o, c) => Object.entries(o).map(([k, v]) => `    "home2.${k}": ${JSON.stringify(v)},${c}`).join(E) + E;
s = once(s, '    "home2.cfLabel": "Contact form",' + E, '    "home2.cfLabel": "Contact form",' + E + block(en, ''), 'en cfLabel');
s = once(s, '    "home2.cfLabel": "Formulario de contacto",' + E, '    "home2.cfLabel": "Formulario de contacto",' + E + block(es, ' // writer pass pending'), 'es cfLabel');
s = once(s, '"home2.reviewLink": "See what the review covers"', '"home2.reviewLink": "See school and town pricing"', 'en reviewLink');
s = once(s, '"home2.reviewLink": "Mira qué cubre la revisión"', '"home2.reviewLink": "Mira los precios para escuelas y municipios"', 'es reviewLink');
s = once(s, '"home2.cfSend": "Send it to Irving"', '"home2.cfSend": "Send the note"', 'en cfSend');
s = once(s, '"home2.cfSend": "Envíaselo a Irving"', '"home2.cfSend": "Enviar la nota"', 'es cfSend');

// ---- script: compose the message from the note
let j = fs.readFileSync('ic.js', 'utf8');
const JE = j.includes('\r\n') ? '\r\n' : '\n';
const a = '        var data = new FormData(cf);' + JE;
j = once(j, a, a +
  '        var nm = cf.querySelector("[data-note-msg]");' + JE +
  '        if (nm) { var biz = String(data.get("business") || "").trim(); data.set("message", nm.dataset.tpl.replace("{name}", name).replace("{from}", biz ? nm.dataset.from.replace("{business}", biz) : "").replace("{need}", String(data.get("need") || ""))); }' + JE, 'js FormData');

// ---- styles
let c = fs.readFileSync('ic.css', 'utf8');
if (c.includes('.note-h{')) throw new Error('css already applied');
const CE = c.includes('\r\n') ? '\r\n' : '\n';
c += CE + [
  '/* ---------- contact: the note form (Irving picked option B, 2026-11-12) ---------- */',
  '.note-h{margin:0 0 var(--sp-5);font-family:var(--display);font-variation-settings:"opsz" 72;font-weight:650;font-size:var(--fs-4);letter-spacing:-.02em;line-height:1.1}',
  '.note{--ink:#16130e;position:relative;max-width:520px;margin:0 var(--sp-1);padding:var(--sp-5) var(--sp-4) calc(var(--sp-5) + var(--sp-1));background:#efe9da;color:var(--ink);border-radius:3px;transform:rotate(-1.2deg);box-shadow:0 18px 40px rgba(0,0,0,.6)}',
  '.note .tape{position:absolute;top:-13px;left:42%;width:86px;height:26px;background:rgba(212,175,55,.8);transform:rotate(3deg)}',
  '.note .nl,.note legend{margin:0;font-family:var(--display);font-variation-settings:"opsz" 72;font-weight:500;font-size:var(--fs-3);line-height:2;letter-spacing:-.01em}',
  '.note .blank{width:7.4em;max-width:100%;margin:0;padding:0 var(--sp-1) 2px;border:0;border-bottom:2.5px solid var(--ink);border-radius:0;background:none;color:#5e4500;font-family:var(--text);font-weight:650;font-size:var(--fs-2);line-height:1.3;text-align:center}',
  '.note .blank.wide{width:100%;text-align:left;margin-top:var(--sp-1)}',
  '.note .blank::placeholder{color:rgba(22,19,14,.62);font-weight:500}',
  '.note .blank:focus-visible,.note .pick input:focus-visible+span{outline:3px solid var(--ink);outline-offset:3px}',
  '.needs{margin:var(--sp-3) 0;padding:0;border:0;min-width:0}',
  '.needs legend{padding:0}',
  '.pick{display:inline-block;margin:var(--sp-1) 2px;cursor:pointer}',
  '.pick input{position:absolute;opacity:0;width:1px;height:1px}',
  '.pick span{display:inline-block;padding:9px var(--sp-3);border:2px solid var(--ink);border-radius:99px;font-family:var(--text);font-weight:600;font-size:var(--fs-1);line-height:1.3;transition:background var(--m-quick) var(--ease-out),color var(--m-quick) var(--ease-out)}',
  '.pick input:checked+span{background:var(--ink);color:#efe9da}',
  '.note .fld-err{color:#8a1c00;margin:0 0 var(--sp-2)}',
  '.cform .send{margin-top:var(--sp-5)}',
  '@media (prefers-reduced-motion:reduce){.pick span{transition:none}}',
].join(CE) + CE;

fs.writeFileSync('_src/strings.mjs', s);
fs.writeFileSync('ic.js', j);
fs.writeFileSync('ic.css', c);
console.log('applied');
