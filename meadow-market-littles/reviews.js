/* Reviews are for grown-ups. This controller never opens from a child's round. */
(() => {
 'use strict';
 const PLAY='https://play.google.com/store/apps/details?id=com.meadowmarket.littles',WEBSITE='https://sponsorsorter.com/game-reviews.html?game=littles';
 let controller=null,dialog=null,unmount=null,session=crypto.randomUUID();
 const enabled=()=>{const build=window.meadowWeeklyFair?.getQualityBuild?.();return Number.isSafeInteger(build)&&build>=117&&build<=9999;};
 const steam=()=>window.meadowLittlesRuntime?.steam===true;
 function bridge(){
  const cap=globalThis.Capacitor;
  return cap?.isPluginAvailable?.('LittlesInvites')?cap.Plugins?.LittlesInvites:null;
 }
 function init(options){
  controller=window.meadowLittlesReviewCore.create({storage:localStorage,sessionToken:session,uuid:()=>crypto.randomUUID(),enabled,identity:()=>window.meadowLittlesCloud?.giftIdentity?.(),completedRounds:options.completedRounds,request:(op,data)=>window.meadowLittlesCloud.reviews(op,data)});
  controller.snapshot();window.meadowLittlesAccess?.subscribeComplete(()=>controller.completed());window.addEventListener('meadow-quality-change',()=>{controller.snapshot();if(!permitted())close();void refreshStars();});
  window.addEventListener('online',refreshStars);
  void refreshStars();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshStars();});
 }
 function close(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
 function accountChanged(){if(controller?.bind())close();const p=parent();if(walletOwner!==p?.userId||!p?.parentReady)void refreshStars();}
 function open(){
  if(!controller||!enabled()||steam()||dialog?.open)return;
  const identity=controller.snapshot(),stamp=identity.epoch;controller.shown();
  const d=document.createElement('dialog');dialog=d;d.className='mml-review-dialog';d.setAttribute('aria-labelledby','mml-review-title');
  d.innerHTML='<main class="mml-review-scene"><button class="mml-review-close" aria-label="Back to grown-up settings">×</button><div class="mml-review-farmers" aria-hidden="true"><img src="assets/generated/guides/jade.webp" alt=""><img src="assets/generated/guides/rhys.webp" alt=""><img src="assets/generated/guides/jay.webp" alt=""></div><div class="mml-review-copy"><span class="mml-review-eyebrow">A note from our farm</span><h2 id="mml-review-title">Rate this game</h2><p>How was your family’s time on the farm?</p><p class="mml-review-status" role="status"></p></div><div class="mml-review-actions"><a class="mml-review-link mml-review-play" href="'+PLAY+'" target="_blank" rel="noopener noreferrer"><strong>Review on Google Play</strong><span>Opens the Play Store</span></a><a class="mml-review-link mml-review-web" href="'+WEBSITE+'" target="_blank" rel="noopener noreferrer"><strong>Review on our website</strong><span>A separate Fairplay review</span></a><p class="mml-review-privacy">Please keep children’s names and personal details out of reviews.</p></div><div class="mml-review-options"><button data-mml-review-later>Maybe later</button><button data-mml-review-already>Already reviewed</button><button data-mml-review-never>Don’t ask again</button></div></main>';
  const active=()=>dialog===d&&d.open&&controller.snapshot().epoch===stamp;
  const choose=(choice,destination)=>{if(!active())return;controller.choose(choice,destination);close();void controller.refresh();};
  d.querySelector('.mml-review-close').onclick=()=>choose('later');
  d.addEventListener('cancel',event=>{event.preventDefault();choose('later');});
  d.querySelector('[data-mml-review-later]').onclick=()=>choose('later');d.querySelector('[data-mml-review-never]').onclick=()=>choose('never');
  d.querySelector('[data-mml-review-already]').onclick=()=>{
   d.querySelector('.mml-review-status').textContent='Where did you leave a review?';d.querySelector('.mml-review-options').innerHTML='<button data-mml-review-destination="google_play">Google Play</button><button data-mml-review-destination="website">Fairplay website</button><button data-mml-review-back>Back</button>';
   d.querySelectorAll('[data-mml-review-destination]').forEach(button=>button.onclick=()=>choose('already_reviewed',button.dataset.mmlReviewDestination));d.querySelector('[data-mml-review-back]').onclick=()=>{close();open();};
  };
  d.querySelectorAll('.mml-review-link').forEach(link=>link.addEventListener('click',async event=>{
   if(!active()||document.hidden){event.preventDefault();close();return;}
   controller.choose('later');void controller.refresh();
   const native=bridge();
   if(native?.openReview){
    event.preventDefault();
    try{await native.openReview({destination:link.href===PLAY?'google_play':'website'});}
    catch{if(active())d.querySelector('.mml-review-status').textContent='Couldn’t open that page. Please try again later.';}
   }
  }));
  const status=identity.websiteReview?'Your website review is already recorded. Thank you.':identity.reported.website||identity.reported.google_play?'You’ve told us you already reviewed. Thank you.':'Honest feedback is welcome. Reviews are optional.';
  d.querySelector('.mml-review-status').textContent=status;document.body.append(d);d.showModal();d.querySelector('.mml-review-close').focus();
 }
// Parents may use a separate, explicitly opened invitation. An invitation never
// changes review preferences and neither sharing nor tapping a link earns stars.
 const permitted=()=>enabled()&&window.meadowWeeklyFair.getQualityBuild()>=138&&!steam();
 const parent=()=>window.meadowLittlesCloud?.giftIdentity?.();
 const codeFormat=/^LIT-([A-HJ-NP-Z2-9]{4}-){2}[A-HJ-NP-Z2-9]{4}$/;
 let balance=0,walletOwner=null,generation=0;
 function applyBalance(id,amount){
  if(!Number.isSafeInteger(amount)||amount<0||amount>45||parent()?.userId!==id||!parent()?.parentReady)return;
  // The grant ledger is additive. Out-of-order reads can never reduce the displayed sum.
  balance=Math.max(walletOwner===id?balance:0,amount);walletOwner=id;
  window.dispatchEvent(new Event('littles-star-balance'));
 }
 function stars(){
  const p=parent();
  return p?.parentReady&&p.userId===walletOwner&&permitted()?balance:0;
 }
 async function refreshStars(){
  const p=parent(),stamp=++generation;
  if(walletOwner&&(!p?.parentReady||walletOwner!==p.userId)){
   balance=0;walletOwner=null;window.dispatchEvent(new Event('littles-star-balance'));
  }
  if(!permitted()||!p?.parentReady)return;
  try{
   const data=await window.meadowLittlesCloud.invite('status');
   if(stamp===generation&&p.sessionKey===parent()?.sessionKey)applyBalance(p.userId,data.stars);
  }catch{/* Keep the last confirmed same-parent total until the next refresh. */}
 }
 const messages={
  update_required:'Open the latest Google Play version of Littles to verify your first game.',
  not_verified:'We couldn’t verify a new installation and first game. No extra stars were added.',
  accepted:'Invitation accepted. The other family has earned 3 stars.',
  already:'This account has already accepted an invitation.',
  limit:'The invitation limit has been reached.',
  play_first:'Finish a game online first, then come back here.',
  slow_down:'Please wait and try again later.',
  unavailable:'This invitation is unavailable. Check the code and whether this is a new account.',
  disabled:'Invitations are unavailable right now.'
 };
 function invite(host,options){
  if(dialog?.open||!permitted()||!options.active()||!host.isConnected||document.hidden)return;
  const p=parent(),d=document.createElement('dialog');
  dialog=d;d.className='mml-review-dialog mml-invitation';
  d.setAttribute('aria-labelledby','mml-invite-title');
  d.innerHTML='<main class="mml-invite-sheet"><button type="button" class="mml-review-close" aria-label="Back to grown-up settings">×</button>'+
   '<header><img src="assets/generated/guides/jade.webp" alt=""><div><span class="mml-review-eyebrow">Grown-up settings</span><h2 id="mml-invite-title">Invite friends</h2></div></header>'+
   '<p data-note role="status" aria-live="polite"></p><section data-invite-body></section>'+
   '<button type="button" class="small-button" data-done>Back to settings</button></main>';
  const note=d.querySelector('[data-note]'),body=d.querySelector('[data-invite-body]');
  const active=()=>dialog===d&&d.open&&host.isConnected&&options.active()&&permitted()&&!document.hidden&&
   p?.userId===parent()?.userId&&p?.sessionKey===parent()?.sessionKey&&p?.parentReady===parent()?.parentReady;
  const dismiss=()=>{if(dialog===d)close();};
  d.querySelector('.mml-review-close').onclick=d.querySelector('[data-done]').onclick=dismiss;
  d.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
  document.body.append(d);d.showModal();d.querySelector('.mml-review-close').focus({preventScroll:true});
  if(!p?.parentReady){note.textContent='Sign in with a verified grown-up account to use family invitations.';return;}
  let busy=false;
  async function run(action,code){
   if(!active()||busy)return;
   busy=true;
   body.inert=true;note.textContent=action==='check'?'Checking with Google Play…':'Checking invitations…';
   try{
    const result=await window.meadowLittlesCloud.invite(action,code);
    if(!active())return;
    applyBalance(p.userId,result.stars);
    if(!result.enabled){body.replaceChildren();note.textContent=messages.disabled;return;}
    if(action==='create'&&result.code&&codeFormat.test(result.code)){showCard(result);return;}
    if(action==='status'||result.joined)showOptions(result);
    note.textContent=messages[result.result]||(result.credited?'The first game was verified. Both families earned 5 stars.':'Only share with another grown-up. Your contacts stay private.');
   }catch{
    if(!active())return;
    note.textContent='Couldn’t confirm this online. Check your connection and try again.';
    if(!body.childElementCount){body.innerHTML='<button class="small-button">Try again</button>';body.firstChild.onclick=()=>run('status');}
   }finally{busy=false;body.inert=false;}
  }
  function showOptions(result){
   body.innerHTML='<p>Earn 3 stars when a new family accepts. Up to five families. Codes last 14 days and must be entered within the first week of a new Littles account.</p>'+
    (result.bonus?'<p>After a new Google Play installation and first completed online game, the new family can verify play here within seven days for 5 more stars each.</p>':'')+
    '<button class="primary-button" data-create>Create or view my code</button>'+
    (result.joined?'<p>Invitation accepted.</p>':'<form><label>Have a friend’s code?<input type="text" maxlength="18" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="LIT-XXXX-XXXX-XXXX" required></label><button class="small-button">Accept invitation</button></form>')+
    (result.can_check?'<button class="small-button" data-check>Verify first game</button>':'')+
    '<p class="mml-invite-earned"></p>';
   body.querySelector('.mml-invite-earned').textContent='Invitation stars in your total · '+stars();
   body.querySelector('[data-create]').onclick=()=>run('create');
   const form=body.querySelector('form');
   if(form)form.onsubmit=e=>{
    e.preventDefault();
    const value=form.querySelector('input').value.trim().toUpperCase();
    if(!codeFormat.test(value)){note.textContent='Use a code like LIT-XXXX-XXXX-XXXX.';return;}
    run('accept',value);
   };
   const check=body.querySelector('[data-check]');
   if(check)check.onclick=()=>run('check');
  }
  function showCard(result){
   const code=result.code;
   note.textContent='Share privately with another grown-up. Only a code and the game link are included.';
   body.innerHTML='<output></output><p data-expiry></p><div class="mml-share-actions"><button class="primary-button" data-share>Share invitation</button><button class="small-button" data-copy>Copy invitation</button></div><button type="button" class="small-button" data-return>Back to invitations</button>';
   body.querySelector('output').textContent=code;
   body.querySelector('[data-expiry]').textContent='Valid until '+new Date(result.expires).toLocaleDateString();
   body.querySelector('[data-return]').onclick=()=>run('status');
   const text='Join me in Meadow Market Littles. In Grown-up settings, open Invite friends and enter '+code+'.\n'+PLAY;
   const share=body.querySelector('[data-share]'),copy=body.querySelector('[data-copy]');
   const native=bridge();
   share.hidden=typeof navigator.share!=='function'&&!native?.shareInvitation;
   copy.hidden=typeof navigator.clipboard?.writeText!=='function';
   share.onclick=async()=>{
    if(!active()||busy)return;
    busy=true;
    try{if(native?.shareInvitation)await native.shareInvitation({code});else await navigator.share({text});}
    catch(e){if(active())note.textContent=e.name==='AbortError'?'Sharing cancelled.':'Sharing is unavailable. You can copy the code instead.';}
    finally{busy=false;}
   };
   copy.onclick=async()=>{
    if(!active()||busy)return;
    try{await navigator.clipboard.writeText(text);if(active())note.textContent='Invitation copied.';}
    catch{if(active())note.textContent='Select the code above to copy it.';}
   };
  }
  void run('status');
 }
 function mount(host,options){
  unmount?.();if(!host||!controller||!enabled()||steam())return()=>{};
  let disposed=false;
  const stamp=controller.snapshot().epoch;
  const section=document.createElement('section');section.className='parent-reviews';
  section.innerHTML='<h3>A note to the farm</h3><p>Share an optional review of Littles.</p><button class="small-button" data-rate>Rate this game</button>';
  host.append(section);
  const active=()=>!disposed&&host.isConnected&&options.active()&&!document.hidden&&
   !Array.from(document.querySelectorAll('dialog[open]')).some(d=>d!==host.closest('dialog'));
  section.querySelector('[data-rate]').onclick=()=>{if(active())open();};
  if(permitted()){
   const friends=document.createElement('button');friends.className='small-button';friends.textContent='Invite friends';
   friends.onclick=()=>{if(active())invite(host,options);};section.append(friends);
  }
  void controller.refresh().then(()=>{if(active()&&controller.snapshot().epoch===stamp&&controller.eligible({parentArea:true,steam:steam()}))open();});
  // Closing the OS chooser or browser must not reveal a previously unlocked parent area.
  const hide=()=>{
   if(!document.hidden||disposed||!dialog?.open)return;
   close();
   if(options.active())options.exitParent?.();
  };
  document.addEventListener('visibilitychange',hide);
  const dispose=()=>{disposed=true;document.removeEventListener('visibilitychange',hide);section.remove();close();if(unmount===dispose)unmount=null;};unmount=dispose;return dispose;
 }
 window.meadowLittlesReviews={init,mount,accountChanged,close,enabled,stars};
})();
