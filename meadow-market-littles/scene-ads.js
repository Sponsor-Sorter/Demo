/* One intact SDK banner, fitted to a stationary farm fixture. Never a canvas ad texture. */
(function(root){'use strict';
 const CONTRACT='littles-scene-banner-v1',WIDTH=360,HEIGHT=100;
 const overlaps=(a,b,gap=0)=>a.x<b.x+b.width+gap&&a.x+a.width>b.x-gap&&a.y<b.y+b.height+gap&&a.y+a.height>b.y-gap;
 const stationX=(x,width)=>!Number.isFinite(x)||!Number.isFinite(width)||width<194||x<0||x>width?null:Math.max(85,Math.min(width-85,x));
 function toysBusy(model,room){if(!model||!Array.isArray(model.items)||!Array.isArray(model.bubbles))return true;return model.bubbles.some(b=>b.room===room)||model.items.some(i=>i.room===room&&(!!i.owner||i.pouring===true||[i.vx,i.vy,i.vz].some(v=>!Number.isFinite(v)||Math.abs(v)>5)));}
 function geometry({room,cam,width,height,offsetX=0,offsetY=0,viewportWidth=width,viewportHeight=height}){
  if(!['lounge','farm'].includes(room)||![cam?.x,cam?.scale,width,height,offsetX,offsetY,viewportWidth,viewportHeight].every(Number.isFinite)||cam.scale<=0)return null;
  const x=((room==='lounge'?1960:1760)-cam.x)*cam.scale-WIDTH/2,y=(room==='lounge'?190:210)*cam.scale;
  const rect={x:x+offsetX,y:y+offsetY,width:WIDTH,height:HEIGHT,viewportWidth,viewportHeight};
  const fits=x>=12&&x+WIDTH<=width-12&&y>=58&&y+HEIGHT<height*.66&&y+HEIGHT<=height-24;
  return {rect,local:{x,y,width:WIDTH,height:HEIGHT},ground:800*cam.scale,fits};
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
  if(!shape)return;const r=shape.local;
  ctx.save();if(room==='farm'){const bottom=r.y+r.height,ground=Math.max(bottom+24,shape.ground);for(const x of [r.x+38,r.x+r.width-46]){ctx.fillStyle='#5a361d';ctx.fillRect(x,bottom-7,10,ground-bottom+7);ctx.fillStyle='#ba8145';ctx.fillRect(x+2,bottom-7,5,ground-bottom+5);}ctx.fillStyle='#3b522e66';ctx.beginPath();ctx.ellipse(r.x+r.width/2,ground,r.width*.40,5,0,0,7);ctx.fill();}
  ctx.fillStyle='#fff6df';ctx.fillRect(r.x+17,r.y+17,r.width-34,r.height-30);
  if(picture){ctx.save();ctx.beginPath();ctx.rect(r.x+19,r.y+20,r.width-38,r.height-40);ctx.clip();const scale=Math.max((r.width-38)/picture.width,(r.height-40)/picture.height);ctx.drawImage(picture,r.x+(r.width-picture.width*scale)/2,r.y+(r.height-picture.height*scale)/2,picture.width*scale,picture.height*scale);ctx.restore();}
  if(frame)ctx.drawImage(frame,r.x,r.y,r.width,r.height);ctx.restore();
 }
 const api={CONTRACT,WIDTH,HEIGHT,geometry,overlaps,stationX,toysBusy,create,paint};if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowSceneAds=api;
})(typeof window==='undefined'?globalThis:window);
