(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowChristmasExtraCore=api;})(globalThis,()=>{
 'use strict';
 const ids={globe:'christmas_globe',lights:'christmas_lights',bowling:'christmas_bowling'},colours=['red','blue','green','gold'];
 const level=n=>Math.max(1,Math.min(9,Number.isInteger(n)?n:1)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 function rng(seed){let n=(Number(seed)>>>0)||513722;return()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return(n>>>0)/4294967296;};}
 function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function reset(s){s.misses=0;s.hint=false;}
 function wrong(s){if(!s.completed){s.misses++;s.hint=false;}return false;}
 function hint(s){if(s.completed||s.misses<2||s.kind==='globe'||s.phase==='rolling')return false;s.hint=true;return true;}
 function create(kind,n=1,seed=1){if(!ids[kind])throw Error('Unknown Christmas activity');n=level(n);const s={kind,id:ids[kind],level:n,seed:Number(seed)>>>0,phase:kind==='globe'?'toys':kind==='lights'?'socket':'aim',completed:false,misses:0,hint:false,index:0};
  if(kind==='globe')Object.assign(s,{goal:n>=7?5:n>=4?4:3,toys:[],snow:[],shake:0,backdrop:0});
  if(kind==='lights'){const r=rng(seed),count=n>=7?4:3;Object.assign(s,{goal:count,order:shuffle(Array.from({length:count},(_,i)=>i),r),routes:Array.from({length:count},(_,i)=>{const y=(i+.5)/count;return [[.1,y],[.3,y+(n>=4?.07*(i%2?1:-1):0)],[.5,y],[.7,y+(n>=7?.05*(i%2?-1:1):0)],[.9,y]];}),wires:[],cursor:0,selected:null,points:[]});}
  if(kind==='bowling')Object.assign(s,{goal:n>=7?4:3,pins:[],ball:null,obstacles:[],rackSeed:seed});return s;
 }
 function toy(s,asset,x,y,id=null){if(s.phase!=='toys'||!Number.isInteger(asset)||asset<1||asset>7||![x,y].every(Number.isFinite))return false;const dx=x-.5,dy=y-.5,d=Math.hypot(dx,dy),scale=d>.34?.34/d:1,p={asset,x:.5+dx*scale,y:.5+dy*scale};if(id!==null){if(!Number.isInteger(id)||!s.toys[id])return false;s.toys[id]=p;}else{if(s.toys.length>=(s.level>=7?8:6))return false;s.toys.push(p);}return true;}
 function undo(s){if(s.phase==='toys')return !!s.toys.pop();if(s.phase==='snow')return !!s.snow.pop();return false;}
 function toysReady(s){if(s.phase!=='toys'||s.toys.length<s.goal)return false;s.phase='snow';return true;}
 function snow(s,points,index=null){if(s.phase!=='snow'||!Array.isArray(points)||index===null&&s.snow.length>=50||index!==null&&(!Number.isInteger(index)||index<0||index>=s.snow.length))return false;const p=points.filter(p=>valid(p)&&Math.hypot(p[0]-.5,p[1]-.5)<=.48).slice(0,300).map(p=>p.slice());let length=0;for(let i=1;i<p.length;i++)length+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(p.length<2||length<.04)return false;if(index===null)s.snow.push(p);else s.snow[index]=p;return true;}
 function snowReady(s){if(s.phase!=='snow'||!s.snow.length)return false;s.phase='shake';return true;}
 function shake(s,delta){if(s.phase!=='shake'||!Number.isFinite(delta))return false;s.shake+=Math.min(.15,Math.abs(delta));return true;}
 function keep(s){if(s.phase!=='shake'||s.shake<(s.level>=7?1.6:1))return false;s.completed=true;s.phase='won';return true;}
 function socket(s,n){if(!['socket','wire'].includes(s.phase)||!Number.isInteger(n)||n<0||n>=s.goal)return false;if(n!==s.order[s.index])return wrong(s);s.selected=n;s.phase='wire';s.points=[s.routes[n][0].slice()];s.cursor=1;return true;}
 function trace(s,p,tolerance=.105){if(s.phase!=='wire'||!valid(p)||!Number.isFinite(tolerance)||tolerance<=0)return false;const route=s.routes[s.selected],next=route[s.cursor];if(!next)return false;const prev=s.points.at(-1);if(Math.hypot(p[0]-prev[0],p[1]-prev[1])>.004)s.points.push(p.map(v=>clamp(v,0,1)));if(s.points.length>512)s.points=s.points.filter((_,i)=>i%2===0);if(Math.hypot(p[0]-next[0],p[1]-next[1])<=tolerance)s.cursor++;return s.cursor===route.length;}
 function connected(s){if(s.phase!=='wire'||s.cursor!==s.routes[s.selected].length)return false;s.wires.push({colour:colours[s.selected],route:s.selected,points:s.points.map(p=>p.slice())});s.phase='glowing';reset(s);return true;}
 function endTrace(s,p){if(s.phase!=='wire'||!valid(p))return false;if(s.cursor===s.routes[s.selected].length)return connected(s);if(s.routes.some((r,i)=>i!==s.selected&&Math.hypot(p[0]-r.at(-1)[0],p[1]-r.at(-1)[1])<.1))wrong(s);return false;}
 function nextLight(s){if(s.phase!=='glowing')return false;s.index++;s.selected=null;s.cursor=0;s.points=[];if(s.index===s.goal){s.completed=true;s.phase='won';}else s.phase='socket';return true;}
 // Physics uses equal world units on both axes, so circles remain round on every display.
 function rack(s,width,height){if(s.kind!=='bowling'||s.completed||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return false;const unit=Math.min(width,height);s.w=width/unit;s.h=height/unit;s.phase='aim';s.elapsed=0;s.hitThisRoll=0;const hard=s.level>=7,mid=s.level>=4,r=rng(s.seed+139*s.index),cx=s.w*(.4+r()*.2),top=s.h*.22,spread=Math.min(.22,s.w*.17),rows=hard?3:2;s.pins=[];for(let row=0;row<rows;row++)for(let col=0;col<=row;col++)s.pins.push({x:cx+(col-row/2)*spread,y:top+row*.18,vx:0,vy:0,angle:0,spin:0,fallen:false,r:.067});
  s.obstacles=(mid&&s.index%2===1)||hard?[{x:s.w*.14,y:s.h*.55,r:.13},{x:s.w*.86,y:s.h*.6,r:.13}]:[];s.origin={x:s.w*.5,y:s.h*.87};s.ball={...s.origin,vx:0,vy:0,r:.092};reset(s);return true;}
 function roll(s,dx,dy){if(s.phase!=='aim'||![dx,dy].every(Number.isFinite)||Math.hypot(dx,dy)<.07||dy>=-.025)return false;const dist=Math.hypot(dx,dy),speed=clamp(2.5+dist*2,3.1,5);s.ball={...s.origin,vx:dx/dist*speed,vy:dy/dist*speed,r:.092};s.hitThisRoll=0;s.elapsed=0;s.phase='rolling';s.hint=false;return true;}
 function collide(a,b,restitution=.55){let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),overlap=a.r+b.r-d;if(overlap<=0)return false;if(d<1e-6){dx=.001;dy=0;d=.001;}const nx=dx/d,ny=dy/d,closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;a.x-=nx*overlap*.5;a.y-=ny*overlap*.5;b.x+=nx*overlap*.5;b.y+=ny*overlap*.5;if(closing>0){const j=closing*(1+restitution)*.5;a.vx-=j*nx;a.vy-=j*ny;b.vx+=j*nx;b.vy+=j*ny;}return closing>.07;}
 function step(s,dt){if(s.phase!=='rolling'||!Number.isFinite(dt)||dt<=0)return {hits:0,ended:false};let hits=0;dt=Math.min(.1,dt);const count=Math.max(1,Math.ceil(dt/.008)),h=dt/count;
  for(let k=0;k<count;k++){s.elapsed+=h;const bodies=[s.ball,...s.pins];for(const b of bodies){b.x+=b.vx*h;b.y+=b.vy*h;const friction=b===s.ball?1.0:3.3;b.vx*=Math.exp(-friction*h);b.vy*=Math.exp(-friction*h);if(b.fallen)b.angle+=b.spin*h;if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.65;}if(b.x>s.w-b.r){b.x=s.w-b.r;b.vx=-Math.abs(b.vx)*.65;}if(b.y<b.r){b.y=b.r;b.vy=Math.abs(b.vy)*.55;}}
   for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++)if(collide(bodies[i],bodies[j])){for(const p of [bodies[i],bodies[j]])if(p!==s.ball&&!p.fallen){p.fallen=true;p.spin=(p.x<s.ball.x?-1:1)*5;hits++;s.hitThisRoll++;}}
   for(const b of bodies)for(const o of s.obstacles){let dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy),overlap=b.r+o.r-d;if(overlap>0){if(d<1e-6){dx=.001;dy=0;d=.001;}const nx=dx/d,ny=dy/d,dot=b.vx*nx+b.vy*ny;b.x+=nx*overlap;b.y+=ny*overlap;if(dot<0){b.vx-=1.55*dot*nx;b.vy-=1.55*dot*ny;}}}
  }
  if(hits)reset(s);if(s.pins.every(p=>p.fallen)){s.phase='tumble';return{hits,ended:true};}
  if(s.elapsed>7||s.elapsed>.5&&Math.hypot(s.ball.vx,s.ball.vy)<.12||s.ball.y>s.h+.2){s.phase='aim';s.ball={...s.origin,vx:0,vy:0,r:.092};if(!s.hitThisRoll)wrong(s);return{hits,ended:true};}return{hits,ended:false};
 }
 function nextRack(s,width,height){if(s.phase!=='tumble')return false;s.index++;if(s.index===s.goal){s.completed=true;s.phase='won';}else rack(s,width,height);return true;}
 function aimPin(s){if(s.kind!=='bowling'||!s.origin)return null;const a=s.origin;return s.pins.filter(p=>!p.fallen).sort((p,q)=>q.y-p.y).find(p=>!s.obstacles.some(o=>{const dx=p.x-a.x,dy=p.y-a.y,t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(a.x+t*dx-o.x,a.y+t*dy-o.y)<o.r+.11;}))||s.pins.find(p=>!p.fallen)||null;}
 return{ids,colours,level,rng,shuffle,create,hint,toy,undo,toysReady,snow,snowReady,shake,keep,socket,trace,connected,endTrace,nextLight,rack,roll,step,nextRack,aimPin};
});
