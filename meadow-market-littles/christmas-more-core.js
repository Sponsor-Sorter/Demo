(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowChristmasMoreCore=api;})(globalThis,()=>{
 'use strict';
 const ids={cookies:'christmas_cookies',train:'christmas_train',bells:'christmas_bells'},shapes=['star','heart','circle','tree','flower'];
 const regularIds={cookies:'farm_cookies',train:'farm_train',bells:'farm_bells'};
 const level=n=>Math.max(1,Math.min(9,Number.isInteger(n)?n:1));
 function rng(seed){let n=(Number(seed)>>>0)||712367;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296;};}
 function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 const valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=1&&y>=0&&y<=1;
 function create(kind,n=1,seed=1,options={}){
  if(!ids[kind])throw Error('Unknown Christmas activity');n=level(n);const r=rng(seed),hard=n>=7,mid=n>=4,everyday=options?.everyday===true,s={kind,id:(everyday?regularIds:ids)[kind],everyday,level:n,seed:Number(seed)>>>0,index:0,misses:0,hint:false,completed:false};
  if(kind==='cookies')Object.assign(s,{phase:'stir',goal:hard?4:mid?3:2,choices:shuffle((everyday?shapes.filter(shape=>shape!=='tree'):shapes).slice(0,mid?5:3),r),sectors:[],angle:0,lastAngle:null,rows:hard?[.18,.39,.61,.82]:[.2,.5,.8],roll:[],cut:[],icing:[],decorateIndex:0,stroke:null});
  if(kind==='train'){Object.assign(s,{phase:'track',goal:hard?4:3,colours:shuffle(['red','green','blue'],r),routeIndex:0});makeTrack(s);}
  if(kind==='bells'){const count=hard?5:mid?4:3,lengths=hard?[3,4,4,5,6]:mid?[2,3,3,4]:[2,2,3,3];Object.assign(s,{phase:'listen',goal:lengths.length,bellCount:count,patterns:lengths.map(len=>Array.from({length:len},()=>Math.floor(r()*count))),cursor:0});}
  if(kind==='cookies'){s.orders=Array.from({length:s.goal},(_,i)=>s.choices[i%s.choices.length]);s.icing=Array.from({length:s.goal},()=>[]);s.toppings=Array.from({length:s.goal},()=>[]);}
  return s;
 }
 function wrong(s){if(s.completed)return false;s.misses++;s.hint=false;return false;}
 function reset(s){s.misses=0;s.hint=false;}
 function hint(s){if(s.completed||s.misses<2||!['cut','track','load','input'].includes(s.phase))return false;s.hint=true;return true;}
 function startStroke(s){s.lastAngle=null;s.stroke=null;}
 function mix(s,x,y){
  if(s.phase!=='stir'||!valid(x,y))return false;const dx=x-.5,dy=y-.5,rad=Math.hypot(dx,dy);
  if(rad<.16||rad>.48){s.lastAngle=null;return false;}const a=Math.atan2(dy,dx),sector=Math.floor((a+Math.PI)*12/(2*Math.PI))%12;
  if(!s.sectors.includes(sector))s.sectors.push(sector);
  if(s.lastAngle!==null){let d=a-s.lastAngle;if(d>Math.PI)d-=2*Math.PI;if(d< -Math.PI)d+=2*Math.PI;if(Math.abs(d)<.65)s.angle+=Math.abs(d);}
  s.lastAngle=a;return true;
 }
 function mixed(s){if(s.phase!=='stir'||s.sectors.length<10||s.angle<(s.level>=7?12:9))return false;s.phase='roll';startStroke(s);return true;}
 function roll(s,x,y){if(s.phase!=='roll'||!valid(x,y))return false;const row=s.rows.findIndex(v=>Math.abs(v-y)<.12);if(row<0)return false;const bin=Math.min(7,Math.floor(x*8)),key=row*8+bin;if(!s.roll.includes(key))s.roll.push(key);return true;}
 function rolled(s){if(s.phase!=='roll'||!s.rows.every((_,i)=>s.roll.filter(v=>Math.floor(v/8)===i).length>=6))return false;s.phase='cut';reset(s);return true;}
 function cut(s,shape){if(s.phase!=='cut'||!s.choices.includes(shape))return false;if(shape!==s.orders[s.index])return wrong(s);s.cut.push(shape);reset(s);s.phase='stamping';return true;}
 function nextCut(s){if(s.phase!=='stamping')return false;s.index++;s.phase=s.index===s.goal?'bake':'cut';return true;}
 function bake(s){if(s.phase!=='bake')return false;s.phase='baking';return true;}
 function baked(s){if(s.phase!=='baking')return false;s.phase='decorate';return true;}
 function ice(s,points,colour){if(s.phase!=='decorate'||!Array.isArray(points)||!points.length||!/^#[a-f0-9]{6}$/i.test(colour))return false;const p=points.filter(p=>Array.isArray(p)&&valid(p[0],p[1])).slice(0,256).map(p=>[p[0],p[1]]);if(!p.length||s.icing[s.decorateIndex].length>=240)return false;s.icing[s.decorateIndex].push({points:p,colour});return true;}
 function fillIcing(s,colour){if(s.phase!=='decorate'||!/^#[a-f0-9]{6}$/i.test(colour))return false;const list=s.icing[s.decorateIndex],drawing=list.filter(stroke=>!stroke.fill);list.splice(0,list.length,{fill:true,colour},...drawing);return true;}
 const toppingKinds=['sprinkles','stars','hearts','pearls','snowflakes'];
 function addTopping(s,kind,x,y,colour){if(s.phase!=='decorate'||!toppingKinds.includes(kind)||!valid(x,y)||!/^#[a-f0-9]{6}$/i.test(colour))return false;const list=s.toppings[s.decorateIndex];if(list.length>=160)return false;const random=rng(s.seed+s.decorateIndex*817+list.length*31);list.push({kind,x,y,colour,angle:random()*360});return true;}
 function decorated(s){if(s.phase!=='decorate'||!s.icing[s.decorateIndex].length&&!s.toppings[s.decorateIndex].length)return false;s.decorateIndex++;if(s.decorateIndex===s.goal){s.completed=true;s.phase='won';}return true;}
 // Edges are clockwise N,E,S,W. Paths always start at the left farm gate.
 function makeTrack(s){
  const hard=s.level>=7,mid=s.level>=4,r=rng(s.seed+113*s.index),flip=r()>.5;
  s.rows=hard?2:1;s.cols=hard?3:mid?4:3;
  const path=hard?[[0,0],[0,1],[1,1],[1,0],[2,0]]:Array.from({length:s.cols},(_,x)=>[x,0]);
  s.route=path.map(([x,y])=>[x,hard&&flip?1-y:y]);s.entryRow=s.route[0][1];s.exitRow=s.route.at(-1)[1];
  const edge=(a,b)=>b[0]>a[0]?1:b[0]<a[0]?3:b[1]>a[1]?2:0;
  s.tiles=s.route.map((p,i)=>{const prev=i?s.route[i-1]:[-1,p[1]],next=i<s.route.length-1?s.route[i+1]:[s.cols,p[1]],ports=[edge(p,prev),edge(p,next)],straight=(ports[0]+2)%4===ports[1];let solution=0;const base=straight?[1,3]:[0,1];while(!base.map(v=>(v+solution)%4).every(v=>ports.includes(v)))solution++;return{x:p[0],y:p[1],type:straight?'straight':'curve',rotation:Math.floor(r()*4),solution};});
  if(connected(s))s.tiles[0].rotation=(s.tiles[0].rotation+1)%4;s.phase='track';reset(s);
 }
 function ports(t){return(t.type==='straight'?[1,3]:[0,1]).map(v=>(v+t.rotation)%4);}
 function correctTile(t){const p=ports(t),base=(t.type==='straight'?[1,3]:[0,1]).map(v=>(v+t.solution)%4);return p.every(v=>base.includes(v));}
 function connected(s){return s.kind==='train'&&s.tiles.every(correctTile);}
 function rotate(s,i){if(s.phase!=='track'||!Number.isInteger(i)||!s.tiles[i])return false;s.tiles[i].rotation=(s.tiles[i].rotation+1)%4;s.hint=false;return true;}
 function trainGo(s){if(s.phase!=='track')return false;if(!connected(s))return wrong(s);s.phase='load';reset(s);return true;}
 function load(s,colour){if(s.phase!=='load'||!['red','green','blue'].includes(colour))return false;if(colour!==s.colours[s.index%3])return wrong(s);s.phase='journey';reset(s);return true;}
 function delivered(s){if(s.phase!=='journey')return false;s.index++;if(s.index===s.goal){s.completed=true;s.phase='won';}else makeTrack(s);return true;}
 function heard(s){if(s.phase!=='listen')return false;s.phase='input';return true;}
 function listen(s){if(s.kind!=='bells'||s.completed)return false;s.phase='listen';s.cursor=0;reset(s);return true;}
 function bell(s,n){if(s.phase!=='input'||!Number.isInteger(n)||n<0||n>=s.bellCount)return false;if(n!==s.patterns[s.index][s.cursor])return wrong(s);s.cursor++;reset(s);if(s.cursor===s.patterns[s.index].length)s.phase='tune';return true;}
 function nextTune(s){if(s.phase!=='tune')return false;s.index++;s.cursor=0;if(s.index===s.goal){s.completed=true;s.phase='won';}else s.phase='listen';return true;}
 return{ids,regularIds,shapes,level,rng,shuffle,create,hint,startStroke,mix,mixed,roll,rolled,cut,nextCut,bake,baked,ice,fillIcing,toppingKinds,addTopping,decorated,ports,correctTile,connected,rotate,trainGo,load,delivered,heard,listen,bell,nextTune};
});
