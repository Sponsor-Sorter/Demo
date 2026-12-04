/* Small interactive toys, using existing illustrated game pieces. No saves,
   rewards, purchases or account state; room events use the existing local link. */
(() => {
 'use strict';
 const A='assets/generated/',pieces={train:A+'farm112/train-props.png',ball:A+'animal-care/ball.webp',bells:A+'christmas106/christmas-props.png',tower:A+'play-pieces/windmill-tower.webp',sail:A+'play-pieces/windmill-sail.webp',flower:A+'learning56/flower.webp',hen:A+'hen.webp'};
 // Stand beside each toy, leaving its movement and the watering drops visible.
 const props=[{id:'train',room:'lounge',name:'Send the toy train around its track',x:610,y:1090,w:300,h:130,approachX:260,approachY:1000},{id:'ball',room:'lounge',name:'Roll the play ball',x:1470,y:1100,w:130,h:130,approachX:1230,approachY:1080},{id:'bells',room:'lounge',name:'Play the little bells',x:2850,y:920,w:165,h:190,approachX:3100,approachY:950},{id:'windmill',room:'farm',name:'Give the little windmill a spin',x:1450,y:925,w:200,h:340,approachX:1200,approachY:1010},{id:'flowers',room:'farm',name:'Water our flowers',x:2190,y:1080,w:240,h:190,approachX:1910,approachY:1060},{id:'hens',room:'farm',name:'Scatter seed for the hens',x:3010,y:1070,w:225,h:180,approachX:2730,approachY:1080}];
 const duration={train:8500,ball:4200,bells:3200,windmill:10000,flowers:6500,hens:6500},events=new Map();let note=0;
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=t=>1-(1-clamp(t))**3;
 function trigger(id,time,direction=1,quiet=false){if(!duration[id]||!Number.isFinite(time)||![1,-1].includes(direction))return false;events.set(id,{at:time,direction});if(!quiet){if(id==='bells')window.meadowAudio?.chime([0,4,7,12][note++%4]);else window.meadowAudio?.play(id==='hens'?'chicken':'tap');}return true;}
 function progress(id,time){const e=events.get(id);return e?clamp((time-e.at)/duration[id]):1;}
 function picture(ctx,img,x,y,w,h,rotation=0){if(!img)return;ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(img,-w/2,-h,w,h);ctx.restore();}
 function shadow(ctx,x,y,w){ctx.fillStyle='#493a2430';ctx.beginPath();ctx.ellipse(x,y,w*.36,w*.085,0,0,7);ctx.fill();}
 function draw(ctx,get,room,time,reduced=false,options={}){for(const p of props.filter(p=>p.room===room&&(!options.handsOn||!['train','ball'].includes(p.id)))){
   const e=events.get(p.id),t=progress(p.id,time),running=!!e&&t<1,a=running?Math.sin(Math.PI*t):0;ctx.save();
   if(p.id==='train'){
    const phase=running?t*Math.PI*2:0,x=p.x+Math.sin(phase)*220,y=p.y+Math.cos(phase)*22,im=get(pieces.train);
    ctx.strokeStyle='#8a653b';ctx.lineWidth=9;ctx.beginPath();ctx.ellipse(p.x,p.y+18,245,55,0,0,7);ctx.stroke();ctx.strokeStyle='#d4b582';ctx.lineWidth=3;ctx.stroke();
    for(let i=0;i<22;i++){const q=i*Math.PI/11;ctx.save();ctx.translate(p.x+Math.sin(q)*245,p.y+18+Math.cos(q)*55);ctx.rotate(-q);ctx.fillStyle='#6a4b2c';ctx.fillRect(-3,-8,6,16);ctx.restore();}
    shadow(ctx,x,y+18,135);ctx.save();ctx.translate(x,y+(running&&!reduced?Math.sin(time*.035)*2:0));if(running&&Math.cos(phase)<0)ctx.scale(-1,1);if(im)ctx.drawImage(im,0,0,im.width/4,im.height/2,-82,-70,164,82);ctx.restore();
    if(running&&!reduced)for(let i=0;i<4;i++){const f=((time*.0007+i*.23)%1);ctx.fillStyle='rgba(255,248,222,'+(.38*(1-f))+')';ctx.beginPath();ctx.arc(x+35+f*38,y-60-f*80,7+f*16,0,7);ctx.fill();}
   }else if(p.id==='ball'){
    const dx=running?Math.sin(t*Math.PI)*270*e.direction:0,bounce=running&&!reduced?Math.abs(Math.sin(t*Math.PI*4))*85*(1-t):0;shadow(ctx,p.x+dx,p.y,120);picture(ctx,get(pieces.ball),p.x+dx,p.y-bounce,120,120,running?t*Math.PI*5*e.direction:0);
   }else if(p.id==='bells'){
    const im=get(pieces.bells);for(let i=0;i<3;i++){ctx.save();ctx.translate(p.x+(i-1)*56,p.y-(i===1?0:25));ctx.rotate(running&&!reduced?Math.sin(t*35+i)*.25*(1-t):0);if(im)ctx.drawImage(im,im.width/2,0,im.width/4,im.height/4,-42,-115,84,115);ctx.restore();}
    if(running){ctx.font='bold 46px serif';ctx.fillStyle='#ffdc62';ctx.fillText('♪',p.x-95,p.y-90-t*100);ctx.fillStyle='#71b4d1';ctx.fillText('♫',p.x+65,p.y-45-t*140);}
   }else if(p.id==='windmill'){
    const im=get(pieces.tower),rotor=get(pieces.sail),speed=reduced?0:time*.0002+(e?Math.min(time-e.at,duration.windmill)*.0015:0);picture(ctx,im,p.x,p.y,150,290);
    ctx.save();ctx.translate(p.x,p.y-235);ctx.rotate(speed);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);if(rotor)ctx.drawImage(rotor,-22,-140,44,150);}ctx.fillStyle='#b77c35';ctx.beginPath();ctx.arc(0,0,14,0,7);ctx.fill();ctx.restore();
   }else if(p.id==='flowers'){
    ctx.fillStyle='#8d6037';ctx.beginPath();ctx.ellipse(p.x,p.y+5,125,32,0,0,7);ctx.fill();
    for(let i=0;i<3;i++){const grow=options.handsOn?.3+.7*clamp(options.water||0):running?.72+.28*ease(t*2):1,sway=reduced?0:Math.sin(time*.0016+i)*.035;picture(ctx,get(pieces.flower),p.x+(i-1)*65,p.y,85*grow,150*grow,sway);}
    if(!options.handsOn&&running&&t<.5){for(let i=0;i<14;i++){const f=((time*.0015+i*.13)%1);ctx.fillStyle='#82d8ef';ctx.beginPath();ctx.ellipse(p.x+(i%5-2)*35,p.y-220+f*195,4,8,-.2,0,7);ctx.fill();}}if((options.handsOn?options.water>.95:running&&t>.45)){ctx.fillStyle='#ffe7a3';ctx.font='36px serif';for(let i=0;i<4;i++)ctx.fillText('✦',p.x-120+i*70,p.y-120-Math.sin((options.handsOn?time*.001:t*4)+i)*30);}
   }else if(p.id==='hens'){
    if(running){for(let i=0;i<18;i++){const f=clamp((t-.16-i*.025)*3);ctx.globalAlpha=1-f;ctx.fillStyle='#eac36c';ctx.beginPath();ctx.ellipse(p.x-95+(i%6)*36,p.y-5+Math.floor(i/6)*12,4,3,.4,0,7);ctx.fill();}ctx.globalAlpha=1;}
    for(let i=0;i<2;i++){const peck=running&&!reduced?Math.sin(t*34+i)*.12:0,dx=reduced?0:Math.sin(time*.0003+i*3)*16;shadow(ctx,p.x+(i-.5)*112+dx,p.y+i*12,100);picture(ctx,get(pieces.hen),p.x+(i-.5)*112+dx,p.y+i*12-(running&&!reduced?Math.max(0,Math.sin(t*18+i))*12:0),106,120,peck);}
   }
   // A quiet glint indicates that the illustrated object can be touched.
   if(!running){ctx.globalAlpha=reduced?.55:.35+.25*Math.sin(time*.002+p.x);ctx.fillStyle='#fff2aa';ctx.font='26px serif';ctx.fillText('✦',p.x+p.w*.34,p.y-p.h*.64);ctx.globalAlpha=1;}ctx.restore();
  }
 }
 window.meadowHubLife={pieces,props,trigger,progress,draw,clear:()=>events.clear()};
})();
