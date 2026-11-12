const { chromium, devices } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const sharp = require('D:/AgenticHub/tools/worldgen/node_modules/sharp');
const out = __dirname;
const sites = [['smeredith','https://smeredithplumbing.com'],['mia','https://miabeautyboutique.com'],['sigs','https://sigskitchen.com']];
const H = +(process.argv[2]||3200);
(async()=>{
  const b = await chromium.launch();
  for (const [name,url] of sites) {
    const ctx = await b.newContext({...devices['iPhone 13'], viewport:{width:390,height:844}, deviceScaleFactor:2});
    const p = await ctx.newPage();
    let ok=false;
    for (let t=0;t<2&&!ok;t++){ try{ await p.goto(url,{waitUntil:'networkidle',timeout:45000}); ok=true;}catch(e){console.log(name,'retry',e.message);} }
    await p.waitForTimeout(1500);
    // scroll to trigger lazy/reveal
    await p.evaluate(async h=>{for(let y=0;y<h;y+=400){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,150));}window.scrollTo(0,0);},H);
    await p.waitForTimeout(800);
    const info = await p.evaluate(()=>{
      const r=[];
      document.querySelectorAll('*').forEach(e=>{const s=getComputedStyle(e);
        if(s.position==='fixed'||s.position==='sticky'){
          const bb=e.getBoundingClientRect();
          const topAnch = bb.top < 200 && s.position!=='fixed' || (s.position==='fixed' && bb.top<100 && bb.height<200);
          if(topAnch){ e.style.position= s.position==='fixed'?'absolute':'relative'; r.push('kept-top '+e.tagName+'.'+e.className); }
          else { e.style.display='none'; r.push('hid '+e.tagName+'.'+e.className+' '+Math.round(bb.top)+'/'+Math.round(bb.height)); }
        }});
      return {r, h:document.documentElement.scrollHeight};
    });
    console.log(name, JSON.stringify(info));
    const h = Math.min(H, info.h);
    const png = await p.screenshot({fullPage:true, clip:{x:0,y:0,width:390,height:h}});
    for (const q of [68,62,56,50,44]) { const buf = await sharp(png).webp({quality:q}).toBuffer(); if (buf.length<255000||q===44){ require('fs').writeFileSync(`${out}/long-${name}.webp`,buf); console.log(name,'q',q,buf.length); break; } }
    await ctx.close();
  }
  await b.close();
})();
