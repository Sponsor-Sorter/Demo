'use strict';
// Exercise the shipped account integration, never authenticate on the network.
require('../tools/littles-local/qa-network.cjs');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const source=fs.readFileSync(path.resolve(__dirname,'../meadow-market-littles/littles-cloud.js'),'utf8');
const parent=id=>({id,is_anonymous:false,email_confirmed_at:'verified'});
const bound=(user,key='mock')=>({user,access_token:key});
const drain=async()=>{await new Promise(resolve=>setImmediate(resolve));};
function fixture(account=parent('one'),options={}){
 let now=0,count=0,events=[],requests=[],authChange,user=account,session=bound(user),signups=0,authReads=0;
 const timers=new Map(),saved=new Map(),listeners=new Map();
 if(options.retained)saved.set('meadow-littles-account-v1',JSON.stringify({userId:options.retained}));
 if(options.choice)saved.set('meadow-littles-cloud-v1:'+user.id+':choice','true');
 if(options.pending)saved.set('meadow-littles-cloud-v1:'+user.id+':pending','{}');
 function on(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);}
 function emit(type){for(const fn of listeners.get(type)||[])fn({type});}
 async function tick(ms){
  const end=now+ms;
  await drain();
  for(let guard=0;guard<1000;guard++){
   const due=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at);
   if(!due.length){now=end;return;}
   const [id,item]=due[0];timers.delete(id);now=item.at;item.fn();await drain();
  }
  assert.fail('unbounded timer loop');
 }
 const document={addEventListener:on,visibilityState:options.hidden?'hidden':'visible',hidden:!!options.hidden};
 const context={
  document,addEventListener:on,navigator:{onLine:true},crypto:options.crypto||{randomUUID},AbortController,
  setTimeout(fn,ms){timers.set(++count,{at:now+ms,fn});return count;},clearTimeout(id){timers.delete(id);},
  fetch(url,init){
   const row={url,init,body:JSON.parse(init.body),time:now};
   requests.push(row);
   return options.reply?options.reply(row,requests.length):{ok:true,json:async()=>({ok:true})};
  }
 };
 context.window=context;
 vm.runInNewContext(source,context,{filename:'littles-cloud.js'});
 const auth={
  onAuthStateChange(fn){authChange=fn;},
  async getSession(){authReads++;const result={data:{session}};options.onRead?.(authChange,session);return result;},
  async signInAnonymously(){signups++;throw Error('unexpected signup');},
  async getUser(){return {data:{user:options.identity||user}};},
  async signOut(){events.push('logout');if(options.rejectSignOut)return {error:{}};authChange('SIGNED_OUT',null);return {};},
  async signInWithPassword(){events.push('switch');user=parent('two');session=bound(user,'second');authChange('SIGNED_IN',session);return {data:{user}};}
 };
 const save=()=>({cloud_version:1,revision:options.revision||0,data:{schema:1}});
 const record=()=>({profile:{user_id:options.profileId||user.id},save:save()});
 const client={auth,functions:{async invoke(_,{body}){
  if(body.action==='save')return {data:{ok:true,result:{request_id:body.save.p_request_id,revision:1,replayed:false}}};
  if(body.action==='connect')await options.onConnect?.(authChange);
  else options.onMutation?.(body.action);
  return {data:{ok:true,moderation:options.unknown?null:{banned:!!options.banned},account:record()}};
 }},async rpc(){return {data:{ok:true,contract:'meadow-littles-cloud-v1',entitlements_verified:false,...record()}};}};
 const api=context.meadowLittlesCloud;
 const storage={getItem:key=>saved.get(key),setItem:(key,val)=>saved.set(key,val),removeItem:key=>saved.delete(key)};
 return {api,init:()=>api.init({client,storage,applyState:()=>true,getState:()=>({schema:1}),presenceAllowed:options.gate||(()=>true)}),document,requests,emit,events,tick,saved,timers,
  authEvent(event,next){session=next;user=next?.user;authChange(event,next);},
  observed:()=>requests.map(r=>[r.body.p_seq,r.body.p_online]),counts:()=>({signups,authReads}),
  visible(show){document.visibilityState=show?'visible':'hidden';document.hidden=!show;emit('visibilitychange');}};
}

test('staged installs wait for preview permission or an approved public release',async()=>{
 const app=fs.readFileSync(path.resolve(__dirname,'../meadow-market-littles/app.js'),'utf8');
 const release=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../meadow-market-littles/release.json'),'utf8'));
 let quality=136;
 const env={build:release.build,window:{meadowWeeklyFair:{getQualityBuild:()=>quality},dispatchEvent:e=>f.emit(e.type)},Event};
 const f=fixture(parent('one'),{gate:()=>env.allowed()});
 vm.runInNewContext(app.slice(app.indexOf('let publishedContent='),app.indexOf('window.meadowLittlesApp={'))+'\nthis.allowed=presenceAllowed;this.release=observeRelease;',env);
 await f.init();env.release(144);env.release('154');env.release(null);await f.tick(40000);
 assert.deepEqual(f.observed(),[]);
 quality=138;f.emit('meadow-quality-change');await f.tick(1);
 quality=136;f.emit('meadow-quality-change');await f.tick(1);
 assert.deepEqual(f.observed(),[[1,true],[2,false]]);
 env.release(release.build);env.release(release.build);await f.tick(15000);
 assert.deepEqual(f.observed(),[[1,true],[2,false],[3,true],[4,true]]);
});
test('only qualified accounts with a validated profile can report',async()=>{
 for(const [account,opts] of [
  [{id:'guest',is_anonymous:true,email_confirmed_at:'verified'},{}],
  [{id:'unknown',email_confirmed_at:'verified'},{}],
  [{...parent('unconfirmed'),email_confirmed_at:null},{}],
  [parent('one'),{identity:parent('other')}],[parent('one'),{banned:true}],
  [parent('one'),{hidden:true}],[parent('one'),{crypto:{}}],[parent('one'),{revision:2}]
 ]){
  const f=fixture(account,opts);await f.init();await f.tick(60000);
  assert.deepEqual(f.observed(),[]);assert.deepEqual(f.counts(),{signups:0,authReads:1});
 }
});
test('a retained verified parent can be online while local and cloud progress stay untouched',async()=>{
 for(const choice of [false,true]){
  let changes=0,allowed=false;
  const f=fixture(parent('one'),{retained:'one',choice,revision:5,gate:()=>allowed,onMutation:()=>changes++});
  const before=Array.from(f.saved);
  assert.equal((await f.init()).state,'choice_required');
  await f.tick(20000);assert.deepEqual(f.observed(),[]);
  allowed=true;f.emit('meadow-quality-change');await f.tick(15000);
  f.visible(false);await f.tick(40000);
  f.visible(true);await f.tick(1000);f.emit('pagehide');await f.tick(35000);
  assert.deepEqual(f.observed(),[[1,true],[2,true],[3,false],[4,true],[5,false]]);
  assert.equal(f.api.getStatus().state,'choice_required');
  assert.equal(f.api.getStatus().revision,5);assert.equal(changes,0);
  assert.deepEqual(Array.from(f.saved),before);
 }
});
test('no choice exception after change, ban, guest, pending write, unconfirmed or unvalidated state',async()=>{
 for(const overrides of [
  {retained:'elsewhere'}, {unknown:true}, {pending:true},{profileId:'other'},
  {identity:parent('other')},{banned:true},{identity:{...parent('one'),email_confirmed_at:null}},
  {identity:{...parent('one'),is_anonymous:true}},
  {onConnect:async signal=>signal('SIGNED_OUT',null)},
  {onConnect:async signal=>signal('SIGNED_IN',bound(parent('two')))},
  {onConnect:async signal=>{signal('SIGNED_OUT',null);signal('SIGNED_IN',bound(parent('one')));}},
  {onConnect:async()=>{throw Error('offline');}}
 ]){
  const f=fixture(parent('one'),{retained:'one',revision:5,...overrides});
  await f.init();await f.tick(40000);assert.deepEqual(f.observed(),[]);
 }
});
test('retained choice goes offline on a failed recheck and never resumes from a stale token',async()=>{
 const opts={retained:'one',revision:5},f=fixture(parent('one'),opts);
 await f.init();f.emit('offline');opts.unknown=true;f.emit('online');await f.tick(40000);
 assert.deepEqual(f.observed(),[[1,true],[2,false]]);
 opts.unknown=false;await f.api.reconnect();await f.tick(10);
 f.authEvent('SIGNED_IN',bound(parent('two'),'other'));await f.tick(40000);
 assert.deepEqual(f.observed(),[[1,true],[2,false],[3,true],[4,false]]);
});
test('foreground cadence, only four fields, no save or authentication side effects',async()=>{
 const f=fixture();assert.equal((await f.init()).state,'ready');
 const stored=Array.from(f.saved);
 await f.tick(45000);assert.deepEqual(f.requests.map(r=>r.time),[0,15000,30000,45000]);
 const id=f.requests[0].body.p_session;assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 for(const [i,r] of f.requests.entries()){
  assert.match(r.url,/^https:\/\/[a-z]+\.supabase\.co\/rest\/v1\/rpc\/fairplay_presence132$/);
  assert.equal(r.init.method,'POST');assert.equal(r.init.headers.Authorization,'Bearer mock');assert.ok(r.init.headers.apikey);
  assert.equal(r.init.credentials,'omit');assert.equal(r.init.referrerPolicy,'no-referrer');assert.equal(r.init.redirect,'error');
  assert.deepEqual(r.body,{p_game:'littles',p_session:id,p_seq:i+1,p_online:true});
 }
 assert.deepEqual(Array.from(f.saved),stored);assert(!JSON.stringify(stored).includes(id));
 assert.deepEqual(f.counts(),{signups:0,authReads:1});
 const other=fixture();await other.init();assert.notEqual(other.requests[0].body.p_session,id);
 f.api.queueSave({schema:1});assert.equal((await f.api.flush()).ok,true);await f.tick(15000);
 assert.equal(f.requests.length,5);assert.equal(f.api.getStatus().state,'saved');
});

test('app pause, hide, freeze and page restoration respect the other lifecycle gates',async()=>{
 const f=fixture();await f.init();await f.tick(1);
 f.emit('pause');f.visible(false);f.emit('pagehide');f.emit('freeze');f.emit('resume');
 await f.tick(50000);assert.deepEqual(f.observed(),[[1,true],[2,false]]);assert.equal(f.requests[1].init.keepalive,true);
 f.visible(true);await f.tick(500);assert.equal(f.requests.length,2);
 f.emit('pageshow');await f.tick(500);f.emit('offline');f.emit('offline');await f.tick(16000);
 f.emit('online');await f.tick(1000);f.emit('freeze');await f.tick(20000);f.emit('resume');await f.tick(1000);
 assert.deepEqual(f.observed(),[[1,true],[2,false],[3,true],[4,false],[5,true],[6,false],[7,true]]);
 assert.equal(new Set(f.requests.map(r=>r.body.p_session)).size,1);
});
test('initially hidden client starts once, then leaves immediately on visibility alone',async()=>{
 const f=fixture(parent('one'),{hidden:true});await f.init();await f.tick(50000);assert.equal(f.requests.length,0);
 f.visible(true);await f.tick(1100);f.visible(false);await f.tick(50000);
 assert.deepEqual(f.observed(),[[1,true],[2,false]]);assert.equal(f.timers.size,0);
});
test('a refreshed bearer stays in the same runtime, logout retires it',async()=>{
 const f=fixture();await f.init();f.authEvent('TOKEN_REFRESHED',bound(parent('one'),'renewed'));await f.tick(15000);
 await f.api.signOut();await f.tick(90000);
 assert.deepEqual(f.observed(),[[1,true],[2,true],[3,false]]);
 assert.equal(f.requests[1].init.headers.Authorization,'Bearer renewed');assert.equal(f.requests[2].init.headers.Authorization,'Bearer renewed');
 assert.equal(f.api.getStatus().state,'signed_out');assert.equal(f.timers.size,0);
 f.authEvent('SIGNED_IN',bound(parent('one'),'later'));await f.tick(300);
 // An auth event alone cannot undo an explicit in-game sign-out.
 assert.equal(f.requests.length,3);assert.equal(f.api.getStatus().state,'signed_out');
 assert.equal((await f.api.reconnect()).state,'ready');
 assert.deepEqual(f.observed().at(-1),[1,true]);assert.notEqual(f.requests[3].body.p_session,f.requests[0].body.p_session);
});
test('switch stops the first account before its auth operation and waits for save choice',async()=>{
 const events=[],f=fixture(parent('one'),{revision:0,reply:row=>{
  events.push(row.body.p_online);return {ok:true,json:async()=>({ok:true})};
 }});
 await f.init();const signIn=f.api.signIn('mock@example.invalid','fixture');
 assert.deepEqual(events,[true,false]);await signIn;await f.tick(40000);
 assert.equal(f.api.getStatus().state,'choice_required');assert.deepEqual(f.observed(),[[1,true],[2,false]]);
 assert.equal(f.requests[1].init.headers.Authorization,'Bearer mock');
 await f.api.choose('device');await f.tick(5);
 assert.deepEqual(f.observed().at(-1),[1,true]);assert.equal(f.requests[2].init.headers.Authorization,'Bearer second');
 assert.notEqual(f.requests[0].body.p_session,f.requests[2].body.p_session);
});
test('external account change and revocation cannot reuse earlier authorization',async()=>{
 const f=fixture();await f.init();
 f.authEvent('SIGNED_IN',bound(parent('other'),'second'));
 assert.deepEqual(f.observed(),[[1,true],[2,false]]);
 assert.equal(f.requests[1].init.headers.Authorization,'Bearer mock');await f.tick(1500);
 assert.equal(f.api.getStatus().state,'choice_required');assert.equal(f.requests.length,2);
 const g=fixture();await g.init();g.authEvent('USER_UPDATED',bound({...parent('one'),email_confirmed_at:null}));
 await g.tick(30000);assert.deepEqual(g.observed(),[[1,true],[2,false]]);
 const stale=fixture(parent('one'),{onRead:cb=>cb('SIGNED_OUT',null)});
 await stale.init();await stale.tick(100000);assert.equal(stale.requests.length,0);
});
test('a slow same-account reconnect does not flash offline while an earlier heartbeat completes',async()=>{
 let finish,release,checks=0;
 const f=fixture(parent('one'),{
  reply:(_,n)=>n===1?new Promise(resolve=>finish=resolve):{ok:true,json:async()=>({ok:true})},
  onConnect:()=>++checks===2?new Promise(resolve=>release=resolve):undefined
 });
 await f.init();f.authEvent('TOKEN_REFRESHED',bound(parent('one'),'renewed'));await f.tick(150);
 assert.equal(f.api.getStatus().state,'connecting');
 finish({ok:true,json:async()=>({ok:true})});await f.tick(16000);
 assert.deepEqual(f.observed(),[[1,true]]);
 release();await f.tick(0);
 assert.deepEqual(f.observed(),[[1,true],[2,true]]);assert.equal(f.requests[1].init.headers.Authorization,'Bearer renewed');
});
test('server ban during revalidation ends the existing session once',async()=>{
 const opts={},f=fixture(parent('one'),opts);
 await f.init();opts.banned=true;await f.api.reconnect();await f.tick(60000);
 assert.equal(f.api.getStatus().state,'banned');assert.deepEqual(f.observed(),[[1,true],[2,false]]);
});
test('failed logout resumes only the still authenticated account',async()=>{
 const f=fixture(parent('one'),{rejectSignOut:true});await f.init();
 await assert.rejects(f.api.signOut(),/LITTLES_SIGN_OUT_FAILED/);await f.tick(1);
 assert.deepEqual(f.observed(),[[1,true],[2,false],[3,true]]);
});
test('offline supersedes delayed delivery and late responses cannot restart a hidden app',async()=>{
 let resolve;
 const f=fixture(parent('one'),{reply:(_,n)=>n===1?new Promise(r=>resolve=r):{ok:true,json:async()=>({ok:true})}});
 await f.init();f.emit('pagehide');assert(f.requests[0].init.signal.aborted);
 assert.deepEqual(f.observed(),[[1,true],[2,false]]);
 resolve({ok:true,json:async()=>({ok:true})});await f.tick(90000);
 assert.deepEqual(f.observed(),[[1,true],[2,false]]);assert.equal(f.timers.size,0);
});
test('timeouts, HTTP errors, server refusal, invalid replies and recovery keep a single timer',async()=>{
 const f=fixture(parent('one'),{reply:(row,n)=>{
  if(n===1)return new Promise((_,reject)=>row.init.signal.addEventListener('abort',()=>reject(Error('timeout'))));
  if(n===2)return {ok:false};
  if(n===3)return {ok:true,json:async()=>({ok:false})};
  if(n===4)return {ok:true,json:async()=>{throw Error('invalid');}};
  if(n===5)throw Error('offline');
  return {ok:true,json:async()=>({ok:true})};
 }});
 await f.init();await f.tick(5999);assert.equal(f.requests.length,1);
 await f.tick(1);assert(f.requests[0].init.signal.aborted);
 for(const wait of [15000,30000,60000,120000,120000,15000]){
  const n=f.requests.length;await f.tick(wait-1);assert.equal(f.requests.length,n);assert.equal(f.timers.size,1);
  await f.tick(1);assert.equal(f.requests.length,n+1);
 }
 assert.equal(f.api.getStatus().state,'ready');assert.deepEqual(f.counts(),{signups:0,authReads:1});
});
