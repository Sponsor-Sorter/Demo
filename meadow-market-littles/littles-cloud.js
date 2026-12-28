/* Meadow Market Littles only. All game balances/shop flags are unverified client data. */
(() => {
 'use strict';
// BEGIN Fairplay name safety 137 (generated from FairplayAdmin/contracts/name-safety137.json)
const fairplayName137=(()=>{
 const from='01345789@$!|аеіорсхуѕкмтвнјԁαειοκρτχυáàâäãåéèêëíìîïóòôöõúùûüçñ', to='oieastbgasilaeiopcxyskmtbhjdaeiokptxyaaaaaaeeeeiiiiooooouuuucn';
 const compound=/(b+i+g+|h+u+g+e+|l+o+n+g+|h+a+r+d+|b+l+a+c+k+|w+h+i+t+e+|s+u+c+k+(m+y+)?|e+a+t+(m+y+)?|l+o+v+e+|l+i+c+k+(m+y+)?|w+a+n+t+|r+i+d+e+(m+y+)?)(c+o+c+k+|d+i+c+k+|p+e+n+i+s+|p+u+s{2,}y+)|c+o+c+k+(s+u+c+k+|l+i+c+k+|m+u+n+c+h+|w+a+n+k+|w+h+o+r+e+)|d+i+c+k+(s+u+c+k+|l+i+c+k+|h+e+a+d+|p+i+c+)|b+l+o+w+j+o+b+|c+u+m+(s+l+u+t+|s+h+o+t+|d+u+m+p+|b+u+c+k+e+t+)|f+u+c+k+|s+e+x+(s+l+a+v+e+|t+a+p+e+|d+o+l{2,}|c+a+m+)|p+o+r+n+(h+u+b+|s+t+a+r+|v+i+d+e+o+)|c+h+i+l+d+p+o+r+n+|r+a+p+e+(k+i+d+s+|c+h+i+l+d+r+e+n+)|n+i+g{2,}e+r+|f+a+g{2,}o+t+/, exact=/^(c+o+c+k+|c+o+c+k+s+|d+i+c+k+s+|p+e+n+i+s+|p+u+s{2,}y+|c+u+n+t+|c+u+n+t+s+|f+u+c+k+|f+u+c+k+s+|f+u+c+k+i+n+g+|s+h+i+t+|b+i+t+c+h+|b+i+t+c+h+e+s+|s+l+u+t+|w+h+o+r+e+|p+o+r+n+|p+o+r+n+o+|s+e+x+|n+u+d+e+s+|a+s{2,}h+o+l+e+|w+a+n+k+e+r+|h+e+n+t+a+i+|n+i+g{2,}a+|n+i+g{2,}a+s+|n+i+g{2,}e+r+s+|f+a+g{2,}o+t+s+)$/, token=/(^|[^a-z])(c+o+c+k+|c+o+c+k+s+|d+i+c+k+s+|p+e+n+i+s+|p+u+s{2,}y+|c+u+n+t+|c+u+n+t+s+|f+u+c+k+|f+u+c+k+s+|f+u+c+k+i+n+g+|s+h+i+t+|b+i+t+c+h+|b+i+t+c+h+e+s+|s+l+u+t+|w+h+o+r+e+|p+o+r+n+|p+o+r+n+o+|s+e+x+|n+u+d+e+s+|a+s{2,}h+o+l+e+|w+a+n+k+e+r+|h+e+n+t+a+i+|n+i+g{2,}a+|n+i+g{2,}a+s+|n+i+g{2,}e+r+s+|f+a+g{2,}o+t+s+)([^a-z]|$)/;
 function unsafe(text){
   const raw=String(text).slice(0,128).normalize('NFKC').toLowerCase();
   const mapped=Array.from(raw,c=>{const i=from.indexOf(c);return i<0?c:to[i]}).join('');
   const joined=mapped.replace(/[^a-z]/g,'');
   return compound.test(joined)||exact.test(joined)||token.test(raw)||token.test(mapped);
 }
 const warnings=new WeakMap();
 function reject(field,locked=false){
   warnings.get(field)?.();
   const doc=field.ownerDocument, tip=doc.createElement('span');
   const prior=['aria-invalid','aria-describedby'].map(key=>[key,field.getAttribute(key)]);
   let index=1;
   while(doc.getElementById('name-warning-'+index))index++;
   tip.id='name-warning-'+index;
   tip.setAttribute('role','alert');
   tip.style.cssText='display:block;flex-basis:100%;box-sizing:border-box;padding:5px 10px;margin:4px 0;border-radius:8px;font:700 16px/1.3 system-ui,sans-serif;color:white;background:#a81529;text-align:center';
   (field.closest('label,.task-row')||field).after(tip);
   tip.textContent=locked?'Name locked. Contact support for a review.':'Invalid name';
   const keys=['background-color','color','outline','outline-offset','border-color'];
   const before=keys.map(k=>[k,field.style.getPropertyValue(k),field.style.getPropertyPriority(k)]);
   const style=['#ffe4e6','#7c1126','3px solid #c91331','-3px','#c91331'];
   keys.forEach((k,i)=>field.style.setProperty(k,style[i],'important'));
   field.setAttribute('aria-invalid','true');
   field.setAttribute('aria-describedby',[prior[1][1],tip.id].filter(Boolean).join(' '));
   let motion;
   function clear(){
     field.removeEventListener('input',clear);
     motion?.cancel();tip.remove();
     before.forEach(([key,value,priority])=>field.style.setProperty(key,value,priority));
     prior.forEach(([key,v])=>v===null?field.removeAttribute(key):field.setAttribute(key,v));
     warnings.delete(field);
   }
   warnings.set(field,clear);
   if(locked){field.readOnly=true;return false;}
   field.addEventListener('input',clear,{once:true});
   field.focus({preventScroll:true});
   if(!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
     motion=field.animate?.([0,-6,5,-4,3,-2,0].map(x=>({translate:x+'px 0'})),{duration:300,easing:'ease-out'});
   return false;
 }
 return Object.freeze({unsafe,reject});
})();
// END Fairplay name safety 137
 const CONFIG={url:'https://ejavqlyozqhzqogflqzr.supabase.co',key:'sb_publishable_NGAHium82O8-2idyjUON5w_37bUAezE',storageKey:'meadow-littles-auth-v1'};
 const clone=x=>JSON.parse(JSON.stringify(x));
 const known=new Set(['LITTLES_SIGN_IN_REQUIRED','LITTLES_SESSION_EXPIRED','LITTLES_ACCOUNT_CHANGED','LITTLES_INVALID_DISPLAY_NAME','LITTLES_INVALID_SAVE','LITTLES_OPEN_REQUIRED','LITTLES_REQUEST_BINDING_CONFLICT','LITTLES_SAVE_REVISION_CONFLICT','LITTLES_SAVE_RATE_LIMIT','LITTLES_BANNED','LITTLES_CONTROL_UNAVAILABLE','LITTLES_WARNING_NOT_AVAILABLE','LITTLES_APPEAL_NOT_ACCEPTED']);
 const REMEMBERED='meadow-littles-account-v1';
 let client,store,options={},user=null,profile=null,remote=null,revision=0,ready=false,busy=false,saving=null,latest=null,timer=null,dialog=null,updateDialog=null,status='offline',lastError=null,connecting=null,authBusy=false,listening=false,subscribedClient=null,reconnectTimer=null,controlsState={moderation:null,runtime:null,build:53};
 let giftAuthEpoch=0;
 let autosaveEpoch=0,choiceOwner=null;
 const prefix=uid=>'meadow-littles-cloud-v1:'+uid+':';
 function read(name){try{return JSON.parse(store.getItem(name)||'null')}catch{return null}}
 function write(name,value){if(value===null)store.removeItem(name);else store.setItem(name,JSON.stringify(value))}
 // Presence only observes the game's existing verified sign-in. Never open or
 // refresh an account, write a save, or persist an identifier for this feature.
 function createPresence(){
  const beat=15000,timeout=6000;
  let owner=null,bearer=null,session=null,seq=0,authRevision=0;
  let retainedParent,validatedParent=null,identityEpoch=0;
  let hidden=false,paused=false,disconnected=false;
  let sent=false,next=null,flight=null,disconnect=null,delay=beat;
  function stillOpen(){
   // The staged worker can reach new installations before the update offer.
   // Only the signed-in preview cohort may report before public release.
   try{if(options.presenceAllowed?.()!==true)return false;}catch{return false;}
   return !!owner&&!!bearer&&owner===user?.id&&owner===profile?.user_id&&
    user.is_anonymous===false&&giftIdentity().parentReady&&controlsState.moderation?.banned!==true&&
    validatedParent===owner&&
    (status==='connecting'||(ready&&['ready','saving','saved'].includes(status))||
     (status==='choice_required'&&!lastError&&owner===retainedParent))&&
    !hidden&&!paused&&!disconnected&&globalThis.navigator?.onLine!==false&&
    globalThis.document?.visibilityState==='visible'&&!document.hidden&&!document.prerendering;
  }
  function cancel(request){
   if(request){clearTimeout(request.deadline);request.controller.abort();}
  }
  function stop(){
   if(next!==null)clearTimeout(next);
   next=null;cancel(flight);flight=null;
   if(sent){sent=false;send(false);}
  }
  function reset(){
   if(owner)retainedParent=null;
   validatedParent=null;identityEpoch++;
   stop();owner=bearer=session=null;seq=0;delay=beat;
  }
  // A pending save decision leaves both saves locked. Only the parent
  // remembered before this launch may report while that decision is pending.
  function beginValidation(){
   if(retainedParent===undefined)retainedParent=read(REMEMBERED)?.userId||null;
   return identityEpoch;
  }
  function validated(epoch,identity,linked){
   validatedParent=epoch===identityEpoch&&owner&&identity?.id===owner&&
    identity.is_anonymous===false&&identity.email_confirmed_at&&
    linked.account.profile.user_id===owner&&linked.moderation?.banned===false?owner:null;
  }
  function bind(bound,revision=authRevision){
   if(revision!==authRevision)return; // A newer auth event won the race.
   authRevision++;
   const account=bound?.user,token=bound?.access_token;
   if(!account?.id||account.is_anonymous!==false||!account.email_confirmed_at||typeof token!=='string'||!token){reset();return;}
   if(owner!==account.id)reset();
   owner=account.id;bearer=token;
  }
  function schedule(ms){
   clearTimeout(next);
   next=setTimeout(()=>{next=null;sync();},ms);
  }
  function sync(){
   if(!stillOpen()){stop();return;}
   // Foregrounding also revalidates the save. Wait for that result without
   // retiring a valid in-flight heartbeat for the very same signed-in account.
   if(status==='connecting')return;
   if(!flight&&next===null)send(true);
  }
  async function send(online){
   let request,accepted=false;
   try{
    if(!globalThis.crypto?.randomUUID||!globalThis.AbortController||!globalThis.fetch)return;
    session??=crypto.randomUUID();
    request={controller:new AbortController()};
    if(online){flight=request;sent=true;schedule(beat);}
    else{cancel(disconnect);disconnect=request;}
    request.deadline=setTimeout(()=>request.controller.abort(),timeout);
    const response=await fetch(CONFIG.url+'/rest/v1/rpc/fairplay_presence132',{
     method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',
     keepalive:!online,signal:request.controller.signal,
     headers:{apikey:CONFIG.key,Authorization:'Bearer '+bearer,'Content-Type':'application/json'},
     body:JSON.stringify({p_game:'littles',p_session:session,p_seq:++seq,p_online:online})
    });
    accepted=response.ok&&(await response.json())?.ok===true;
   }catch{/* Expiry covers lost connections. Reporting never blocks play. */}
   finally{
    if(request){
     clearTimeout(request.deadline);
     if(disconnect===request)disconnect=null;
     if(flight===request){
      flight=null;
      if(!stillOpen())stop();
      else if(accepted){delay=beat;if(next===null)schedule(beat);}
      else{schedule(delay);delay=Math.min(120000,delay*2);}
     }
    }
   }
  }
  function listen(){
   const doc=globalThis.document;
   globalThis.addEventListener?.('meadow-quality-change',sync);
   globalThis.addEventListener?.('littles-release-observed',sync);
   doc?.addEventListener?.('visibilitychange',sync);
   doc?.addEventListener?.('prerenderingchange',sync);
   doc?.addEventListener?.('pause',()=>{paused=true;sync();});
   doc?.addEventListener?.('resume',()=>{paused=false;sync();});
   doc?.addEventListener?.('freeze',()=>{paused=true;sync();});
   globalThis.addEventListener?.('pagehide',()=>{hidden=true;sync();});
   globalThis.addEventListener?.('pageshow',()=>{hidden=false;sync();});
   globalThis.addEventListener?.('offline',()=>{disconnected=true;validatedParent=null;sync();});
   globalThis.addEventListener?.('online',()=>{disconnected=false;sync();});
  }
  return {bind,revision:()=>authRevision,beginValidation,validated,stop,sync,listen};
 }
 const presence=createPresence();
 function notify(state,code=null){
  status=state;lastError=code;
  if(state!=='connecting')presence.sync();
  try{options.onStatus?.({state,code,userId:user?.id||null,isGuest:!!user?.is_anonymous,revision})}catch{}
  updateDialog?.();return {state,code,revision};
 }
 function failure(code){const e=new Error(code);e.code=code;return e}
 function codeOf(e){if(e?.code==='P0137')return 'LITTLES_NAME_LOCKED';if(e?.code==='P0138')return 'LITTLES_INVALID_DISPLAY_NAME';return known.has(e?.message)?e.message:'LITTLES_CLOUD_UNAVAILABLE'}
 async function actor(){const {data,error}=await client.auth.getUser();if(error)throw failure(!error.status||error.status>=500?'LITTLES_CLOUD_UNAVAILABLE':'LITTLES_SIGN_IN_REQUIRED');if(!data?.user)throw failure('LITTLES_SIGN_IN_REQUIRED');if(user&&data.user.id!==user.id)throw failure('LITTLES_ACCOUNT_CHANGED');user=data.user;return data.user;}
 async function rpc(name,body){const {data,error}=await client.rpc(name,body);if(error)throw failure(codeOf(error));if(data?.ok!==true||data.contract!=='meadow-littles-cloud-v1'||data.entitlements_verified!==false)throw failure('LITTLES_CLOUD_UNAVAILABLE');return data;}
 async function fairplay(action,data={}){
  if(!client)throw failure('LITTLES_CONTROL_UNAVAILABLE');
  const result=await client.functions.invoke('meadow-littles-fairplay',{body:{action,...data}});
  let payload=result.data;
  if(result.error){try{payload??=await result.error.context?.json?.()}catch{}if(payload?.moderation)controlsState.moderation=payload.moderation;const code=known.has(payload?.code)?payload.code:'LITTLES_CONTROL_UNAVAILABLE';throw failure(code);}
  if(!payload?.ok)throw failure(known.has(payload?.code)?payload.code:'LITTLES_CONTROL_UNAVAILABLE');
  if(payload.moderation)controlsState.moderation=payload.moderation;
  if(payload.runtime)controlsState.runtime=payload.runtime;
  if(payload.build)controlsState.build=payload.build;
  return payload;
 }
 function validateOpen(data){const s=data?.save;if(!s||s.cloud_version!==1||!Number.isSafeInteger(s.revision)||s.revision<0||!s.data||typeof s.data!=='object'||Array.isArray(s.data)||data.profile?.user_id!==user.id)throw failure('LITTLES_CLOUD_UNAVAILABLE');return s;}
 async function load(){const state=await fairplay('status');if(state.moderation?.banned===true)throw failure('LITTLES_BANNED');await actor();const data=await rpc('meadow_littles_open',{});remote=validateOpen(data);profile=data.profile;revision=remote.revision;return data;}
 async function connect(){
  const authRevision=presence.revision();
  ready=false;cancelAutosave();const session=await client.auth.getSession();if(session.error)throw failure(session.error.status>=400&&session.error.status<500&&session.error.status!==429?'LITTLES_SIGN_IN_REQUIRED':'LITTLES_CLOUD_UNAVAILABLE');
  presence.bind(session.data?.session,authRevision);
  const validation=presence.beginValidation();
  if(!session.data?.session){if(read(REMEMBERED))throw failure('LITTLES_SIGN_IN_REQUIRED');const signed=await client.auth.signInAnonymously();if(signed.error||!signed.data?.user)throw failure('LITTLES_SIGN_IN_REQUIRED');}
  const identity=await client.auth.getUser();if(identity.error||!identity.data?.user)throw failure(identity.error&&(!identity.error.status||identity.error.status>=500)?'LITTLES_CLOUD_UNAVAILABLE':'LITTLES_SIGN_IN_REQUIRED');
  if(user&&user.id!==identity.data.user.id){latest=null;profile=null;remote=null;clearTimeout(timer);write(prefix(identity.data.user.id)+'choice',true);}
  user=identity.data.user;
  write(REMEMBERED,{userId:user.id});
  const linked=await fairplay('connect');
  if(controlsState.moderation?.banned===true){remote=null;revision=0;notify('banned','LITTLES_BANNED');return;}
  remote=validateOpen(linked.account);profile=linked.account.profile;revision=remote.revision;
  presence.validated(validation,identity.data.user,linked);
  const pending=read(prefix(user.id)+'pending'),meta=read(prefix(user.id)+'meta');
  if(choiceOwner===user.id||read(prefix(user.id)+'choice')){choiceOwner=user.id;notify('choice_required');return;}
  if(pending){notify('retry_required');return;}
  if(revision>0&&meta?.revision!==revision){choiceOwner=user.id;notify('choice_required');return;}
  ready=true;notify('ready');if(latest)schedule();
 }
 function cancelAutosave(){clearTimeout(timer);timer=null;autosaveEpoch++;}
 function schedule(){cancelAutosave();const owner=user?.id,epoch=autosaveEpoch;if(ready&&!busy&&!authBusy&&owner&&choiceOwner!==owner&&!read(prefix(owner)+'choice'))timer=setTimeout(()=>{if(epoch!==autosaveEpoch||owner!==user?.id||!ready||choiceOwner===owner||read(prefix(owner)+'choice'))return;timer=null;flush().catch(()=>{});},1200);}
 async function init(config={}){
  options=config;store=config.storage||globalThis.localStorage;
  bindReconnect();return reconnect();
 }
 function bindReconnect(){
  if(listening)return;listening=true;
  presence.listen();
  globalThis.addEventListener?.('online',()=>resume());
  globalThis.document?.addEventListener?.('visibilitychange',()=>{if(document.visibilityState==='visible')resume()});
  globalThis.addEventListener?.('pageshow',()=>resume());
 }
 function resume(){if(authBusy||busy||connecting||status==='signed_out')return;clearTimeout(reconnectTimer);reconnectTimer=setTimeout(()=>reconnect(),150);}
 async function reconnect(){
  if(connecting)return connecting;
  if(authBusy||busy)return {ok:false,state:status};
  connecting=(async()=>{try{
   notify('connecting');
   client=options.client||client;if(!client){const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm');client=createClient(CONFIG.url,CONFIG.key,{auth:{storage:store,storageKey:CONFIG.storageKey,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}
   if(subscribedClient!==client){
    presence.bind(null);
    const subscribed=subscribedClient=client;
    client.auth.onAuthStateChange?.((event,bound)=>{
    if(subscribed!==client)return;
    // Supabase holds its auth lock during callbacks. Reconnect outside it.
    presence.bind(event==='SIGNED_OUT'?null:bound);
    if(['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))giftAuthEpoch++;
    if(event==='SIGNED_OUT'&&!authBusy){ready=false;user=null;profile=null;remote=null;latest=null;clearTimeout(timer);notify('auth_required','LITTLES_SIGN_IN_REQUIRED');}
    else if(['SIGNED_IN','USER_UPDATED','TOKEN_REFRESHED'].includes(event)&&!authBusy&&!connecting)resume();
   });}
   await connect();return {ok:true,state:status,revision};
  }catch(e){const code=e.code||'LITTLES_CLOUD_UNAVAILABLE';notify(code==='LITTLES_SIGN_IN_REQUIRED'?'auth_required':'offline',code);return {ok:false,state:status,code:lastError};}
  finally{connecting=null;}})();return connecting;
 }
 function queueSave(snapshot){try{latest=clone(snapshot);if(ready)schedule();return true}catch{notify('error','LITTLES_INVALID_SAVE');return false}}
 async function flush(){
  cancelAutosave();if(!client||!user||busy||connecting||authBusy||choiceOwner===user.id||read(prefix(user.id)+'choice'))return {ok:false,state:status};
  let pending=read(prefix(user.id)+'pending');if(!ready&&!pending)return {ok:false,state:status};if(!pending&&!latest)return {ok:true,state:status};
  busy=true;let settle;saving=new Promise(resolve=>{settle=resolve});
  try{
   await actor();
   if(!pending){const snapshot=latest;pending={p_request_id:crypto.randomUUID(),p_expected_revision:revision,p_cloud_version:1,p_save_data:clone(snapshot),p_expected_user_id:user.id};write(prefix(user.id)+'pending',pending);latest=null;}
   if(pending.p_expected_user_id!==user.id)throw failure('LITTLES_ACCOUNT_CHANGED');
   notify('saving');const saved=await fairplay('save',{save:{p_request_id:pending.p_request_id,p_expected_revision:pending.p_expected_revision,p_cloud_version:pending.p_cloud_version,p_save_data:pending.p_save_data}});const result=saved.result;
   if(result.request_id!==pending.p_request_id||!Number.isSafeInteger(result.revision)||result.revision!==pending.p_expected_revision+1||typeof result.replayed!=='boolean')throw failure('LITTLES_CLOUD_UNAVAILABLE');
   revision=result.revision;write(prefix(user.id)+'meta',{revision});write(prefix(user.id)+'pending',null);ready=true;notify('saved');return {ok:true,revision,replayed:result.replayed};
  }catch(e){ready=false;const code=e.code||'LITTLES_CLOUD_UNAVAILABLE';notify(code==='LITTLES_BANNED'?'banned':code==='LITTLES_SAVE_REVISION_CONFLICT'||code==='LITTLES_REQUEST_BINDING_CONFLICT'?'choice_required':'retry_required',code);return {ok:false,state:status,code};}
  finally{busy=false;saving=null;settle();if(ready&&latest)schedule();}
 }
 async function choose(which){
  if(busy||connecting||authBusy)throw failure('LITTLES_OPERATION_IN_PROGRESS');
  if(which!=='cloud'&&which!=='device')throw failure('LITTLES_INVALID_SAVE');
  const owner=user?.id;if(!client||!owner)throw failure('LITTLES_SIGN_IN_REQUIRED');
  ready=false;cancelAutosave();busy=true;choiceOwner=owner;
  try{
   write(prefix(owner)+'choice',true);await load();if(user?.id!==owner)throw failure('LITTLES_ACCOUNT_CHANGED');
   let selected=latest;
   if(which==='cloud'&&revision>0){if(remote.data.schema!==1||options.applyState?.(clone(remote.data))!==true)throw failure('LITTLES_INVALID_SAVE');selected=null;}
   else if(which==='device'){selected=clone(options.getState?.());if(!selected||selected.schema!==1)throw failure('LITTLES_INVALID_SAVE');}
   else throw failure('LITTLES_INVALID_SAVE');
   write(prefix(owner)+'pending',null);write(prefix(owner)+'meta',{revision});write(prefix(owner)+'choice',null);latest=selected;choiceOwner=null;ready=true;notify('ready');
  }catch(e){ready=false;const code=typeof e.code==='string'?e.code:'LITTLES_CLOUD_UNAVAILABLE';notify(code==='LITTLES_BANNED'?'banned':code==='LITTLES_SIGN_IN_REQUIRED'||code==='LITTLES_ACCOUNT_CHANGED'?'auth_required':'choice_required',code);throw e;}
  finally{busy=false;}
  if(latest)return flush();return {ok:true,revision};
 }
 const redirect=()=>new URL(location.pathname,location.origin).href;
 async function linkEmail(email){await actor();const r=await client.auth.updateUser({email:email.trim()},{emailRedirectTo:redirect()});if(r.error)throw failure('LITTLES_EMAIL_LINK_UNAVAILABLE');return {ok:true,verificationRequired:true};}
 async function verifyEmail(email,token){const r=await client.auth.verifyOtp({email:email.trim(),token:token.trim(),type:'email_change'});if(r.error)throw failure('LITTLES_EMAIL_VERIFICATION_FAILED');await actor();return {ok:true};}
 async function setPassword(password){const u=await actor();if(!u.email_confirmed_at||u.is_anonymous)throw failure('LITTLES_EMAIL_VERIFICATION_REQUIRED');const r=await client.auth.updateUser({password});if(r.error)throw failure('LITTLES_PASSWORD_UPDATE_FAILED');return {ok:true};}
 async function signIn(email,password){
  if(busy||connecting||authBusy)throw failure('LITTLES_OPERATION_IN_PROGRESS');
  if(!client)throw failure('LITTLES_CLOUD_UNAVAILABLE');
  authBusy=true;giftAuthEpoch++;clearTimeout(timer);presence.stop();
  try{
   const r=await client.auth.signInWithPassword({email:email.trim(),password});
   if(r.error)throw failure('LITTLES_SIGN_IN_FAILED');
   latest=null;ready=false;user=null;profile=null;remote=null;
   write(REMEMBERED,{userId:r.data.user.id});write(prefix(r.data.user.id)+'choice',true);
   try{await connect()}catch(e){notify('offline',e.code||'LITTLES_CLOUD_UNAVAILABLE');return {ok:false,state:status,code:lastError}}
   return {ok:true};
  }finally{authBusy=false;presence.sync();if(ready&&latest)schedule();}
 }
 async function recover(email){const r=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:redirect()});if(r.error)throw failure('LITTLES_RECOVERY_UNAVAILABLE');return {ok:true};}
 async function signOut(){
  if(busy||connecting||authBusy)throw failure('LITTLES_OPERATION_IN_PROGRESS');
  if(user?.is_anonymous)throw failure('LITTLES_LINK_EMAIL_BEFORE_SIGN_OUT');
  authBusy=true;giftAuthEpoch++;presence.stop();
  try{
   const r=await client.auth.signOut({scope:'local'});
   if(r.error)throw failure('LITTLES_SIGN_OUT_FAILED');
   presence.bind(null);write(REMEMBERED,{signedOut:true});ready=false;user=null;profile=null;remote=null;latest=null;clearTimeout(timer);notify('signed_out');
  }finally{authBusy=false;presence.sync();}
 }
 async function changeName(value){
  const name=String(value).trim();if(!name||fairplayName137.unsafe(name)||Array.from(name).length>32||/[\u0000-\u001f\u007f-\u009f]/u.test(name))throw failure('LITTLES_INVALID_DISPLAY_NAME');
  if(authBusy)throw failure('LITTLES_OPERATION_IN_PROGRESS');const expected=user?.id;
  if(connecting)await connecting;if(saving)await saving;
  if(expected&&user?.id!==expected)throw failure('LITTLES_ACCOUNT_CHANGED');
  if(authBusy||busy)throw failure('LITTLES_OPERATION_IN_PROGRESS');
  if(!client||!user)throw failure(status==='offline'?'LITTLES_CLOUD_UNAVAILABLE':'LITTLES_SIGN_IN_REQUIRED');
  authBusy=true;clearTimeout(timer);try{const current=await actor();const data=await rpc('meadow_littles_open',{p_display_name:name});
  if((await actor()).id!==current.id||data.profile?.user_id!==current.id)throw failure('LITTLES_ACCOUNT_CHANGED');
  const confirmed=await rpc('meadow_littles_open',{});if((await actor()).id!==current.id||confirmed.profile?.user_id!==current.id)throw failure('LITTLES_ACCOUNT_CHANGED');
  if(confirmed.profile.display_name!==name){if(data.profile.display_name!==name&&data.profile.display_name===confirmed.profile.display_name){profile=confirmed.profile;throw failure('LITTLES_NAME_LOCKED')}throw failure('LITTLES_CLOUD_UNAVAILABLE')}
  profile=confirmed.profile;return {ok:true,displayName:profile.display_name};}finally{authBusy=false;presence.sync();if(ready&&latest)schedule();}
 }
 async function submitNickname(field){
  if(field.readOnly)throw failure('LITTLES_NAME_LOCKED');
  const before=user?.id,previous=field.value;
  field.readOnly=true;
  let locked=false;
  try{return await changeName(previous)}
  catch(e){
   if(field.isConnected&&before===user?.id&&field.value===previous&&['LITTLES_INVALID_DISPLAY_NAME','LITTLES_NAME_LOCKED'].includes(e.code)){
    locked=e.code==='LITTLES_NAME_LOCKED';
    if(locked)field.value=profile?.display_name||'';
    fairplayName137.reject(field,locked);
   }
   throw e;
  }finally{field.readOnly=locked;}
 }
 function openUsername(config={}){
  if(dialog?.open){dialog.focus();return;}
  const d=document.createElement('dialog');dialog=d;d.className='littles-account littles-username';d.setAttribute('aria-label','Change username');
  const add=(tag,text,parent=d)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
  const close=()=>{d.close();d.remove();dialog=null;updateDialog=null;};
  const topClose=add('button','×');topClose.type='button';topClose.className='account-close';topClose.autofocus=true;topClose.setAttribute('aria-label','Close username settings');topClose.onclick=close;
  add('h2','Change username');add('p','Choose a farm nickname with 1–32 characters. This is the name used to find your account for Littles Plus.');
  const form=add('form',''),nameLabel=add('label','Username',form),name=document.createElement('input');name.type='text';name.maxLength=64;name.autocomplete='nickname';name.autocapitalize='none';name.spellcheck=false;name.setAttribute('aria-label','Username');nameLabel.append(name);
  const save=add('button','Save username',form);save.type='submit';save.className='primary-button';
  const result=add('p','');result.setAttribute('role','status');
  const idLabel=add('label','Account ID'),id=document.createElement('input');id.type='text';id.readOnly=true;id.className='littles-account-id';idLabel.append(id);add('p','Usernames can be shared. Your account ID identifies the exact account. Changing the name keeps your sign-in, progress and Plus access.');
  let dirty=false,working=false,bound=user?.id||null,feedback='';
  function refresh(){if(!d.open)return;const current=user?.id||null;if(bound&&current!==bound){save.disabled=true;result.textContent='The account changed. Close this panel and check your account before renaming it.';return;}if(!bound&&current)bound=current;if(!dirty&&!working)name.value=profile?.display_name||'';id.value=current||'Connect your account to see its ID';save.disabled=!client||!current||working||name.readOnly;result.textContent=feedback||(status==='connecting'?'Connecting to your saved account…':!current?'Connect your account below to save a username.':status==='offline'?'Connect to the internet to save your username.':profile?.display_name?'Current username: '+profile.display_name:'Your account is connected. Choose a username.');}
  name.onfocus=()=>{d.classList.add('littles-entry-focus');d.scrollTop=0;};
  name.oninput=()=>{dirty=true;feedback='';refresh();};
  form.onsubmit=async e=>{e.preventDefault();if(working)return;working=true;save.disabled=true;feedback='Saving username…';result.textContent=feedback;try{const r=await submitNickname(name);if(!d.open)return;name.value=r.displayName;dirty=false;feedback='Username saved: '+r.displayName;config.onSaved?.(r);}catch(e){feedback=({LITTLES_INVALID_DISPLAY_NAME:'Choose a different nickname with 1–32 characters.',LITTLES_NAME_LOCKED:'Renaming is disabled.',LITTLES_OPERATION_IN_PROGRESS:'Another account action is finishing. Please try again.',LITTLES_ACCOUNT_CHANGED:'The account changed. Close this panel and check your account.',LITTLES_SIGN_IN_REQUIRED:'Sign in to your saved account before changing its username.',LITTLES_CLOUD_UNAVAILABLE:'Could not save online. Your entered name is still here; check your connection and try again.'})[e.code]||'Could not save the username. Please try again.';}finally{working=false;name.disabled=false;refresh();}};
  const account=add('button','Account & connection');account.type='button';account.onclick=()=>{close();openAccount();};const done=add('button','Close');done.type='button';done.onclick=close;d.addEventListener('cancel',()=>{d.remove();dialog=null;updateDialog=null});document.body.append(d);d.showModal();updateDialog=refresh;refresh();
 }
 function openAccount(){
  if(dialog?.open){dialog.focus();return;}
  const d=document.createElement('dialog');dialog=d;d.className='littles-account';d.setAttribute('aria-label','Cloud save and grown-up account');
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;d.append(el);return el};
  const closeAccount=()=>{d.close();d.remove();dialog=null;updateDialog=null;};
  // Focus a non-editable control so opening the panel does not raise the phone keyboard.
  const topClose=add('button','×');topClose.type='button';topClose.className='account-close';topClose.autofocus=true;topClose.setAttribute('aria-label','Close account');topClose.onclick=closeAccount;
  add('h2','Grown-up account');add('p','Stay signed in on this device and keep your farm progress safe.');
  const stateMessage={connecting:'Connecting to your saved account…',ready:'Connected. Your sign-in is saved on this device.',saved:'Your progress is saved online.',saving:'Saving your progress…',offline:'You can keep playing. We’ll reconnect when you’re online.',auth_required:'Please sign in again. Your progress is still saved on this device.',signed_out:'Signed out. Your progress is still saved on this device.',choice_required:'Choose which progress to keep below. Nothing is replaced automatically.',retry_required:'Your progress is on this device. Retry the pending cloud save below.',banned:'Cloud saves are paused. A grown-up can check account safety below.'};
  const result=add('p',stateMessage[status]||'Check your account and cloud save below.');result.setAttribute('role','status');
  const accountIdentity=()=>[user?.id||'',!!user?.is_anonymous,!!user?.email_confirmed_at,!!profile].join(':');
  const renderedIdentity=accountIdentity();
  const messages={LITTLES_INVALID_DISPLAY_NAME:'Choose a different nickname with 1–32 characters.',LITTLES_NAME_LOCKED:'Renaming is disabled.',LITTLES_SIGN_IN_FAILED:'Check the grown-up email and password, then try again.',LITTLES_OPERATION_IN_PROGRESS:'Please wait for the current account step to finish.',LITTLES_SIGN_IN_REQUIRED:'Please sign in again. Your saved progress is still safe.',LITTLES_CLOUD_UNAVAILABLE:'Could not connect. Check your connection and try again.'};
  function button(label,run){const b=add('button',label);b.type='button';b.onclick=async()=>{b.disabled=true;const before=accountIdentity();try{const r=await run();if(d.open&&before!==accountIdentity()){d.close();d.remove();dialog=null;openAccount();return;}renderSafety();result.textContent=r?.displayName?'Account name saved. You can be found by this name for Littles Plus.':r?.verificationRequired?'Check the email confirmation link. After verification, set a password.':r?.ok===false?(messages[r.code]||stateMessage[r.state]||'Please try this step again.'):(stateMessage[status]||'Done.');}catch(e){renderSafety();result.textContent=messages[e.code]||'Could not complete this step. Please try again.'}finally{b.disabled=false;}};return b;}
  if(user){
   add('h3','Your account');
   const nameLabel=add('label','Account username');const name=document.createElement('input');name.type='text';name.maxLength=32;name.autocomplete='nickname';name.value=profile?.display_name||'';nameLabel.append(name);
   add('p','Choose a memorable nickname so we can find your account for Littles Plus.');
   button('Save account name',()=>submitNickname(name));
   const idLabel=add('label','Account ID');const id=document.createElement('input');id.type='text';id.value=user.id;id.readOnly=true;id.className='littles-account-id';idLabel.append(id);
   add('p','Names can be shared. Include this account ID if we need to check which account is yours.');
   if(!user.is_anonymous)add('p','Signed in as '+(user.email||'your grown-up account')+'. You’ll sign in automatically next time, until you choose to sign out.');
  }
  const safety=document.createElement('section');safety.setAttribute('aria-label','Fairplay account safety');d.append(safety);
  function renderSafety(){
   safety.replaceChildren();const heading=document.createElement('h3');heading.textContent='Account safety';safety.append(heading);
   const moderation=controlsState.moderation,runtime=controlsState.runtime;
   const note=document.createElement('p');
   note.textContent=!moderation?'Account safety status is not available yet.':moderation.banned?'Cloud saves are paused for this account. Local play, account recovery and appeals remain available.':moderation.restricted?'Some account actions are limited. Littles has no server-run public player lobby; same-device and local-network games remain local.':'No active account restrictions.';safety.append(note);
   if(runtime?.maintenance){const maintenance=document.createElement('p');maintenance.textContent='Fairplay maintenance is active. Littles has no server-run game admission; local games remain available.';safety.append(maintenance);}
   for(const notice of runtime?.notices||[]){const item=document.createElement('article'),title=document.createElement('strong'),message=document.createElement('p');title.textContent=notice.title||'Meadow Market notice';message.textContent=notice.message||'';item.append(title,message);safety.append(item);}
   for(const decision of moderation?.decisions||[]){
    const item=document.createElement('article'),title=document.createElement('h4'),reason=document.createElement('p');
    title.textContent=decision.kind==='moderation.warning'?'A grown-up note':decision.kind==='moderation.restrict'?'Account restriction':'Account ban';
    reason.textContent=decision.reason||'A grown-up reviewed this account action.';item.append(title,reason);
    if(decision.expires_at){const expiry=document.createElement('p');expiry.textContent='Until '+new Date(decision.expires_at).toLocaleDateString();item.append(expiry);}
    const actionButton=(label,run)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='display:block;margin:8px 0;padding:10px;';b.onclick=async()=>{b.disabled=true;try{const response=await run();result.textContent=response?.duplicate?'This appeal was already received.':label==='Acknowledge note'?'Note acknowledged.':'Appeal sent for review.';renderSafety();}catch(e){result.textContent=e.code||'Could not complete this step. Please try again.'}finally{b.disabled=false;}};item.append(b);};
    if(decision.kind==='moderation.warning'&&!decision.acknowledged_at)actionButton('Acknowledge note',()=>fairplay('ack',{decision:decision.id}));
    const appealLabel=document.createElement('label');appealLabel.textContent='Ask a grown-up to appeal this decision';const appealText=document.createElement('textarea');appealText.rows=3;appealText.maxLength=2000;appealText.setAttribute('aria-label','Appeal reason');appealLabel.append(appealText);item.append(appealLabel);
    actionButton('Send appeal',()=>fairplay('appeal',{decision:decision.id,requestId:crypto.randomUUID(),reason:appealText.value}));
    safety.append(item);
   }
   const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Refresh safety status';refresh.onclick=async()=>{refresh.disabled=true;try{await fairplay('status');renderSafety();result.textContent='Account safety status refreshed.'}catch(e){result.textContent=e.code||'Could not refresh account safety status.'}finally{refresh.disabled=false;}};safety.append(refresh);
  }
  renderSafety();
  if(!client||!user)button('Connect cloud save',reconnect);
  else{
   add('p',user.is_anonymous?'Guest account':'Recoverable account');
   button('Reconnect account',reconnect);
   button('Retry pending save',flush);
   if(remote?.revision>0)button('Use cloud progress',()=>choose('cloud'));
   button('Keep this device’s progress',async()=>{if(!confirm('Replace this account’s cloud progress with the progress on this device?'))return {ok:false,state:'cancelled'};return choose('device')});
  }
  if(client){
   add('h3',user?.is_anonymous?'Save or recover your account':'Sign-in details');
   if(user?.is_anonymous)add('p','Link and verify a grown-up email, then set a password to recover this guest save on another device.');
   const label=add('label','Grown-up email');const email=document.createElement('input');email.type='email';email.name='username';email.autocomplete='username';email.autocapitalize='none';email.spellcheck=false;email.value=user?.email||'';label.append(email);
   if(user?.is_anonymous){
   button('Link email to this guest save',()=>linkEmail(email.value));
   const codeLabel=add('label','Email confirmation code (if included in the email)');const code=document.createElement('input');code.inputMode='numeric';code.autocomplete='one-time-code';codeLabel.append(code);
   button('Verify email code',()=>verifyEmail(email.value,code.value));
   }
   const passLabel=add('label','Password');const password=document.createElement('input');password.type='password';password.autocomplete='current-password';passLabel.append(password);
   if(user)button('Set password after email verification',async()=>{const r=await setPassword(password.value);password.value='';return r});
   button('Sign in to an existing account',async()=>{const r=await signIn(email.value,password.value);password.value='';return r});
   button('Send password recovery email',()=>recover(email.value));
   if(user&&!user.is_anonymous)button('Sign out from Littles',signOut);
  }
  button('Close',()=>{closeAccount();return {ok:true}});d.addEventListener('cancel',()=>{d.remove();dialog=null;updateDialog=null});document.body.append(d);d.showModal();
  updateDialog=()=>{if(!d.open)return;if(renderedIdentity!==accountIdentity()){d.close();d.remove();dialog=null;updateDialog=null;openAccount();return}result.textContent=stateMessage[status]||'Check your account and cloud save below.';renderSafety();};
 }
 async function commerce(action,extra={}){if(!client)throw failure('LITTLES_SIGN_IN_REQUIRED');const current=await actor();const {data,error}=await client.functions.invoke('littles-play-store',{body:{action,...extra}});if(error||data?.contract!=='littles-play-v1'||data.user_id!==current.id||(await actor()).id!==current.id)throw failure('LITTLES_CONTROL_UNAVAILABLE');return data;}
 function giftIdentity(){return {userId:user?.id||null,parentReady:!!user&&!user.is_anonymous&&!!user.email_confirmed_at&&!authBusy&&status!=='auth_required'&&status!=='signed_out',sessionKey:String(giftAuthEpoch)};}
 async function gift(action,extra={}){
  if(!client||authBusy||!['status','redeem'].includes(action))throw failure('LITTLES_SIGN_IN_REQUIRED');
  const expected=user?.id,stamp=giftAuthEpoch;if(!expected)throw failure('LITTLES_SIGN_IN_REQUIRED');
  const current=await actor();if(authBusy||stamp!==giftAuthEpoch||current.id!==expected||current.is_anonymous||!current.email_confirmed_at)throw failure('LITTLES_ACCOUNT_CHANGED');
  const session=await client.auth.getSession(),bound=session.data?.session;
  if(session.error||authBusy||stamp!==giftAuthEpoch||user?.id!==expected||bound?.user?.id!==expected||typeof bound.access_token!=='string'||!bound.access_token)throw failure('LITTLES_ACCOUNT_CHANGED');
  let body={p_app:'littles'};
  if(action==='redeem'){if(typeof extra.code!=='string'||!/^[A-Z0-9]{8,40}$/.test(extra.code)||typeof extra.request!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(extra.request))throw failure('LITTLES_CONTROL_UNAVAILABLE');body={...body,p_code:extra.code,p_request:extra.request};}
  // Capture the validated session bearer; an SDK lookup must not select a later account.
  const response=await fetch(CONFIG.url+'/rest/v1/rpc/'+(action==='status'?'fairplay_gift_code_status_v1':'fairplay_gift_code_redeem_v1'),{method:'POST',credentials:'omit',cache:'no-store',headers:{apikey:CONFIG.key,Authorization:'Bearer '+bound.access_token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  let data;try{data=await response.json();}catch{throw failure('LITTLES_CONTROL_UNAVAILABLE');}
  const after=await actor();if(stamp!==giftAuthEpoch||authBusy||after.id!==current.id||after.is_anonymous||!after.email_confirmed_at)throw failure('LITTLES_ACCOUNT_CHANGED');
  if(!response.ok||data?.contract!=='fairplay-gift-codes-v1'||action==='status'&&data.app!=='littles')throw failure('LITTLES_CONTROL_UNAVAILABLE');return data;
 }
 async function weekly(action,extra={}){if(!client)throw failure('LITTLES_SIGN_IN_REQUIRED');const current=await actor();const {data,error}=await client.rpc('meadow_littles_weekly',{p_action:action,p_data:extra});if(error||data?.contract!=='littles-weekly-v1'||data.user_id!==current.id||(await actor()).id!==current.id)throw failure('LITTLES_CONTROL_UNAVAILABLE');return data;}
 async function rewarded(action,extra={}){
  const identity=giftIdentity(),expected=identity.userId,stamp=giftAuthEpoch,selected=client;
  if(!selected||!identity.parentReady||!['status','prepare','claim'].includes(action))throw failure('LITTLES_SIGN_IN_REQUIRED');
  const current=await actor();
  if(authBusy||stamp!==giftAuthEpoch||client!==selected||current.id!==expected||current.is_anonymous||!current.email_confirmed_at)throw failure('LITTLES_ACCOUNT_CHANGED');
  const session=await selected.auth.getSession(),bound=session.data?.session;
  if(session.error||authBusy||stamp!==giftAuthEpoch||client!==selected||user?.id!==expected||bound?.user?.id!==expected||typeof bound.access_token!=='string'||!bound.access_token)throw failure('LITTLES_ACCOUNT_CHANGED');
  // Pin the validated initiating bearer; the Functions SDK must not select a later login.
  const response=await fetch(CONFIG.url+'/functions/v1/littles-ad-rounds',{method:'POST',credentials:'omit',cache:'no-store',headers:{apikey:CONFIG.key,Authorization:'Bearer '+bound.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,data:extra}),signal:AbortSignal.timeout(20000)});
  let data;try{data=await response.json();}catch{throw failure('LITTLES_CONTROL_UNAVAILABLE');}
  const after=await actor();
  if(authBusy||stamp!==giftAuthEpoch||client!==selected||after.id!==expected||after.is_anonymous||!after.email_confirmed_at)throw failure('LITTLES_ACCOUNT_CHANGED');
  if(!response.ok||data?.contract!=='littles-ad-round-v1'||data.user_id!==expected)throw failure('LITTLES_CONTROL_UNAVAILABLE');return data;
 }
 async function reviews(op,data={}){
  const selected=client,expected=user?.id,stamp=giftAuthEpoch;
  if(!selected||!expected||authBusy||!['status','preferences'].includes(op))throw failure('LITTLES_SIGN_IN_REQUIRED');
  let extra={};
  if(op==='preferences'){
   if(!data||typeof data.request_id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.request_id)||!['later','never','already_reviewed'].includes(data.choice)||!['website','google_play'].includes(data.destination))throw failure('LITTLES_CONTROL_UNAVAILABLE');
   extra={request_id:data.request_id,choice:data.choice,destination:data.destination};
  }
  const current=await actor();if(authBusy||stamp!==giftAuthEpoch||client!==selected||current.id!==expected)throw failure('LITTLES_ACCOUNT_CHANGED');
  const session=await selected.auth.getSession(),bound=session.data?.session;
  if(session.error||authBusy||stamp!==giftAuthEpoch||client!==selected||user?.id!==expected||bound?.user?.id!==expected||typeof bound.access_token!=='string'||!bound.access_token)throw failure('LITTLES_ACCOUNT_CHANGED');
  const response=await fetch(CONFIG.url+'/rest/v1/rpc/fairplay_reviews',{method:'POST',credentials:'omit',cache:'no-store',headers:{apikey:CONFIG.key,Authorization:'Bearer '+bound.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_game:'littles',p_op:op,p_data:extra}),signal:AbortSignal.timeout(15000)});
  let answer;try{answer=await response.json();}catch{throw failure('LITTLES_CONTROL_UNAVAILABLE');}
  const after=await actor();if(authBusy||stamp!==giftAuthEpoch||client!==selected||after.id!==expected)throw failure('LITTLES_ACCOUNT_CHANGED');
  if(!response.ok||answer?.schema_version!==1||answer.game!=='littles'||op==='preferences'&&answer.ok!==true)throw failure('LITTLES_CONTROL_UNAVAILABLE');return answer;
 }
 globalThis.meadowLittlesCloud={init,reconnect,queueSave,flush,retryPending:flush,choose,openAccount,openUsername,linkEmail,verifyEmail,setPassword,signIn,recover,signOut,changeName,commerce,weekly,rewarded,gift,giftIdentity,reviews,getStatus:()=>({state:status,code:lastError,revision,userId:user?.id||null,displayName:profile?.display_name||null,isGuest:!!user?.is_anonymous,parentReady:!!user&&!user.is_anonymous&&!!user.email_confirmed_at&&status!=='auth_required'&&status!=='signed_out'})};
})();
