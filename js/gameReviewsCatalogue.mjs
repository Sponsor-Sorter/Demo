import {reviewGames} from './gameReviewsConfig.mjs';
import {createReviewTransport,reviewSummary} from './gameReviewsCore.mjs';
const reviews=createReviewTransport();
for(const [id,game] of Object.entries(reviewGames)){
 const entry=document.getElementById(game.catalogue);if(!entry)continue;
 const box=document.createElement('p');box.className='games-reviews';const label=document.createElement('span');label.textContent='Website reviews: loading…';const link=document.createElement('a');link.href='./game-reviews.html?game='+id;link.textContent=game.starsOnly?'View ratings':'Read & write reviews';link.style.marginInlineStart='12px';box.append(label,link);entry.querySelector('.games-details')?.append(box);
 reviews.publicReviews(id).then(r=>{label.textContent=reviewSummary(r);}).catch(()=>{label.textContent='Website reviews temporarily unavailable';});
}
