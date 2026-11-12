// Rougher hand-drawn marker set: seeded wobble on parametric strokes, ends overshoot. Output marks2.svg (+ sheet page).
import fs from 'node:fs';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = (n) => { const a = [rnd()*6, rnd()*6, rnd()*6], f = [1, 2.3, 3.7], w = [1, .5, .3]; return (t) => n * (w[0]*Math.sin(f[0]*t+a[0]) + w[1]*Math.sin(f[1]*t+a[1]) + w[2]*Math.sin(f[2]*t+a[2])) / 1.8; };
const smooth = (p) => { let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`; for (let i = 0; i < p.length - 1; i++) { const p0 = p[i-1] || p[i], p1 = p[i], p2 = p[i+1], p3 = p[i+2] || p2; d += ` C${(p1[0]+(p2[0]-p0[0])/6).toFixed(1)} ${(p1[1]+(p2[1]-p0[1])/6).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])/6).toFixed(1)} ${(p2[1]-(p3[1]-p1[1])/6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; } return d; };
const ring = (w, h, turns = 1.12, start = -2.5) => { const nx = noise(w*.035), ny = noise(h*.07), pts = []; const N = 26; for (let i = 0; i <= N; i++) { const t = start + (i/N) * turns * Math.PI * 2; const grow = 1 + .05 * (i/N); pts.push([w/2 + (w/2-4) * grow * Math.cos(t) + nx(t) , h/2 + (h/2-5) * (2-grow) * Math.sin(t) + ny(t) + (i/N)*h*.06 - h*.03]); } return smooth(pts); };
const line = (x1, y1, x2, y2, bow = 0, wob = 2, N = 9) => { const n = noise(wob), pts = []; const dx = x2-x1, dy = y2-y1, L = Math.hypot(dx, dy), px = -dy/L, py = dx/L; for (let i = 0; i <= N; i++) { const u = i/N, b = bow * Math.sin(u*Math.PI) + n(u*5); pts.push([x1+dx*u+px*b, y1+dy*u+py*b]); } return smooth(pts); };
const sym = (id, w, h, paths) => `<symbol id="${id}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${paths.map((d) => `<path pathLength="1" d="${d}"/>`).join('')}</symbol>`;
const S = [
  sym('ring-wide', 300, 110, [ring(300, 110)]),
  sym('ring-tall', 130, 170, [ring(130, 170, 1.1, -1.4)]),
  sym('ring-double', 300, 120, [ring(300, 120, 1.95, -2.8)]),
  sym('arrow-curve-right', 140, 90, [line(8, 78, 118, 22, -22, 2.5), line(96, 10, 124, 20, 2, 1, 3), line(124, 20, 106, 44, -2, 1, 3)]),
  sym('arrow-curve-left', 140, 90, [line(132, 10, 20, 70, -24, 2.5), line(44, 52, 16, 72, 2, 1, 3), line(16, 72, 46, 84, 1, 1, 3)]),
  sym('arrow-down', 60, 130, [line(30, 6, 28, 112, 5, 2.5), line(8, 86, 28, 116, -2, 1, 3), line(28, 116, 52, 82, -2, 1, 3)]),
  sym('underline-squiggle', 220, 30, [line(6, 16, 214, 12, 0, 5, 14)]),
  sym('underline-double', 220, 40, [line(6, 12, 212, 8, 3, 2.2), line(206, 24, 18, 30, 2, 2.4)]),
  sym('tick', 70, 70, [line(8, 38, 24, 58, -2, 1, 3), line(24, 58, 62, 8, 5, 1.6, 5)]),
  sym('cross', 60, 60, [line(8, 10, 50, 52, 3, 1.5, 4), line(52, 8, 10, 50, -3, 1.5, 4)]),
  sym('bracket-left', 40, 140, [line(34, 6, 12, 14, 4, 1, 3) , line(12, 14, 10, 126, 4, 2.5), line(10, 126, 34, 134, 3, 1, 3)]),
  sym('star-burst', 80, 80, [0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05 + .3, r1 = 12 + rnd()*4, r2 = 30 + rnd()*8; return line(40+r1*Math.cos(a), 40+r1*Math.sin(a), 40+r2*Math.cos(a), 40+r2*Math.sin(a), 1.5, .8, 3); })),
  sym('circle-number', 70, 70, [ring(70, 70, 1.15, -1.9)]),
];
const filter = `<filter id="rough" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6"/></filter>`;
fs.writeFileSync('marks2.svg', `<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>${filter}${S.join('')}</defs></svg>`);
const ids = [...S.join('').matchAll(/symbol id="([^"]+)" viewBox="0 0 (\d+) (\d+)"/g)];
fs.writeFileSync('sheet-marks2.html', `<body style="margin:0;background:#0b0b0c;color:#d4af37;font:12px system-ui">${fs.readFileSync('marks2.svg','utf8')}<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:30px;padding:30px;width:1140px">${ids.map(([, id, w, h]) => `<div style="text-align:center"><svg width="${w*.8}" height="${h*.8}" style="overflow:visible;filter:url(#rough);stroke-width:3.4px"><use href="#${id}"/></svg><div style="color:#888;margin-top:8px">${id}</div></div>`).join('')}</div></body>`);
console.log(fs.statSync('marks2.svg').size);
