/* One intact SDK banner, fitted to a stationary farm fixture. Never a canvas ad texture. */
(function(root){'use strict';
 const CONTRACT='littles-scene-banner-v1',WIDTH=360,HEIGHT=100;
 const overlaps=(a,b,gap=0)=>a.x<b.x+b.width+gap&&a.x+a.width>b.x-gap&&a.y<b.y+b.height+gap&&a.y+a.height>b.y-gap;
 const stationX=(x,width)=>!Number.isFinite(x)||!Number.isFinite(width)||width<194||x<0||x>width?null:Math.max(85,Math.min(width-85,x));
 function spriteBounds({x,y,unit,width,height,originX,footY,flip=false,lean=0,bend=0}){
  if(![x,y,unit,width,height,originX,footY,lean,bend].every(Number.isFinite)||unit<=0||width<=0||height<=0||bend<0||bend>=1)return null;
  const c=Math.cos(lean),s=Math.sin(lean),points=[];
  for(const a of [-originX,width-originX])for(const b of [-footY,height-footY]){const px=a*unit*(flip?-1:1),py=b*unit*(1-bend);points.push({x:x+c*px-s*py,y:y+s*px+c*py});}
  const left=Math.min(...points.map(p=>p.x)),top=Math.min(...points.map(p=>p.y));
  return {x:left,y:top,width:Math.max(...points.map(p=>p.x))-left,height:Math.max(...points.map(p=>p.y))-top};
 }
 function toysBusy(model,room){if(!model||!Array.isArray(model.items)||!Array.isArray(model.bubbles))return true;return model.bubbles.some(b=>b.room===room)||model.items.some(i=>i.room===room&&(!!i.owner||i.pouring===true||[i.vx,i.vy,i.vz].some(v=>!Number.isFinite(v)||Math.abs(v)>5)));}
 function geometry({room,cam,width,height,offsetX=0,offsetY=0,viewportWidth=width,viewportHeight=height,clearLayout=false}){
  if(!['lounge','farm'].includes(room)||![cam?.x,cam?.scale,width,height,offsetX,offsetY,viewportWidth,viewportHeight].every(Number.isFinite)||cam.scale<=0)return null;
  const ground=800*cam.scale;
  // At the farmhouse doorway the camera is at the left edge. Keep both the
  // frame and its posts clear of the right arrow (14px inset + 54px button).
  // Reserve the full All games control on the left, including its shadow.
  const leftClearance=168;
  const entryAnchor=(width-72-WIDTH/2)/cam.scale;
  const sailTop=(925-380)*cam.scale;
  const entryTop=Math.min(ground-HEIGHT-88,sailTop-HEIGHT-6);
  const atDoor=clearLayout&&room==='farm'&&entryAnchor<2000&&width>WIDTH+72+leftClearance&&
   height<=420&&width>=height*1.7&&entryTop>=68;
  const anchor=room==='lounge'?(clearLayout?2035:1960):(clearLayout?(atDoor?entryAnchor:2000):1760);
  // Paint the distant sign with constant parallax across the 3600-unit farm.
  // The picture, posts and native slot share one centre throughout the pan.
  const panRange=3600*cam.scale-width;
  const depth=atDoor&&panRange>0?Math.min(1,(width-72-WIDTH-leftClearance)/panRange):1;
  const x=(anchor-cam.x*depth)*cam.scale-WIDTH/2,y=atDoor?entryTop:clearLayout&&room==='farm'?Math.max(58,ground-HEIGHT-88):(room==='lounge'?190:210)*cam.scale;
  const rect={x:x+offsetX,y:y+offsetY,width:WIDTH,height:HEIGHT,viewportWidth,viewportHeight};
  // Reserve the approved blank wall, rather than covering the easel/window.
  // Short screens keep the ordinary picture when an intact SDK banner cannot fit.
  const clearsArtwork=!clearLayout||(room==='lounge'?anchor-WIDTH/(2*cam.scale)>=1470&&anchor+WIDTH/(2*cam.scale)<=2600&&190+HEIGHT/cam.scale<=520:ground>=y+HEIGHT+88);
  const fits=clearsArtwork&&x>=12&&x+WIDTH<=width-12&&y>=58&&y+HEIGHT<height*.66&&y+HEIGHT<=height-24;
  // Same untouched 320x50 SDK creative as SceneBannerLayout, inside the frame.
  const creative={x:rect.x+20,y:rect.y+25,width:320,height:50};
  let decor;
  if(clearLayout){const shrink=Math.max(0,Math.min(1,(width-24)/WIDTH,...(room==='lounge'?[(2600-1470)*cam.scale/WIDTH,(520-190)*cam.scale/HEIGHT]:[(ground-58)/(HEIGHT+88)])));decor={x:x+WIDTH*(1-shrink)/2,y:room==='farm'&&shrink<1?ground-(HEIGHT+88)*shrink:y,width:WIDTH*shrink,height:HEIGHT*shrink};}
  return {rect,creative,local:{x,y,width:WIDTH,height:HEIGHT},decor,ground,fits};
 }
 function create({ads,conditions,scene,homeHeight=()=>{},now=()=>Date.now()}){
  let owner=null,sequence=0,disposed=false,ready=false,lastKey='',lastSend=0,retryAt=0,startEpoch=0,requested=false;
  async function start(){const stamp=++startEpoch;try{const value=await ads.beginSceneBanners();if(disposed||stamp!==startEpoch||value?.contract!==CONTRACT||typeof value.owner!=='string'||!value.owner||value.width!==WIDTH||value.height!==HEIGHT)return false;owner=value.owner;ready=true;lastKey='';update();return true;}catch{return false;}}
  function update(){
   if(disposed||!ready)return;const c=conditions(),s=scene();let mode='none',rect;
   if(c.allowed){if(s.open){mode='idle';if(s.visible&&s.rect){mode=s.room;rect=s.rect;}}else if(c.home)mode='home';}
   const key=JSON.stringify({mode,rect,demoOnly:c.demoOnly===true}),time=now(),renew=mode==='lounge'||mode==='farm';
   if(key===lastKey&&(!renew||time-lastSend<500))return;
   if(time<retryAt&&mode!=='none'&&mode!=='idle')return;
   lastKey=key;lastSend=time;requested=mode!=='none'&&mode!=='idle';homeHeight(0);
   const request=++sequence;void Promise.resolve(ads.setSceneBannerState({owner,sequence:request,mode,rect,demoOnly:c.demoOnly===true})).catch(()=>{if(disposed||request!==sequence)return;lastKey='';retryAt=now()+30000;requested=false;});
  }
  function hidden(){homeHeight(0);if(requested)lastKey='';}
  function unavailable(){retryAt=now()+30000;lastKey='';requested=false;homeHeight(0);}
  function visible(value){const c=conditions(),s=scene();if(!c.allowed||(value.kind==='scene'&&(!s.open||!s.visible))||(value.kind==='home'&&(!c.home||s.open))){lastKey='';update();return;}homeHeight(value.kind==='home'?value.height:0);}
  function dispose(){if(disposed)return;disposed=true;startEpoch++;ready=false;homeHeight(0);if(owner)void Promise.resolve(ads.setSceneBannerState({owner,sequence:++sequence,mode:'none'})).catch(()=>{});}
  return {start,update,hidden,visible,unavailable,dispose,get ready(){return ready;}};
 }
 function paint(ctx,frame,picture,shape,room){
  if(!shape)return;const r=shape.decor||shape.local;if(r.width<=0||r.height<=0)return;const k=r.width/WIDTH;
  ctx.save();if(room==='farm'){const bottom=r.y+r.height,ground=Math.max(bottom+(shape.decor?0:24),shape.ground);for(const x of [r.x+38*k,r.x+r.width-46*k]){ctx.fillStyle='#5a361d';ctx.fillRect(x,bottom-7*k,10*k,ground-bottom+7*k);ctx.fillStyle='#ba8145';ctx.fillRect(x+2*k,bottom-7*k,5*k,ground-bottom+5*k);}ctx.fillStyle='#3b522e66';ctx.beginPath();ctx.ellipse(r.x+r.width/2,ground,r.width*.40,5*k,0,0,7);ctx.fill();}
  ctx.fillStyle='#fff6df';ctx.fillRect(r.x+17*k,r.y+17*k,r.width-34*k,r.height-30*k);
  if(picture){ctx.save();ctx.beginPath();ctx.rect(r.x+19*k,r.y+20*k,r.width-38*k,r.height-40*k);ctx.clip();const scale=Math.max((r.width-38*k)/picture.width,(r.height-40*k)/picture.height);ctx.drawImage(picture,r.x+(r.width-picture.width*scale)/2,r.y+(r.height-picture.height*scale)/2,picture.width*scale,picture.height*scale);ctx.restore();}
  if(frame)ctx.drawImage(frame,r.x,r.y,r.width,r.height);ctx.restore();
 }
 const api={CONTRACT,WIDTH,HEIGHT,geometry,overlaps,spriteBounds,stationX,toysBusy,create,paint};if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowSceneAds=api;
})(typeof window==='undefined'?globalThis:window);
