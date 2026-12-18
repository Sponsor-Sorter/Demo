import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {reviewGames} from '../js/gameReviewsConfig.mjs';import {createReviewTransport,publicReviewsHtml,reviewSummary} from '../js/gameReviewsCore.mjs';
const response=j=>new Response(JSON.stringify(j),{status:200,headers:{'Content-Type':'application/json'}}),connection={url:'https://game.invalid',publishableKey:'public-key'};
test('Only public games have review destinations and official platform links remain separate',()=>{assert.deepEqual(Object.keys(reviewGames).sort(),['drift','frontlines','hollow','littles','meadow','orchard']);assert.match(reviewGames.frontlines.steam,/5540250/);assert.equal(reviewGames.meadow.steam,undefined);assert.equal(reviewGames.littles.grownUp,true);for(const g of Object.values(reviewGames))if(g.play)assert.equal(new URL(g.play).hostname,'play.google.com');});
test('Public reviews escape content and accurately distinguish empty from unavailable',()=>{const html=publicReviewsHtml({reviews:[{id:'id',rating:1,title:'<script>bad</script>',body:'<img onerror=bad>',author:'Verified player',submitted_at:'2026-12-03T00:00:00Z'}]});assert.match(html,/1 out of 5/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>bad/);assert.match(reviewSummary({count:0,average:null}),/No website reviews/);assert.throws(()=>reviewSummary(null));});
test('Public calls contain no player bearer and invalid games never reach the network',async()=>{const calls=[],t=createReviewTransport({connection,fetcher:async(u,o)=>{calls.push({u,o});return response({game:'meadow',count:0,reviews:[]});}});await t.publicReviews('meadow');assert.equal(calls[0].o.headers.Authorization,undefined);assert.equal(JSON.parse(calls[0].o.body).p_game,'meadow');await assert.rejects(t.publicReviews('unpublished'));assert.equal(calls.length,1);});
test('Meadow uses its username adapter, verifies the returned bearer, and never persists or forwards refresh tokens',async()=>{const calls=[],t=createReviewTransport({connection,fetcher:async(u,o)=>{calls.push({u,o});if(u.includes('meadow-market-accounts'))return response({access_token:'meadow-token',refresh_token:'private-refresh',user_id:'player'});if(u.endsWith('/auth/v1/user'))return response({id:'player',email:'private-alias'});return response({game:'meadow',schema_version:1});}});await t.signIn('meadow','farmer','password');assert.match(calls[0].u,/meadow-market-accounts/);assert.deepEqual(JSON.parse(calls[0].o.body),{action:'login',username:'farmer',password:'password'});await t.own('meadow','preferences',{request_id:'id',choice:'later',destination:'website'});assert.equal(calls[2].o.headers.Authorization,'Bearer meadow-token');assert(!JSON.stringify(calls[2]).includes('private-refresh'));assert.equal(t.user().id,'player');});
test('Littles uses existing email sign-in and preserves game/operation/request payload',async()=>{const calls=[],t=createReviewTransport({connection,fetcher:async(u,o)=>{calls.push({u,o});return response(u.includes('/token?')?{access_token:'token',expires_in:3600}:u.endsWith('/user')?{id:'parent'}:{ok:true,game:'littles'});}});await t.signIn('littles','parent@example.invalid','password');await t.own('littles','submit',{request_id:'stable',rating:1,grown_up_confirmed:true});assert.match(calls[0].u,/grant_type=password/);assert.equal(JSON.parse(calls[2].o.body).p_data.rating,1);assert.equal(JSON.parse(calls[2].o.body).p_game,'littles');});
test('Account change rejects delayed private responses and logout only targets this page session',async()=>{let resolve;const calls=[],t=createReviewTransport({connection,fetcher:async(u,o)=>{calls.push({u,o});if(u.includes('/token?'))return response({access_token:'token'});if(u.endsWith('/user'))return response({id:'parent'});if(u.includes('/logout?'))return response({});return new Promise(r=>resolve=r);}});await t.signIn('littles','parent@example.invalid','password');const pending=t.own('littles','status');await t.signOut();resolve(response({private:'old-account'}));await assert.rejects(pending,/Account changed/);assert.match(calls.at(-1).u,/logout\?scope=local/);assert.equal(t.user(),null);});
test('Session expiry fails closed without submitting a stale review',async()=>{let now=0;const t=createReviewTransport({connection,now:()=>now,fetcher:async u=>response(u.includes('/token?')?{access_token:'token',expires_in:1}:{id:'parent'})});await t.signIn('littles','parent@example.invalid','password');now=2000;await assert.rejects(t.own('littles','submit',{}),/sign in again/);});
test('Public page includes privacy/grown-up acknowledgement, keyboard rating controls and no registration or token handoff',()=>{const html=fs.readFileSync(new URL('../game-reviews.html',import.meta.url),'utf8'),js=fs.readFileSync(new URL('../js/gameReviewsPage.mjs',import.meta.url),'utf8');assert.match(html,/grown-up-notice/);assert.match(js,/I am a grown-up/);assert.match(js,/type="radio"/);assert.match(js,/expected_revision/);assert.doesNotMatch(js,/localStorage|sessionStorage|access_token=.*encode|signUp/);assert.match(html,/never copied between platforms/);});

test('Star-only games have public aggregate reads but no credential collection, private ratings or invented listings',async()=>{
 const seen=[];
 const t=createReviewTransport({connection,fetcher:async(u,o)=>{assert.equal(o.headers.Authorization,undefined);seen.push(u);return response({count:0,reviews:[]});}});
 for(const game of ['orchard','drift','hollow']){
  assert.equal(reviewGames[game].starsOnly,true);
  await t.publicReviews(game);
  await assert.rejects(t.signIn(game,'unused','unused'));
  await assert.rejects(t.own(game,'submit',{}));
 }
 assert.equal(seen.length,3);
 assert.equal(reviewGames.hollow.play,undefined);
 assert.match(reviewGames.orchard.play,/com\.sponsorsorter\.orchardtwist$/);
 assert.match(reviewGames.drift.play,/com\.sponsorsorter\.driftandbloom$/);
});

test('Google Play is the first review action only for listed titles, and website feedback is independent',()=>{
 const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const games=JSON.parse(read('content/games-catalogue.json')).entries;
 const html=read('game-reviews.html'),page=read('js/gameReviewsPage.mjs'),card=read('js/gameReviewsCatalogue.mjs');
 assert.ok(html.includes('class="button primary" id="play-review"'));
 assert.ok(html.indexOf('id="play-review"')<html.indexOf('id="website-review"'));
 assert.ok(page.includes('store.hidden=!g.play')&&page.includes("store.removeAttribute('href')"));
 assert.ok(card.includes('play.href=game.play')&&card.includes("play.className='button primary'"));
 assert.ok(card.indexOf('actions.append(play)')<card.indexOf('actions.append(link)'));
 const listed=Object.values(reviewGames).filter(g=>g.play);
 assert.equal(listed.length,5);
 for(const g of listed){
  assert.equal(new URL(g.play).origin,'https://play.google.com');
  assert.ok(games.find(e=>e.id===g.catalogue).actions.some(a=>a.url===g.play));
 }
 assert.equal(reviewGames.hollow.play,undefined);
});
