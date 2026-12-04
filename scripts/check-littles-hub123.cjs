'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../meadow-market-littles/hub-core.js'),R=require('../meadow-market-littles/hub-rig.js');
let routeCount=0;
for(const room of ['lounge','farm'])for(const spot of C.roomSpots(room,true))for(const start of [{x:120,y:1080},{x:1800,y:900},{x:1800,y:1135},{x:3450,y:1080}]){
 const end=C.approach(spot,room),actor={...start,facing:0,stride:0,route:C.route(start,end,room)};a(C.walkable(end,room));
 if(C.clearSegment(start,end,room))a(actor.route.length<=1,'A clear approach cannot start with a reversing grid detour');
 for(let i=0;i<2400&&actor.route.length;i++){C.advance(actor,1/60,room);a(C.walkable(actor,room),'Every moving foot stays on the floor');}
 a(Math.hypot(actor.x-end.x,actor.y-end.y)<2,room+'/'+spot.id+' must actually reach its approach point');routeCount++;
}
const atlas=require('../meadow-market-littles/assets/generated/hub122/walker-frames.json');
for(const direction of Array.from({length:8},(_,i)=>i)){
 const frames=new Set();for(let i=0;i<8;i++){const p=R.pose(direction,i/8,true),f=C.walkFrame(atlas,'jade',p.direction,p.index);a(f&&!f.flip,'Reuse the approved full directional stride, without a mirrored repeated half-cycle');frames.add(f.sx);a(f.footY>34);}
 a.equal(frames.size,8,'Eight distinct source poses, not four repeated contacts');a.equal(R.pose(direction,.37,false).index,2);
 for(const who of ['rhys','jay'])for(let i=0;i<8;i++){const f=R.upperFrame(C.walkFrame(atlas,who,direction,i),atlas.avatars[who].width,direction,i);a(f&&f.sx>=0&&f.sx+f.sw<=atlas.avatars[who].width);if(direction===0||direction===4){a.equal(f.flip,false,'The face and hat must not mirror on the second step');a.equal(f.sx,Math.round(i*atlas.avatars[who].width/8));}}
}
const cloth=new Uint8ClampedArray([75,110,55,255,130,80,45,255,113,120,129,255,0,0,0,0]),old=cloth.slice();a.equal(R.tanMaterial(cloth),3);for(let i=0;i<12;i+=4){a(cloth[i]>cloth[i+1]&&cloth[i+1]>cloth[i+2],'All leg materials including cool reflected trouser hems stay warm brown/tan');a.equal(cloth[i+3],old[i+3],'Skinning preserves the original silhouette alpha');}a.deepEqual([...cloth.slice(12)],[...old.slice(12)]);a.throws(()=>R.tanMaterial(new Uint8ClampedArray(3)));
for(const bad of [-1,8,NaN])a.equal(R.pose(bad,0),null);a.equal(R.pose(0,NaN),null);
const actor={x:1800,y:1080,facing:0,stride:0,route:[{x:1900,y:1080}]};C.advance(actor,0,'farm');a.equal(actor.stride,0);C.advance(actor,.05,'farm');a(actor.stride>0);actor.route=[];const phase=actor.stride;C.advance(actor,.05,'farm');a.equal(actor.stride,phase,'Standing does not keep cycling legs');
const context={window:{meadowAudio:{play(){},chime(){}}}};vm.runInNewContext(fs.readFileSync(__dirname+'/../meadow-market-littles/hub-life.js','utf8'),context);const L=context.window.meadowHubLife;a.equal(L.props.length,6);a.equal(new Set(L.props.map(p=>p.id)).size,6);
for(const p of L.props){a.equal(C.propRooms[p.id],p.room);a(C.walkable(C.approach(p,p.room),p.room));a(L.trigger(p.id,1000));a.equal(L.progress(p.id,1000),0);a.equal(L.progress(p.id,100000),1);const m={v:1,id:p.id,room:p.room,seq:10,direction:1};a(C.propMessage(m,9));for(const bad of [{seq:9},{seq:1e12},{room:'elsewhere'},{id:'javascript:bad'},{direction:0},{v:2}])a.equal(C.propMessage({...m,...bad},9),null);}
a.equal(L.trigger('unknown',1000),false);a.equal(C.propMessage(null),null);
// A farmer's body must not cover the object being played with. Check both the
// visible lateral clearance and actual collision-free routes to every stance.
for(const p of L.props){const end=C.approach(p,p.room);a(Math.abs(end.x-p.x)>=240,p.id+' stays beside the farmer');a.equal(end.x,p.approachX);for(const start of [{x:120,y:1080},{x:1800,y:900},{x:3450,y:1080}]){const person={...start,facing:0,stride:0,route:C.route(start,end,p.room)};for(let i=0;i<2400&&person.route.length;i++){C.advance(person,1/60,p.room);a(C.walkable(person,p.room));}a(Math.hypot(person.x-end.x,person.y-end.y)<2,p.id+' reachable beside its artwork');}}
console.log('Hub123 PASS: '+routeCount+' station routes, eight full directional strides, stable front/back identities, tan leg materials with retained alpha/detail, distance-based stride and six bounded local-link interactions.');
