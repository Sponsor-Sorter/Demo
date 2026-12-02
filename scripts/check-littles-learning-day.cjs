'use strict';
require('../tools/littles-local/qa-network.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),C=require('../meadow-market-littles/learning-day-core.js');
const game=path.resolve(__dirname,'../meadow-market-littles');
let rounds=0;const signatures=new Map();
for(const kind of ['shapes','first'])for(const level of C.milestones)for(let seed=1;seed<=12;seed++){
  const r=new C.Round(kind,{seed,level}),initialTotal=r.total;assert.equal(r.done,false);assert.equal(r.steps,0);assert(r.total>=28);
  if(kind==='first'){assert.equal(r.wordQueue.length,new Set(r.wordQueue).size);assert.deepEqual(r.beds.flatMap(b=>b.words).sort(),r.wordQueue.slice().sort(),'Every planted picture belongs to a watered bed');}
  const group=kind+':'+level;if(!signatures.has(group))signatures.set(group,new Set());signatures.get(group).add(r.wordQueue.join(',')+':'+r.toyOrder.join(','));
  let safety=0,hints=0,previousSteps=0;
  while(!r.done){assert(++safety<180,'A journey stays finite');const phase=r.phase;
    if(phase==='test'){
      const before=r.routeAt;r.moveToy([C.route.at(-1)]);assert.equal(r.routeAt,before,'Cannot jump directly to the shelf');
      for(const point of C.route)r.moveToy([point]);
    }else if(phase==='water'){
      for(let bed=0;bed<3;bed++){if(r.beds[bed].water.every(Boolean))continue;const steps=r.steps;r.water(bed,[{x:.5,y:.5}]);assert.equal(r.steps,steps,'One dab cannot water an entire bed');r.water(bed,C.waterCells);}
    }else{
      const key=kind==='shapes'?r.wanted:phase==='listen'?r.wantedLetter:r.word,bad=r.choices.find(x=>x!==key&&(kind==='shapes'||phase==='listen'||phase==='harvest'||x[0].toUpperCase()!==r.wantedLetter));
      const before=r.steps;assert.equal(r.place('__cancelled__').ignored,true);assert.equal(r.misses,0,'An invalid or cancelled gesture is free');
      if(safety===1||phase==='windows'&&r.at===0||phase==='plant'&&r.at===0||phase==='pack'&&r.at===0||phase==='harvest'&&r.at===0){
        assert(bad);r.place(bad);assert.equal(r.hint(),null,'No answer after one miss');r.place(bad);assert.equal(r.misses,2);const h=r.hint();assert(h&&h.key===key);assert.equal(r.steps,before,'A hint never solves or awards a step');hints++;
      }
      if(kind==='shapes'){let turns=0;while(!C.sameTurn(key,r.turns[key],r.rotation)){assert(++turns<=3);r.rotate(key);}}
      assert.equal(r.place(key).ok,true);assert.equal(r.misses,0);assert.equal(r.hintShown,false);
    }
    assert(r.steps>=previousSteps&&r.steps<=initialTotal);previousSteps=r.steps;
  }
  assert.equal(r.steps,initialTotal,'Every matching, watering and toy-testing task is required');assert(hints>=1);const end=r.steps;assert.equal(r.place('anything').ignored,true);assert.equal(r.steps,end,'A completed journey cannot finish twice');
  if(kind==='shapes'){assert.equal(r.windows.length,r.profile.shapeTasks);assert.equal(r.built.length,3);assert.equal(r.shelved.length,3);assert(r.toyPlans.every(p=>p.placed.length===r.profile.parts));}
  else {assert.equal(r.planted.length,r.profile.wordTasks);assert.equal(r.harvested.length,r.profile.wordTasks);assert.equal(r.packed.length,r.profile.wordTasks);assert(r.beds.every(b=>b.water.every(Boolean)));}
  rounds++;
}
for(const [group,variants]of signatures)assert(variants.size>=10,'Seeds vary pictures and toy order within '+group);
assert(C.profile(36).choices>C.profile(1).choices);assert(C.profile(36).shapeTasks>C.profile(1).shapeTasks);assert(C.profile(36).wordTasks>C.profile(1).wordTasks);assert(C.profile(36).turns&&C.profile(36).mixed);
assert.equal(C.sameTurn('triangle',0,90),false);assert.equal(C.sameTurn('rect',0,180),true);assert.equal(C.sameTurn('circle',0,270),true);
const source=fs.readFileSync(game+'/solo-play.js','utf8');assert(source.includes("['shape_shadows','first_sounds'].includes(id)"));assert(source.includes('getQualityBuild?.()||0)>=115'));assert(source.includes('hooks.state?.()?.minigames?.records?.[id]?.level||1'),'Existing saved challenge is supplied to the new controller');
const runtime=fs.readFileSync(game+'/learning-day.js','utf8');assert(!runtime.includes('speechSynthesis'));assert(runtime.includes('aria-current="false"'),'Picture choices remain named ordinary buttons in Android WebView');assert(!runtime.includes('aria-pressed'),'Picture and hint controls do not become unnamed Android toggle controls');assert(runtime.includes("n.setAttribute('aria-expanded',String(m.hintShown))"));assert(runtime.includes('if(!active(s)||s.mode!==\'playing\'||s.finished)return;'));assert(runtime.includes('s.complete(Math.max(s.level+1,C.challenge(s.level,1)))'));assert(runtime.includes('cancelAnimationFrame(s.frame)'));assert(runtime.includes("['pointercancel','lostpointercapture']"));
console.log('Learning Day: '+rounds+' complete seeded journeys, all six difficulties, varied pictures/toys, spatial watering, ordered toy paths, local two-miss hints and preserved callback/save boundaries passed.');
