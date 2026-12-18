'use strict';
const a=require('assert/strict'),M=require('../meadow-market-littles/scene-ads.js');
(async()=>{let count=0;const check=(v,message)=>{count++;a(v,message);};
 const shape=M.geometry({room:'lounge',cam:{x:400,scale:.32},width:844,height:384});check(shape.fits,'Full frame fits landscape');check(shape.rect.width===360&&shape.rect.height===100);
 check(!M.geometry({room:'lounge',cam:{x:1900,scale:.6},width:320,height:720}).fits,'No cropped banner on narrow phone');check(M.geometry({room:'kitchen',cam:{x:0,scale:1},width:844,height:384})===null);
 check(M.geometry({room:'farm',cam:{x:NaN,scale:1},width:844,height:384})===null);
 check(M.geometry({room:'farm',cam:{x:400,scale:.6},width:1280,height:720}).ground===480,'Billboard posts meet the actual farm ground on taller screens');
 const clearWall=M.geometry({room:'lounge',cam:{x:538,scale:.32},width:844,height:384,clearLayout:true});
 check(clearWall.fits,'Native compact landscape fits the complete frame in the reserved wall');
 check(clearWall.local.x/.32+538>=1470&&(clearWall.local.x+360)/.32+538<=2600,'Frame stays between the original easel and window');
 check(!M.geometry({room:'lounge',cam:{x:400,scale:.25},width:844,height:300,clearLayout:true}).fits,'No banner covers artwork when the entire frame cannot fit');
 const smallPicture=M.geometry({room:'lounge',cam:{x:400,scale:.25},width:844,height:300,clearLayout:true});
 check(smallPicture.decor.width<360&&smallPicture.decor.x/.25+400>=1470&&(smallPicture.decor.x+smallPicture.decor.width)/.25+400<=2600,'Unsupported small screens keep a proportionate ordinary picture inside the same clear wall');
 for(const scale of [.325,.64]){const board=M.geometry({room:'farm',cam:{x:1000,scale},width:1600,height:1200*scale,clearLayout:true});check(Math.abs(board.ground-board.local.y-board.local.height-88)<.001,'Billboard has proportionate supports on phone and tablet');}
 const phoneBoard=M.geometry({room:'farm',cam:{x:591,scale:.32},width:797,height:384,clearLayout:true});check(phoneBoard.fits&&!M.overlaps(phoneBoard.rect,{x:731,y:164,width:54,height:54}), 'Native-sized billboard clears the ordinary right walking control');
 for(const [width,height] of [[797,384],[844,390],[812,390],[896,414]]){
  const scale=height/1200;
  const card=x=>M.geometry({room:'farm',cam:{x,scale},width,height,clearLayout:true});
  const atDoor=card(0),arrow={x:width-68,y:height/2-27,width:54,height:54};
  check(atDoor.fits&&!M.overlaps(atDoor.rect,arrow)&&!M.overlaps(atDoor.creative,arrow,18),'Farm entry has a safe, complete billboard before walking');
  check(atDoor.creative.width===320&&atDoor.creative.height===50&&atDoor.local.y+100+6<=545*scale,'Native banner stays whole above the rotating sails');
  const maxPan=3600-width/scale,far=card(maxPan),games={x:12,y:88,width:145,height:48};
  check(far.local.x<atDoor.local.x,'Billboard must move with the scenery');
  for(let i=0;i<=20;i++){
   const pos=card(maxPan*i/20);
   check(pos.fits&&!M.overlaps(pos.rect,arrow)&&!M.overlaps(pos.rect,games)&&!M.overlaps(pos.creative,games,18),'All games and walk controls clear for whole pan');
   check(Math.abs(pos.local.x-(atDoor.local.x+(far.local.x-atDoor.local.x)*i/20))<.001,'Constant pan without jumps');
   check(Math.abs(pos.decor.x-pos.local.x)<.001&&pos.decor.y===pos.local.y,'Ordinary picture matches the banner location');
  }
 }
 check(!M.overlaps(phoneBoard.local,{x:(1450-591-145)*.32,y:(925-380)*.32,width:290*.32,height:380*.32},6),'The complete native frame clears the full windmill sail sweep');
 const sprite={x:100,y:200,unit:2,width:20,height:30,originX:5,footY:25};
 a.deepEqual(M.spriteBounds(sprite),{x:90,y:150,width:40,height:60});count++;
 a.deepEqual(M.spriteBounds({...sprite,flip:true}),{x:70,y:150,width:40,height:60});count++;
 a.deepEqual(M.spriteBounds({...sprite,bend:.5}),{x:90,y:175,width:40,height:30});count++;
 const turn=M.spriteBounds({...sprite,lean:Math.PI/2});check(Math.abs(turn.x-90)<.001&&Math.abs(turn.y-190)<.001&&Math.abs(turn.width-60)<.001&&Math.abs(turn.height-40)<.001,'Leaning farmer bounds follow the actual drawing transform');
 check(M.spriteBounds({...sprite,unit:NaN})===null&&M.spriteBounds({...sprite,bend:1})===null,'Invalid drawing geometry never authorizes an advertisement');
 const person=M.spriteBounds({x:398,y:298,unit:.5,width:100,height:170,originX:50,footY:170}),wall={x:280,y:67,width:360,height:100};
 check(M.overlaps(wall,{x:338,y:153,width:120,height:145},18)&&!M.overlaps(wall,person,6),'Actual sprite clears the wall where the former fixed box falsely hid it');
 const compactFarm=M.geometry({room:'farm',cam:{x:400,scale:.325},width:844,height:390});check(!M.overlaps(compactFarm.rect,{x:306.28,y:190.125,width:65,height:110.5},18),'Compact billboard clears the actual windmill touch target');
 check(M.stationX(785,844)===759,'The outside doorway stays reachable at the landscape right edge');check(M.stationX(25,844)===85);check(M.stationX(-1,844)===null);check(M.stationX(845,844)===null);
 check(!M.toysBusy({items:[],bubbles:[]},'lounge'));check(M.toysBusy({items:[],bubbles:[{room:'lounge'}]},'lounge'),'Floating bubble targets cannot sit behind a native ad');const toy={room:'lounge',owner:null,vx:100,vy:0,vz:0};check(M.toysBusy({items:[toy],bubbles:[]},'lounge'));check(!M.toysBusy({items:[toy],bubbles:[]},'farm'));check(M.toysBusy(null,'farm'),'Unknown toy state fails closed');
 let time=100000,c={allowed:true,home:true,demoOnly:false},s={open:true,visible:true,room:'lounge',rect:shape.rect},calls=[],height=0;
 const ads={beginSceneBanners:async()=>({contract:M.CONTRACT,owner:'native-owner',width:360,height:100}),setSceneBannerState:async x=>{calls.push(x);}};
 const controller=M.create({ads,conditions:()=>c,scene:()=>s,now:()=>time,homeHeight:n=>{height=n;}});check(await controller.start());check(calls.at(-1).mode==='lounge');
 const initial=calls.length;controller.update();check(calls.length===initial,'No duplicate refresh/frame requests');time+=500;controller.update();check(calls.length===initial+1,'Native visibility lease renews');
 s={...s,visible:false};controller.update();check(calls.at(-1).mode==='idle','Movement removes native click target');
 s={...s,visible:true,room:'farm'};controller.update();check(calls.at(-1).mode==='farm','One native view changes room');
 c={...c,allowed:false};controller.update();check(calls.at(-1).mode==='none','VIP/consent/server suppression destroys ads');
 controller.visible({kind:'scene',height:500});check(height===0,'Stale SDK callback never adds padding or authorizes an ad');
 c={...c,allowed:true};s={open:false,visible:false};controller.update();check(calls.at(-1).mode==='home','Existing home banner remains supported');controller.visible({kind:'home',height:72});check(height===72);
 const homeCalls=calls.length;controller.hidden();controller.update();check(calls.length===homeCalls+1&&calls.at(-1).mode==='home','A native pause/resize dismissal can recover the home banner');
 s={open:true,visible:false};controller.update();controller.visible({kind:'home',height:72});check(height===0,'Stale home ad cannot cover hub');
 s={...s,visible:true,room:'farm',rect:shape.rect};controller.unavailable();const before=calls.length;controller.update();check(calls.length===before,'SDK failure backs off');c.allowed=false;controller.update();check(calls.at(-1).mode==='none','VIP suppression bypasses retry wait');
 check(calls.every((x,i)=>i===0||x.sequence>calls[i-1].sequence),'Every native state is strictly ordered');
 controller.dispose();check(calls.at(-1).mode==='none');const end=calls.length;controller.update();check(calls.length===end);
 let release;const stale=M.create({ads:{...ads,beginSceneBanners:()=>new Promise(r=>release=r)},conditions:()=>c,scene:()=>s});const pending=stale.start();stale.dispose();release({contract:M.CONTRACT,owner:'old',width:360,height:100});check(await pending===false,'Old page initialization cannot resurrect ads');
 console.log(count+' scene ad lifecycle/geometry assertions PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});
