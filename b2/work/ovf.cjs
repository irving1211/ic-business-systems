const { chromium } = require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..');
const srv=http.createServer((q,s)=>{let p=new URL(q.url,'http://x').pathname;if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(ROOT,p),(e,b)=>{if(e){s.writeHead(404).end();return}s.writeHead(200,{'Content-Type':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':'application/octet-stream'});s.end(b)})}).listen(0,async()=>{
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:390,height:844}});
 await pg.goto('http://127.0.0.1:'+srv.address().port+'/work/');await pg.waitForTimeout(500);
 console.log(await pg.evaluate(()=>{const out=[];document.querySelectorAll('main > section').forEach((s,i)=>{s.style.display='none';out.push(i+':'+document.documentElement.scrollWidth)});const de=document.documentElement;const r=[de.scrollWidth,de.clientWidth,document.body.scrollWidth,document.body.clientWidth];
  const bad=[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.w-cards')).slice(0,12).map(e=>e.tagName+'.'+e.className.toString().slice(0,30)+' '+Math.round(e.getBoundingClientRect().right));return JSON.stringify({r,bad,out})}));
 await b.close();srv.close()});
