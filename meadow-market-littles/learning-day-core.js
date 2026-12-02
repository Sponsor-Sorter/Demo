/* Seeded rules for the shape workshop and listening garden. No clock or save access. */
(function (root) {
  'use strict';
  const milestones = [1, 4, 9, 16, 25, 36];
  const shapes = ['circle', 'square', 'triangle', 'rect', 'oval', 'diamond'];
  const words = ['apple', 'banana', 'carrot', 'corn', 'orange', 'pear', 'potato', 'pumpkin', 'strawberry', 'tomato', 'watermelon'];
  const letters = [...new Set(words.map(w => w[0].toUpperCase()))];
  const toys = [
    {id:'tractor', name:'Little tractor', parts:[
      {shape:'rect',x:32,y:65,w:132,h:62,color:'#da5947'},
      {shape:'square',x:48,y:18,w:65,h:65,color:'#79b7c3'},
      {shape:'circle',x:22,y:106,w:70,h:70,color:'#70513a'},
      {shape:'circle',x:128,y:121,w:49,h:49,color:'#70513a'}]},
    {id:'birdhouse', name:'Bird house', parts:[
      {shape:'square',x:48,y:60,w:104,h:104,color:'#e8bd72'},
      {shape:'triangle',x:30,y:2,w:140,h:94,color:'#df7059'},
      {shape:'circle',x:78,y:88,w:44,h:44,color:'#765031'},
      {shape:'rect',x:76,y:136,w:48,h:24,color:'#8b6641'}]},
    {id:'wagon', name:'Farm wagon', parts:[
      {shape:'rect',x:22,y:57,w:132,h:79,color:'#88ad67'},
      {shape:'circle',x:23,y:119,w:57,h:57,color:'#775138'},
      {shape:'circle',x:110,y:119,w:57,h:57,color:'#775138'},
      {shape:'rect',x:142,y:92,w:53,h:24,color:'#c49150'}]}
  ];
  const route = [{x:.14,y:.72},{x:.37,y:.64},{x:.64,y:.76},{x:.86,y:.66}];
  const waterCells = Array.from({length:8}, (_,i) => ({x:.14+(i%4)*.24,y:i<4?.34:.66}));
  const rng = seed => () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function shuffle(items, random) {const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function profile(value=1) {
    const level=Math.max(1,Math.min(999,Math.floor(Number(value)||1))),stage=milestones.findLastIndex(n=>n<=level);
    return {level,stage,choices:[2,3,4,4,5,6][stage],shapeTasks:[8,8,9,9,10,10][stage],wordTasks:[8,8,9,9,10,10][stage],parts:stage<2?3:4,turns:stage>=2,lower:stage>=3,mixed:stage===5};
  }
  function challenge(level,direction) {const p=profile(level);return direction<0?milestones[Math.max(0,p.stage-1)]:p.stage===5?p.level:milestones[p.stage+1];}
  function sameTurn(shape,a,b) {const period=shape==='circle'?1:shape==='square'?90:['rect','oval','diamond'].includes(shape)?180:360;return ((a-b)%period+period)%period===0;}
  class Round {
    constructor(kind,{seed=1,level=1}={}) {
      if(!['shapes','first'].includes(kind))throw Error('Unknown learning journey');
      this.kind=kind;this.profile=profile(level);this.random=rng(seed>>>0);this.seed=seed>>>0;
      this.phase=kind==='shapes'?'gather':'listen';this.phaseVersion=0;this.serial=0;this.misses=0;this.hintShown=false;this.done=false;this.steps=0;this.at=0;this.toyIndex=0;this.toyPart=0;this.routeAt=0;
      this.collected=[];this.windows=[];this.built=[];this.shelved=[];this.planted=[];this.harvested=[];this.packed=[];
      this.wordQueue=shuffle(words,this.random).slice(0,this.profile.wordTasks);
      this.wordOrders=Object.fromEntries(['listen','plant','harvest','pack'].map(k=>[k,shuffle(this.wordQueue,this.random)]));
      this.beds=Array.from({length:3},(_,i)=>{const group=this.wordQueue.filter((_,j)=>j%3===i);return {letter:[...new Set(group.map(w=>w[0].toUpperCase()))].join(' · '),words:group,water:Array(8).fill(false)};});
      this.toyOrder=shuffle(toys.map(t=>t.id),this.random);
      this.toyPlans=this.toyOrder.map(id=>{const t=toys.find(t=>t.id===id),order=shuffle(t.parts.map((_,i)=>i),this.random);return {id,order:order.slice(0,this.profile.parts),fixed:order.slice(this.profile.parts),placed:[]};});
      this.nextTask();
    }
    resetHelp(){this.misses=0;this.hintShown=false;}
    setPhase(phase){if(this.phase!==phase){this.phase=phase;this.phaseVersion++;}this.at=0;this.resetHelp();}
    get toyPlan(){return this.toyPlans[this.toyIndex];}
    get toy(){return toys.find(t=>t.id===this.toyPlan?.id);}
    get activePart(){return this.toy?.parts[this.toyPlan.order[this.toyPart]];}
    get phaseGoal(){return this.kind==='shapes'?(this.phase==='gather'||this.phase==='windows'?this.profile.shapeTasks:this.phase==='build'?this.profile.parts:4):this.phase==='water'?3:this.profile.wordTasks;}
    get total(){return this.kind==='shapes'?this.profile.shapeTasks*2+this.profile.parts*3+3:this.profile.wordTasks*4+3;}
    get word(){return this.wordOrders[this.phase]?.[this.at]||null;}
    get wantedLetter(){return this.word?.[0].toUpperCase()||null;}
    form(letter,index=0){return this.profile.lower&&(!this.profile.mixed||index%2)?letter.toLowerCase():letter;}
    nextTask(){
      this.resetHelp();this.serial++;
      if(this.done){this.choices=[];return;}
      if(this.kind==='shapes'){
        if(this.phase==='test'){this.choices=[];return;}
        this.wanted=this.phase==='build'?this.activePart.shape:shapes[this.at%Math.min(shapes.length,this.profile.choices+1)];
        this.rotation=this.phase==='build'?(this.activePart.turn||0):this.profile.turns&&this.phase!=='gather'?Math.floor(this.random()*4)*90:0;
        this.choices=shuffle([this.wanted,...shuffle(shapes.filter(s=>s!==this.wanted),this.random).slice(0,this.profile.choices-1)],this.random);
        this.turns=Object.fromEntries(this.choices.map(s=>[s,this.profile.turns&&this.phase!=='gather'?Math.floor(this.random()*4)*90:0]));
      }else{
        if(this.phase==='water'){this.choices=['water'];return;}
        if(this.phase==='listen')this.choices=shuffle([this.wantedLetter,...shuffle(letters.filter(l=>l!==this.wantedLetter),this.random).slice(0,this.profile.choices-1)],this.random);
        else this.choices=shuffle([this.word,...shuffle(words.filter(w=>this.phase==='harvest'?w!==this.word:w[0].toUpperCase()!==this.wantedLetter),this.random).slice(0,this.profile.choices-1)],this.random);
      }
    }
    miss(){this.misses++;this.hintShown=false;return {ok:false,incorrect:true,hintReady:this.misses>=2};}
    hint(){if(this.done||this.misses<2)return null;this.hintShown=true;return {key:this.kind==='shapes'?this.wanted:this.phase==='listen'?this.wantedLetter:this.word,turn:this.kind==='shapes'&&!sameTurn(this.wanted,this.turns[this.wanted],this.rotation)};}
    rotate(key){if(this.done||this.kind!=='shapes'||!this.choices.includes(key))return {ok:false,ignored:true};this.turns[key]=(this.turns[key]+90)%360;return {ok:true,rotated:true};}
    place(key){
      if(this.done||!this.choices.includes(key)||this.phase==='water'||this.phase==='test')return {ok:false,ignored:true};
      const correct=this.kind==='shapes'?key===this.wanted&&sameTurn(key,this.turns[key],this.rotation):this.phase==='listen'?key===this.wantedLetter:this.phase==='harvest'?key===this.word:key[0].toUpperCase()===this.wantedLetter;
      if(!correct)return this.miss();
      const previous={phase:this.phase,at:this.at,toyIndex:this.toyIndex,word:this.word,wanted:this.wanted,rotation:this.rotation};this.steps++;this.at++;
      if(this.kind==='shapes'){
        if(this.phase==='gather'){this.collected.push(key);if(this.at===this.profile.shapeTasks)this.setPhase('windows');}
        else if(this.phase==='windows'){this.windows.push(key);if(this.at===this.profile.shapeTasks)this.setPhase('build');}
        else if(this.phase==='build'){this.toyPlan.placed.push(this.toyPlan.order[this.toyPart]);this.toyPart++;if(this.toyPart===this.profile.parts){this.built.push(this.toy.id);this.setPhase('test');this.routeAt=0;}}
      }else{
        if(this.phase==='listen'){if(this.at===this.profile.wordTasks)this.setPhase('plant');}
        else if(this.phase==='plant'){this.planted.push(previous.word);if(this.at===this.profile.wordTasks)this.setPhase('water');}
        else if(this.phase==='harvest'){this.harvested.push(key);if(this.at===this.profile.wordTasks)this.setPhase('pack');}
        else if(this.phase==='pack'){this.packed.push(key);if(this.at===this.profile.wordTasks)this.finish();}
      }
      this.nextTask();return {ok:true,previous,phaseChanged:previous.phase!==this.phase,done:this.done};
    }
    water(bed,points){
      if(this.done||this.phase!=='water'||!Number.isInteger(bed)||bed<0||bed>=this.beds.length||!Array.isArray(points))return {ok:false,ignored:true};
      const b=this.beds[bed];if(b.water.every(Boolean))return {ok:false,ignored:true};
      for(const p of points)if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)waterCells.forEach((c,i)=>{if(Math.hypot((p.x-c.x)/.2,(p.y-c.y)/.45)<=1)b.water[i]=true;});
      if(!b.water.every(Boolean))return {ok:true,partial:true};
      this.steps++;this.at++;this.resetHelp();if(this.beds.every(b=>b.water.every(Boolean))){this.setPhase('harvest');this.nextTask();return {ok:true,bedDone:bed,phaseChanged:true};}
      return {ok:true,bedDone:bed};
    }
    moveToy(points){
      if(this.done||this.phase!=='test'||!Array.isArray(points))return {ok:false,ignored:true};
      for(const p of points){const target=route[this.routeAt];if(!target)break;if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.hypot(p.x-target.x,p.y-target.y)<.22)this.routeAt++;}
      if(this.routeAt<route.length)return {ok:true,partial:true};
      this.steps++;this.shelved.push(this.toy.id);this.toyIndex++;this.toyPart=0;this.resetHelp();if(this.toyIndex===3)this.finish();else this.setPhase('build');this.nextTask();return {ok:true,toyDone:true,done:this.done};
    }
    finish(){this.done=true;this.setPhase('done');}
  }
  const api={milestones,shapes,words,letters,toys,route,waterCells,profile,challenge,sameTurn,Round};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowLearningDayCore=api;
})(typeof window!=='undefined'?window:globalThis);
