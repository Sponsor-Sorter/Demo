/* One owned animation loop; real pointer sweeps, separated cut sprites and gentle endless retries. */
(() => {
  'use strict';
  const core=window.meadowHarvestJourneyCore,base='assets/generated/harvest-slice/';
  let dialog,session=null,completed=()=>{},level=()=>1;
  const roundLevel=()=>Math.max(1,Math.min(9,Number(level())||1));
  const helperInfo={rush:["Sunshine rush","sun-hat"],breeze:["Gentle leaf breeze","soft-leaves"],grow:["Big harvest","harvest-basket"]};
  const sound=id=>window.meadowAudio?.play(id),voice=id=>{
    const key=id.startsWith('slice-jay-')?id.replace('slice-jay-','harvest113-jay-'):id;
    if(window.meadowApprovedVoices?.clips[key])return window.meadowAudio?.speak(key);
    if(!id.startsWith('harvest113-'))return window.meadowAudio?.speak(id);
  };
  function image(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not load harvest artwork'));img.src=url;});}
  function close(){
    if(session){session.abort.abort();cancelAnimationFrame(session.frame);session.resize.disconnect();session=null;}
    window.meadowAudio?.stopVoice();dialog?.close();
  }
  async function open(){
    close();
    if(!dialog){dialog=document.createElement('dialog');dialog.className='hj-dialog'+(Number(window.meadowWeeklyFair?.getQualityBuild?.())>=136?' hj-stable-results':'');dialog.setAttribute('aria-label','Harvest Slice');document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});}
    dialog.innerHTML='<main class="hj-scene"><header class="hj-header"><img src="assets/generated/guides/jay.webp" alt="Farmer Jay"><h2>Harvest Slice</h2><div class="hj-count" aria-live="polite"><span data-hj-count>0</span><small> / 12</small></div><button data-hj-help aria-label="Hear how to slice">🔊</button><button data-hj-pause aria-label="Pause game">Ⅱ</button><button data-hj-close aria-label="Back to games">×</button></header><div class="hj-field"><canvas aria-hidden="true"></canvas><div class="hj-fruit-controls" role="group" aria-label="Flying fruit and vegetables"></div><div class="hj-swipe-hint" aria-hidden="true">☝</div><p class="hj-combo" aria-live="polite"></p></div><footer class="hj-counter"><div class="hj-basket"><div class="hj-collected"></div><img src="assets/generated/play-pieces/harvest-basket.webp" alt="Harvest basket"></div><div class="hj-progress"><span data-hj-message>Swipe across the fruit and vegetables!</span><div role="progressbar" aria-label="Harvest bowl" aria-valuemin="0" aria-valuemax="12" aria-valuenow="0"><i></i></div></div></footer><section class="hj-overlay"><div class="hj-paper hj-intro"><small>FARMER JAY’S HARVEST</small><h2>Let’s slice the harvest!</h2><img class="hj-demo" src="'+base+'preview.webp" alt="Fruit tossed into the air and sliced with a finger swipe"><p>Swipe your finger through the flying fruit and vegetables.<br>Fill a few baskets. Look out for glowing farm helpers!</p><div class="hj-levels" aria-label="Choose harvest challenge"><button data-level="1">Little harvest</button><button data-level="5">Growing harvest</button><button data-level="9">Big harvest</button></div><p class="hj-helper-guide">Sunny hat: speedy throws · Leaves: slow fruit · Basket: bigger fruit</p><button class="hj-primary" data-hj-start disabled>Getting the harvest ready…</button><button class="hj-secondary" data-hj-intro-close>No thanks</button></div></section></main>';
    dialog.querySelector('.hj-swipe-hint').hidden=true;dialog.showModal();
    const scene=dialog.querySelector('.hj-scene'),field=dialog.querySelector('.hj-field'),canvas=field.querySelector('canvas'),context=canvas.getContext('2d'),abort=new AbortController();
    const s={abort,scene,field,canvas,context,challenge:roundLevel(),helpers:{},game:null,phase:'loading',finger:null,trail:[],buttons:new Map(),frame:0,last:0,finishIn:0,comboUntil:0,comboCount:0,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,resize:new ResizeObserver(()=>resize(s))};
    session=s;s.resize.observe(field);
    const choose=n=>{s.challenge=n;const band=n<4?1:n<7?5:9;for(const b of dialog.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',Number(b.dataset.level)===band?'true':'false');};
    choose(s.challenge);
    for(const b of dialog.querySelectorAll('[data-level]'))b.addEventListener('click',()=>choose(Number(b.dataset.level)),{signal:abort.signal});
    const listen=(node,event,fn)=>node.addEventListener(event,fn,{signal:abort.signal});
    listen(dialog.querySelector('[data-hj-close]'),'click',close);listen(dialog.querySelector('[data-hj-intro-close]'),'click',close);
    listen(dialog.querySelector('[data-hj-help]'),'click',()=>{if(s.phase==='playing'||s.phase==='intro')voice('slice-jay-intro');});
    listen(dialog.querySelector('[data-hj-pause]'),'click',()=>pause(s));
    listen(document,'visibilitychange',()=>{if(document.hidden){window.meadowAudio?.stopVoice();pause(s);}});
    listen(scene,'pointerdown',e=>{
      if(s.phase!=='playing'||s.finger||e.button>0||e.isPrimary===false||e.target.closest?.('.hj-header,.hj-overlay'))return;
      e.preventDefault();scene.setPointerCapture?.(e.pointerId);const p=point(s,e);s.finger={id:e.pointerId,...p};s.trail=[{...p,t:performance.now()}];s.comboCount=0;
    });
    listen(scene,'pointermove',e=>{
      if(s.phase!=='playing'||s.finger?.id!==e.pointerId)return;e.preventDefault();
      const samples=e.getCoalescedEvents?.()||[e];for(const sample of samples.length?samples:[e]){
        const p=point(s,sample),hits=s.game.slice(s.finger,p);s.finger={id:e.pointerId,...p};s.trail.push({...p,t:performance.now()});if(hits.length)cut(s,hits);
      }
    });
    const end=e=>{if(s.finger?.id===e.pointerId){if(e.type==='pointerup'&&s.phase==='playing'){const hits=s.game.slice(s.finger,point(s,e));if(hits.length)cut(s,hits);}s.finger=null;s.comboCount=0;}};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(scene,event,end);
    try{
      const [atlas,layout,...helperImages]=await Promise.all([image(base+'produce-atlas.webp'),fetch(base+'atlas.json').then(r=>{if(!r.ok)throw Error('Artwork layout unavailable');return r.json();}),...Object.values(helperInfo).map(h=>image('assets/generated/play-pieces/'+h[1]+'.webp'))]);
      Object.keys(helperInfo).forEach((key,i)=>s.helpers[key]=helperImages[i]);
      if(session!==s)return;
      if(layout.width!==atlas.naturalWidth||layout.height!==atlas.naturalHeight||!Array.isArray(layout.frames)||layout.frames.length!==6||layout.frames.some(row=>!Array.isArray(row)||row.length!==3||row.some(r=>![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.x<0||r.y<0||r.w<=0||r.h<=0||r.x+r.w>layout.width||r.y+r.h>layout.height)))throw Error('Artwork layout mismatch');
      s.atlas=atlas;s.frames=layout.frames;s.phase='intro';
      const start=dialog.querySelector('[data-hj-start]');start.disabled=false;start.textContent='Let’s play';listen(start,'click',()=>startRound(s));start.focus({preventScroll:true});
    }catch{
      if(session!==s)return;dialog.querySelector('.hj-paper').innerHTML='<h2>The harvest is still loading</h2><p>Please try again when your connection is ready. Your progress is safe.</p><button class="hj-primary" data-retry>Try again</button><button class="hj-secondary" data-close>Back to games</button>';listen(dialog.querySelector('[data-retry]'),'click',open);listen(dialog.querySelector('[data-close]'),'click',close);
    }
  }
  function point(s,e){const box=s.field.getBoundingClientRect();return {x:e.clientX-box.left,y:e.clientY-box.top};}
  function resize(s){
    if(session!==s)return;const box=s.field.getBoundingClientRect();if(!box.width||!box.height)return;
    const ratio=Math.min(2,devicePixelRatio||1),width=Math.round(box.width*ratio),height=Math.round(box.height*ratio);
    if(s.width===box.width&&s.height===box.height&&s.canvas.width===width&&s.canvas.height===height)return;
    s.canvas.width=width;s.canvas.height=height;s.context.setTransform(ratio,0,0,ratio,0,0);s.width=box.width;s.height=box.height;
    s.game?.resize(box.width,box.height);s.finger=null;s.trail=[];
  }
  function startRound(s){
    if(session!==s||!['intro','won'].includes(s.phase))return;
    if(window.meadowLittlesAccess?.begin('harvest_slice',close)===false)return;
    resize(s);s.game=new core.Game(s.width,s.height,{level:s.challenge});const goal=s.game.goal;s.phase='playing';s.scene.classList.add('hj-playing');s.last=0;s.finger=null;s.trail=[];s.comboCount=0;s.buttons.forEach(n=>n.remove());s.buttons.clear();dialog.querySelector('.hj-overlay')?.remove();resetCollected(s);s.stageShown=false;const combo=dialog.querySelector('.hj-combo');combo.textContent='';combo.classList.remove('hj-pop');dialog.querySelector('.hj-count small').textContent=' / '+goal;dialog.querySelector('[role=progressbar]').setAttribute('aria-valuemax',goal);update(s);voice('slice-jay-intro');cancelAnimationFrame(s.frame);s.frame=requestAnimationFrame(now=>tick(s,now));
  }
  function pause(s){
    if(session!==s||!['playing','finishing'].includes(s.phase))return;
    s.resumePhase=s.phase;s.phase='paused';s.scene.classList.remove('hj-playing');s.game.paused=true;s.finger=null;s.trail=[];cancelAnimationFrame(s.frame);s.frame=0;s.buttons.forEach(b=>b.disabled=true);window.meadowAudio?.stopVoice();
    const overlay=document.createElement('section');overlay.className='hj-overlay';overlay.innerHTML='<div class="hj-paper"><h2>A little pause</h2><p>Your harvest will wait for you.</p><button class="hj-primary" data-resume>Keep playing</button><button class="hj-secondary" data-done>Back to games</button></div>';dialog.querySelector('.hj-scene').append(overlay);
    overlay.querySelector('[data-done]').onclick=close;overlay.querySelector('[data-resume]').onclick=()=>{if(document.hidden)return;overlay.remove();s.phase=s.resumePhase;s.scene.classList.add('hj-playing');s.game.paused=false;s.last=0;s.frame=requestAnimationFrame(t=>tick(s,t));};
  }
  function update(s){
    dialog.querySelector('[data-hj-count]').textContent=s.game.stageHits;
    dialog.querySelector('.hj-count small').textContent=' / '+s.game.stageGoal;
    const meter=dialog.querySelector('[role=progressbar]');meter.setAttribute('aria-label','Basket '+(s.game.stage+1)+' of '+s.game.plan.goals.length);meter.setAttribute('aria-valuemax',s.game.stageGoal);meter.setAttribute('aria-valuenow',s.game.stageHits);meter.firstElementChild.style.width=s.game.stageHits/s.game.stageGoal*100+'%';
    const name=s.game.effect?helperInfo[s.game.effect][0]+' · '+Math.ceil(s.game.effectIn)+'s':'Swipe the flying harvest!';
    dialog.querySelector('[data-hj-message]').textContent='Basket '+(s.game.stage+1)+' of '+s.game.plan.goals.length+' · '+name;
    s.scene.dataset.helper=s.game.effect||'';
  }
  function resetCollected(s){
    const collected=dialog.querySelector('.hj-collected');s.collectCursor=0;
    if(!s.collectors){s.collectors=Array.from({length:14},()=>{const p=document.createElement('canvas');p.width=64;p.height=64;p.paint=p.getContext('2d',{willReadFrequently:true});collected.append(p);return p;});}
    for(const p of s.collectors){p.hidden=true;p.paint.clearRect(0,0,64,64);}
  }
  function cut(s,hits){
    sound('harvest');const produce=hits.filter(f=>!f.helper);s.comboCount+=produce.length;
    const helper=hits.find(f=>f.helper);if(helper){sound('upgrade');voice('harvest113-jay-'+helper.helper);}
    if(s.comboCount>=2||helper){const combo=dialog.querySelector('.hj-combo');combo.textContent=helper?helperInfo[helper.helper][0]+'!':s.comboCount===2?'Double slice!':'Rainbow slice!';combo.classList.remove('hj-pop');void combo.offsetWidth;combo.classList.add('hj-pop');}
    for(const f of produce){const p=s.collectors[s.collectCursor++%s.collectors.length];p.hidden=false;p.style.setProperty('--fruit-turn',(f.id%5-2)*12+'deg');const r=s.frames[f.type][1],scale=58/Math.max(r.w,r.h);p.paint.clearRect(0,0,64,64);p.paint.drawImage(s.atlas,r.x,r.y,r.w,r.h,(64-r.w*scale)/2,(64-r.h*scale)/2,r.w*scale,r.h*scale);}
    update(s);if(s.game.phase!=='playing'){s.phase='finishing';s.finishIn=.9;s.finger=null;s.trail=[];s.buttons.forEach(b=>b.disabled=true);}
  }
  function freshClicks(overlay){
    let fresh=false;overlay.addEventListener('pointerdown',()=>fresh=true,true);overlay.addEventListener('click',e=>{if(e.detail>0&&!fresh){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
  function basket(s){
    s.phase='basket';s.scene.classList.remove('hj-playing');s.buttons.forEach(b=>b.disabled=true);sound('reward');window.meadowAudio?.stopVoice();voice('harvest113-jay-next');
    const overlay=document.createElement('section');overlay.className='hj-overlay';overlay.innerHTML='<div class="hj-paper hj-basket-ready"><img class="hj-full-basket" src="assets/generated/play-pieces/harvest-basket.webp" alt="A full harvest basket"><h2>One lovely basket ready!</h2><div class="hj-basket-stars" aria-hidden="true">★ ★ ★</div><p>Basket '+(s.game.stage+1)+' of '+s.game.plan.goals.length+' filled.<br>More lovely fruit is ready!</p><button class="hj-primary" data-next>Next basket</button><button class="hj-secondary" data-leave>Take a break</button></div>';
    freshClicks(overlay);s.scene.append(overlay);
    overlay.querySelector('[data-leave]').onclick=close;
    overlay.querySelector('[data-next]').onclick=()=>{if(session!==s||!s.game.nextStage())return;overlay.remove();s.phase='playing';s.scene.classList.add('hj-playing');resetCollected(s);s.last=0;s.finger=null;s.trail=[];s.comboCount=0;update(s);s.frame=requestAnimationFrame(t=>tick(s,t));};
  }
  function sprite(s,p,column=0){
    if(p.helper){const c=s.context,im=s.helpers[p.helper],pulse=1+Math.sin(s.game.elapsed*5)*.08;c.save();c.translate(p.x,p.y);c.rotate(p.angle*.4);c.shadowColor='#fff29b';c.shadowBlur=s.reduced?0:24;c.fillStyle='#fff4b9';c.beginPath();c.arc(0,0,p.r*pulse,0,Math.PI*2);c.fill();c.shadowBlur=0;c.drawImage(im,-p.r,-p.r,p.r*2,p.r*2);c.restore();return;}
    const c=s.context,r=s.frames[p.type][column],whole=s.frames[p.type][0],scale=p.r*2.1/Math.max(whole.w,whole.h),w=r.w*scale,h=r.h*scale;
    c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha=p.life===undefined?1:Math.min(1,p.life*2);c.drawImage(s.atlas,r.x,r.y,r.w,r.h,-w/2,-h/2,w,h);c.restore();
  }
  function tick(s,now){
    if(session!==s)return;const dt=s.last?Math.min(.05,(now-s.last)/1000):0;s.last=now;
    if(['playing','finishing'].includes(s.phase))s.game.step(dt);
    const c=s.context;c.clearRect(0,0,s.width,s.height);
    for(const p of s.game.pieces)sprite(s,p,p.column);
    for(const f of s.game.fruit)sprite(s,f);
    c.save();for(const p of s.game.drops){c.globalAlpha=Math.min(1,p.life*2);c.fillStyle=p.color;c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*1.5,0,0,Math.PI*2);c.fill();}c.restore();
    s.trail=s.trail.filter(p=>now-p.t<190).slice(-36);
    if(s.trail.length>1){c.save();c.lineCap='round';c.lineJoin='round';c.shadowColor='#ffe978';c.shadowBlur=s.reduced?0:12;c.strokeStyle='#ffe367';c.lineWidth=10;c.beginPath();s.trail.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.shadowBlur=0;c.strokeStyle='#fffdf0';c.lineWidth=4;c.stroke();c.restore();}
    const live=new Set(s.game.fruit.filter(f=>f.y>=f.r&&f.y<=s.height-f.r&&f.x>=f.r&&f.x<=s.width-f.r).map(f=>f.id));
    for(const [id,button]of s.buttons)if(!live.has(id)){button.remove();s.buttons.delete(id);}
    for(const f of s.game.fruit){if(!live.has(f.id))continue;let button=s.buttons.get(f.id);if(!button){button=document.createElement('button');button.className='hj-fruit-key';button.setAttribute('aria-label',f.helper?'Collect '+helperInfo[f.helper][0]:'Slice the '+core.types[f.type][0]);button.onclick=e=>{if(e.detail!==0||s.phase!=='playing')return;const hit=s.game.accessibleCut(f.id);if(hit.length)cut(s,hit);};dialog.querySelector('.hj-fruit-controls').append(button);s.buttons.set(f.id,button);}button.style.cssText='left:'+(f.x-f.r)+'px;top:'+(f.y-f.r)+'px;width:'+(f.r*2)+'px;height:'+(f.r*2)+'px';button.disabled=s.phase!=='playing';}
    const hint=dialog.querySelector('.hj-swipe-hint'),first=s.game.fruit.find(f=>f.y<s.height*.65&&f.y>s.height*.15);hint.hidden=s.game.hits>0||!first||s.phase!=='playing';if(!hint.hidden){hint.style.left=first.x+'px';hint.style.top=(first.y+first.r*.4)+'px';}
    if(s.phase==='finishing'){s.finishIn-=dt;if(s.finishIn<=0){if(s.game.phase==='complete')win(s);else basket(s);}}
    update(s);if(['won','basket','paused'].includes(s.phase)){s.frame=0;return;}s.frame=requestAnimationFrame(t=>tick(s,t));
  }
  function win(s){
    if(session!==s||s.phase!=='finishing')return;s.phase='won';s.scene.classList.remove('hj-playing');s.game.paused=true;s.buttons.forEach(b=>b.disabled=true);completed(s.challenge);sound('reward');voice('slice-jay-done');
    const overlay=document.createElement('section');overlay.className='hj-overlay';overlay.innerHTML='<div class="hj-paper hj-result fa-win-card"><img class="hj-farmer" src="assets/generated/guides/jay.webp" alt="Farmer Jay"><h2>A lovely harvest!</h2><div class="fa-win-stars" aria-label="Three meadow stars">★ ★ ★</div><p>You sliced '+s.game.hits+' fruit and vegetables.<br>All '+s.game.plan.goals.length+' baskets are full!</p><button class="hj-primary" data-again>Another harvest</button><button class="hj-secondary" data-done>No thanks</button></div>';
    // A finishing finger must not click a button that appeared underneath it.
    let fresh=false;overlay.addEventListener('pointerdown',()=>fresh=true,true);overlay.addEventListener('click',e=>{if(e.detail>0&&!fresh){e.preventDefault();e.stopImmediatePropagation();}},true);
    dialog.querySelector('.hj-scene').append(overlay);overlay.querySelector('[data-again]').onclick=()=>{s.challenge=Math.min(9,s.challenge+1);startRound(s);};const easier=document.createElement('button');easier.className='hj-secondary';easier.textContent='A little harvest';easier.onclick=()=>{s.challenge=1;startRound(s);};overlay.firstElementChild.insertBefore(easier,overlay.querySelector('[data-done]'));overlay.querySelector('[data-done]').onclick=close;window.meadowCelebration?.decorate(overlay.firstElementChild);
  }
  window.meadowHarvestJourney={open,close,attach:(fn,getLevel)=>{completed=fn;level=getLevel||(()=>1);}};
})();
