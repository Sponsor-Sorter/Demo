/* Small deterministic walking/navigation model; no game-save or account data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowHubCore=api;})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const W=3600,H=1200,STEP=48,avatars=['jade','rhys','jay'];
 const spots={
  lounge:[{id:'christmas',name:'Christmas tree',x:.105,y:.77,icon:'★'},{id:'art',name:'Easel',x:.31,y:.79,icon:'✎'},{id:'learning',name:'Learning desk',x:.51,y:.80,icon:'ABC'},{id:'puzzles',name:'Puzzle corner',x:.73,y:.85,icon:'▦'},{id:'outside',name:'Go outside',x:.925,y:.82,icon:'☀',room:'farm'}],
  farm:[{id:'inside',name:'Go inside',x:.085,y:.82,icon:'⌂',room:'lounge'},{id:'animals',name:'Animal friends',x:.30,y:.81,icon:'♥'},{id:'farm',name:'Little farm jobs',x:.51,y:.83,icon:'✿'},{id:'market',name:'Market stall',x:.73,y:.82,icon:'▤'},{id:'together',name:'Play together',x:.92,y:.83,icon:'☺'}]
 };
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const stationGames={cooking:['farm_cookies','christmas_cookies','kitchen_cakes','kitchen_toast','kitchen_recipes','kitchen_pancakes','kitchen_pizza','kitchen_sandwiches'],baking:['farm_cookies','christmas_cookies'],cakes:['kitchen_cakes'],toast:['kitchen_toast'],recipes:['kitchen_recipes'],art:['drawing','sticker_words','letter_tracing','name_tracing','meadow_keepsakes','meadow_story'],learning:['shape_shadows','first_sounds','word_search','sticker_words','letter_tracing','name_tracing','balloon_letters'],animals:['sheep','goat','cow','animalhome','barnyardlisten'],market:['sorting','spokenorder','applecartsort','fullbasket','market_pretend']};
 const stationCategories={art:['art','creative'],learning:['learning'],puzzles:['puzzles'],animals:['care'],farm:['farm','adventures'],market:['market'],together:['together'],christmas:['christmas']};
 function gameList(list,id){if(id==='all')return [...list];return list.filter(g=>(stationGames[id]||[]).includes(g.id)||(stationCategories[id]||[]).includes(g.category));}
 const kitchenSpots=[{id:'kitchen-return',name:'Farmhouse',x:.10,y:.83,approachY:.735,kind:'door',room:'lounge'},{id:'cooking',name:'Cooking counter',x:.52,y:.85}];
 const cookingLounge=[{id:'kitchen',name:'Our kitchen',x:.09,y:.80,approachY:.735,kind:'door',room:'kitchen'},{id:'christmas',name:'Christmas tree',x:.215,y:.77,icon:'★'},{id:'art',name:'Easel',x:.37,y:.79,icon:'✎'},{id:'learning',name:'Learning desk',x:.535,y:.80,icon:'ABC'},{id:'puzzles',name:'Puzzle corner',x:.77,y:.85,icon:'▦'},{id:'outside',name:'Go outside',x:.95,y:.82,icon:'☀',room:'farm'}];
 function roomSpots(room,christmas=true,kitchen=false){const list=room==='kitchen'?(kitchen?kitchenSpots:[]):kitchen&&room==='lounge'?cookingLounge:spots[room]||[];return list.filter(s=>s.id!=='christmas'||christmas).map(s=>({...s,x:s.x*W,y:s.y*H,...(s.approachY===undefined?{}:{approachY:s.approachY*H})}));}

 function scenePath(room,christmas,kitchen=false){if(kitchen&&room==='kitchen')return 'assets/generated/kitchen128/kitchen-room.png';if(kitchen&&room==='lounge')return 'assets/generated/kitchen130/'+(christmas?'lounge-christmas':'lounge-everyday')+'.png';return 'assets/generated/hub119/'+(room==='lounge'?(christmas?'lounge':'lounge-everyday'):'farm')+'.png';}
 function transitionSpawn(from,to){return to==='kitchen'?{x:W*.13,y:H*.90}:from==='kitchen'?{x:W*.09,y:H*.80}:to==='farm'?{x:W*.12,y:H*.89}:{x:W*.86,y:H*.89};}
 function walkable(p,room){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<70||p.x>W-70||p.y<H*.72||p.y>H*.96)return false;
  // The low puzzle table projects onto the floor; walk around its front edge.
  return !(room==='lounge'&&p.x>W*.67&&p.x<W*.79&&p.y<H*.83);
 }
 function nearest(p,room){const a={x:clamp(p.x,80,W-80),y:clamp(p.y,H*.73,H*.95)};if(walkable(a,room))return a;return {x:a.x,y:H*.85};}
 function path(start,end,room){const a=nearest(start,room),b=nearest(end,room),cols=Math.ceil(W/STEP),rows=Math.ceil(H/STEP),cell=p=>({x:Math.round(p.x/STEP),y:Math.round(p.y/STEP)}),src=cell(a),dst=cell(b),key=p=>p.y*cols+p.x;
  const open=[src],cost=new Map([[key(src),0]]),previous=new Map(),closed=new Set();let at=null;
  for(let tries=0;open.length&&tries<cols*rows;tries++){
   open.sort((u,v)=>(cost.get(key(u))+Math.hypot(u.x-dst.x,u.y-dst.y))-(cost.get(key(v))+Math.hypot(v.x-dst.x,v.y-dst.y)));at=open.shift();const k=key(at);if(closed.has(k))continue;if(at.x===dst.x&&at.y===dst.y)break;closed.add(k);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const next={x:at.x+dx,y:at.y+dy},nk=key(next);if(next.x<0||next.x>=cols||next.y<0||next.y>=rows||closed.has(nk)||!walkable({x:next.x*STEP,y:next.y*STEP},room))continue;if(dx&&dy&&(!walkable({x:(at.x+dx)*STEP,y:at.y*STEP},room)||!walkable({x:at.x*STEP,y:(at.y+dy)*STEP},room)))continue;const g=cost.get(k)+Math.hypot(dx,dy);if(g<(cost.get(nk)??Infinity)){cost.set(nk,g);previous.set(nk,at);open.push(next);}}
  }
  if(!at||at.x!==dst.x||at.y!==dst.y)return [b];const result=[];while(key(at)!==key(src)){result.push({x:at.x*STEP,y:at.y*STEP});at=previous.get(key(at));if(!at)return [b];}result.reverse();result.push(b);return result;
 }
 function direction(dx,dy,old=0){if(Math.hypot(dx,dy)<.001)return old;const compass=Math.round(Math.atan2(dx,dy)/(Math.PI/4));return ((-compass)%8+8)%8;}
 function step(actor,dt,room,speed=430){let remaining=Math.min(.05,Math.max(0,dt))*(Number.isFinite(speed)&&speed>0&&speed<=430?speed:430),moving=false;while(actor.route.length&&remaining>0){const target=actor.route[0],dx=target.x-actor.x,dy=target.y-actor.y,d=Math.hypot(dx,dy);if(d<1){actor.route.shift();continue;}actor.facing=direction(dx,dy,actor.facing);const n=Math.min(remaining,d),next={x:actor.x+dx/d*n,y:actor.y+dy/d*n};if(!walkable(next,room)){actor.route=[];break;}actor.x=next.x;actor.y=next.y;remaining-=n;moving=true;if(n===d)actor.route.shift();}actor.moving=moving;return actor;}
 function camera(x,width,height){const scale=height/H,visible=width/scale;return {scale,x:clamp(x-visible/2,0,Math.max(0,W-visible)),visible};}
 function peerMessage(value,last=-1){if(!value||value.v!==1||!avatars.includes(value.avatar)||!['lounge','farm','kitchen'].includes(value.room)||!Number.isSafeInteger(value.seq)||value.seq<=last||value.seq>1e9||!Number.isFinite(value.x)||!Number.isFinite(value.y)||!walkable(value,value.room)||!Number.isInteger(value.facing)||value.facing<0||value.facing>7||typeof value.moving!=='boolean')return null;return {v:1,avatar:value.avatar,room:value.room,seq:value.seq,x:value.x,y:value.y,facing:value.facing,moving:value.moving};}
 // An open link keeps a friend's last place while they play an activity. A delayed
 // packet must never leave their walking cycle running indefinitely.
 function peerPose(peer,seen,now,room,connected){if(!connected||!peer||peer.room!==room||!Number.isFinite(seen)||!Number.isFinite(now)||now-seen<0||now-seen>5000)return null;return {...peer,moving:peer.moving&&now-seen<500};}
 function walkFrame(atlas,who,facing,index){const count=atlas?.avatars?.[who]?.frameCount??8;if(![8,9].includes(count))return null;if(atlas?.version!==1||!avatars.includes(who)||!Number.isInteger(facing)||facing<0||facing>7||!Number.isInteger(index)||index<0||index>=count)return null;const sheet=atlas.avatars?.[who],f=sheet?.frames?.[facing]?.[index];if(!f||!Number.isFinite(sheet.scale)||sheet.scale<=0||sheet.scale>2||!Number.isSafeInteger(sheet.width)||!Number.isSafeInteger(sheet.height)||!['sx','sy','sw','sh','originX','footY'].every(k=>Number.isFinite(f[k]))||typeof f.flip!=='boolean'||f.sx<0||f.sy<0||f.sw<=0||f.sh<=0||f.sx+f.sw>sheet.width||f.sy+f.sh>sheet.height||f.originX<0||f.originX>f.sw||f.footY<=0||f.footY>f.sh)return null;return {...f,scale:sheet.scale};}
 function clearAlphaNoise(pixels,cutoff=12){if(!pixels||pixels.length%4||!Number.isInteger(cutoff)||cutoff<0||cutoff>32)throw Error('Invalid sprite alpha');let count=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]<=cutoff){pixels[i]=pixels[i+1]=pixels[i+2]=pixels[i+3]=0;count++;}return count;}
 // New hub routes start at the actual foot position. A quantized first grid node
 // must not send a child backwards before approaching the selected object.
 function clearSegment(a,b,room){const distance=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(distance/8));for(let i=0;i<=n;i++)if(!walkable({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n},room))return false;return true;}
 function approach(spot,room){return nearest({x:spot.approachX??spot.x,y:spot.approachY??spot.y+24},room);}
 function route(start,end,room){const finish=nearest(end,room);if(clearSegment(start,finish,room))return Math.hypot(start.x-finish.x,start.y-finish.y)<1?[]:[finish];const grid=path(start,finish,room),result=[];let from=start,index=0;while(index<grid.length){let best=-1;for(let i=index;i<grid.length;i++)if(clearSegment(from,grid[i],room))best=i;if(best<0)return [];from=grid[best];result.push(from);index=best+1;}return result;}
 function wholeWalkIndex(phase,moving){if(!Number.isFinite(phase))return null;return moving?Math.floor(((phase%1+1)%1)*8)%8:8;}
 function wholeMotion(dx,dy,y){const d=Math.hypot(dx,dy),projection=d?Math.hypot(dx,dy*Math.sin(35*Math.PI/180))/d:1,depth=.94+((Number.isFinite(y)?y:H*.85)/H-.72)*.32;return {speed:240*projection,strideSpan:180*projection*depth};}
 function advance(actor,dt,room,motion){const x=actor.x,y=actor.y;step(actor,dt,room,motion?.speed);const distance=Math.hypot(actor.x-x,actor.y-y),span=Number.isFinite(motion?.strideSpan)&&motion.strideSpan>0?motion.strideSpan:260;actor.stride=((actor.stride||0)+distance/span)%1;return distance;}
 const propRooms={train:'lounge',ball:'lounge',bells:'lounge',windmill:'farm',flowers:'farm',hens:'farm'};
 function propMessage(value,last=-1){if(!value||value.v!==1||propRooms[value.id]!==value.room||!Number.isSafeInteger(value.seq)||value.seq<=last||value.seq>1e9||![1,-1].includes(value.direction))return null;return {v:1,id:value.id,room:value.room,seq:value.seq,direction:value.direction};}
 return {W,H,avatars,spots,roomSpots,scenePath,transitionSpawn,walkable,nearest,path,direction,step,camera,peerMessage,peerPose,gameList,walkFrame,clearAlphaNoise,clearSegment,approach,route,advance,wholeWalkIndex,wholeMotion,propRooms,propMessage};
});
