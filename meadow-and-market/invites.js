/* Private invitations. Opening a link or share sheet never awards anything. */
((root,factory)=>{const api=factory(root,typeof module==='object'&&module.exports?require('./invite-core.js'):root.meadowInviteCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowInvites=api;})(globalThis,(root,C)=>{
 'use strict';
 let linked='';
 // Remove the private fragment when this module loads, before game/account boot.
 if(root.location&&root.history)try{linked=C.takeLink(root.location,root.history);if(linked)root.sessionStorage.setItem('meadow-incoming-invite-v1',linked);}catch{}
 function create(a){
  const pending=new Map(),visits=new Map();let ownerState=null,flight=null;
  const owner=()=>a.owner()||'',same=u=>u&&owner()===u;
  function load(u){if(pending.has(u))return pending.get(u);let p;try{p=JSON.parse(a.storage.getItem('meadow-invite-pending-v1:'+u)||'null');}catch{}if(!p||p.owner!==u||!C.code(p.code)||typeof p.request_id!=='string')p=null;pending.set(u,p);return p;}
  function persist(u,p){if(p)a.storage.setItem('meadow-invite-pending-v1:'+u,JSON.stringify(p));else a.storage.removeItem('meadow-invite-pending-v1:'+u);pending.set(u,p);}
  async function rpc(op,data={}){
   const u=owner(),client=a.client();if(!u||!a.ready()||!a.online())throw Error('Connect your saved farm account first.');
   const session=await client.auth.getSession();if(!same(u)||client!==a.client()||session.error||session.data?.session?.user?.id!==u||!session.data.session.access_token)throw Error('Your farm account changed.');
   if(session.data.session.user.is_anonymous===true)throw Object.assign(Error('Save or sign into your farm account to use this invitation. Your farm progress stays with you.'),{code:'SAVED_ACCOUNT_REQUIRED'});
   const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),12000);let value,response;
   try{response=await(a.fetch||root.fetch)('https://ejavqlyozqhzqogflqzr.supabase.co/rest/v1/rpc/meadow_market_invites281',{method:'POST',headers:{apikey:'sb_publishable_NGAHium82O8-2idyjUON5w_37bUAezE',Authorization:'Bearer '+session.data.session.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_op:op,p_data:data}),signal:abort.signal});value=await response.json();}finally{clearTimeout(timeout);}
   if(!same(u)||client!==a.client())return null;if(!response.ok){if(value?.code==='42501'&&String(value.message).startsWith('Use your saved'))throw Object.assign(Error(value.message),{code:'SAVED_ACCOUNT_REQUIRED'});throw Error(value?.code==='42501'?'Invitations are unavailable for this farm. See Community in Settings.':value?.code==='P0001'?value.message:'Invitation could not connect. Refresh and try again.');}
   ownerState={owner:u,value:C.state(value)};return ownerState.value;
  }
  async function refresh(){const u=owner();if(flight?.owner===u)return flight.promise;const promise=rpc('status').then(value=>{if(same(u)&&value?.accepted)persist(u,null);return value;}).finally(()=>{if(flight?.promise===promise)flight=null;});flight={owner:u,promise};return promise;}
  async function accept(value){const u=owner(),code=C.code(value);if(!u||!code)throw Error('Enter the full invitation code.');let p=load(u);if(p&&p.code!==code)throw Error('Retry or cancel your previous invitation first.');if(!p){p={owner:u,code,request_id:a.uuid()};persist(u,p);}const result=await rpc('accept',{code:p.code,request_id:p.request_id});if(!same(u)||!result)return null;persist(u,null);return result;}
  function cancelPending(){const u=owner();if(u)persist(u,null);}
  function sessions(){const u=owner();if(!u)return 0;if(visits.has(u))return visits.get(u);let row;try{row=JSON.parse(a.storage.getItem('meadow-invite-visits-v1:'+u)||'null');}catch{}const now=Date.now(),valid=Number.isSafeInteger(row?.count)&&row.count>=0&&Number.isFinite(row?.at)&&row.at<=now;const count=valid?Math.min(100000,row.count+(now-row.at>=1800000?1:0)):1;a.storage.setItem('meadow-invite-visits-v1:'+u,JSON.stringify({count,at:now}));visits.set(u,count);return count;}
  return {refresh,issue:()=>rpc('issue'),check:()=>rpc('check'),accept,cancelPending,sessions,preference:choice=>rpc('preferences',{choice,request_id:a.uuid()}),pending:()=>load(owner()),snapshot:()=>ownerState?.owner===owner()?ownerState.value:null};
 }
 let api,controller,checker,dialog,renderOwner='',busy=false,incoming='',shown=false,timer,lastOwner='';
 const esc=v=>String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const safe=()=>api?.ready()&&api.safe()&&!document.hidden&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea');
 function close(){dialog?.close();renderOwner='';busy=false;}
 function message(text){const n=dialog?.querySelector('[data-status]');if(n)n.textContent=text;}
 function current(){return renderOwner&&renderOwner===api.owner()&&dialog?.open;}
 function scene(){return '<div class="review-landscape"><img class="review-market" src="assets/generated/market/farmers-market.webp" alt="Meadow farmers market"><img class="review-jade" src="assets/generated/guides/jade.webp" alt="Farmer Jade"></div>';}
 function accepted(s){if(s?.accepted){incoming='';linked='';try{sessionStorage.removeItem('meadow-incoming-invite-v1');}catch{}}return s;}
 async function action(fn){if(busy||!current())return;busy=true;dialog.querySelectorAll('button:not([data-close])').forEach(b=>b.disabled=true);try{const status=await fn();if(current()&&status)paint(status);}catch(e){if(current())message(e.message||'Please reconnect and try again.');}finally{if(current()){busy=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);}}}
 function paint(s){
  const pending=controller.pending();dialog.innerHTML='<div class="review-landscape"><img class="review-market" src="assets/generated/market/farmers-market.webp" alt="Meadow farmers market"><img class="review-jade" src="assets/generated/guides/jade.webp" alt="Farmer Jade"></div><section class="review-paper"><header><small>FARM FRIENDS</small><button data-close aria-label="Return to your farm">×</button></header><h2>Grow a meadow together</h2><p>'+(s.eligible?'Invite a new farmer. Their accepted invitation earns you 50 gold. After they plant, water and harvest, you both receive 100 more gold.':s.accepted?'Your invitation is accepted. Plant, water and harvest crops yourself to earn 100 gold each for you and your farm friend.':'Accept your friend’s private code, then plant, water and harvest crops yourself. You both earn 100 gold.')+'</p><p class="review-status">Up to five new friends each month · '+s.acceptances+'/5 this month</p>'+(s.eligible&&s.code?'<label for="meadow-invite-code">Your private invitation</label><input id="meadow-invite-code" readonly value="'+esc(s.code)+'"><div class="invite-actions"><button data-share>Share invitation</button><button data-copy>Copy link</button></div>':'<p>Sharing invitations unlocks at farm level 3.</p>')+(s.accepted?'<div class="invite-progress"><strong>'+(s.bonus_paid?'First-harvest rewards earned':'Your first-harvest bonus')+'</strong><p>'+['plant','water','harvest'].map(x=>(s.steps.includes(x)?'✓ ':'○ ')+x).join(' · ')+'</p><small>'+(s.bonus_paid?'Saved to your farm rewards.':'Plant, water and harvest crops yourself.')+'</small><button data-check>Check saved progress</button></div>':'<details '+(incoming||pending?'open':'')+'><summary>Have an invitation?</summary><label for="meadow-friend-invite">Private code from your friend</label><input id="meadow-friend-invite" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="29" value="'+esc(pending?.code||incoming)+'" placeholder="MM-…"><button data-accept>Accept invitation</button>'+(pending?'<button data-cancel>Cancel pending invitation</button>':'')+'<small>For a new saved farm account, before your first harvest. Existing farmers can still connect using Friends.</small></details>')+'<p data-status class="review-status" role="status">Rewards follow verified farm activity. Sharing is optional.</p><div class="review-choices"><button data-later>Later</button><button data-never>Don’t remind me</button></div></section>';
  dialog.querySelector('[data-close]').onclick=close;
  dialog.querySelector('[data-share]')?.addEventListener('click',async()=>{if(!current())return;try{if(navigator.share)await navigator.share({title:'Meadow Markets',text:'Join me for a little farming.',url:C.link(s.code)});else{await navigator.clipboard.writeText(C.link(s.code));if(current())message('Invitation link copied.');}}catch(e){if(current()&&e.name!=='AbortError')message('Could not share. Use Copy link instead.');}});
  dialog.querySelector('[data-copy]')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(C.link(s.code));if(current())message('Private invitation copied.');}catch{if(current())message('Copy is unavailable. Select your code and copy it.');}});
  dialog.querySelector('[data-accept]')?.addEventListener('click',()=>action(async()=>{const result=accepted(await controller.accept(dialog.querySelector('#meadow-friend-invite').value));if(result)api.settle();return result;}));
  dialog.querySelector('[data-cancel]')?.addEventListener('click',()=>{controller.cancelPending();incoming='';linked='';try{sessionStorage.removeItem('meadow-incoming-invite-v1');}catch{}paint(s);});
  dialog.querySelector('[data-check]')?.addEventListener('click',()=>action(async()=>{const result=await controller.check();if(result?.bonus_paid)api.settle();return result;}));
  for(const choice of ['later','never'])dialog.querySelector('[data-'+choice+']').onclick=()=>action(async()=>{if(s.code){await controller.preference(choice);if(current())close();}else close();return null;});
 }
 async function open(){
  if(!api?.ready())return api?.notify('Connect your saved farm account for invitations.');
  if(document.querySelector('dialog[open]'))return api.notify('Close this window to open invitations.');
  shown=true; // A manual visit counts too; do not immediately prompt again on close.
  if(!dialog){dialog=document.createElement('dialog');dialog.className='meadow-review meadow-invite';dialog.id='meadow-invite-dialog';dialog.setAttribute('aria-label','Invite farm friends');document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});}
  const u=api.owner();renderOwner=u;dialog.innerHTML=scene()+'<section class="review-paper"><header><small>FARM FRIENDS</small><button data-close aria-label="Return to farm">×</button></header><h2>Farm invitations</h2><p data-status role="status">Connecting your farm…</p><button data-invite-account hidden>Save farm / sign in</button></section>';dialog.querySelector('[data-close]').onclick=close;dialog.showModal();
  try{let s=accepted(await controller.refresh());if(!current()||u!==api.owner())return;if(s.eligible&&!s.code)s=await controller.issue();if(current()&&s)paint(s);}catch(e){if(current()){message(e.message||'Invitations are temporarily unavailable.');if(e.code==='SAVED_ACCOUNT_REQUIRED'&&root.meadowAccounts?.open){const b=dialog.querySelector('[data-invite-account]');b.hidden=false;b.onclick=()=>{close();root.meadowAccounts.open();};}}}
 }
 function mountSettings(node){if(!node||node.querySelector('[data-meadow-invites]'))return;const b=document.createElement('button');b.className='small-button full-button';b.dataset.meadowInvites='';b.textContent='Invite farm friends';b.onclick=()=>{node.closest('dialog')?.close();open();};node.querySelector('.share-game-card')?.after(b);}
 function attach(a){
  api=a;controller=create({...a,storage:localStorage,uuid:()=>crypto.randomUUID(),online:()=>navigator.onLine!==false});
  checker=C.activityChecker({snapshot:()=>controller.snapshot(),owner:()=>api.owner(),ready:()=>api.ready(),check:()=>controller.check(),settle:()=>api.settle(),changed:s=>{if(current()&&!busy)paint(s);}});
  try{incoming=linked||C.takeLink(location,history)||sessionStorage.getItem('meadow-incoming-invite-v1')||'';if(incoming)sessionStorage.setItem('meadow-incoming-invite-v1',incoming);}catch{}
  window.addEventListener('meadow-cloud-ready',()=>{if(renderOwner&&renderOwner!==api.owner())close();if(lastOwner!==api.owner()){lastOwner=api.owner();shown=false;checker.reset();}});
  const consider=async()=>{if(!safe())return;if(incoming&&!shown){shown=true;open();return;}try{const s=accepted(await controller.refresh());if(!safe()||!s)return;if(s.accepted&&!s.bonus_paid){const next=await controller.check();if(next?.bonus_paid)api.settle();return;}if(C.eligible({status:s,now:Date.now(),progress:{...a.experience(),sessions:controller.sessions()},safe:safe(),online:navigator.onLine!==false,shown})){shown=true;await controller.issue();await controller.preference('later');if(safe()&&navigator.onLine!==false)open();}}catch{}};
  document.addEventListener('close',()=>{clearTimeout(timer);timer=setTimeout(consider,4000);},true);
  window.addEventListener('online',()=>{if(safe())consider();});timer=setTimeout(consider,12000);
 }
 function activity(){checker?.activity();}
 return {create,attach,open,mountSettings,activity};
});
