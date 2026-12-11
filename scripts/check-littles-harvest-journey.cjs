'use strict';
require('../tools/littles-local/qa-network.cjs');
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path'),root=path.resolve(__dirname,'../meadow-market-littles'),ctx={};
for(const f of ['harvest-slice-core.js','harvest-journey-core.js'])vm.runInNewContext(fs.readFileSync(root+'/'+f,'utf8'),ctx);
const {Game,plan}=ctx.meadowHarvestJourneyCore;
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const durations=[],helpers=new Set();let rounds=0;
for(const [w,h]of [[320,330],[390,620],[1024,560],[1366,800]])for(const level of [1,5,9])for(let seed=1;seed<=5;seed++){
  const g=new Game(w,h,{level,random:random(seed)});let baskets=0;
  for(let i=0;i<36000&&!g.done;i++){
    g.step(1/60);assert(g.fruit.length<=(w<420?4:5));assert(g.pieces.length<=60);assert(g.drops.length<=140);
    for(const f of [...g.fruit])if(f.y<h*.62&&f.y>f.r){if(f.helper)helpers.add(f.helper);g.accessibleCut(f.id);}
    for(const f of [...g.fruit,...g.pieces])assert([f.x,f.y,f.vx,f.vy,f.r].every(Number.isFinite));
    if(g.phase==='basket'){const prior=g.hits;assert.equal(g.stageHits,g.stageGoal);assert.equal(g.accessibleCut(0).length,0);assert(g.nextStage());assert.equal(g.hits,prior);baskets++;}
  }
  assert(g.done,'A complete harvest is reachable');assert.equal(g.hits,g.goal);assert.equal(baskets,g.plan.goals.length-1);assert.equal(g.stageHits,g.stageGoal);
  assert(g.elapsed>=90&&g.elapsed<=240,'A quick seeded harvest should last 90–240 seconds: '+g.elapsed);durations.push({w,h,level,seconds:+g.elapsed.toFixed(1)});
  const total=g.hits,serial=g.serial;for(let i=0;i<600;i++)g.step(1/60);assert.equal(g.hits,total);assert.equal(g.serial,serial);assert(!g.nextStage());rounds++;
}
assert.equal(helpers.size,3,'All three farm helpers appear through normal play');
const free=new Game(390,620,{random:random(2)});for(let i=0;i<10000;i++)free.step(.05);assert(free.missed>0&&!free.done&&free.hits===0,'Missed fruit and helpers remain free');
free.paused=true;let frozen=JSON.stringify(free);for(let i=0;i<100;i++)free.step(.05);assert.equal(JSON.stringify(free),frozen);assert.equal(free.slice({x:0,y:100},{x:390,y:100}).length,0);
free.paused=false;free.resize(1024,560);assert(free.fruit.every(f=>f.r>=34));
const edge=new Game(390,620,{random:random(5)});edge.stageHits=edge.stageGoal-1;edge.hits=edge.stageGoal-1;for(let i=0;i<3;i++)edge.toss(i,3);edge.fruit.forEach(f=>f.y=200);assert.equal(edge.slice({x:0,y:200},{x:390,y:200}).length,1);assert.equal(edge.phase,'basket');assert.equal(edge.stageHits,edge.stageGoal,'A long swipe cannot overfill a basket');
assert.equal(edge.slice({x:1,y:1},{x:1,y:1}).length,0);assert(!edge.done,'Intermediate baskets do not complete or charge a round');
for(const helper of ['rush','breeze','grow']){const g=new Game(390,620);g.toss(0,1,helper);const f=g.fruit[0];f.y=200;g.accessibleCut(f.id);assert.equal(g.hits,0);assert.equal(g.stageHits,0);assert.equal(g.effect,helper);assert.equal(g.effectIn,9);g.paused=true;frozen=JSON.stringify(g);g.step(.05);assert.equal(JSON.stringify(g),frozen);g.paused=false;for(let i=0;i<181;i++)g.step(.05);assert.equal(g.effect,null);assert.equal(g.effectIn,0);}
assert(plan(9).goals.length>plan(1).goals.length);assert(plan(9).speed>plan(1).speed);assert(plan(3).goals[0]>plan(1).goals[0]);assert.equal(plan(Infinity).level,9);
const sw=JSON.parse(fs.readFileSync(root+'/sw.js','utf8').match(/FILES=(\[[\s\S]*?\]);/)[1]);for(const f of ['harvest-journey-core.js?v=1','harvest-journey.js?v=2','harvest-journey.css?v=2'])assert(sw.includes('./'+f),'Offline runtime: '+f);
console.log(JSON.stringify({rounds,seconds:{min:Math.min(...durations.map(r=>r.seconds)),max:Math.max(...durations.map(r=>r.seconds))},durations,checks:['stages','3 helpers','progressive levels','bounded objects','free misses','pause','resize','no overshoot','no duplicate reward','offline']},null,2));
