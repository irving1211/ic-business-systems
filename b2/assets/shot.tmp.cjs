const {chromium}=require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:600}});
await p.goto('file:///D:/AgenticHub/projects/icbs-site-2026-11/b2/assets/sheet-marks.html');
await p.screenshot({path:'D:/AgenticHub/projects/icbs-site-2026-11/b2/assets/sheet-marks.png',fullPage:true});await b.close();})();
