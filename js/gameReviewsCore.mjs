import {reviewsConnection,reviewGames} from './gameReviewsConfig.mjs';
export const escapeReview=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function reviewSummary(result){
 if(!result||!Number.isSafeInteger(result.count)||result.count<0)throw Error('Review summary unavailable');
 if(reviewGames[result.game]?.starsOnly)return result.count?Number(result.average).toFixed(2)+' / 5 · '+result.count+' player rating'+(result.count===1?'':'s'):'No ratings published yet';
 return result.count?Number(result.average).toFixed(2)+' / 5 · '+result.count+' website review'+(result.count===1?'':'s'):'No website reviews published yet';
}
export function publicReviewsHtml(result){
 const esc=escapeReview;
 return result.reviews.map(r=>'<article class="player-review"><div class="review-byline"><span>'+esc(r.author)+'</span><time datetime="'+esc(r.submitted_at)+'">'+esc(new Date(r.submitted_at).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'}))+'</time></div><p class="review-stars" aria-label="'+esc(r.rating)+' out of 5 stars">'+esc('★'.repeat(Math.max(0,Math.min(5,r.rating))))+'<span aria-hidden="true">'+esc('☆'.repeat(Math.max(0,5-r.rating)))+'</span></p>'+(r.title?'<h3>'+esc(r.title)+'</h3>':'')+'<p class="review-copy">'+esc(r.body)+'</p><button class="text-button" data-report="'+esc(r.id)+'">Report review</button></article>').join('')||'<div class="review-empty"><h3>The conversation starts here</h3><p>No website reviews have been published yet. You can share a review of any rating; it will appear after moderation.</p></div>';
}
export function createReviewTransport({fetcher=fetch,connection=reviewsConnection,now=()=>Date.now()}={}){
 let session=null,epoch=0;
 async function request(path,body,token){
  const response=await fetcher(connection.url+path,{method:body===undefined?'GET':'POST',headers:{apikey:connection.publishableKey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)}),result=await response.json().catch(()=>({}));
  if(!response.ok){const m=typeof result.message==='string'?result.message:'';throw Error(response.status===401?'Please sign in again.':/^(Sign in|Open a game|A verified|A grown-up|Remove contact|Review |Choose |Invalid review|Too many review|Unexpected |Check for)/.test(m)?m:'The request could not be completed. Refresh and try again.');}return result;
 }
 return {
  user:()=>session?.user||null,
  cancelPending(){epoch++;},
  async signIn(game,identifier,password){const before=++epoch;session=null;if(!Object.hasOwn(reviewGames,game)||reviewGames[game].starsOnly)throw Error('Choose a game with website sign-in');const r=game==='meadow'?await request('/functions/v1/meadow-market-accounts',{action:'login',username:identifier,password}):await request('/auth/v1/token?grant_type=password',{email:identifier,password});if(!r.access_token)throw Error('Sign-in did not return an account.');const user=await request('/auth/v1/user',undefined,r.access_token);if(before!==epoch)throw Error('Account changed; sign in again.');if(!user.id||(r.user_id&&r.user_id!==user.id))throw Error('Sign-in did not return the expected account.');session={token:r.access_token,user,expiresAt:now()+Math.min(Number(r.expires_in)||3600,3600)*1000};return user;},
  async signOut(){const old=session;session=null;epoch++;if(old)try{await request('/auth/v1/logout?scope=local',{},old.token);}catch{}},
  async publicReviews(game,page=0){if(!Object.hasOwn(reviewGames,game))throw Error('Choose a game');return request('/rest/v1/rpc/fairplay_reviews_public',{p_game:game,p_page:page});},
  async own(game,op,data={}){if(!Object.hasOwn(reviewGames,game)||reviewGames[game].starsOnly)throw Error('Rate this game in the app.');if(!Object.hasOwn(reviewGames,game))throw Error('Choose a game');const old=session,before=epoch;if(!old||old.expiresAt<=now())throw Error('Please sign in again.');const result=await request('/rest/v1/rpc/fairplay_reviews',{p_game:game,p_op:op,p_data:data},old.token);if(old!==session||before!==epoch)throw Error('Account changed; refresh before continuing.');return result;}
 };
}
