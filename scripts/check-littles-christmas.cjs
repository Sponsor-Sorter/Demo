'use strict';
const assert=require('node:assert/strict'),C=require('../meadow-market-littles/christmas-core.js');
let checks=0;const check=(ok,message)=>{assert(ok,message);checks++;};
for(const year of [2026,2027,2028,2036]){
 check(!C.active(new Date(year,10,30,23,59,59)),'November is closed');
 check(C.active(new Date(year,11,1,0,0,0)),'December opens locally every year');
 check(C.active(new Date(year,11,31,23,59,59)),'All of December remains available');
 check(!C.active(new Date(year+1,0,1,0,0,0)),'January closes new rounds');
}
check(!C.active('bad date'),'Bad dates do not unlock the event');
for(const kind of ['gifts','treats'])for(let level=1;level<=9;level++)for(let seed=1;seed<=12;seed++){
 const s=C.create(kind,level,seed);check(s.orders.length===s.goal,'Full round plan');check(new Set(s.choices).size===s.choices.length,'Distinct choices');
 check(s.choices.length===(level<4?3:5),'Choice count grows');check(s.goal===6+Math.floor((level-1)/2),'Round grows gently');
 const first=s.orders[0],wrong=s.choices.find(id=>id!==first);check(!C.hint(s),'No unsolicited hint');C.choose(s,wrong);check(s.misses===1&&!C.hint(s),'One miss does not offer hint');C.choose(s,wrong);check(s.misses===2&&C.hint(s)&&s.index===0,'Two misses offer an answer highlight without completing it');
 for(const target of s.orders){
  check(C.choose(s,target),'Correct picture accepted');check(s.misses===0&&!s.hint,'Correct step clears misses and hint');
  if(kind==='gifts'){
   check(!C.advance(s),'A matched toy still needs wrapping');
   check(!C.finishRibbon(s),'Untraced ribbon cannot complete');
   const path=C.ribbonSamples(s);for(const p of path.slice(0,Math.floor(path.length*.45)))C.ribbonPoint(s,...p);
   check(!C.finishRibbon(s),'Half a ribbon cannot complete');for(const p of path)C.ribbonPoint(s,...p);check(C.finishRibbon(s),'A traced ribbon completes');
  }
  check(!C.choose(s,target),'Busy animation cannot accept repeated choices');check(C.advance(s),'Actual action advances once');
 }
 check(s.completed&&s.index===s.goal&&s.phase==='won','A full round has a real ending');check(!C.advance(s)&&!C.choose(s,first),'Win cannot award another step');
}
for(const level of [1,5,9]){
 const s=C.create('tree',level,42);check(!C.star(s),'Star cannot skip decorating');
 for(let i=0;i<s.goal;i++)check(C.place(s,C.ornaments[i%C.ornaments.length],i),'Each branch accepts a chosen ornament');
 check(C.remove(s,s.goal-1)&&!C.star(s),'Undo restores the missing branch');check(C.place(s,'heart',s.goal-1),'An ornament can be changed');check(C.star(s)&&s.completed,'The final star ends the creative round');check(!C.star(s),'Star cannot finish twice');
}
check(JSON.stringify(C.create('gifts',9,50).orders)!==JSON.stringify(C.create('gifts',9,51).orders),'Fresh rounds vary');
const scribble=C.create('gifts',1,6);C.choose(scribble,scribble.orders[0]);for(let i=0;i<20000;i++)C.ribbonPoint(scribble,.48+(i%3)*.01,.5);check(scribble.ribbon.length<=512&&!C.finishRibbon(scribble),'Long repeated scribbles stay bounded and cannot skip the ribbon ends');
for(const v of [-10,0,1,10,NaN,Infinity,'9'])check(C.level(v)>=1&&C.level(v)<=9,'Challenge is bounded');
console.log('Christmas106: '+checks+' rules, date, input, progression and hint checks passed.');
