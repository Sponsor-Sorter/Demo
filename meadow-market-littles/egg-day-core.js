/* One complete egg-to-chick journey. Free misses, physical gestures and local hints. */
(() => {
  'use strict';
  const stages=[1,4,9,16],phases=['catch','sort','warm','hatch','care','walk'];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function profile(value=1){const n=Number(value),level=Number.isFinite(n)?clamp(Math.floor(n)||1,1,999):1,tier=stages.findLastIndex(s=>s<=level);return {level,tier,eggs:tier?6:3,maxEggs:tier>=2?2:1,interval:[2.1,1.85,1.65,1.45][tier],fall:[.22,.24,.27,.29][tier],careTurns:[2,3,4,5][tier]};}
  const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  function segment(a,b,c,r){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?clamp(((c.x-a.x)*dx+(c.y-a.y)*dy)/d,0,1):0;return Math.hypot(a.x+t*dx-c.x,a.y+t*dy-c.y)<=r;}
  class Game {
    constructor({level=1,random=Math.random,width=800,height=420}={}){
      this.profile=profile(level);this.random=random;this.width=width;this.height=height;this.phase='catch';this.version=0;this.score=0;this.time=0;this.done=false;this.events=[];this.misses=0;this.hintReady=false;this.hintShown=false;this.hint=null;this.gesture=null;this.selected=null;this.busy=0;
      this.eggs=[];this.caught=[];this.serial=0;this.eggIn=.6;this.bag=[];this.lastSource=-1;this.basket=.5;this.movedBasket=false;this.sorted=0;this.nests=[0,1,2].map(id=>({id,eggs:0,warm:[0,0,0],hatch:0,hatched:false,home:false}));
      this.care=[];for(let turn=0;turn<this.profile.careTurns;turn++)for(const family of shuffle([0,1,2],random))this.care.push({family,need:['feed','water','straw'][turn%3]});this.careAt=0;this.walkOrder=shuffle([0,1,2],random);this.walkAt=0;this.waypoint=0;this.walkPoint=null;this.goal=this.profile.eggs*2+6+this.care.length+3;
    }
    get nestSize(){return Math.max(68,Math.min(this.width*.28,this.height*.5,190));}
    get basketSize(){return Math.max(90,Math.min(Math.min(this.width,this.height)*.45,180));}
    nest(i){return this.phase==='walk'?{x:[.14,.34,.54][i],y:.72}:{x:[.18,.5,.82][i],y:.42};}
    px(p){return {x:p.x*this.width,y:p.y*this.height};}
    near(p,q,r=this.nestSize*.57){return Math.hypot((p.x-q.x)*this.width,(p.y-q.y)*this.height)<=r;}
    familyAt(p){return this.nests.findIndex(n=>this.near(p,this.nest(n.id)));}
    route(){const id=this.walkOrder[this.walkAt],start=this.nest(id);return [start,{x:Math.min(.65,start.x+.18),y:.64},{x:.72,y:.48},{x:.88,y:.30}];}
    resetHelp(){this.misses=0;this.hintReady=false;this.hintShown=false;this.hint=null;}
    wrong(){this.misses++;this.hintShown=false;this.hint=null;this.events.push({type:'retry'});if(this.misses===2){this.hintReady=true;this.events.push({type:'hintReady'});}return false;}
    correct(){this.score++;this.resetHelp();this.events.push({type:'success'});}
    next(phase){this.phase=phase;this.version++;this.gesture=null;this.selected=null;this.resetHelp();this.events.push({type:'phase',phase});}
    requestHint(){if(!this.hintReady||this.done)return null;const family=this.phase==='sort'?this.caught[this.sorted]:this.phase==='care'?this.care[this.careAt]?.family:this.phase==='walk'?this.walkOrder[this.walkAt]:this.nests.findIndex(n=>this.phase==='warm'?n.warm.some(v=>v<1):!n.hatched);this.hint={family,source:this.phase==='sort'?'egg':this.phase==='care'?this.care[this.careAt].need:this.phase==='walk'?'family'+family:this.phase==='hatch'?'nest'+family:'straw',point:this.phase==='walk'?this.route()[Math.min(3,this.waypoint+1)]:this.nest(Math.max(0,family))};this.hintShown=true;this.events.push({type:'hint'});return this.hint;}
    resize(w,h){if(w>0&&h>0){this.cancel();this.width=w;this.height=h;}}
    tick(seconds){
      const dt=clamp(Number(seconds)||0,0,.05);if(this.done)return;this.time+=dt;this.busy=Math.max(0,this.busy-dt);
      if(this.phase==='catch'){
        this.eggIn-=dt;if(this.eggIn<=0&&this.eggs.length<this.profile.maxEggs){const needed=[0,1,2].filter(f=>this.caught.filter(v=>v===f).length+this.eggs.filter(e=>e.family===f).length<this.profile.eggs/3);if(needed.length){const choices=[0,1,2].filter(i=>i!==this.lastSource),source=choices[Math.floor(this.random()*choices.length)];this.lastSource=source;this.eggs.push({id:++this.serial,family:needed[Math.floor(this.random()*needed.length)],x:[.18,.5,.82][source],y:this.sourceY??.13,v:this.profile.fall});this.eggIn=this.profile.interval;}}
        for(const egg of this.eggs){egg.y+=egg.v*dt;egg.v+=.025*dt;if(this.movedBasket&&egg.y>=.78&&egg.y<=.95&&Math.abs(egg.x-this.basket)*this.width<this.basketSize*.45){egg.dead=true;this.caught.push(egg.family);this.correct();if(this.caught.length===this.profile.eggs){this.eggs=[];this.next('sort');break;}}else if(egg.y>1.08){egg.dead=true;this.events.push({type:'missedEgg'});}}
        this.eggs=this.eggs.filter(e=>!e.dead);
      }
      if(this.phase==='hatch'&&this.nests.every(n=>n.hatched)&&!this.busy)this.next('care');
      if(this.phase==='walk'&&this.walkAt===3&&!this.busy){this.done=true;this.next('done');this.score=this.goal;}
    }
    start(p,source=''){
      if(this.done||this.busy||this.gesture||![p.x,p.y].every(Number.isFinite))return false;
      if(this.phase==='catch'){this.gesture={start:p,last:p,distance:0,source,basket:this.basket,moved:this.movedBasket};this.basket=clamp(p.x,.08,.92);this.movedBasket=true;return true;}
      this.gesture={start:p,last:p,distance:0,source,version:this.version,progress:false};return true;
    }
    move(p){
      const g=this.gesture;if(!g||![p.x,p.y].every(Number.isFinite))return;const a=g.last,d=Math.hypot((p.x-a.x)*this.width,(p.y-a.y)*this.height);g.distance+=d;g.last=p;
      if(this.phase==='catch'){this.basket=clamp(p.x,.08,.92);return;}
      if(['warm','hatch'].includes(this.phase)&&d>.4){
        const source=g.source||this.selected||'';if(source!=='straw'&&!(this.phase==='hatch'&&source.startsWith('nest')))return;
        for(const n of this.nests){if(this.phase==='warm'){
          if(n.warm.every(v=>v>=1))continue;const center=this.nest(n.id),radius=this.nestSize*.30;
          for(let i=0;i<3;i++){const q=this.px({x:center.x+(i-1)*this.nestSize*.22/this.width,y:center.y});if(segment(this.px(a),this.px(p),q,radius)){n.warm[i]=Math.min(1,n.warm[i]+Math.min(d,this.nestSize*.3)/(this.nestSize*.65));g.progress=true;}}
          if(n.warm.every(v=>v>=1)){this.correct();if(this.nests.every(n=>n.warm.every(v=>v>=1))){this.next('hatch');break;}}
        }else if(!n.hatched&&this.near(p,this.nest(n.id),this.nestSize*.6)){
          n.hatch=Math.min(1,n.hatch+Math.min(d,this.nestSize*.3)/(this.nestSize*1.7));g.progress=true;
          if(n.hatch>=1){n.hatched=true;this.correct();this.busy=.8;this.events.push({type:'hatch',family:n.id});}
        }}
      }
      if(this.phase==='walk'&&g.source==='family'+this.walkOrder[this.walkAt]){
        const path=this.route();while(this.waypoint<3&&segment(this.px(a),this.px(p),this.px(path[this.waypoint+1]),Math.max(24,this.nestSize*.27)))this.waypoint++;
        this.walkPoint={x:clamp(p.x,.05,.95),y:clamp(p.y,.1,.88)};
      }
    }
    place(source,p){
      if(this.done||this.busy)return false;const family=this.familyAt(p);
      if(this.phase==='sort'&&source==='egg'){
        if(family!==this.caught[this.sorted])return this.wrong();this.nests[family].eggs++;this.sorted++;this.correct();this.busy=.35;if(this.sorted===this.profile.eggs)this.next('warm');return true;
      }
      if(this.phase==='care'&&['feed','water','straw'].includes(source)){
        const wanted=this.care[this.careAt];if(family!==wanted.family||source!==wanted.need)return this.wrong();this.correct();this.careAt++;this.busy=.8;this.events.push({type:'care',family,need:source});if(this.careAt===this.care.length)this.next('walk');return true;
      }
      return false;
    }
    end(p){
      const g=this.gesture;if(!g)return;this.move(p);if(this.gesture!==g)return;this.gesture=null;
      if(this.phase==='catch')return;
      if(g.distance<5){if(g.source)this.selected=this.selected===g.source?null:g.source;else if(this.selected)this.place(this.selected,p);return;}
      if(['sort','care'].includes(this.phase)){this.place(g.source||this.selected,p);this.selected=null;return;}
      if(['warm','hatch'].includes(this.phase)&&!g.progress&&g.distance>this.nestSize*.3)this.wrong();
      if(this.phase==='walk'&&g.source==='family'+this.walkOrder[this.walkAt]){if(this.waypoint===3&&this.near(p,this.route()[3],Math.max(32,this.nestSize*.55))){const family=this.walkOrder[this.walkAt];this.nests[family].home=true;this.walkAt++;this.correct();this.busy=.8;}else if(g.distance>this.nestSize*.7)this.wrong();this.waypoint=0;this.walkPoint=null;}
    }
    cancel(){const g=this.gesture;if(g&&this.phase==='catch'){this.basket=g.basket;this.movedBasket=g.moved;}this.gesture=null;this.walkPoint=null;this.waypoint=0;}
  }
  globalThis.meadowEggDayCore={Game,profile,stages,phases};
})();
