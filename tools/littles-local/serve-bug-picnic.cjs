'use strict';
require('./qa-network.cjs');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../meadow-market-littles'),fixture=path.join(__dirname,'bug-picnic-qa.html'),layouts=path.join(__dirname,'bug-picnic-layouts.html'),inputs=path.join(__dirname,'bug-input100-qa.html'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2','.woff':'font/woff','.webmanifest':'application/manifest+json'};
http.createServer((req,res)=>{
 if(process.env.LITTLES_QA_TRACE_REQUESTS==='1'){console.log('request '+req.url);res.once('finish',()=>console.log('response '+res.statusCode+' '+req.url));}
 // Every response, including errors and the full app entry, forbids remote auth,
 // realtime and form requests. A fresh QA profile cannot provision a live guest.
 res.setHeader('Content-Security-Policy',"connect-src 'self'; form-action 'self'");
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 try{
  const url=new URL(req.url,'http://127.0.0.1'),name=decodeURIComponent(url.pathname);
  if(name==='/qa/hub119-home'){const tag='<script src="/qa/vip118-home-fixture.js"></script><script src="/qa/hub119-home-fixture.js"></script>',html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<head>','<head><base href="/">').replace(/(<script src="commerce\.js\?v=\d+"><\/script>)/,tag+'$1').replace(/(<script src="hub\.js\?v=\d+"><\/script>)/,tag+'$1');res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(html);return;}
  if(name==='/qa/hub119-home-fixture.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.writeHead(200).end(fs.readFileSync(path.join(__dirname,'hub119-home-fixture.js'),'utf8'));return;}
  if(name==='/qa/vip118-home'){const tag='<script src="/qa/vip118-home-fixture.js"></script>',html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<head>','<head><base href="/">').replace(/(<script src="commerce\.js\?v=\d+"><\/script>)/,tag+'$1').replace(/(<script src="vip-stickers\.js\?v=\d+"><\/script>)/,tag+'$1');res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(html);return;}
  if(name==='/qa/vip118-home-fixture.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.writeHead(200).end(fs.readFileSync(path.join(__dirname,'vip118-home-fixture.js'),'utf8'));return;}
  if(name==='/qa/reviews117-home'){const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<head>','<head><base href="/">').replace(/(<script src="app\.js\?v=\d+"><\/script>)/,'<script src="/qa/reviews117-home-fixture.js"></script>$1');res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(html);return;}
  if(name==='/qa/reviews117-home-fixture.js'){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.writeHead(200).end(fs.readFileSync(path.join(__dirname,'reviews117-home-fixture.js'),'utf8'));return;}
  if(name==='/qa/reviews117'){const styles=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<link\b(?=[^>]*\brel="stylesheet")[^>]*>/g)||[];res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(fs.readFileSync(path.join(__dirname,'reviews117-qa.html'),'utf8').replace('<!-- LITTLES_QA_STYLES -->',styles.join('')));return;}
  const network=path.join(__dirname,'qa-network.html'),writing=path.join(__dirname,'writing101-qa.html'),christmas=path.join(__dirname,'christmas106-qa.html'),more=path.join(__dirname,'christmas107-qa.html'),extra=path.join(__dirname,'christmas108-qa.html'),farm=path.join(__dirname,'christmas109-qa.html'),cookie=path.join(__dirname,'cookie110-qa.html'),audit=path.join(__dirname,'christmas111-qa.html'),everyday=path.join(__dirname,'farm112-qa.html');
  if(name==='/qa/learning115'){const styles=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<link\b(?=[^>]*\brel="stylesheet")[^>]*>/g)||[];res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(fs.readFileSync(path.join(__dirname,'learning115-qa.html'),'utf8').replace('<!-- LITTLES_QA_STYLES -->',styles.join('')));return;}
  if(name==='/qa/egg114'){const styles=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<link\b(?=[^>]*\brel="stylesheet")[^>]*>/g)||[];res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(fs.readFileSync(path.join(__dirname,'egg114-qa.html'),'utf8').replace('<!-- LITTLES_QA_STYLES -->',styles.join('')));return;}
  if(name==='/qa/harvest113'){const styles=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<link\b(?=[^>]*\brel="stylesheet")[^>]*>/g)||[];res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(fs.readFileSync(path.join(__dirname,'harvest113-qa.html'),'utf8').replace('<!-- LITTLES_QA_STYLES -->',styles.join('')));return;}
  if(name==='/qa/christmas106-home'||name==='/qa/farm112-home'){const script=name==='/qa/farm112-home'?'farm112':'christmas106';const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<head>','<head><base href="/">').replace(/(<script src="app\.js\?v=\d+"><\/script>)/,'<script src="/qa/'+script+'-home-fixture.js"></script>$1');res.setHeader('Content-Type','text/html; charset=utf-8');res.writeHead(200).end(html);return;}
  const christmasHome=path.join(__dirname,'christmas106-home-fixture.js'),farmHome=path.join(__dirname,'farm112-home-fixture.js');
  const file=name==='/qa/farm112-home-fixture.js'?farmHome:name==='/qa/farm112'?everyday:name==='/qa/christmas111'?audit:name==='/qa/cookie110'?cookie:name==='/qa/christmas106-home-fixture.js'?christmasHome:name==='/qa/christmas109'?farm:name==='/qa/christmas108'?extra:name==='/qa/christmas107'?more:name==='/qa/christmas106'?christmas:name==='/qa/network-isolation'?network:name==='/qa/writing101'?writing:name==='/qa/bug-picnic'?fixture:name==='/qa/bug-picnic-layouts'?layouts:name==='/qa/bug-input100'?inputs:path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));
  if(file!==farmHome&&file!==everyday&&file!==audit&&file!==cookie&&file!==farm&&file!==extra&&file!==more&&file!==christmasHome&&file!==christmas&&file!==network&&file!==fixture&&file!==layouts&&file!==inputs&&file!==writing&&!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  if(file===everyday||file===audit||file===cookie||file===farm||file===extra||file===more||file===writing||file===christmas){
   const styles=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<link\b(?=[^>]*\brel="stylesheet")[^>]*>/g)||[];
   const html=fs.readFileSync(file,'utf8').replace('<!-- LITTLES_QA_STYLES -->',styles.join(''));
   res.writeHead(200).end(html);return;
  }
  res.writeHead(200);fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(400).end();}
}).listen(Number(process.env.LITTLES_QA_PORT)||4399,'127.0.0.1',()=>console.log('Littles isolated QA: http://127.0.0.1:'+(Number(process.env.LITTLES_QA_PORT)||4399)+'/qa/learning115'));
