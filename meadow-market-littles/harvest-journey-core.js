/* A longer harvest with free retries, varied throws and farm helper pickups. */
(() => {
  'use strict';
  const {Game:SliceGame,segmentHits,types}=globalThis.meadowHarvestSliceCore;
  const helpers=['rush','breeze','grow'];
  function plan(level=1){
    level=Math.max(1,Math.min(9,Math.floor(Number(level)||1)));
    const band=Math.floor((level-1)/3),extra=(level-1)%3*2;
    return {level,goals:(band===2?[40,46,52,58]:band===1?[42,48,54]:[40,46,52]).map(n=>n+extra),speed:1+(level-1)*.035};
  }
  class Game extends SliceGame {
    constructor(width,height,{level=1,random=Math.random}={}){
      const journey=plan(level);super(width,height,{goal:journey.goals.reduce((a,b)=>a+b,0),random});
      this.plan=journey;this.stage=0;this.stageHits=0;this.phase='playing';this.effect=null;this.effectIn=0;this.helperSerial=0;this.nextHelperAt=8;this.powerups=0;this.bestCombo=0;this.swipeHits=0;
    }
    get stageGoal(){return this.plan.goals[this.stage];}
    get radius(){return super.radius*(this.effect==='grow'?1.28:1);}
    toss(slot=0,count=1,helper=null){
      super.toss(slot,count);const f=this.fruit[this.fruit.length-1];
      // A fan spans the available playfield, including a small phone in portrait.
      f.x=count===1?this.width*(.22+this.random()*.56):this.radius+(this.width-2*this.radius)*(slot+.5)/count;
      const target=this.wave%4===3?this.width-f.x:f.x+(this.random()-.5)*this.width*.24;
      f.vx=(Math.max(f.r,Math.min(this.width-f.r,target))-f.x)/Math.max(.6,-f.vy/(this.height*.48));
      if(helper){f.helper=helper;f.r=Math.max(34,super.radius*.85);}
    }
    step(seconds){
      if(this.paused)return;
      const dt=Math.max(0,Math.min(.05,Number(seconds)||0));
      if(this.phase==='playing'){
        this.elapsed+=dt;
        if(this.effectIn>0){this.effectIn=Math.max(0,this.effectIn-dt);if(!this.effectIn)this.effect=null;}
        this.waveIn-=dt;
        const cap=this.width<420?4:5;
        if(this.waveIn<=0&&this.fruit.length<cap){
          const helper=this.stageHits>=this.nextHelperAt&&!this.fruit.some(f=>f.helper)?helpers[this.helperSerial++%helpers.length]:null;
          if(helper){this.toss(0,1,helper);this.nextHelperAt=this.stageHits+13;}
          else {
            const pattern=(this.wave+this.stage)%5;
            const count=Math.min(cap-this.fruit.length,pattern===4?3:pattern===2||this.stage>0&&pattern===1?2:1);
            for(let i=0;i<count;i++)this.toss(i,count);
          }
          this.wave++;this.waveIn=(this.stage===0?1.65:1.48)/this.plan.speed*(this.effect==='rush'?.58:1);
        }
      }
      const world=dt*this.plan.speed*(this.effect==='breeze'?.65:1),g=this.height*.48;
      for(const f of this.fruit){f.x+=f.vx*world;f.y+=f.vy*world;f.vy+=g*world;f.angle+=f.spin*world;}
      this.fruit=this.fruit.filter(f=>{if(f.vy>0&&f.y>this.height+f.r*1.4){if(!f.helper&&this.phase==='playing')this.missed++;return false;}return true;});
      for(const p of this.pieces){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=g*dt;p.angle+=p.spin*dt;p.life-=dt;}
      this.pieces=this.pieces.filter(p=>p.life>0&&p.y<this.height+p.r*3).slice(-60);
      for(const p of this.drops){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=g*.45*dt;p.life-=dt;}
      this.drops=this.drops.filter(p=>p.life>0).slice(-140);
    }
    slice(a,b){
      if(this.phase!=='playing'||this.done||this.paused||![a?.x,a?.y,b?.x,b?.y].every(Number.isFinite))return [];
      const hit=[];
      for(const f of [...this.fruit]){
        if(this.phase!=='playing')break;
        if(f.y<0||f.y>this.height+f.r*.1||!segmentHits(a,b,f,f.r*1.08))continue;
        if(f.helper){
          this.fruit=this.fruit.filter(p=>p.id!==f.id);this.effect=f.helper;this.effectIn=9;this.powerups++;hit.push(f);
          for(let i=0;i<12;i++){const a=i*Math.PI/6;this.drops.push({x:f.x,y:f.y,vx:Math.cos(a)*140,vy:Math.sin(a)*140-45,r:4,life:.7,color:'#ffe67b'});}
          // Grow existing fruit too; returning to normal does not abruptly shrink a target.
          if(f.helper==='grow')for(const p of this.fruit)if(!p.helper)p.r=Math.max(p.r,this.radius);
        }else{
          super.cut(f,a,b);this.stageHits++;hit.push(f);
          if(this.stageHits>=this.stageGoal){
            this.phase=this.stage===this.plan.goals.length-1?'complete':'basket';
            this.done=this.phase==='complete';this.fruit=[];this.effect=null;this.effectIn=0;
          }
        }
      }
      this.bestCombo=Math.max(this.bestCombo,hit.filter(f=>!f.helper).length);
      return hit;
    }
    nextStage(){
      if(this.phase!=='basket'||this.paused)return false;
      this.stage++;this.stageHits=0;this.phase='playing';this.waveIn=.65;this.nextHelperAt=8;
      this.fruit=[];this.pieces=[];this.drops=[];return true;
    }
    resize(width,height){
      super.resize(width,height);
      for(const f of this.fruit)if(f.helper)f.r=Math.max(34,super.radius*.85);
    }
  }
  globalThis.meadowHarvestJourneyCore={Game,plan,helpers,types};
})();
