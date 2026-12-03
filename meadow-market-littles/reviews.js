/* Reviews are for grown-ups. This controller never opens from a child's round. */
(() => {
 'use strict';
 const PLAY='https://play.google.com/store/apps/details?id=com.meadowmarket.littles',WEBSITE='https://sponsorsorter.com/game-reviews.html?game=littles';
 let controller=null,dialog=null,unmount=null,session=crypto.randomUUID();
 const enabled=()=>{const build=window.meadowWeeklyFair?.getQualityBuild?.();return Number.isSafeInteger(build)&&build>=117&&build<=9999;};
 const steam=()=>window.meadowLittlesRuntime?.steam===true;
 function init(options){
  controller=window.meadowLittlesReviewCore.create({storage:localStorage,sessionToken:session,uuid:()=>crypto.randomUUID(),enabled,identity:()=>window.meadowLittlesCloud?.giftIdentity?.(),completedRounds:options.completedRounds,request:(op,data)=>window.meadowLittlesCloud.reviews(op,data)});
  controller.snapshot();window.meadowLittlesAccess?.subscribeComplete(()=>controller.completed());window.addEventListener('meadow-quality-change',()=>controller.snapshot());
 }
 function close(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
 function accountChanged(){if(controller?.bind())close();}
 function open(){
  if(!controller||!enabled()||steam()||dialog?.open)return;
  const identity=controller.snapshot(),stamp=identity.epoch;controller.shown();
  const d=document.createElement('dialog');dialog=d;d.className='mml-review-dialog';d.setAttribute('aria-labelledby','mml-review-title');
  d.innerHTML='<main class="mml-review-scene"><button class="mml-review-close" aria-label="Back to grown-up settings">×</button><div class="mml-review-farmers" aria-hidden="true"><img src="assets/generated/guides/jade.webp" alt=""><img src="assets/generated/guides/rhys.webp" alt=""><img src="assets/generated/guides/jay.webp" alt=""></div><div class="mml-review-copy"><span class="mml-review-eyebrow">A note from our farm</span><h2 id="mml-review-title">Share your family’s adventures</h2><p>Grown-ups, share your experience to help other families choose.</p><p class="mml-review-status" role="status"></p></div><div class="mml-review-actions"><a class="mml-review-link mml-review-play" href="'+PLAY+'" target="_blank" rel="noopener noreferrer"><strong>Review on Google Play</strong><span>Opens the Play Store</span></a><a class="mml-review-link mml-review-web" href="'+WEBSITE+'" target="_blank" rel="noopener noreferrer"><strong>Review on our website</strong><span>A separate Fairplay review</span></a><p class="mml-review-privacy">Please keep children’s names and personal details out of reviews.</p></div><div class="mml-review-options"><button data-mml-review-later>Maybe later</button><button data-mml-review-already>Already reviewed</button><button data-mml-review-never>Don’t ask again</button></div></main>';
  const active=()=>dialog===d&&d.open&&controller.snapshot().epoch===stamp;
  const choose=(choice,destination)=>{if(!active())return;controller.choose(choice,destination);close();void controller.refresh();};
  d.querySelector('.mml-review-close').onclick=()=>choose('later');
  d.addEventListener('cancel',event=>{event.preventDefault();choose('later');});
  d.querySelector('[data-mml-review-later]').onclick=()=>choose('later');d.querySelector('[data-mml-review-never]').onclick=()=>choose('never');
  d.querySelector('[data-mml-review-already]').onclick=()=>{
   d.querySelector('.mml-review-status').textContent='Where did you leave a review?';d.querySelector('.mml-review-options').innerHTML='<button data-mml-review-destination="google_play">Google Play</button><button data-mml-review-destination="website">Fairplay website</button><button data-mml-review-back>Back</button>';
   d.querySelectorAll('[data-mml-review-destination]').forEach(button=>button.onclick=()=>choose('already_reviewed',button.dataset.mmlReviewDestination));d.querySelector('[data-mml-review-back]').onclick=()=>{close();open();};
  };
  d.querySelectorAll('.mml-review-link').forEach(link=>link.addEventListener('click',event=>{if(!active()){event.preventDefault();close();return;}controller.choose('later');void controller.refresh();}));
  const status=identity.websiteReview?'Your website review is already recorded. Thank you.':identity.reported.website||identity.reported.google_play?'You’ve told us you already reviewed. Thank you.':'Honest feedback is welcome. Reviews are optional.';
  d.querySelector('.mml-review-status').textContent=status;document.body.append(d);d.showModal();d.querySelector('.mml-review-close').focus();
 }
 function mount(host,options){
  unmount?.();if(!host||!controller||!enabled()||steam())return()=>{};
  const section=document.createElement('section');section.className='parent-reviews';section.innerHTML='<h3>A note to the farm</h3><p>Grown-ups can share an optional review of Littles.</p><button class="small-button">Review the game</button>';host.append(section);section.querySelector('button').onclick=open;
  let disposed=false;const stamp=controller.snapshot().epoch;
  void controller.refresh().then(()=>{if(!disposed&&options.active()&&document.visibilityState==='visible'&&controller.snapshot().epoch===stamp&&controller.eligible({parentArea:true,steam:steam()})&&!Array.from(document.querySelectorAll('dialog[open]')).some(d=>d!==host.closest('dialog')))open();});
  const dispose=()=>{disposed=true;section.remove();close();if(unmount===dispose)unmount=null;};unmount=dispose;return dispose;
 }
 window.meadowLittlesReviews={init,mount,accountChanged,close,enabled};
})();
