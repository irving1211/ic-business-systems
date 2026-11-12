const fs=require('fs'),path=require('path');
const {chromium}=require('D:/AgenticHub/tools/worldgen/node_modules/playwright');
const axeSrc=fs.readFileSync('D:/AgenticHub/tools/worldgen/node_modules/axe-core/axe.min.js','utf8');
const BASE='http://127.0.0.1:4793',ROOT=path.resolve(__dirname,'..','..','..');
(async()=>{
const b=await chromium.launch();const out={axe:[],links:{},js:{},words:{}};
const ext=new Set();
for(const [lang,url] of [['en','/'],['es','/es/']]){
 for(const w of [390,1440]){
  const ctx=await b.newContext({viewport:{width:w,height:w>1000?900:844}});
  await ctx.route(/formsubmit\.co|\/api\/contact/,r=>r.abort());
  const p=await ctx.newPage();
  const jsRes=[];p.on('response',async r=>{if(/javascript/.test(r.headers()['content-type']||'')&&r.url().startsWith(BASE)){let n=0;try{n=(await r.body()).length}catch(e){}jsRes.push([r.url().replace(BASE,''),n])}});
  await p.goto(BASE+url,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1500);
  await p.evaluate(axeSrc);
  const r=await p.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}));
  out.axe.push({lang,w,violations:r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target.join(' '))}))});
  if(w===390){
   out.js[lang]=jsRes;
   // scroll through to trigger lazy loads
   const H=await p.evaluate(()=>document.documentElement.scrollHeight);for(let y=0;y<H;y+=300){await p.evaluate(Y=>scrollTo(0,Y),y);await p.waitForTimeout(40)}
   await p.waitForTimeout(500);out.js[lang+'_afterScroll']=jsRes.slice();
   out.words[lang]=await p.evaluate(()=>{let words=0;const wk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=wk.nextNode())){const t=n.textContent.trim();if(!t)continue;const el=n.parentElement;if(el.closest('script,style,noscript,[hidden]'))continue;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none')continue;words+=t.split(/\s+/).filter(x=>/[A-Za-z0-9\u00C0-\u017F]/.test(x)).length}
     const note=document.querySelector('.note-text');const nw=note?note.getAttribute('aria-label').split(/\s+/).length:0;return {words,noteLabelWords:nw}});
   const links=await p.evaluate(()=>{const ids=new Set([...document.querySelectorAll('[id]')].map(e=>e.id));return [...document.querySelectorAll('a[href]')].map(a=>({href:a.getAttribute('href'),abs:a.href,text:(a.textContent||a.getAttribute('aria-label')||'').trim().slice(0,30),hasId:null}))});
   const ids=await p.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));
   const res=[];
   for(const l of links){
    const h=l.href;let st;
    if(h.startsWith('#')){st=(h==='#'?'PLACEHOLDER #':ids.includes(h.slice(1))?'ok':'MISSING anchor')}
    else if(/^(mailto|tel|sms):/.test(h)){st='skip '+h.split(':')[0]}
    else if(l.abs.startsWith(BASE)){const u=new URL(l.abs);let f=u.pathname;if(f.endsWith('/'))f+='index.html';let fp=path.join(ROOT,decodeURIComponent(f));if(!fs.existsSync(fp)&&fs.existsSync(fp+'/index.html'))fp+='/index.html';
      if(!fs.existsSync(fp))st='BROKEN file';else{st='ok';if(u.hash){const html=fs.readFileSync(fp,'utf8');if(!new RegExp('id=["\']'+decodeURIComponent(u.hash.slice(1))+'["\']').test(html))st='MISSING anchor in target'}}}
    else{ext.add(l.abs);st='ext'}
    res.push({...l,st});
   }
   out.links[lang]=res;
  }
  await ctx.close();
 }
}
await b.close();
// external
out.ext={};
for(const u of ext){let s;try{let r=await fetch(u,{method:'HEAD',redirect:'follow',signal:AbortSignal.timeout(15000)});s=r.status;if(s>=400){r=await fetch(u,{method:'GET',redirect:'follow',signal:AbortSignal.timeout(15000)});s='GET '+r.status}}catch(e){s='ERR '+String(e.cause&&e.cause.code||e).slice(0,60)}out.ext[u]=s}
fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(out,null,1));
console.log(JSON.stringify({axe:out.axe,words:out.words,ext:out.ext,jsEn:out.js.en_afterScroll,jsEs:out.js.es_afterScroll,badLinks:Object.fromEntries(Object.entries(out.links).map(([k,v])=>[k,{total:v.length,bad:v.filter(x=>/BROKEN|MISSING|PLACEHOLDER/.test(x.st)),placeholder:v.filter(x=>/^(#|)$|example|lorem|TODO|xxx/i.test(x.href))}]))},null,1));
})();
