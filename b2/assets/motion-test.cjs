const { webkit } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const fs = require('fs');
const dir = __dirname, url = 'file:///' + dir.split(String.fromCharCode(92)).join('/') + '/motion-test.html';
(async () => {
  const b = await webkit.launch();
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url);
  const frames = [];
  // pause every animation and seek to the exact time so frames are repeatable
  for (const [i, t] of [100, 600, 1800].entries()) {
    await p.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), t);
    const f = `${dir}/motion-${i}.png`;
    await p.screenshot({ path: f }); frames.push(f.split(String.fromCharCode(92)).join('/'));
  }
  await ctx.close();
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p2 = await c2.newPage(); await p2.goto(url); await p2.waitForTimeout(50);
  const reducedMotionFinal = await p2.evaluate(() => {
    const ps = [...document.querySelectorAll('path.d')];
    return ps.length === 5 && document.getAnimations().length === 0 && ps.every(e => parseFloat(getComputedStyle(e).strokeDashoffset) === 0);
  });
  await b.close();
  const kb = n => +(fs.statSync(`${dir}/${n}`).size/1024).toFixed(2);
  const k = { html: kb('motion-test.html'), css: kb('motion.css'), js: 0 }; k.total = +(k.html+k.css+k.js).toFixed(2);
  console.log(JSON.stringify({ engine: 'webkit', frames, reducedMotionFinal, kb: k, consoleErrors: errs }));
})();
