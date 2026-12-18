import {reviewGames} from './gameReviewsConfig.mjs';
import {escapeReview as esc,reviewSummary,publicReviewsHtml,createReviewTransport} from './gameReviewsCore.mjs';
const $=s=>document.querySelector(s),transport=createReviewTransport();
let game=Object.hasOwn(reviewGames,new URL(location.href).searchParams.get('game'))?new URL(location.href).searchParams.get('game'):'meadow',page=0,epoch=0,own=null,prepared=null,report=null;
const originalIntro=$('#review-intro').textContent;
const message=text=>{$('#private-message').textContent=text;};
function setAuth(){const user=transport.user();$('#sign-in-form').hidden=!!user||!!reviewGames[game].starsOnly;$('#signed-in').hidden=!user;if(!user)$('#own-review').innerHTML='';}
function renderOwn(){
 const node=$('#own-review');if(!own||!transport.user()){node.innerHTML='';return;}
 const r=own.review;node.innerHTML=(r?'<p><span class="review-status">'+esc(r.status)+'</span></p><p class="muted">'+esc({pending:'Your review is awaiting moderation. It is not public yet.',approved:'Your review is published. Editing it sends the updated review for moderation again.',rejected:'Your review was not published. You may edit it and resubmit.',hidden:'Your review is currently hidden. You may edit it and resubmit.'}[r.status])+'</p>':'<p>Reviews appear after moderation. Every rating is welcome.</p>')+(own.can_submit?'<form id="review-form"><fieldset class="rating-choice"><legend>Your rating</legend>'+[1,2,3,4,5].map(n=>'<label><input type="radio" name="rating" value="'+n+'" required '+(r?.rating===n?'checked':'')+'><span aria-label="'+n+' out of 5 stars">'+n+' ★</span></label>').join('')+'</fieldset><label>Title <small>Optional · 80 characters</small><input name="title" maxlength="80" value="'+esc(r?.title||'')+'"></label><label>Your experience <small>Optional · 1,200 characters</small><textarea name="body" maxlength="1200" rows="5">'+esc(r?.body||'')+'</textarea></label><label class="check"><input type="checkbox" name="privacy" required><span>'+(reviewGames[game].grownUp?'I am a grown-up writing this review. ':'')+'I have left out personal information, children’s names and contact details.</span></label><button class="button primary">'+(r?'Submit updated review':'Submit for moderation')+'</button></form>':'<p class="notice">Website posting needs a verified, non-guest game account. Check your account inside the game. No new account is created here.</p>');
 const form=$('#review-form');if(form)form.onsubmit=async e=>{
  e.preventDefault();const f=new FormData(form),at=epoch,selected=game,body={expected_revision:own.review?.revision||0,rating:Number(f.get('rating')),title:String(f.get('title')||''),body:String(f.get('body')||''),...(reviewGames[game].grownUp?{grown_up_confirmed:true}:{})},key=JSON.stringify({game,body}),button=form.querySelector('button');
  if(!prepared||prepared.key!==key)prepared={key,data:{...body,request_id:crypto.randomUUID()}};button.disabled=true;message('Submitting your review…');
  try{const result=await transport.own(selected,'submit',prepared.data);if(at!==epoch||selected!==game)return;own=result;prepared=null;renderOwn();message('Review saved and awaiting moderation. It is not public yet.');}catch(error){if(at===epoch)message(error.message+' You can retry the same submission safely.');}finally{if(at===epoch&&button.isConnected)button.disabled=false;}
 };
}
async function loadOwn(){const at=epoch,selected=game;if(!transport.user()||reviewGames[selected].starsOnly)return;try{const result=await transport.own(selected,'status');if(at!==epoch||selected!==game)return;own=result;renderOwn();message('');}catch(error){if(at===epoch){own=null;$('#own-review').innerHTML='';message(error.message);}}}
async function loadPublic(){
 const at=epoch,selected=game,selectedPage=page;$('#review-summary').textContent='Loading website reviews…';$('#previous-page').disabled=true;$('#next-page').disabled=true;
 try{const r=await transport.publicReviews(selected,selectedPage);if(at!==epoch||game!==selected||page!==selectedPage)return;if(r.game!==selected||!Array.isArray(r.reviews))throw Error('Review response does not match this game.');$('#review-summary').innerHTML='<strong class="review-total">'+(r.count?esc(Number(r.average).toFixed(2)):'—')+'</strong><p>'+esc(reviewSummary(r))+'</p>';$('#rating-breakdown').innerHTML=[5,4,3,2,1].map(n=>'<div class="distribution"><span>'+n+' star</span><meter min="0" max="'+Math.max(1,r.count)+'" value="'+Number(r.distribution[n]||0)+'" aria-label="'+n+' star reviews"></meter><span>'+esc(r.distribution[n]||0)+'</span></div>').join('');$('#public-reviews').innerHTML=reviewGames[game].starsOnly?'':publicReviewsHtml(r);$('#previous-page').disabled=page===0;$('#next-page').disabled=!r.has_more;$('#review-page').textContent='Page '+(page+1);
 }catch(error){if(at!==epoch||page!==selectedPage)return;$('#review-summary').textContent='Website reviews are temporarily unavailable.';$('#rating-breakdown').innerHTML='';$('#public-reviews').innerHTML='<div class="review-empty"><p>'+esc(error.message)+'</p><button class="button secondary" id="retry-public">Try again</button></div>';$('#retry-public').onclick=loadPublic;}
}
function configure(){
 epoch++;transport.cancelPending();own=null;prepared=null;report=null;page=0;$('#report-dialog').close();const g=reviewGames[game];document.title=g.name+' reviews | Fairplay Gaming';document.documentElement.style.setProperty('--accent',g.accent);$('#game-name').textContent=g.name;$('#game-art').src=g.image;$('#game-art').alt=g.name+' game icon';$('#game-art').hidden=false;$('#game-link').href='./games.html#'+g.catalogue;$('#grown-up-notice').hidden=!g.grownUp;$('#game-select').value=game;
 const stars=g.starsOnly===true;
 $('#your-review').hidden=stars;
 $('#in-game-rating').hidden=!stars;
 $('.paging').hidden=stars;
 $('#review-intro').textContent=stars?'See how players rate '+g.name+'. Ratings are submitted in the game and checked before publication.':originalIntro;
 const store=$('#play-review'),cta=$('#website-review');
 store.hidden=!g.play;
 if(g.play)store.href=g.play;
 else store.removeAttribute('href');
 cta.className='button '+(g.play?'secondary':'primary');
 cta.href=stars?'#in-game-rating':'#your-review';
 cta.textContent=stars?'How to rate':'Write a website review';
 if(stars)$('#sign-in-form').reset();
 const identity=$('#sign-in-form input[name=email]');identity.type=game==='meadow'?'text':'email';identity.previousSibling.textContent=game==='meadow'?'Username':'Email';identity.value='';
 $('#store-links').innerHTML=(g.play?'<a href="'+esc(g.play)+'" target="_blank" rel="noopener noreferrer">Google Play reviews</a>':'')+(g.steam?'<a href="'+esc(g.steam)+'" target="_blank" rel="noopener noreferrer">Steam reviews</a>':'')+(!g.play&&!g.steam?'<p class="muted">Store review links will appear when an official listing is available.</p>':'');$('#public-reviews').innerHTML='';$('#own-review').innerHTML='';message('');setAuth();loadPublic();loadOwn();
}
$('#game-select').innerHTML=Object.entries(reviewGames).map(([id,g])=>'<option value="'+id+'">'+esc(g.name)+'</option>').join('');
$('#game-select').onchange=e=>{game=e.target.value;history.replaceState(null,'','?game='+game);configure();};
$('#sign-in-form').onsubmit=async e=>{e.preventDefault();const form=e.target,f=new FormData(form),button=form.querySelector('button'),at=epoch,identifier=String(f.get('email'));button.disabled=true;message('Signing in…');try{await transport.signIn(game,identifier,String(f.get('password')));if(at!==epoch)return;form.reset();$('#session-label').textContent='Signed in to this review page as '+identifier+'.';setAuth();await loadOwn();}catch(error){if(at===epoch)message(error.message);}finally{form.elements.password.value='';button.disabled=false;}};
$('#sign-out').onclick=async()=>{epoch++;own=null;prepared=null;report=null;$('#report-dialog').close();$('#session-label').textContent='';setAuth();message('Signing out…');await transport.signOut();setAuth();message('Signed out of this review page.');};
$('#previous-page').onclick=()=>{if(page>0){page--;loadPublic();}};$('#next-page').onclick=()=>{page++;loadPublic();};
$('#public-reviews').onclick=e=>{const button=e.target.closest('[data-report]');if(!button)return;if(!transport.user()){message('Sign in with your game account to report a review.');$('#your-review').scrollIntoView({behavior:'smooth'});return;}report={id:button.dataset.report,game,epoch,prepared:null};$('#report-form').reset();$('#report-message').textContent='';$('#report-dialog').showModal();};
$('#cancel-report').onclick=()=>{report=null;$('#report-dialog').close();};
$('#report-form').onsubmit=async e=>{e.preventDefault();if(!report||report.epoch!==epoch||report.game!==game)return;const held=report,f=new FormData(e.target),body={review_id:held.id,reason:String(f.get('reason')),details:String(f.get('details')||'')},key=JSON.stringify(body);if(held.prepared?.key!==key)held.prepared={key,data:{...body,request_id:crypto.randomUUID()}};const button=e.target.querySelector('button');button.disabled=true;try{await transport.own(game,'report',held.prepared.data);if(held!==report||held.epoch!==epoch)return;report=null;$('#report-dialog').close();message('Your report was sent privately to moderation.');}catch(error){if(held===report)$('#report-message').textContent=error.message;}finally{button.disabled=false;}};
configure();
