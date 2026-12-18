import {reviewGames} from './gameReviewsConfig.mjs';
import {createReviewTransport,reviewSummary} from './gameReviewsCore.mjs';
const reviews=createReviewTransport();
for(const [id,game] of Object.entries(reviewGames)){
 const entry=document.getElementById(game.catalogue);if(!entry)continue;
 const box=document.createElement('div');
 box.className='games-reviews';
 const actions=document.createElement('div');
 actions.className='actions';
 if(game.play){
  const play=document.createElement('a');
  play.href=game.play;
  play.className='button primary';
  play.target='_blank';
  play.rel='noopener noreferrer';
  play.textContent='Review on Google Play';
  actions.append(play);
 }
 const link=document.createElement('a');
 link.href='./game-reviews.html?game='+id;
 link.className='button '+(game.play?'secondary':'primary');
 link.textContent=game.starsOnly?'View Fairplay ratings':'Fairplay reviews';
 actions.append(link);
 const label=document.createElement('p');
 label.textContent='Loading Fairplay reviews…';
 box.append(actions,label);
 entry.querySelector('.games-details')?.append(box);
 reviews.publicReviews(id).then(r=>{label.textContent=reviewSummary(r);}).catch(()=>{label.textContent='Website reviews temporarily unavailable';});
}
