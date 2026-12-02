/* Main-game adult rules. Fixed-step input replay is shared with the reward verifier. */
(() => {
 'use strict';
 const kinds=['harvest_slice','ant_smash','hidden_items'],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function random(seed){let n=seed>>>0;return()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
 function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function settings(kind,level){level=clamp(Math.floor(level)||1,1,30);return {kind,level,duration:kind==='hidden_items'?Math.max(100,190-level*3):kind==='harvest_slice'?Math.max(65,100-level):Math.max(50,80-level*.7),missLimit:Math.max(5,10-Math.floor(level/5))};}
 class Round{
  constructor(kind,{level=1,seed=1,aspect=1,scene=0}={}){
   if(!kinds.includes(kind))throw Error('Unknown adult game');this.kind=kind;this.config=settings(kind,level);this.seed=seed>>>0;this.random=random(this.seed);this.aspect=clamp(Number(aspect)||1,.35,3.8);this.width=600;this.height=600/this.aspect;this.tick=0;this.penalty=0;this.points=0;this.combo=0;this.bestCombo=0;this.gesture=-1;this.lastHit=-999;this.lastWrong=-999;this.done=false;this.won=false;this.escaped=0;this.events=[];this.found=[];this.hints=0;this.scene=scene;this.flash=0;
   const lv=this.config.level;
   if(kind==='harvest_slice'){this.game=new globalThis.meadowAdultJourneyCore.Game(this.width,this.height,{level:1,random:this.random});this.game.plan={level:lv,goals:[10+lv,13+lv,16+lv],speed:1.4+lv*.035};this.game.goal=this.game.plan.goals.reduce((a,b)=>a+b,0);}
   if(kind==='ant_smash'){this.game=new globalThis.meadowAdultBugCore.Game(this.width,this.height,{level:Math.min(12,lv),random:this.random});Object.assign(this.game.config,{goal:18+Math.min(30,lv*2),maxAnts:Math.min(8,5+Math.floor(lv/5)),speed:150+Math.min(160,lv*10),armourEvery:lv<5?4:3,armourHp:Math.min(5,2+Math.floor(lv/7)),bodyHp:4+Math.min(5,Math.floor(lv/4))});}
   if(kind==='hidden_items'){this.scene=((scene%3)+3)%3;this.targets=shuffle(globalThis.meadowHiddenScenes[this.scene].targets,this.random);}
  }
  get elapsed(){return this.tick/60;}
  get remaining(){return Math.max(0,this.config.duration-this.elapsed-this.penalty);}
  get frenzy(){return this.kind==='harvest_slice'&&Math.floor(this.elapsed/18)%2===1&&this.elapsed%18<6;}
  get completed(){return this.kind==='hidden_items'?this.found.length:this.game.hits;}
  get goal(){return this.kind==='hidden_items'?20:this.kind==='ant_smash'?this.game.config.goal:this.game.goal;}
  emit(type,data={}){this.events.push({type,...data});}
  drain(){return this.events.splice(0);}
  wrong(){if(this.tick-this.lastWrong<15)return;this.lastWrong=this.tick;this.penalty+=this.kind==='hidden_items'?3:1.2;this.combo=0;this.emit('miss');}
  action(a){
   if(this.done)return false;if(a.type==='resize'){if(!Number.isFinite(a.aspect)||a.aspect<.35||a.aspect>3.8)return false;this.aspect=a.aspect;this.height=600/a.aspect;this.game?.resize(this.width,this.height);return true;}const p=a.p,valid=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.y>=0&&v.x<=this.width&&v.y<=this.height;
   if(this.kind==='hidden_items'){
    if(a.type==='hint'){if(this.hints>=2)return false;this.hints++;this.penalty+=10;this.emit('hint',{id:this.targets.find(t=>!this.found.includes(t.id))?.id});return true;}
    if(a.type!=='find'||!p||![p.x,p.y].every(Number.isFinite)||p.x<0||p.x>1||p.y<0||p.y>1)return false;
    const t=this.targets.find(t=>!this.found.includes(t.id)&&p.x>=t.box[0]&&p.y>=t.box[1]&&p.x<=t.box[0]+t.box[2]&&p.y<=t.box[1]+t.box[3]);
    if(!t){this.wrong();return false;}this.found.push(t.id);this.points+=250;this.emit('found',{id:t.id});if(this.found.length===20)this.finish(true);return true;
   }
   if(this.kind==='harvest_slice'){
    if(a.type!=='swipe'||!valid(a.a)||!valid(a.b)||!Number.isSafeInteger(a.gesture)||a.gesture<0)return false;
    const hits=this.game.slice(a.a,a.b);if(this.gesture!==a.gesture){this.gesture=a.gesture;this.combo=0;}
    for(const f of hits){if(f.helper){this.emit('power',{power:f.helper});continue;}this.combo++;this.bestCombo=Math.max(this.combo,this.bestCombo);this.points+=100+Math.min(8,this.combo-1)*30+(this.frenzy?100:0);this.emit('cut',{x:f.x,y:f.y,combo:this.combo});}if(this.game.done)this.finish(true);return hits.length>0;
   }
   if(a.type==='tap'&&valid(p)){const yes=this.game.tap(p);if(!yes)this.wrong();return yes;}
   if(a.type==='swipe'&&valid(a.a)&&valid(a.b))return this.game.stroke(a.a,a.b);
   return false;
  }
  step(){
   if(this.done)return;this.tick++;const dt=1/60;this.flash=Math.max(0,this.flash-dt);
   if(this.kind==='harvest_slice'){
    if(this.game.phase==='basket'){this.stageAt??=this.tick;if(this.tick-this.stageAt>=60){this.game.nextStage();this.stageAt=null;this.emit('basket',{stage:this.game.stage});}}
    if(this.frenzy&&this.game.phase==='playing')this.game.waveIn-=dt*.65;
    this.game.step(dt);if(this.game.missed>=this.config.missLimit)this.finish(false);
   }else if(this.kind==='ant_smash'){
    const ids=new Set(this.game.ants.map(a=>a.id));this.game.step(dt);for(const a of this.game.ants)ids.delete(a.id);this.escaped+=ids.size;
    this.game.spawnIn=Math.min(this.game.spawnIn,.35-Math.min(.15,this.config.level*.006));
    for(const e of this.game.drain()){if(e.type==='squish'){this.combo=this.tick-this.lastHit<=120?this.combo+1:1;this.lastHit=this.tick;this.bestCombo=Math.max(this.bestCombo,this.combo);this.points+=100+Math.min(10,this.combo)*20;}if(e.type==='won'){this.points+=1500;this.finish(true);}this.emit(e.type,e);}
    if(this.escaped>=this.config.missLimit)this.finish(false);
   }
   if(this.remaining<=0)this.finish(false);
  }
  finish(won){if(this.done)return;this.done=true;this.won=won;if(won)this.points+=Math.floor(this.remaining*10)+this.config.level*100;this.emit('result',{won,points:this.points});}
  result(){return {game:this.kind,level:this.config.level,done:this.done,won:this.won,points:this.points,timeBonus:this.won?Math.floor(this.remaining*10):0,completed:this.completed,ticks:this.tick,hints:this.hints,missed:this.kind==='harvest_slice'?this.game.missed:this.escaped,bestCombo:this.bestCombo};}
 }
 function replay(ticket,actions,ticks){
  if(!Array.isArray(actions)||actions.length>12000||!Number.isSafeInteger(ticks)||ticks<0||ticks>12000)throw Error('Invalid game recording');
  const r=new Round(ticket.game,{level:ticket.level,seed:ticket.seed,aspect:ticket.aspect,scene:ticket.scene});let i=0,previous=-1,count=0;
  for(const a of actions){if(!a||!Number.isSafeInteger(a.tick)||a.tick<0||a.tick>ticks||a.tick<previous)throw Error('Invalid input timing');count=a.tick===previous?count+1:1;if(count>4)throw Error('Input rate exceeded');previous=a.tick;}
  while(r.tick<=ticks&&!r.done){while(i<actions.length&&actions[i].tick===r.tick)r.action(actions[i++]);if(r.tick===ticks)break;r.step();}
  if(i!==actions.length)throw Error('Inputs after game end');return r.result();
 }
 globalThis.meadowAdultArcadeCore={Round,replay,settings,kinds,random};
})();
