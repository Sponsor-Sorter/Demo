'use strict';
require('../tools/littles-local/qa-network.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'../meadow-market-littles'),C=require(root+'/hub-core.js');let checks=0;function check(v,label){assert(v,label);checks++;}
const meta=JSON.parse(fs.readFileSync(root+'/assets/generated/hub127/walker-frames.json')),old=JSON.parse(fs.readFileSync(root+'/assets/generated/hub122/walker-frames.json'));
assert.deepEqual(meta.avatars.jade,old.avatars.jade);checks++;
check(crypto.createHash('sha256').update(fs.readFileSync(root+'/assets/generated/hub119/jade-walk.webp')).digest('hex')==='ef41cca132af73ebfade09941787c3537b2ba314cbd6802fbaa53f4bc88a8500','Approved Jade artwork remains exact');
for(const who of ['rhys','jay']){const s=meta.avatars[who];check(s.wholeBody&&s.frameCount===9,'Complete character frames and separate idle');for(let d=0;d<8;d++){for(let f=0;f<9;f++)check(C.walkFrame(meta,who,d,f),'Valid complete sprite');check(!C.walkFrame(meta,who,d,9),'Reject past atlas');}for(const d of [0,4])check(s.frames[d].every(f=>!f.flip),'Front/back do not mirror a half stride');}
for(let d=0;d<8;d++)check(!C.walkFrame(meta,'jade',d,8),'Jade keeps original eight poses');
check(C.wholeWalkIndex(0,true)===0&&C.wholeWalkIndex(.5,true)===4,'Opposite contact halfway through cycle');check(C.wholeWalkIndex(.23,false)===8,'Stop uses actual standing picture');check(C.wholeWalkIndex(.99,true)===7&&C.wholeWalkIndex(1,true)===0,'Cycle loops at same phase');check(C.wholeWalkIndex(NaN,true)===null,'Invalid phase rejected');
const row=[];for(let i=0;i<8;i++)row.push(C.wholeWalkIndex((i+.1)/8,true));assert.deepEqual(row,[0,1,2,3,4,5,6,7]);checks++;
for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){const m=C.wholeMotion(dx,dy,1000);check(m.speed>0&&m.speed<=240&&m.strideSpan>0,'Projected walk remains bounded');check(Math.abs(m.speed/m.strideSpan-C.wholeMotion(1,0,1000).speed/C.wholeMotion(1,0,1000).strideSpan)<1e-10,'Diagonal/vertical moves preserve leg cadence');}
const jade={x:1000,y:1000,route:[{x:1100,y:1000}],stride:0};const jdist=C.advance(jade,1/60,'farm');check(Math.abs(jdist-430/60)<1e-8&&Math.abs(jade.stride-jdist/260)<1e-8,'Jade legacy pace unchanged');
const boy={x:1000,y:1000,route:[{x:1240,y:1000}],stride:0},m=C.wholeMotion(1,0,1000);let distance=0;for(let i=0;i<60;i++)distance+=C.advance(boy,1/60,'farm',m);check(Math.abs(distance-240)<1e-7,'New complete-body walk reaches correct destination');const phase=boy.stride;for(let i=0;i<60;i++)C.advance(boy,1/60,'farm',m);check(boy.stride===phase&&!boy.moving,'Standing never keeps stepping');
const hub=fs.readFileSync(root+'/hub.js','utf8');check(hub.includes("wholeBody()&&who!=='jade'")&&hub.includes("rig=upgraded()&&!whole"),'New boys bypass layered rig');check(hub.includes('C.peerPose(peer,peerSeen,performance.now()'),'Retain fixed monotonic peer freshness clock');
console.log('Littles127 complete-character/legacy-Jade/motion checks PASS: '+checks);
async function anchorRace(){
 const vm=require('node:vm'),pending=[];let whole=false;
 const ctx={C,walkBase:'assets/generated/hub122/',wholeBody:()=>whole,walkerPath:id=>whole?meta.avatars[id].file:old.avatars[id].file,fetch:()=>new Promise(resolve=>pending.push(resolve))};
 vm.createContext(ctx);const begin=hub.indexOf('function loadAnchors(){'),end=hub.indexOf('\n function facts()',begin),fn=hub.slice(begin,end).trim();assert(begin>=0&&end>begin&&fn.endsWith('}'));
 vm.runInNewContext('let anchorMode=null,anchorLoad=null,anchors=null;'+fn+';readAnchors=()=>anchors;',ctx);
 const first=ctx.loadAnchors();whole=true;const next=ctx.loadAnchors();pending[1]({ok:true,json:async()=>meta});await next;assert.equal(ctx.readAnchors(),meta);
 pending[0]({ok:true,json:async()=>old});await first;assert.equal(ctx.readAnchors(),meta,'Late old-quality response must not overwrite whole-body atlas');
 console.log('Littles127 async atlas re-entry/late-response checks PASS');
}
anchorRace().catch(e=>{console.error(e);process.exitCode=1;});
