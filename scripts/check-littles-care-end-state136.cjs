'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const web=process.env.LITTLES_WEB_ROOT||path.resolve(__dirname,'../meadow-market-littles'),raw=fs.readFileSync(path.join(web,'animal-care.js'),'utf8');
assert(!raw.includes('__careStateQA'),'No QA hooks in shipping source');
const marker='window.meadowAnimalCare={open,menu,plan,progress,complete,inRect}';assert.equal(raw.split(marker).length,2,'Instrument the existing private controller only in this VM');
const source=raw.replace(marker,'window.meadowAnimalCare={__careStateQA:{set(r,d){run=r;dialog=d},leave(){pause(true)},pause(){pause(false)}},open,menu,plan,progress,complete,inRect}');
let cases=0;
function fixture(quality,state){let closed=0,stopped=0,awards=0;const nodes=new Map(),created=[];const node=()=>({hidden:false,remove(){this.removed=true}}),document={addEventListener(){},querySelector(key){if(!nodes.has(key))nodes.set(key,node());return nodes.get(key)},createElement(){const n=node();created.push(n);return n}},dialog={close(){closed++},append(n){this.last=n}};
 const window={addEventListener(){},meadowWeeklyFair:{getQualityBuild:()=>quality},meadowAudio:{stopVoice(){stopped++}},meadowLittlesAccess:{complete(){awards++}}};
 vm.runInNewContext(source,{window,document,clearInterval(){},setInterval(){},setTimeout(){},performance:{now:()=>1234},console});const qa=window.meadowAnimalCare.__careStateQA;qa.set(state,dialog);return{qa,state,dialog,nodes,created,counts:()=>({closed,stopped,awards})};}
for(const [quality,state,expected]of [[136,{started:false,done:false},1],[135,{started:false,done:false},1],[136,{started:true,done:true,awarded:true},1],[136,{started:true,done:true,awarded:false},1],[135,{started:true,done:true,awarded:true},0],[136,null,0]]){const f=fixture(quality,state);f.qa.leave();assert.equal(f.counts().closed,expected);assert.equal(f.counts().awards,0,'Leaving cannot award another round');assert.equal(f.counts().stopped,expected);cases++;}
{const f=fixture(136,{started:true,done:true});f.qa.pause();assert.equal(f.counts().closed,0);assert.equal(f.created.length,0,'Pause cannot resurrect a completed round');cases++;}
{const f=fixture(136,{started:true,done:false,paused:false});f.qa.leave();assert(f.state.paused);assert.equal(f.counts().closed,0,'Active rounds keep their leave confirmation');assert(f.dialog.last.innerHTML.includes('Leave this care round?'));f.nodes.get('#care-resume').onclick();assert(!f.state.paused);assert.equal(f.counts().awards,0);cases++;}
{const f=fixture(136,{started:true,done:false,paused:false});f.qa.leave();f.nodes.get('#care-leave').onclick();assert.equal(f.counts().closed,1);assert.equal(f.counts().awards,0);cases++;}
console.log(cases+' care end-state transition cases passed; no reward or save created.');
