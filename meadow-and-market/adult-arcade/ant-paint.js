/* Original articulated ant artwork. Six animated legs, glossy bodies and tactile farm armour. */
(() => {
  'use strict';
  let antSkin;const palette=[['bronze','#bc7950','#593423'],['honey','#daa452','#71441f'],['forest','#839953','#3c542c'],['plum','#a5796d','#5b343d'],['gold','#d9b05c','#8c6331'],['rust','#b96a4e','#673c2b']];
  function oval(c,x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
  function shine(c,x,y,rx,ry,light,base,dark){const g=c.createRadialGradient(x-rx*.33,y-ry*.4,rx*.07,x,y,rx*1.3);g.addColorStop(0,light);g.addColorStop(.4,base);g.addColorStop(1,dark);oval(c,x,y,rx,ry,g,dark,Math.max(1.5,rx*.055));c.save();c.globalAlpha=.42;oval(c,x-rx*.3,y-ry*.42,rx*.29,ry*.14,'#ffffff');c.restore();}
  function star(c,x,y,r,colour,rotation=0){c.save();c.translate(x,y);c.rotate(rotation);c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.44:r;i?c.lineTo(Math.cos(a)*k,Math.sin(a)*k):c.moveTo(Math.cos(a)*k,Math.sin(a)*k);}c.closePath();c.fillStyle=colour;c.fill();c.restore();}
  function ant(c,a,time,{boss=false,type='',stage=''}={}){
    const r=a.r,walk=a.walk??time*8,recoil=a.recoil||0;
    c.save();c.translate(a.x,a.y);oval(c,0,r*.2,r*1.65,r*.62,'rgba(55,36,15,.22)');c.scale(a.dir||1,1);c.translate(0,Math.sin(walk*2)*r*.035);c.scale(1+recoil*.08,1-recoil*.12);
    // Six jointed legs, alternating support tripods, attached to the thorax.
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const hip=(.08+i*.25)*r,phase=walk+i*Math.PI*.8+(side===1?Math.PI:0),stride=Math.sin(phase)*r*.36,lift=Math.max(0,Math.cos(phase))*r*.12;
      const kneeX=hip+(-.6+i*.4)*r+stride*.4,kneeY=side*r*.78,footX=hip+(-1+i*.8)*r+stride,footY=side*(r*1.17-lift);
      c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(hip,side*r*.16);c.lineTo(kneeX,kneeY);c.lineTo(footX,footY);c.strokeStyle='#4f2e1c';c.lineWidth=r*.11;c.stroke();c.strokeStyle='#bc8554';c.lineWidth=r*.045;c.stroke();oval(c,kneeX,kneeY,r*.07,r*.07,'#78502b');
    }
    if(antSkin)c.drawImage(antSkin,-r*1.7,-r*.68,r*3.4,r*1.36);
    // Antennae move independently of the generated body plate.
    c.strokeStyle='#654324';c.lineWidth=r*.045;c.lineCap='round';for(const side of [-1,1]){c.beginPath();c.moveTo(r*1.2,side*r*.15);c.quadraticCurveTo(r*1.55,side*r*.58,r*(1.85+Math.sin(walk*.4)*.04),side*r*.64);c.stroke();}
    if(a.armoured||boss&&type==='acorn'&&stage==='shield'){
      const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#b5c36f');g.addColorStop(.45,'#6f8d3c');g.addColorStop(1,'#344c27');oval(c,-r*.52,0,r*.91,r*.64,g,'#344323',r*.035);
      c.strokeStyle='#d0d89d';c.lineWidth=r*.025;c.beginPath();c.moveTo(-r*1.34,0);c.quadraticCurveTo(-r*.5,-r*.12,r*.27,0);c.stroke();for(const y of [-.28,.28]){c.beginPath();c.moveTo(-r*.88,0);c.lineTo(-r*.57,y*r);c.moveTo(-r*.35,0);c.lineTo(-r*.07,y*r);c.stroke();}
      c.strokeStyle='#80512b';c.lineWidth=r*.09;c.beginPath();c.moveTo(-r*.53,-r*.63);c.lineTo(-r*.53,r*.63);c.stroke();for(const y of [-.4,.4])shine(c,-r*.53,y*r,r*.09,r*.1,'#ffedb4','#bb934f','#745027');
      if(a.hp<a.maxHp){c.strokeStyle='#fff1c4';c.lineWidth=r*.045;c.beginPath();c.moveTo(-r*1.1,-r*.25);c.lineTo(-r*.7,0);c.lineTo(-r*.84,r*.32);c.stroke();}
    }
    if(boss&&type==='acorn'){oval(c,r*.93,-r*.45,r*.4,r*.16,'#9d7139','#5d4025',r*.04);c.strokeStyle='#5d4025';c.lineWidth=r*.06;c.beginPath();c.moveTo(r*.9,-r*.5);c.lineTo(r*.82,-r*.7);c.stroke();}
    if(boss&&type==='tickle'&&stage==='shield'){const pulse=1+Math.sin(time*5)*.03;oval(c,-r*.2,0,r*.68*pulse,r*.5*pulse,'rgba(245,202,112,.48)','#f3d083',r*.04);}
    if(!boss&&a.armoured)for(let i=0;i<a.maxHp;i++)oval(c,(-a.maxHp*.12+i*.24)*r,-r*1.4,r*.07,r*.07,i<a.hp?'#fff0ba':'#8b7750','#654724',r*.025);
    c.restore();
  }
  function acorn(c,p,time,maxHp){
    const r=p.r,pulse=1+Math.sin(time*4+p.index)*.045;c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);c.shadowColor='#fff59b';c.shadowBlur=12;oval(c,0,0,r*.95,r*.95,'rgba(255,242,156,.24)');c.shadowBlur=0;shine(c,0,r*.09,r*.62,r*.73,'#fff4ac',p.hp===maxHp?'#e5b34b':'#eccc6b','#a46c2d');oval(c,0,-r*.4,r*.74,r*.3,'#b77f34','#80562a',2);c.strokeStyle='#e7c378';c.lineWidth=2;for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(i*r*.28-r*.1,-r*.52);c.lineTo(i*r*.28+r*.12,-r*.24);c.stroke();}c.strokeStyle='#80562a';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(0,-r*.62);c.lineTo(r*.14,-r*.84);c.stroke();if(p.hp<maxHp){c.strokeStyle='#fff8d4';c.lineWidth=3;c.beginPath();c.moveTo(-r*.2,0);c.lineTo(r*.1,r*.17);c.lineTo(-r*.05,r*.44);c.stroke();}c.restore();
  }
  function bubble(c,p,time){const r=p.r*(1+Math.sin(time*2+p.index)*.035);c.save();c.translate(p.x,p.y);const g=c.createRadialGradient(-r*.3,-r*.4,r*.05,0,0,r);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(.24,'rgba(232,247,255,.08)');g.addColorStop(.76,'rgba(183,213,255,.18)');g.addColorStop(1,'rgba(255,188,226,.72)');oval(c,0,0,r,r,g,'#fff9ef',2.7);c.lineWidth=3;c.strokeStyle='#b7e6ff';c.beginPath();c.arc(0,0,r*.9,.2,2.5);c.stroke();c.strokeStyle='#fffef4';c.lineWidth=4.5;c.lineCap='round';c.beginPath();c.arc(-r*.05,-r*.04,r*.69,3.65,4.62);c.stroke();oval(c,r*.37,-r*.47,r*.13,r*.08,'#fffdf9');if(p.hp>1)oval(c,0,0,r*.68,r*.68,'rgba(255,255,255,.02)','rgba(255,255,255,.55)',1.5);c.restore();}
  function splat(c,p){
    c.save();c.translate(p.x,p.y);c.rotate(p.rotation);c.globalAlpha=Math.min(1,p.life/1.7)*.9;
    if(p.big){for(let i=0;i<6;i++){const a=i*Math.PI/3;c.save();c.rotate(a);oval(c,p.r*.48,0,p.r*.8,p.r*.27,palette[i][1],palette[i][2],1.5);c.restore();}oval(c,0,0,p.r*.32,p.r*.32,'#fff39c');}
    else{const seed=p.seed; c.beginPath();for(let i=0;i<40;i++){const a=i*Math.PI/20,r=p.r*(.67+.18*Math.sin(i*2.3+seed)+.12*Math.cos(i*1.7+seed));i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r*.7):c.moveTo(Math.cos(a)*r,Math.sin(a)*r*.7);}c.closePath();c.fillStyle=palette[p.colour][1];c.fill();c.strokeStyle=palette[p.colour][2];c.lineWidth=1.5;c.stroke();c.globalAlpha*=.6;oval(c,-p.r*.15,-p.r*.13,p.r*.3,p.r*.07,'#fffce8');}c.restore();
  }
  function draw(c,game){
    c.clearRect(0,0,game.width,game.height);for(const p of game.splats)splat(c,p);for(const a of game.ants)ant(c,a,game.elapsed);
    if(game.boss&&game.boss.stage!=='splash'){
      const b=game.boss;c.save();c.globalAlpha=.15+Math.sin(game.elapsed*3)*.025;oval(c,b.x,b.y,b.r*1.9,b.r*1.35,'#fff6b7');c.restore();ant(c,{...b,colour:{acorn:3,bubble:4,tickle:5}[b.type]},game.elapsed,{boss:true,type:b.type,stage:b.stage});
      for(const p of game.parts())b.type==='acorn'?acorn(c,p,game.elapsed,b.maxPartHp):bubble(c,p,game.elapsed);
      if(b.type==='tickle'&&b.stage==='shield'){const progress=b.tickle/b.tickleGoal;c.strokeStyle='rgba(107,75,40,.45)';c.lineWidth=10;c.lineCap='round';c.beginPath();c.arc(b.x-b.r*.2,b.y,b.r*.79,-Math.PI/2,Math.PI*1.5);c.stroke();if(progress>0){c.strokeStyle='#fff59a';c.beginPath();c.arc(b.x-b.r*.2,b.y,b.r*.79,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);c.stroke();}}
    }
    for(const p of game.particles){c.save();c.globalAlpha=Math.min(1,p.life*2.8);if(p.star)star(c,p.x,p.y,p.r*1.45,'#fff39b',p.angle);else oval(c,p.x,p.y,p.r,p.r*.8,palette[p.colour][1]);c.restore();}
  }
  globalThis.meadowAdultBugPaint={draw,setSkin:image=>{antSkin=image;}};
})();
