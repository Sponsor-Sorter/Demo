const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),root=require('path').resolve(__dirname,'../meadow-and-market/adult-arcade')+'/';for(const n of ['slice-core.js','journey-core.js','ant-core.js','hidden-scenes.js','arcade-core.js'])vm.runInThisContext(fs.readFileSync(root+n,'utf8'),{filename:n});
const {Round,replay}=globalThis.meadowAdultArcadeCore;let cases=0;
function play(kind,level,seed,aspect){const r=new Round(kind,{level,seed,aspect,scene:seed%3}),ticket={game:kind,level,seed,aspect,scene:seed%3},actions=[];let gesture=0;
 function act(a){a={...a,tick:r.tick};actions.push(a);r.action(a);}
 while(!r.done&&r.tick<12000){
  if(kind==='harvest_slice'&&r.tick%3===0){for(const f of r.game.fruit.slice(0,2)){if(f.y>r.height-f.r||f.y<f.r)continue;act({type:'swipe',gesture:gesture++,a:{x:Math.max(0,f.x-f.r),y:f.y},b:{x:Math.min(r.width,f.x+f.r),y:f.y}});}}
  if(kind==='ant_smash'&&r.tick%7===0){for(const a of r.game.ants.slice(0,2))if(a.x>0&&a.x<r.width)act({type:'tap',p:{x:a.x,y:a.y}});if(r.game.phase==='boss'){const p=r.game.parts()[0];if(p)act({type:'tap',p:{x:p.x,y:p.y}});else if(r.game.boss.stage==='shield'){const b=r.game.boss;act({type:'swipe',a:{x:b.x-b.r*.7,y:b.y},b:{x:b.x+b.r*.7,y:b.y}});}else act({type:'tap',p:{x:r.game.boss.x,y:r.game.boss.y}});}}
  if(kind==='hidden_items'&&r.tick%60===0){const t=r.targets.find(t=>!r.found.includes(t.id));if(t)act({type:'find',p:{x:t.box[0]+t.box[2]/2,y:t.box[1]+t.box[3]/2}});}
  if(r.tick===240)act({type:'resize',aspect:aspect>1?.7:2.3});
  if(!r.done)r.step();
 }
 assert(r.done&&r.won,kind+' must be winnable '+level+' '+aspect+' '+JSON.stringify(r.result()));assert.deepEqual(replay(ticket,actions,r.tick),r.result(),'Server replay equals live result');assert.throws(()=>replay(ticket,[{tick:2},{tick:1}],4));cases++;return {kind,level,seed,aspect,seconds:r.elapsed,points:r.points,inputs:actions.length};}
const results=[];for(const kind of ['harvest_slice','ant_smash','hidden_items'])for(const level of [1,9,30])for(const aspect of [.6,1.7,3])results.push(play(kind,level,level*113+Math.round(aspect*10),aspect));
for(const kind of ['harvest_slice','ant_smash','hidden_items']){const r=new Round(kind);while(!r.done&&r.tick<12000)r.step();assert(r.done&&!r.won,'Idle player loses');cases++;}
for(const scene of globalThis.meadowHiddenScenes){assert.equal(scene.targets.length,20);assert.equal(new Set(scene.targets.map(t=>t.id)).size,20);for(const t of scene.targets){assert(t.box.length===4&&t.box.every(Number.isFinite)&&t.box[0]>=0&&t.box[1]>=0&&t.box[0]+t.box[2]<=1.001&&t.box[1]+t.box[3]<=1.001);}cases++;}
console.log('Adult arcade273:',cases,'deterministic win, loss, rotation and geometry cases passed.');
