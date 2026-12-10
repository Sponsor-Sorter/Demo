'use strict';
// Exercise the shipping preview and all shipping CSS without an account, ad
// provider, reward service or production network connection.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.MEADOW_PLAYWRIGHT_MODULE||'../tools/meadow-ui-tests/node_modules/playwright-core');
const root=path.resolve(__dirname,'../meadow-and-market'),output=process.env.MEADOW_PREVIEW_OUTPUT;
const source=fs.readFileSync(path.join(root,'farm-club.js'),'utf8');
const start=source.indexOf(' async function adPreview('),end=source.indexOf(' function finished()',start);
assert(start>=0&&end>start,'Shipping preview boundaries must be reviewed if changed');
const preview=source.slice(start,end);
const styles=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m=>'<link rel="stylesheet" href="'+m[1]+'">').join('');
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'">${styles}<button id="open">Preview</button><script>
let adTimer=0,adOpening=false;const dialog={open:true},api={notify:()=>{}};
window.fixture={finished:0};window.meadowStore={advertisement:async()=>({test:true})};
const beginRound=async()=>({id:'isolated-preview'}),finishRound=async()=>{fixture.finished++;return {};},status=()=>{},draw=()=>{};
${preview}
window.openPreview=rewarded=>adPreview(rewarded);
</script>`;
const executable=process.env.MEADOW_CHROME||['/usr/bin/google-chrome','/usr/bin/chromium','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p=>fs.existsSync(p));
assert(executable,'A supported installed Chromium browser is required');
function guard(){
 const scope=process.env.MEADOW_PREVIEW_SCOPE;if(!scope)return;
 const own=JSON.parse(fs.readFileSync(scope));assert(own.active&&!own.released&&Date.now()<Date.parse(own.actionCutoff)-10000,'Preview scope ended');
 for(const name of ['root-handoff-current-20261121.json','admin-current-stage-status.json']){const state=JSON.parse(fs.readFileSync('D:/Chat Gpt/workspaces/fairplay-admin-weekly-audit-20261119/'+name));assert(state.browser.active&&path.resolve(state.browser.lease)===path.resolve(scope),'Browser scope changed');}
}
(async()=>{guard();if(output)fs.mkdirSync(output,{recursive:true});const browser=await chromium.launch({executablePath:executable,headless:true,args:['--disable-gpu']});
 try{
  const page=await browser.newPage(),errors=[],blocked=[],rows=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!=='http://localhost:8771'){blocked.push(url.href);return route.abort();}
   if(url.pathname==='/meadow-and-market/ad-preview-fixture')return route.fulfill({contentType:'text/html',body:html});
   const name=url.pathname.replace(/^\/meadow-and-market\//,'');if(name==='farm-club.css'&&process.env.MEADOW_PREVIEW_BASELINE_CSS)return route.fulfill({path:process.env.MEADOW_PREVIEW_BASELINE_CSS});
   if(!/^[a-z0-9-]+\.css$|^assets\/generated\/market\/farmers-market\.webp$/.test(name))return route.fulfill({status:404,body:''});
   let file=path.join(root,name);if(!fs.existsSync(file)&&process.env.MEADOW_ASSET_ROOT)file=path.join(process.env.MEADOW_ASSET_ROOT,name);return route.fulfill({path:file});});
  for(const [width,height] of [[320,568],[568,320],[844,393],[1024,768]])for(const rewarded of [false,true]){
   guard();await page.setViewportSize({width,height});await page.goto('http://localhost:8771/meadow-and-market/ad-preview-fixture');await page.evaluate(r=>openPreview(r),rewarded);
   const d=page.locator('#club-ad-preview-dialog'),button=d.locator('button');await assert.rejects(button.click({timeout:150}),/Timeout/,'Countdown cannot be skipped');assert(await d.isVisible());
   await page.getByRole('button',{name:rewarded?'Finish preview & collect test reward':'Return to farm',exact:true}).waitFor();
   const geometry=await d.evaluate(d=>{const b=d.querySelector('button').getBoundingClientRect(),r=d.getBoundingClientRect(),img=d.querySelector('img');return {dialog:{x:r.x,y:r.y,width:r.width,height:r.height},button:{x:b.x,y:b.y,width:b.width,height:b.height},scrollHeight:d.scrollHeight,clientHeight:d.clientHeight,artLoaded:img.complete&&img.naturalWidth>0};});
   const b=geometry.button;console.log(JSON.stringify({width,height,rewarded,...geometry}));assert(b.width>=44&&b.height>=44,'Return target must be at least44px');assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,'Return control must be wholly visible without scrolling');assert(geometry.scrollHeight<=geometry.clientHeight+1,'Preview does not require internal scrolling');assert(geometry.artLoaded,'Original HD preview artwork loads');
   if(output)await page.screenshot({path:path.join(output,`preview280-${width}x${height}-${rewarded?'reward':'popup'}.png`)});
   await button.click();assert.equal(await d.count(),0,'Normal close removes the preview');assert.equal(await page.evaluate(()=>fixture.finished),rewarded?1:0,'Only the isolated rewarded branch completes its round');rows.push({width,height,rewarded,...geometry});
  }
  assert.deepEqual(errors,[]);assert(blocked.every(u=>u.startsWith('https://fonts.googleapis.com/')),'All non-local requests remain blocked');const result={rows,errors,blockedFontImports:blocked.length,productionRequests:0,realAds:0};if(output)fs.writeFileSync(path.join(output,'PREVIEW280.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({cases:rows.length,errors,productionRequests:0,realAds:0}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
