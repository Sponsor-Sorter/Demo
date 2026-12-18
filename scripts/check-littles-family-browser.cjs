'use strict';
require('../tools/littles-local/qa-network.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),port=4421,url='http://127.0.0.1:'+port;
const {chromium}=require(process.env.LITTLES_PLAYWRIGHT_MODULE||root+'/tools/littles-kitchen-tests/node_modules/playwright-core');
const wait=ms=>new Promise(r=>setTimeout(r,ms)),errors=[],out=process.env.LITTLES_INVITE_OUTPUT;
function fixture(){
 if(location.hostname!=='127.0.0.1')throw Error('Fixture requires localhost');
 const qa=window.familyQA={actor:'a1000000-0000-4000-8000-000000000001',balance:0,calls:[],shares:[],copies:[],online:true,ready:true,quality:138};
 Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{register:()=>Promise.resolve({}),getRegistration:()=>Promise.resolve(undefined),controller:null,addEventListener(){},removeEventListener(){}}});
 window.meadowWeeklyFair.getQualityBuild=()=>qa.quality;
 Object.assign(window.meadowLittlesCloud,{
  init:()=>Promise.resolve(),getStatus:()=>({userId:qa.actor,parentReady:qa.ready}),queueSave:()=>{},
  giftIdentity:()=>({userId:qa.actor,parentReady:qa.ready,sessionKey:'fixture'}),
  reviews:async()=>({schema_version:1,game:'littles',can_submit:true,review:null,preferences:{later_until:null,disabled:false,already_reviewed:{website:false,google_play:false,steam:false}}}),
  invite:async(op,code)=>{
   qa.calls.push(op);
   if(!qa.online)throw Error('offline');
   const answer={enabled:true,stars:qa.balance,result:'ok',bonus:true};
   if(op==='create')return {...answer,code:'LIT-AAAA-BBBB-CCCC',expires:'2026-12-31T00:00:00Z'};
   if(op==='accept'&&code==='LIT-AAAA-BBBB-CCCC')return {...answer,joined:true,can_check:true,result:'accepted'};
   if(op==='check'){qa.balance=5;return {...answer,stars:5,credited:true,joined:true};}
   return answer;
  }
 });
 Object.defineProperty(navigator,'share',{value:async data=>{qa.shares.push(data);throw new DOMException('Cancelled','AbortError');}});
 Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>qa.copies.push(text)}});
}
async function gate(page){
 await page.locator('#littles-hub[open] [data-hub-exit]').click();
 await page.locator('#littles-hub[open]').waitFor({state:'detached'});
 await page.locator('#settings-button').click();
 const form=page.locator('[data-parent-gate]'),input=form.locator('input');
 await input.fill('1');await form.locator('button').click();
 assert.equal(await page.locator('.parent-reviews,.mml-review-dialog').count(),0);
 const q=await form.locator('label').innerText();
 const names=['twenty one','twenty seven','thirty three','thirty eight','forty two','forty six'];
 const nums=q.match(new RegExp(names.join('|'),'g'));assert.equal(nums.length,2);
 await input.fill(String(nums.reduce((s,n)=>s+[21,27,33,38,42,46][names.indexOf(n)],0)));
 await form.locator('button').click();
}
async function run(){
 const server=spawn(process.execPath,['tools/littles-local/serve-bug-picnic.cjs'],{cwd:root,windowsHide:true,env:{...process.env,LITTLES_QA_PORT:String(port),LITTLES_QA_FALLBACK:root+'/meadow-market-littles'}});
 let browser;
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',()=>reject(Error('Fixture server stopped')));});
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'google-chrome')});
  for(const viewport of [{width:797,height:384},{width:320,height:640},{width:1024,height:768}]){
   const c=await browser.newContext({viewport,serviceWorkers:'block',hasTouch:true});
   const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));
   await c.route('**/*',route=>{
    const target=new URL(route.request().url());
    if(target.origin!==url){errors.push('Outbound '+target.origin);return route.abort();}
    if(target.pathname==='/qa/reviews117-home-fixture.js')return route.fulfill({contentType:'text/javascript',body:'('+fixture.toString()+')()'});
    return route.continue();
   });
   await p.goto(url+'/qa/reviews117-home',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.familyQA&&window.meadowLittlesApp);
   assert.equal(await p.locator('.parent-reviews,.mml-review-dialog').count(),0);
   await gate(p);await p.locator('[data-rate]').click();
   assert.deepEqual(await p.locator('.mml-review-link').evaluateAll(a=>a.map(n=>n.href)),[
    'https://play.google.com/store/apps/details?id=com.meadowmarket.littles','https://sponsorsorter.com/game-reviews.html?game=littles']);
   const [primary,secondary]=await p.locator('.mml-review-link').evaluateAll(a=>a.map(n=>{const {top,width,height}=n.getBoundingClientRect();return {top,width,height};}));
   assert(primary.top+primary.height<=secondary.top&&primary.width>secondary.width&&secondary.height>=44);
   if(out)await p.screenshot({path:path.join(out,'review-'+viewport.width+'.png')});
   await p.locator('[data-mml-review-later]').click();
   const open=()=>p.getByRole('button',{name:'Invite friends',exact:true}).click();
   await open();await p.locator('[data-create]').waitFor();
   const checkLayout=async()=>{
    const issues=await p.locator('.mml-invitation').evaluate(d=>{
     const targets=[...d.querySelectorAll('button:not([hidden]),input')].map(n=>n.getBoundingClientRect());
     return {overflow:d.scrollWidth>d.clientWidth+1,tiny:targets.some(b=>b.height<44||b.width<44),overlap:targets.some((b,i)=>targets.slice(i+1).some(a=>a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom))};
    });assert.deepEqual(issues,{overflow:false,tiny:false,overlap:false});
   };
   await checkLayout();
   if(out)await p.screenshot({path:path.join(out,'parents-'+viewport.width+'.png')});
   await p.locator('[data-create]').click();await p.locator('.mml-invitation output').waitFor();await checkLayout();
   await p.locator('[data-share]').click();await p.getByText('Sharing cancelled.').waitFor();
   await p.locator('[data-copy]').click();
   const qa=await p.evaluate(()=>familyQA);assert.equal(qa.copies[0],qa.shares[0].text);
   assert(!qa.copies[0].includes(qa.actor));assert.equal(qa.balance,0);assert(!qa.calls.includes('accept'));
   await p.locator('[data-return]').click();
   const input=p.locator('.mml-invitation input');await input.fill('invalid');await input.press('Enter');
   assert.equal(await p.evaluate(()=>familyQA.calls.includes('accept')),false);
   await input.fill('lit-aaaa-bbbb-cccc');await input.press('Enter');await p.locator('[data-check]').click();
   await p.getByText('The first game was verified.',{exact:false}).waitFor();
   await p.locator('[data-done]').click();
   assert.equal(await p.locator('#star-total').textContent(),'✦ 5');
   assert.equal(await p.evaluate(()=>meadowLittlesApp.getState().stars),0);
   await p.evaluate(()=>{familyQA.online=false;});await open();await p.locator('[data-invite-body]').getByText('Try again',{exact:true}).waitFor();
   await p.evaluate(()=>{familyQA.online=true;});await p.locator('[data-invite-body] button').click();
   await p.locator('[data-create]').click();await p.locator('.mml-invitation output').waitFor();
   await p.evaluate(()=>{familyQA.actor='b1000000-0000-4000-8000-000000000002';familyQA.ready=false;meadowLittlesReviews.accountChanged();});
   assert.equal(await p.locator('.mml-invitation').count(),0);
   assert.equal(await p.locator('#star-total').textContent(),'✦ 0');
   await open();await p.getByText('Sign in with a verified grown-up account',{exact:false}).waitFor();
   assert.equal(await p.locator('.mml-invitation input,.mml-invitation output').count(),0);
   await c.close();console.log('PASS gated reviews, invitations, sharing, offline, redemption, stars and account switch at '+viewport.width);
  }
  assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close();if(server.exitCode===null){server.kill();await wait(300);}}
}
run().catch(error=>{console.error(error.stack,errors);process.exitCode=1;});
