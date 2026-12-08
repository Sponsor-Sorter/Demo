'use strict';
// Exercise the shipping renderer with a packet received after its RAF timestamp.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const C=require('../meadow-market-littles/hub-core.js');
const source=fs.readFileSync(require('node:path').join(__dirname,'../meadow-market-littles/hub.js'),'utf8');
const begin=source.indexOf('function draw(time,dt){'),end=source.indexOf('\n function tick(time)',begin);
assert(begin>=0&&end>begin);const renderer=vm.runInNewContext('('+source.slice(begin,end)+')');
function frame({raf=1000,received=1001,now=1005,connected=true,peerRoom='farm',moving=true,whole=false,peerAvatar='jade'}={}){
 const paints=[],peer={avatar:peerAvatar,room:peerRoom,x:1000,y:1050,drawX:980,drawY:1050,facing:6,moving,stride:0};
 const context={ctx:{clearRect(){},drawImage(){}},width:844,height:390,cam:{scale:1,x:0},backdrop:{},
  window:{meadowHubPlay:{},meadowTogetherLAN:{connected}},upgraded:()=>false,sceneFrames:()=>false,handsOn:()=>false,wholeBody:()=>whole,reduced:()=>true,
  aim:null,avatar:'jay',actor:{x:500,y:1050,facing:0,moving:false,stride:0},peer,peerSeen:received,
  performance:{now:()=>now},room:'farm',C,drawFarmer:(...args)=>paints.push(args)};
 // The real draw function closes over these names; compile against each frame.
 context.draw=undefined;vm.runInNewContext('('+source.slice(begin,end)+')('+raf+',.016)',context);
 return paints;
}
assert.equal(frame().length,2,'A fresh packet must not hide the friend for one frame');
for(let n=0;n<120;n++){
 const raf=1000+n*1000/60,received=raf+(n%3),now=raf+4;
 const paints=frame({raf,received,now});assert.equal(paints.length,2,'Continuous visibility at frame '+n);
 assert.equal(paints[1][0],'jade');assert.equal(paints[1][6],true,'Friend label/alpha path preserved');
}
assert.equal(frame({received:0,now:5000,raf:4996}).length,2,'Existing five-second grace boundary');
assert.equal(frame({received:0,now:5001,raf:4997}).length,1,'Stale peers still disappear');
assert.equal(frame({connected:false}).length,1,'Disconnected peers remain hidden');
assert.equal(frame({peerRoom:'lounge'}).length,1,'Peers in another room remain hidden');
assert.equal(frame({received:1200,now:1005}).length,1,'Invalid genuinely future timestamps are not accepted');
assert.equal(frame({received:1000,now:1600,raf:1596,moving:true})[1][4],false,'Old movement is stopped');
for(const peerAvatar of ['rhys','jay'])for(let n=0;n<120;n++){const raf=1000+n*1000/60,received=raf+(n%3),now=raf+4;const paints=frame({raf,received,now,peerAvatar,whole:true});assert.equal(paints.length,2,'Whole-body friends stay visible');assert.equal(paints[1][0],peerAvatar);assert(paints[1][7]>0,'Whole-body friend stride follows actual displacement');}
console.log('Hub126 actual-render timing: 127 cases passed; 120 packet/frame interleavings never flicker.');
