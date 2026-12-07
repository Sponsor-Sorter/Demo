/* Shared, session-only toys. The host settles ownership and runs the same
   bounded simulation whether its farmer is in the hub or playing a game. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowHubPlayCore=api;})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const W=3600,MIN_Y=890,MAX_Y=1135,GRAVITY=1050,roles=['host','guest'];
 const definitions=[
  {id:'ball',kind:'ball',room:'lounge',x:1470,y:1090,r:48},
  ...Array.from({length:5},(_,i)=>({id:'block'+i,kind:'block',room:'lounge',x:[260,480,700,370,590][i],y:i<3?900:1120,r:38})),
  {id:'wand',kind:'wand',room:'lounge',x:910,y:1040,r:40},
  ...Array.from({length:3},(_,i)=>({id:'apple'+i,kind:'apple',room:'farm',x:560+i*75,y:930,r:32,homeZ:155+(i===1?65:0)})),
  {id:'can',kind:'can',room:'farm',x:1900,y:1090,r:48}
 ];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 const point=p=>p&&finite(p.x,0,W)&&finite(p.y,400,1250);
 function create(){return {v:1,revision:0,t:0,last:{host:-1,guest:-1},water:.18,delivered:0,pops:0,nextBubble:1,bubbles:[],poses:{},items:definitions.map(d=>({...d,z:d.homeZ||d.r,vx:0,vy:0,vz:0,owner:null,mode:d.kind==='apple'?'growing':'free',cooldown:0}))};}
 function hand(body){const sign=[0,1,2,3,4].includes(body.facing)?-1:1;return {x:body.x+sign*64,y:body.y,z:105,sign};}
 function bodyValid(b){return b&&['lounge','farm','kitchen'].includes(b.room)&&finite(b.x,70,W-70)&&finite(b.y,864,1152)&&Number.isInteger(b.facing)&&b.facing>=0&&b.facing<8;}
 function commandValid(c){return c&&c.v===1&&Number.isSafeInteger(c.seq)&&c.seq>=0&&c.seq<1e9&&['grab','move','release','take','throw','drop','cancel','pop','tumble','apples'].includes(c.action)&&typeof c.id==='string'&&c.id.length<24&&(c.action!=='move'&&c.action!=='release'||point(c.point))&&(c.velocity==null||finite(c.velocity.x,-1600,1600)&&finite(c.velocity.y,-1200,1200));}
 function held(s,role){return s.items.find(i=>i.owner===role&&['held','windup'].includes(i.mode));}
 function letGo(item){item.owner=null;item.mode='free';item.vx=item.vy=item.vz=0;}
 function request(s,role,c,bodies){
  if(!roles.includes(role)||!commandValid(c)||c.seq<=s.last[role]||!bodyValid(bodies[role]))return false;
  s.last[role]=c.seq;const body=bodies[role],item=s.items.find(i=>i.id===c.id);
  if(c.action==='pop'){const n=s.bubbles.findIndex(b=>b.id===c.id&&b.room===body.room);if(n<0)return false;s.bubbles.splice(n,1);s.pops++;s.revision++;return true;}
  if(c.action==='tumble'){if(body.room!=='lounge'||Math.hypot(body.x-530,body.y-1100)>260)return false;const stack=s.items.filter(i=>i.kind==='block'&&i.room==='lounge'&&!i.owner&&Math.abs(i.x-530)<90&&Math.abs(i.y-1100)<60);if(!stack.length)return false;s.poses[role]={kind:'reach',age:0,sign:body.x<530?1:-1};for(const [n,b] of stack.entries()){b.mode='free';b.vx=(n-2)*160;b.vz=260+n*25;b.z=Math.max(b.z,b.r+10);b.cooldown=.5;}s.revision++;return true;}
  if(c.action==='apples'){if(body.room!=='farm'||s.delivered<3)return false;for(const i of s.items.filter(i=>i.kind==='apple')){const d=definitions.find(d=>d.id===i.id);Object.assign(i,{x:d.x,y:d.y,z:d.homeZ,owner:null,mode:'growing',vx:0,vy:0,vz:0});}s.delivered=0;s.revision++;return true;}
  if(!item||item.room!==body.room||item.mode==='basket'||item.owner&&item.owner!==role)return false;
  if(c.action==='grab'){
   if(['drag','windup'].includes(item.mode)||item.owner&&item.owner!==role||s.items.some(i=>i!==item&&i.owner===role))return false;item.wasHeld=item.mode==='held';item.origin={x:item.x,y:item.y,z:item.z,mode:item.mode,vx:item.vx,vy:item.vy,vz:item.vz};item.owner=role;item.mode='drag';item.vx=item.vy=item.vz=0;
  }else if(c.action==='move'){
   if(item.owner!==role||item.mode!=='drag')return false;
   item.x=clamp(c.point.x,90,W-90);item.y=item.kind==='block'&&item.room==='lounge'&&Math.abs(item.x-530)<190&&c.point.y>650?1100:clamp(c.point.y+95,MIN_Y,MAX_Y);item.z=clamp(item.y-c.point.y,item.r,560);
   if(item.kind==='wand'&&s.t-(item.bubbleAt||-1)>.1&&s.bubbles.length<18){item.bubbleAt=s.t;s.bubbles.push({id:'bubble'+s.nextBubble++,room:body.room,x:item.x+20,y:item.y-item.z-50,r:35+(s.nextBubble%3)*10,age:0,drift:(s.nextBubble%2?1:-1)*24});}
  }else if(c.action==='take'){
   if(item.mode==='held'&&item.owner===role)return true;if(!['free','growing'].includes(item.mode)||s.items.some(i=>i!==item&&i.owner===role)||Math.hypot(item.x-body.x,item.y-body.y)>220)return false;
   item.owner=role;item.mode='held';s.poses[role]={kind:'reach',age:0,sign:item.x<body.x?-1:1};
  }else if(c.action==='release'){
   if(item.owner!==role||item.mode!=='drag')return false;
   const h=hand(body),near=Math.hypot(c.point.x-h.x,c.point.y-(h.y-h.z))<200;
   if(near&&!held(s,role)){item.mode='held';item.owner=role;s.poses[role]={kind:'reach',age:0,sign:h.sign};}
   else if(item.wasHeld&&item.kind==='ball')launch(s,item,role,body,c.point,c.velocity);
   else{letGo(item);item.vx=item.kind==='ball'?clamp(c.velocity?.x||0,-900,900):0;item.vy=item.kind==='ball'?clamp(c.velocity?.y||0,-350,350):0;if(item.kind==='block'&&Math.abs(item.x-530)<190&&item.y>1020){item.x=530;item.y=1100;item.z=38+s.items.filter(b=>b!==item&&b.kind==='block'&&b.room===item.room&&!b.owner&&b.mode==='free'&&Math.abs(b.x-530)<48&&Math.abs(b.y-1100)<40).reduce((height,b)=>Math.max(height,b.z+b.r),0);item.vx=item.vy=0;}}
   delete item.origin;delete item.wasHeld;
  }else if(c.action==='throw'){
   if(item.owner!==role||item.mode!=='held'||item.kind!=='ball')return false;const other=bodies[role==='host'?'guest':'host'];const target=bodyValid(other)&&other.room===body.room&&Math.hypot(other.x-body.x,other.y-body.y)>220?{x:other.x,y:other.y-80}:{x:clamp(body.x+hand(body).sign*720,100,W-100),y:body.y-160};launch(s,item,role,body,target);
  }else if(c.action==='drop'){
   if(item.owner!==role)return false;letGo(item);
  }else if(c.action==='cancel'){
   if(item.owner!==role)return false;const old=item.origin;letGo(item);if(old){Object.assign(item,old);if(old.mode==='held')item.owner=role;}delete item.origin;delete item.wasHeld;
  }else return false;
  s.revision++;return true;
 }
 function launch(s,item,role,body,target,velocity){const h=hand(body),dx=target.x-body.x,dy=clamp(target.y+110-body.y,-240,240);item.mode='windup';item.owner=role;item.releaseIn=.2;item.throwZ=clamp(400+Math.abs(dx)*.22,420,690);const flight=2*item.throwZ/GRAVITY;item.throwX=velocity?clamp(velocity.x,-1350,1350):clamp((target.x-h.x)/flight,-1350,1350);item.throwY=velocity?clamp(velocity.y*.3,-320,320):dy/flight;if(Math.abs(item.throwX)<180)item.throwX=Math.sign(dx||h.sign)*650;s.poses[role]={kind:'throw',age:0,sign:Math.sign(item.throwX)};}
 function step(s,elapsed,bodies){let remaining=clamp(elapsed,0,.12);while(remaining>1e-8){const dt=Math.min(remaining,1/120);remaining-=dt;s.t+=dt;for(const role of roles)if(s.poses[role]){s.poses[role].age+=dt;if(s.poses[role].age>.65)delete s.poses[role];}
   for(const b of s.bubbles){b.age+=dt;b.x+=b.drift*dt;b.y-=65*dt;}s.bubbles=s.bubbles.filter(b=>b.age<6.5&&b.y>180);
   for(const item of s.items){item.cooldown=Math.max(0,item.cooldown-dt);
    if(item.owner&&['held','windup'].includes(item.mode)){const body=bodies[item.owner];if(!bodyValid(body)){letGo(item);continue;}const h=hand(body);item.room=body.room;item.x=h.x;item.y=h.y;item.z=h.z;if(item.mode==='windup'){item.releaseIn-=dt;item.x-=h.sign*Math.max(0,item.releaseIn)*120;item.z+=Math.max(0,item.releaseIn)*180;if(item.releaseIn<=0){item.lastThrower=item.owner;item.owner=null;item.mode='free';item.vx=item.throwX;item.vy=item.throwY;item.vz=item.throwZ;item.cooldown=.5;}}continue;}
    if(['drag','growing','basket'].includes(item.mode))continue;
    item.x+=item.vx*dt;item.y+=item.vy*dt;item.vz-=GRAVITY*dt;item.z+=item.vz*dt;
    const low=item.r+30,high=W-item.r-30;
    if(item.x<low||item.x>high){item.x=clamp(item.x,low,high);item.vx=-item.vx*.78;}
    if(item.y<MIN_Y||item.y>MAX_Y){item.y=clamp(item.y,MIN_Y,MAX_Y);item.vy=-item.vy*.72;}
    // The low puzzle table has a floor footprint; balls bounce off its front.
    if(item.room==='lounge'&&item.x>2390-item.r&&item.x<2865+item.r&&item.y<1005&&item.z<170){item.y=1005;item.vy=Math.abs(item.vy)*.78;}
    let floor=item.r;
    if(item.kind==='block'&&item.vz<=0)for(const b of s.items)if(b!==item&&b.kind==='block'&&b.room===item.room&&!b.owner&&Math.abs(item.x-b.x)<58&&Math.abs(item.y-b.y)<40&&b.z<item.z&&item.z-item.vz*dt>=b.z+b.r+item.r-4)floor=Math.max(floor,b.z+b.r+item.r);
    if(item.z<=floor){item.z=floor;item.vz=Math.abs(item.vz)<85?0:Math.abs(item.vz)*(item.kind==='ball'?.73:.24);const friction=Math.exp(-(item.kind==='ball'?1.2:7)*dt);item.vx*=friction;item.vy*=friction;if(Math.abs(item.vx)<6)item.vx=0;if(Math.abs(item.vy)<6)item.vy=0;}
    if(item.kind==='apple'&&item.room==='farm'&&Math.abs(item.x-1030)<120&&Math.abs(item.y-1100)<95&&item.z<100){item.mode='basket';item.x=1000+s.delivered*32;item.y=1100;item.z=60;item.vx=item.vy=item.vz=0;s.delivered++;}
    if(item.kind==='ball'&&item.cooldown===0&&item.z>65&&item.z<190){for(const role of roles){const b=bodies[role];if(!bodyValid(b)||b.room!==item.room||held(s,role)||Math.hypot(item.x-b.x,item.y-b.y)>110)continue;item.owner=role;item.mode='held';item.vx=item.vy=item.vz=0;s.poses[role]={kind:'reach',age:0,sign:item.x<b.x?-1:1};break;}}
   }
   const can=s.items.find(i=>i.id==='can');if(can.room==='farm'&&can.mode==='drag'&&Math.abs(can.x-2140)<190&&can.y-can.z<1050){s.water=clamp(s.water+dt*.33,0,1);can.pouring=true;}else can.pouring=false;
  }return s;
 }
 function snapshot(s){return JSON.parse(JSON.stringify({v:1,revision:s.revision,t:s.t,water:s.water,delivered:s.delivered,pops:s.pops,nextBubble:s.nextBubble,bubbles:s.bubbles,poses:s.poses,items:s.items}));}
 function acceptSnapshot(value,last=-1){
  if(!value||value.v!==1||!Number.isSafeInteger(value.revision)||value.revision<last||!finite(value.t,0,1e8)||!finite(value.water,0,1)||!Number.isInteger(value.delivered)||value.delivered<0||value.delivered>3||!Number.isSafeInteger(value.pops)||value.pops<0||value.pops>1e9||!Number.isSafeInteger(value.nextBubble)||value.nextBubble<1||value.nextBubble>1e9||!Array.isArray(value.items)||value.items.length!==definitions.length||!Array.isArray(value.bubbles)||value.bubbles.length>18)return null;
  const modes=['free','held','drag','windup','growing','basket'];
  for(const d of definitions){const matches=value.items.filter(i=>i.id===d.id);if(matches.length!==1)return null;const i=matches[0];if(i.kind!==d.kind||i.r!==d.r||!['lounge','farm','kitchen'].includes(i.room)||!finite(i.x,0,W)||!finite(i.y,850,1200)||!finite(i.z,0,1200)||!finite(i.vx,-1600,1600)||!finite(i.vy,-1200,1200)||!finite(i.vz,-2400,2400)||!finite(i.cooldown,0,1)||!modes.includes(i.mode)||i.owner!==null&&!roles.includes(i.owner))return null;}
  if(new Set(value.bubbles.map(b=>b.id)).size!==value.bubbles.length||value.bubbles.some(b=>!/^bubble\d{1,10}$/.test(b.id)||!['lounge','farm','kitchen'].includes(b.room)||!finite(b.x,-200,W+200)||!finite(b.y,0,1300)||!finite(b.r,30,60)||!finite(b.age,0,7)||!finite(b.drift,-30,30)))return null;
  if(!value.poses||Object.entries(value.poses).some(([role,p])=>!roles.includes(role)||!p||!['reach','throw'].includes(p.kind)||!finite(p.age,0,.7)||![1,-1].includes(p.sign)))return null;
  // Copy only fields the renderer/simulation consumes. Private undo state and
  // arbitrary packet properties never enter the receiving client's model.
  const clean={v:1,revision:value.revision,t:value.t,water:value.water,delivered:value.delivered,pops:value.pops,nextBubble:value.nextBubble,bubbles:value.bubbles.map(b=>({id:b.id,room:b.room,x:b.x,y:b.y,r:b.r,age:b.age,drift:b.drift})),poses:{},items:[]};
  for(const [role,p]of Object.entries(value.poses))clean.poses[role]={kind:p.kind,age:p.age,sign:p.sign};
  for(const i of value.items){if(['held','drag','windup'].includes(i.mode)!==roles.includes(i.owner))return null;const item={id:i.id,kind:i.kind,room:i.room,x:i.x,y:i.y,z:i.z,r:i.r,vx:i.vx,vy:i.vy,vz:i.vz,owner:i.owner,mode:i.mode,cooldown:i.cooldown,pouring:i.pouring===true};if(i.mode==='windup'){if(!finite(i.releaseIn,-.02,.21)||!finite(i.throwX,-1600,1600)||!finite(i.throwY,-1200,1200)||!finite(i.throwZ,0,900))return null;Object.assign(item,{releaseIn:i.releaseIn,throwX:i.throwX,throwY:i.throwY,throwZ:i.throwZ});}clean.items.push(item);}
  return clean;
 }
 function scene(room,christmas){if(room==='kitchen')return 'kitchen-room';return room==='lounge'?(christmas?'lounge':'lounge-everyday'):'farm';}
 function disconnect(s,oldRole){for(const i of s.items)if(i.owner){if(i.owner===oldRole){i.owner='host';if(i.mode==='drag')i.mode='held';}else letGo(i);}s.last={host:-1,guest:-1};s.revision++;}
 return {W,MIN_Y,MAX_Y,definitions,create,hand,held,bodyValid,commandValid,request,step,snapshot,acceptSnapshot,scene,disconnect};
});
