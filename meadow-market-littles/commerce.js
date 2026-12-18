/* Real Play receipts are verified by the server. Legacy save flags are never read here. */
(() => {
 'use strict';
 const config=window.meadowLittlesCommerceConfig,access=window.meadowLittlesAccess;
 const native=!!window.Capacitor?.isNativePlatform?.();
 const plugin=name=>native&&window.Capacitor?.isPluginAvailable?.(name)?window.Capacitor.Plugins?.[name]||window.Capacitor.registerPlugin?.(name):null;
 const store=plugin('LittlesStore'),ads=plugin('LittlesAds'),proofKey='meadow-littles-plus-proof-v1',roundPolicyKey='meadow-littles-round-policy-v1';
 let lastPublicLimits=false;try{lastPublicLimits=localStorage.getItem(roundPolicyKey)==='enabled';}catch{}
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let status=null,plus=false,dialog=null,epoch=0,authEpoch=0,account=null,parentMarker=null,busy=false,price=null,adsReady=false,bannerRequested=false,options={},capabilities=null,parentRender=null,requestSeq=0,appliedSeq=0,requestChain=Promise.resolve();
 let giftController=null,giftUnmount=null,rewarded=null,limitDialog=null,limitRender=null;
 let diagnosticUnmount=null,reviewUnmount=null,sceneBanners=null;
 let consentCheck=null,lastConsentAttempt=-Infinity,availabilityCheck=null,lastAvailabilityAttempt=-Infinity;
 async function consentReadiness(){
  if(!ads||adsReady)return adsReady;if(consentCheck)return consentCheck;
  const now=Date.now();if(now>=lastConsentAttempt&&now-lastConsentAttempt<60000)return false;lastConsentAttempt=now;
  const pending=(async()=>{try{adsReady=(await ads.consent()).canRequestAds===true;}catch{adsReady=false;}return adsReady;})();
  consentCheck=pending;try{return await pending;}finally{if(consentCheck===pending)consentCheck=null;}
 }
 async function checkAdAvailability(game){
  const parent=window.meadowLittlesCloud?.getStatus(),actor=parent?.userId,stamp=authEpoch;if(!actor||parent.parentReady!==true||!ads||!rewarded||!rewarded.canCheck(game))return false;if(availabilityCheck)return availabilityCheck;
  const now=Date.now();if(now>=lastAvailabilityAttempt&&now-lastAvailabilityAttempt<60000)return false;lastAvailabilityAttempt=now;
  const pending=(async()=>{await consentReadiness();const current=window.meadowLittlesCloud?.getStatus();if(stamp!==authEpoch||actor!==current?.userId||current.parentReady!==true||!adsReady)return false;await refresh();return stamp===authEpoch&&actor===window.meadowLittlesCloud?.getStatus().userId&&!!rewarded.available(game);})();
  availabilityCheck=pending;try{return await pending;}finally{if(availabilityCheck===pending)availabilityCheck=null;}
 }
 const responseSeq=new WeakMap();
 const canCheckout=()=>!!(store&&capabilities&&status?.checkout_enabled&&status?.parent_ready&&(!status?.checkout_test_only||capabilities.adsDemo===true));
 const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 async function validProof(proof,user){
  try{const parts=proof.split('.');if(parts.length!==3)return false;const head=JSON.parse(new TextDecoder().decode(decode(parts[0]))),claims=JSON.parse(new TextDecoder().decode(decode(parts[1]))),now=Math.floor(Date.now()/1000);
   if(head.alg!=='RS256'||claims.iss!==config.contract||claims.aud!==config.package||claims.product!==config.product||claims.sub!==user||!Number.isSafeInteger(claims.exp)||!Number.isSafeInteger(claims.iat)||claims.iat>now+30||claims.exp<=now||claims.exp<=claims.iat||claims.exp-claims.iat>86400||typeof claims.paid!=='boolean'||typeof claims.complimentary!=='boolean'||(!claims.paid&&!claims.complimentary)||!claims.paid&&claims.exp-claims.iat>300)return false;
   const key=await crypto.subtle.importKey('jwk',config.proofKey,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);return await crypto.subtle.verify({name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  }catch{return false;}
 }
 async function request(action,extra={}){const id=window.meadowLittlesCloud?.getStatus().userId,stamp=authEpoch;if(!id)throw Error('Connect your grown-up account first.');const run=requestChain.catch(()=>{}).then(async()=>{if(stamp!==authEpoch)throw Error('The account changed.');const seq=++requestSeq,answer=await window.meadowLittlesCloud.commerce(action,extra);if(stamp!==authEpoch||id!==window.meadowLittlesCloud.getStatus().userId||answer?.user_id!==id||answer.contract!==config.contract)throw Error('The account changed. Open grown-up settings again.');responseSeq.set(answer,seq);return answer;});requestChain=run;return run;}
 function updateAccess(){access.configure({enabled:status?status.checkout_enabled===true:lastPublicLimits,plus});parentRender?.();syncBanner();if(typeof window.dispatchEvent==='function'&&typeof Event==='function')window.dispatchEvent(new Event('meadow-commerce-change'));}
 async function getOffer(){
  const stamp=authEpoch;
  if(!store){if(native)return {plus,native,reference:false,price:null};const amount=config.referenceMonthlyPrice;return {plus,native,reference:true,price:Number.isFinite(amount)&&amount>0?new Intl.NumberFormat('en-AU',{style:'currency',currency:config.currency,currencyDisplay:'narrowSymbol'}).format(amount).replace(/^\$/,'A$'):null};}
  try{const product=await store.products();if(stamp!==authEpoch)return null;
   if(product?.id===config.product&&product.basePlan===config.basePlan&&product.period==='P1M'&&typeof product.price==='string'&&product.price.trim())return {plus,native,reference:false,price:product.price.trim()};
  }catch{}
  return stamp===authEpoch?{plus,native,reference:false,price:null}:null;
 }
 async function accept(answer){const user=window.meadowLittlesCloud?.getStatus().userId,stamp=authEpoch,seq=responseSeq.get(answer)||0;if(answer?.user_id!==user||seq<appliedSeq)return;const verified=!!answer.proof&&await validProof(answer.proof,user);if(stamp!==authEpoch||user!==window.meadowLittlesCloud?.getStatus().userId||seq<appliedSeq)return;appliedSeq=seq;status=answer;plus=verified;if(answer.checkout_test_only===false&&typeof answer.checkout_enabled==='boolean'){lastPublicLimits=answer.checkout_enabled;try{localStorage.setItem(roundPolicyKey,lastPublicLimits?'enabled':'disabled');}catch{}}try{if(plus)localStorage.setItem(proofKey,answer.proof);else localStorage.removeItem(proofKey);}catch{}updateAccess();}
 async function refresh(){const id=window.meadowLittlesCloud?.getStatus().userId,stamp=authEpoch;if(!id){plus=false;status=null;updateAccess();return;}
  const before=appliedSeq;let cached=false;try{const saved=localStorage.getItem(proofKey);cached=!!saved&&await validProof(saved,id);}catch{}if(stamp!==authEpoch||id!==window.meadowLittlesCloud?.getStatus().userId)return;if(before===appliedSeq){plus=cached;updateAccess();}
  try{await accept(await request('status'));}catch{/* A signed, unexpired same-account proof can bridge a short outage. */}
  if(stamp===authEpoch){await rewarded?.refresh();if(stamp===authEpoch&&id===window.meadowLittlesCloud?.getStatus().userId)limitRender?.();}
 }
 async function refreshVerified(){const id=window.meadowLittlesCloud?.getStatus().userId,stamp=authEpoch;await accept(await request('status'));if(stamp!==authEpoch||id!==window.meadowLittlesCloud?.getStatus().userId||status?.user_id!==id)throw Error('Account changed');return {parentReady:status.parent_ready===true,plus};}
 function accountChanged(id,ready){window.meadowLittlesReviews?.accountChanged();giftController?.accountChanged();if(id===account&&ready===parentMarker)return;const switched=account!==null&&account!==id;account=id;parentMarker=ready;authEpoch++;epoch++;diagnosticUnmount?.();diagnosticUnmount=null;availabilityCheck=null;rewarded?.accountChanged();limitDialog?.close();plus=false;status=null;price=null;busy=false;if(switched){try{localStorage.removeItem(proofKey);}catch{}store?.cancelCheckout().catch(()=>{});}updateAccess();if(dialog?.open&&dialog.querySelector('[data-buy]'))parents();else refresh();}
 async function settle(rows=[]){let pending=false;for(const row of rows){if(row.pending){pending=true;continue;}if(typeof row.token==='string')await accept(await request('verify',{token:row.token}));}await refresh();return pending;}
 async function recover(){if(!store||!status?.parent_ready)return;try{const result=await store.restore();await settle(result.purchases);}catch{/* Parent-facing Restore remains available. */}}
 function note(text){const node=dialog?.querySelector('[data-commerce-note]');if(node)node.textContent=text;}
 function close(){reviewUnmount?.();reviewUnmount=null;diagnosticUnmount?.();diagnosticUnmount=null;giftUnmount?.();giftUnmount=null;epoch++;busy=false;parentRender=null;store?.cancelCheckout().catch(()=>{});dialog?.close();syncBanner();}
 function gate(action){
  reviewUnmount?.();reviewUnmount=null;
  diagnosticUnmount?.();diagnosticUnmount=null;giftUnmount?.();giftUnmount=null;
  parentRender=null;
  if(!dialog){dialog=document.createElement('dialog');dialog.className='littles-parent';dialog.setAttribute('aria-label','Grown-up settings');dialog.addEventListener('cancel',()=>{reviewUnmount?.();reviewUnmount=null;diagnosticUnmount?.();diagnosticUnmount=null;giftUnmount?.();giftUnmount=null;epoch++;busy=false;store?.cancelCheckout().catch(()=>{});});document.body.append(dialog);}
  dialog.classList.toggle('littles-parent74',(window.meadowWeeklyFair?.getQualityBuild?.()||0)>=74);dialog.classList.remove('littles-entry-focus');
  const numbers=['twenty one','twenty seven','thirty three','thirty eight','forty two','forty six'],values=[21,27,33,38,42,46],a=Math.floor(Math.random()*numbers.length),b=Math.floor(Math.random()*numbers.length),answer=values[a]+values[b];
  dialog.innerHTML='<main class="parent-paper"><button class="parent-close" data-parent-close aria-label="Back to games">×</button><img class="parent-farmer" src="assets/generated/guides/rhys.webp" alt="Farmer Rhys"><h2>For a grown-up</h2><form data-parent-gate><label>What is '+numbers[a]+' plus '+numbers[b]+'?<input inputmode="numeric" autocomplete="off" aria-label="Answer" maxlength="3" required></label><p data-gate-note role="status">Ask a grown-up to help with settings and purchases.</p><button class="primary-button" type="submit">Continue</button></form></main>';
  dialog.querySelector('[data-parent-gate]').addEventListener('focusin',event=>{if(event.target!==dialog.querySelector('[data-parent-gate] input')||!dialog.classList.contains('littles-parent74'))return;dialog.classList.add('littles-entry-focus');dialog.scrollTop=0;});dialog.querySelector('[data-parent-close]').onclick=close;dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(Number(dialog.querySelector('input').value)!==answer){dialog.querySelector('[data-gate-note]').textContent='That answer did not match. Please ask a grown-up.';dialog.querySelector('input').value='';return;}dialog.classList.remove('littles-entry-focus');action();};if(!dialog.open)dialog.showModal();syncBanner();
 }
 async function parents(){
  reviewUnmount?.();reviewUnmount=null;
  diagnosticUnmount?.();diagnosticUnmount=null;giftUnmount?.();giftUnmount=null;
  const token=++epoch;price=null;const usernameAvailable=(window.meadowWeeklyFair?.getQualityBuild?.()||0)>=74;
  dialog.innerHTML='<main class="parent-paper"><button class="parent-close" data-parent-close aria-label="Back to games">×</button><h2>Grown-up settings</h2>'+(usernameAvailable?'<section class="parent-username"><h3>Username</h3><p data-username-preview>'+esc(window.meadowLittlesCloud.getStatus().displayName||'Connect your account to choose a farm nickname.')+'</p><button data-username class="small-button">Change username</button></section>':'')+window.meadowAudio.settings()+'<section class="parent-plus"><h3>Meadow Littles Plus</h3><p>Ad-free play and unlimited completed rounds. Free play includes five completed rounds per game each day. Weekly farm-fair trophies can add bonus rounds. Failed attempts do not count.</p><p data-plus-status role="status">Checking Plus…</p><p data-plus-price>Monthly plan: A$4.99 reference price. The Google Play checkout shows your actual local price.</p><p>Renews monthly until cancelled. Cancel in Google Play. Access continues until the paid period ends.</p><button data-buy class="primary-button" disabled>Loading Google Play price…</button><button data-restore class="small-button">Restore purchases</button><button data-manage class="small-button">Manage Google Play subscription</button></section><section data-gifts></section><p data-commerce-note role="status"></p><button data-account class="small-button">Grown-up account &amp; cloud save</button><button data-install class="small-button">Install Littles</button><button data-privacy class="small-button">Advertising privacy choices</button><p><a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a> · <a href="subscription-terms.html" target="_blank" rel="noopener">Subscription terms</a> · <a href="delete-data.html" target="_blank" rel="noopener">Delete Littles data</a></p><small>Purchases are for grown-ups. Children are never asked to buy during a game.</small></main>';
  window.meadowAudio.bind();dialog.querySelector('[data-parent-close]').onclick=close;
  reviewUnmount=window.meadowLittlesReviews?.mount(dialog.querySelector('main'),{active:()=>token===epoch&&dialog.open&&!busy,exitParent:close});
  const diagnosticStamp=authEpoch;diagnosticUnmount=window.meadowLittlesAdTesting?.mount(dialog.querySelector('main'),rewarded,{entry:true,active:()=>token===epoch&&diagnosticStamp===authEpoch&&dialog.open,stopVoice:()=>window.meadowAudio?.stopVoice()});
  const buy=dialog.querySelector('[data-buy]'),restore=dialog.querySelector('[data-restore]'),manage=dialog.querySelector('[data-manage]');
  dialog.querySelector('[data-account]').onclick=()=>window.meadowLittlesCloud.openAccount();
  const rename=dialog.querySelector('[data-username]');if(rename)rename.onclick=()=>window.meadowLittlesCloud.openUsername({onSaved:r=>{const preview=dialog.querySelector('[data-username-preview]');if(preview)preview.textContent=r.displayName;}});
  dialog.querySelector('[data-install]').onclick=()=>options.install?.();
  dialog.querySelector('[data-privacy]').onclick=()=>ads?ads.privacy().catch(()=>note('No advertising privacy choices are available right now.')):note('Advertising is only available in the Android Play app.');
  manage.disabled=!store;manage.onclick=()=>store.manage().catch(()=>note('Open Google Play, then Payments and subscriptions.'));
  async function operation(fn){if(busy)return;busy=true;buy.disabled=true;restore.disabled=true;try{await fn();}catch{if(token===epoch&&dialog.open)note('That check could not finish. Restore purchases checks an existing order without charging again.');}finally{if(token===epoch&&dialog.open){busy=false;restore.disabled=!store;buy.disabled=!price||!canCheckout()||plus;showStatus();}}}
  function showStatus(){if(token!==epoch||!dialog.open)return;const preview=dialog.querySelector('[data-username-preview]');if(preview)preview.textContent=window.meadowLittlesCloud.getStatus().displayName||'Connect your account to choose a farm nickname.';dialog.querySelector('[data-plus-status]').textContent=plus?(status?.sources?.paid?'Plus is active through your verified Google Play subscription.':'Complimentary Plus is active.'):'Free play';buy.textContent=plus?'Plus active':price?'Subscribe · '+price.price+' per month':'Google Play plan not available';buy.disabled=busy||!price||!canCheckout()||plus;restore.disabled=busy||!store;}
  parentRender=showStatus;
  if(window.meadowLittlesGifts&&(window.meadowWeeklyFair?.getQualityBuild?.()||0)>=81){giftController??=window.meadowLittlesGifts.create({identity:()=>window.meadowLittlesCloud.giftIdentity(),uuid:()=>crypto.randomUUID(),rpc:(action,args)=>window.meadowLittlesCloud.gift(action,args),refresh:refreshVerified});giftUnmount=window.meadowLittlesGifts.mount(dialog.querySelector('[data-gifts]'),giftController);}
  restore.disabled=!store;restore.onclick=()=>operation(async()=>{if(!status?.parent_ready){note('Link and verify a grown-up email account before restoring purchases.');return;}const result=await store.restore(),pending=await settle(result.purchases);if(token===epoch)note(pending?'Google Play is still waiting for payment. No new charge is needed to check it again.':plus?'Plus restored.':'No active Plus subscription was found for this account.');});
  buy.onclick=()=>operation(async()=>{if(!canCheckout()||!price||plus)return;const result=await store.purchase({accountId:status.account_id});if(result.cancelled){if(token===epoch)note('Purchase cancelled.');return;}const pending=await settle(result.purchases);if(token===epoch)note(pending?'Payment is pending in Google Play. Plus will unlock after verification.':plus?'Plus is active. Thank you!':'Your purchase is being checked. Restore purchases will retry without charging again.');});
  await refresh();if(token!==epoch||!dialog.open)return;showStatus();
  if(!status?.parent_ready)note('Link and verify a grown-up email in Account & cloud save before buying.');
  if(!store){buy.textContent='Subscribe in the Android Play app';restore.disabled=true;return;}
  try{price=await store.products();if(token!==epoch||!dialog.open)return;if(price.id!==config.product||price.basePlan!==config.basePlan||price.period!=='P1M'||typeof price.price!=='string'||!price.price.trim()){price=null;return;}dialog.querySelector('[data-plus-price]').textContent=price.price+' per month, billed by Google Play.';showStatus();buy.disabled=!canCheckout()||plus;if(status?.checkout_test_only)note('Private Google license test only. Cancel if Google does not clearly label the checkout as a test.');}catch{if(token===epoch)note('The Google Play plan is not available yet. Free play remains available.');}
 }
 function limitReached(game){
  window.meadowAudio?.stopVoice();limitDialog?.close();
  const d=document.createElement('dialog'),stamp=authEpoch;let watching=false,checking=false,disposed=false,lastCue=null;
  const name=options.gameName?.(game)||'this game';d.className='littles-parent littles-play-limit';d.setAttribute('aria-label','More play choices');
  d.innerHTML='<main class="parent-paper"><img class="parent-farmer" src="assets/generated/guides/rhys.webp" alt="Farmer Rhys"><h2>More little adventures</h2><p>You’ve finished today’s rounds of '+esc(name)+'.</p><section data-ad-offer hidden><small>Advertisement · optional</small><p>Watch an advert for one extra round of this game. You can close it early; the extra round is earned when it finishes.</p><button data-watch class="small-button">Watch advert · 1 extra round</button></section><p data-ad-note role="status" aria-live="polite"></p><button data-ad-check class="small-button" hidden>Check for an advert</button><button data-ad-play class="primary-button" hidden>Play this game</button><button data-another class="primary-button">Choose another game</button></main>';
  const active=()=>!disposed&&d.open&&stamp===authEpoch;
  const note=d.querySelector('[data-ad-note]'),watch=d.querySelector('[data-watch]'),check=d.querySelector('[data-ad-check]'),play=d.querySelector('[data-ad-play]'),another=d.querySelector('[data-another]');
  // Same native-only diagnostic panel is available here and in grown-up Settings.
  let timingUnmount=null;
  function render(){if(!active())return;const ready=access.remaining(game)>0,offer=rewarded?.available(game);d.querySelector('[data-ad-offer]').hidden=ready||!offer;check.hidden=ready||!!offer||!rewarded?.canCheck(game)||watching;check.disabled=checking;check.textContent=checking?'Checking adverts…':'Check for an advert';play.hidden=!ready;another.className=ready?'small-button':'primary-button';watch.disabled=watching||checking;const cue=ready?'ad91-rhys-ready':offer?'ad91-rhys-offer':null;if(cue&&cue!==lastCue){lastCue=cue;window.meadowAudio?.speak(cue);}}
  function dispose(){if(disposed)return;disposed=true;timingUnmount?.();if(watching)rewarded?.cancel();window.meadowAudio?.stopVoice();if(limitRender===render)limitRender=null;if(limitDialog===d)limitDialog=null;d.remove();syncBanner();}
  d.addEventListener('close',dispose,{once:true});d.addEventListener('cancel',()=>{d.close();dispose();});another.onclick=()=>d.close();
  check.onclick=async()=>{if(!active()||watching||checking)return;checking=true;note.textContent='Checking advert availability…';render();try{await checkAdAvailability(game);}catch{}if(!active())return;checking=false;note.textContent=access.remaining(game)>0?'Your extra round is ready.':rewarded?.available(game)?'':'There is no advert available right now. Other games are ready to play.';render();};
  play.onclick=()=>{if(!active()||access.remaining(game)<=0)return;d.close();options.playGame?.(game);};
  watch.onclick=async()=>{if(!active()||watching)return;if(!rewarded?.available(game)){note.textContent='There is no advert available right now. Other games are ready to play.';render();return;}window.meadowAudio?.stopVoice();watching=true;watch.disabled=true;note.textContent='Loading the optional advert…';another.textContent='No thanks · choose another game';
   const result=await rewarded.watch(game);if(!active())return;watching=false;
   note.textContent=({ready:'One extra round is ready.',already_claimed:'Your extra round is ready.',pending:'Your reward is being checked. You can choose another game and return shortly.',cancelled:'Advert closed. Choose another game, or try again when you like.',unavailable:'There is no advert available right now. Other games are ready to play.',storage_unavailable:'This device could not save the extra round. Please choose another game.'})[result.status]||'No extra round was added. Other games are ready to play.';
   another.textContent='Choose another game';render();
  };
  document.body.append(d);limitDialog=d;limitRender=render;d.showModal();syncBanner();
  timingUnmount=window.meadowLittlesAdTesting?.mount(d.querySelector('main'),rewarded,{active,canRun:()=>!watching&&!checking,stopVoice:()=>window.meadowAudio?.stopVoice(),onBusy:value=>{watching=value;render();}});
  rewarded?.refresh().then(()=>{if(active())render();});
 }
 function bannerHeight(value){const height=Number(value);document.body.style.setProperty('--littles-ad-height',(Number.isFinite(height)?Math.max(0,height):0)+'px');document.body.style.paddingBottom='';}
 const bannerAllowed=()=>!!document.querySelector('#littles-home')&&!document.querySelector('dialog[open]')&&!document.hidden&&!plus&&status?.ads_enabled&&adsReady&&ads&&capabilities&&(!status.ads_test_only||capabilities.adsDemo===true);
 async function syncBanner(){
  if(sceneBanners?.ready){sceneBanners.update();return;}
  if(!bannerAllowed()){bannerRequested=false;bannerHeight(0);try{await ads?.hideBanner();}catch{}return;}
  if(bannerRequested)return;bannerRequested=true;try{await ads.showBanner({demoOnly:status.ads_test_only===true});}catch{bannerRequested=false;}
 }
 async function init(settings={}){options=settings;access.configure({onBlocked:limitReached});if(store)try{const cap=await store.capabilities();if(cap.contract===config.contract&&cap.package===config.package)capabilities=cap;}catch{}if(ads){ads.addListener('bannerVisible',v=>{if(sceneBanners?.ready)sceneBanners.visible(v);else if(bannerAllowed())bannerHeight(v.height);else syncBanner();});ads.addListener('bannerHidden',()=>{bannerRequested=false;bannerHeight(0);sceneBanners?.hidden();});await consentReadiness();}
  if(ads&&window.meadowLittlesRewarded)rewarded=window.meadowLittlesRewarded.create({ads,access,commerce:()=>({plus}),consentReady:()=>adsReady});
  if(store)store.addListener('purchasesUpdated',r=>settle(r.purchases).catch(()=>{}));
  new MutationObserver(syncBanner).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  if(ads&&window.meadowSceneAds){sceneBanners=window.meadowSceneAds.create({ads,homeHeight:bannerHeight,conditions:()=>({allowed:!!(!document.hidden&&!plus&&status?.ads_enabled&&adsReady&&capabilities&&(!status.ads_test_only||capabilities.adsDemo===true)&&!([...document.querySelectorAll('dialog[open]')].some(d=>d.id!=='littles-hub'))),home:!!document.querySelector('#littles-home'),demoOnly:status?.ads_test_only===true}),scene:()=>window.meadowLittlesHub?.adPlacement?.()||{open:false,visible:false}});ads.addListener('bannerUnavailable',()=>sceneBanners.unavailable());await sceneBanners.start();window.addEventListener('meadow-scene-ad-change',syncBanner);window.addEventListener('resize',syncBanner);setInterval(syncBanner,500);}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh().then(recover);}syncBanner();});
  await refresh();await recover();setInterval(()=>refresh(),60000);syncBanner();
 }
 window.meadowLittlesCommerce={init,refresh,accountChanged,open:()=>gate(parents),grownUp:action=>gate(()=>{close();action();}),validProof,getOffer,getStatus:()=>({plus,checkout:status?.checkout_enabled===true})};
})();
