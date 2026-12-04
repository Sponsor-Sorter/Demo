const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(process.env.MEADOW_ARCADE_SOURCE||path.join(__dirname,'../meadow-and-market/adult-arcade.js'),'utf8');
const sandbox={globalThis:null,window:{},document:{},devicePixelRatio:1,performance:{now:()=>1000},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};sandbox.globalThis=sandbox;
vm.runInNewContext(source.replace('globalThis.meadowAdultArcade={','globalThis.arcadeTest={draw,resize,pause,setState:v=>s=v};globalThis.meadowAdultArcade={'),sandbox);
const {draw,resize,pause,setState}=sandbox.arcadeTest;let paints=0,clears=0;
const context=new Proxy({},{get:(_,key)=>key==='drawImage'?()=>paints++:key==='clearRect'?()=>clears++:()=>{}});
const target={id:'apple',box:[.1,.2,.1,.1]},image={naturalWidth:2048,naturalHeight:1536};
sandbox.meadowHiddenScenes=[{id:'orchard'},{id:'bakery'}];
const v={c:context,round:{kind:'hidden_items',found:[],targets:[target]},view:{w:390,h:700,dpr:1},scene:0,camera:{x:0,y:0,zoom:1},images:{'orchard.webp':image,'bakery.webp':image},canvas:{},field:{getBoundingClientRect:()=>({width:390,height:700})}};
setState(v);for(let i=0;i<600;i++)draw(v,i*1000/60);
assert.equal(paints,1,'A static HD scene must paint once, not on every simulation tick');
assert.equal(clears,1,'A skipped frame must retain its existing canvas');
function repaint(change,t=11000){const before=paints;change();draw(v,t);assert.equal(paints,before+1);}
repaint(()=>v.camera.x=-20);repaint(()=>v.camera.zoom=1.5);repaint(()=>v.round.found.push('apple'));repaint(()=>v.scene=1);
repaint(()=>v.hint={id:'apple',until:14000},12000);
const animated=paints;for(let i=1;i<=60;i++)draw(v,12000+i*1000/60);
assert(paints-animated>=29&&paints-animated<=31,'Hint animation remains smooth at30fps');
repaint(()=>{},15000);const expired=paints;draw(v,16000);assert.equal(paints,expired,'Expired hint stops repainting');
repaint(()=>resize(v),17000);
v.round={kind:'ant_smash',width:600,height:400,game:{}};let ants=0;sandbox.meadowAdultBugPaint={draw:()=>ants++};
draw(v,18000);draw(v,18016);assert.equal(ants,2,'Action games continue drawing every frame');
// Rotate while paused: the displayed canvas changes immediately, but the
// verified world must receive its matching resize action before play resumes.
const elements=new Map(),q=key=>{if(!elements.has(key))elements.set(key,{});return elements.get(key);};
const resumed={owner:'fixture',phase:'playing',pointers:new Map(),q,canvas:{},field:{getBoundingClientRect:()=>({width:844,height:270})},round:{kind:'harvest_slice',aspect:.5,tick:3,action(event){this.aspect=event.aspect;},drain:()=>[]},actions:[]};
sandbox.meadowAdultArcade.attach({state:()=>({friendCode:'fixture'})});setState(resumed);pause();resize(resumed);
assert.equal(resumed.round.aspect,.5,'Paused rotation cannot submit gameplay inputs');q('[data-resume]').onclick();
assert.equal(resumed.phase,'playing');assert(Math.abs(resumed.round.aspect-844/270)<.00001,'Resume must reconcile the world with the current screen');
assert.equal(resumed.actions.length,1);assert.equal(resumed.actions[0].type,'resize');assert.equal(resumed.actions[0].tick,3,'Resize remains in the same authoritative replay');
console.log('Arcade276: static redraw, retained canvas, pan, zoom, collection, scene,30fps hint, expiry, resize, action rendering and paused-rotation replay passed.');
