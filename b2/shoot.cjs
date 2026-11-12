const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
(async()=>{
  const b = await chromium.launch();
  const sites = [['smeredith','https://smeredithplumbing.com'],['mia','https://miabeautyboutique.com'],['sigs','https://sigskitchen.com'],['icbs-live','https://icbusinesssystems.com']];
  for (const [n,u] of sites){
    const c = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
    const p = await c.newPage();
    try{ await p.goto(u,{waitUntil:'networkidle',timeout:45000}); }catch(e){ console.log(n,'nav',e.message.slice(0,80)); }
    await p.waitForTimeout(1500);
    await p.screenshot({path:`captures/${n}-390.png`});
    console.log(n,'ok');
    await c.close();
  }
  await b.close();
})();
