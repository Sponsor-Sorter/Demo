'use strict';
const assert=require('node:assert/strict'),C=require('../meadow-market-littles/hub-core.js');let assertions=0;const check=(v,m)=>{assert(v,m);assertions++;};
for(const room of ['lounge','farm'])for(const spot of C.roomSpots(room,true)){
 const end={x:spot.x,y:Math.max(spot.y+38,C.H*.85)},actor={x:C.W*.51,y:C.H*.9,facing:0,route:C.path({x:C.W*.51,y:C.H*.9},end,room)};
 for(const p of actor.route)check(C.walkable(p,room),'Navigation points stay on open floor');
 for(let i=0;i<2000&&actor.route.length;i++){C.step(actor,1/60,room);check(C.walkable(actor,room),'Animated foot stays on walkable floor');}
 check(Math.hypot(actor.x-end.x,actor.y-end.y)<2,'Every activity and door is reachable');
}
const blocked={x:C.W*.72,y:C.H*.74};check(!C.walkable(blocked,'lounge'),'Low puzzle table blocks feet');check(C.walkable(C.nearest(blocked,'lounge'),'lounge'),'Taps on furniture choose an accessible floor position');check(!C.roomSpots('lounge',false).some(x=>x.id==='christmas'),'Christmas station hidden out of season');
for(const [dx,dy,row] of [[0,1,0],[-1,1,1],[-1,0,2],[-1,-1,3],[0,-1,4],[1,-1,5],[1,0,6],[1,1,7]])check(C.direction(dx,dy)===row,'Canonical eight-view row matches travel');
const peer={v:1,seq:10,avatar:'jade',room:'lounge',x:1500,y:1080,facing:6,moving:true};check(C.peerMessage(peer,9)?.avatar==='jade','New bounded peer packet accepted');for(const delta of [{seq:9},{avatar:'stranger'},{room:'other'},{x:NaN},{x:1e6},{y:0},{facing:8},{moving:'yes'},{v:2}])check(C.peerMessage({...peer,...delta},9)===null,'Malformed or stale peer packet rejected');
const cam=C.camera(0,390,844);check(cam.x===0&&cam.scale>0,'Portrait camera clamps to left edge');check(C.camera(C.W,844,390).x+C.camera(C.W,844,390).visible<=C.W+1,'Landscape camera clamps to right edge');
const catalogue=[{id:'feed',category:'care'},{id:'sheep',category:'adventures'},{id:'spokenorder',category:'puzzles'},{id:'market_pretend',category:'creative'},{id:'market',category:'market'},{id:'letter_tracing',category:'art'},{id:'name_tracing',category:'art'},{id:'balloon_letters',category:'art'},{id:'shape_shadows',category:'puzzles'},{id:'xmas',category:'christmas'}];
check(C.gameList(catalogue,'animals').length===2,'Animal station uses actual care category and animal picture games');check(C.gameList(catalogue,'market').length===3,'Market also includes spoken orders and pretend market');check(C.gameList(catalogue,'learning').length===4,'Desk includes letters, names, balloons and shape learning');check(C.gameList(catalogue,'christmas').length===1,'Tree uses canonical seasonal category');check(C.gameList(catalogue,'missing').length===0,'Unknown station cannot disclose unrelated activities');
console.log('Littles hub119 navigation, station reachability, directions, season and peer validation PASS ('+assertions+' assertions).');
