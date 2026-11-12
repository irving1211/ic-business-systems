const path=require('path'),fs=require('fs'),http=require('http');
const ROOT=path.resolve(__dirname,'..','..','..');
const T={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json','.txt':'text/plain','.xml':'application/xml'};
http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';
const f=path.normalize(path.join(ROOT,p));
if(!f.startsWith(ROOT)||/[\/](_src|\.git|node_modules)([\/]|$)/.test(f.slice(ROOT.length))){res.writeHead(404).end('nf');return}
fs.readFile(f,(e,b)=>{if(e){res.writeHead(404).end('nf');return}res.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(b)})}).listen(4793,'127.0.0.1');
