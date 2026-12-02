/* Egg rescue upgrade114: stable scene nodes, one host-owned loop and the existing reward path. */
(() => {
 'use strict';
 const C=window.meadowEggDayCore,base='assets/generated/',art=base+'egg114/';
 const phases={catch:'Catch',sort:'Match nests',warm:'Cosy beds',hatch:'Hatching',care:'Chick care',walk:'Home to Mum'};
 const copy={catch:'Move your basket under the eggs.',sort:'Match the little picture on the egg to its nest.',warm:'Brush soft straw over every nest.',hatch:'Gently rub the eggs. Who is peeping out?',care:'Bring what our little family is asking for.',walk:'Follow the footprints and bring the chicks to Mum.',done:'Our little chicks are home!'};
 const badges=['★','♥','✿'],names=['star','heart','flower'],tools={feed:[base+'animal-care/scoop.webp','Grain'],water:[base+'animal-care/water.webp','Water'],straw:[base+'play-pieces/hay-bale.webp','Straw']};
 let active=null,serial=0,artwork=null,introDialog=null;
 const sound=id=>window.meadowAudio?.play(id);
 const cue=phase=>phase==='catch'?'classic63-jay-eggs-catch':phase==='warm'?'classic63-jay-eggs-tuck':'egg114-jay-'+phase;
 function speak(phase){const id=cue(phase);if(window.meadowApprovedVoices?.clips[id])window.meadowAudio?.speak(id);}
 function load(force=false){if(!artwork||force)artwork=Promise.all(['coop-scene.webp','chick-atlas.webp'].map(file=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=()=>no(Error('Egg artwork unavailable'));img.src=art+file;})));return artwork;}
 const image=(src,alt='',cls='')=>'<img draggable="false" class="'+cls+'" src="'+src+'" alt="'+alt+'">';
 function sprite(frame=0,cls=''){return '<span aria-hidden="true" class="ed-sprite '+cls+'" style="background-position:'+frame%3*50+'% '+Math.floor(frame/3)*100+'%"></span>';}
 function prepare(g){const p=C.profile(g.classicLevel??g.level);return {...g,level:p.level,goal:p.eggs*2+6+p.careTurns*3+3,time:0,relaxed:true,text:'Catch the eggs. Help our little chicks hatch, care for them, then bring them home to Mum!'};}
 function decorateIntro(g,dialog){
  introDialog=dialog;
  dialog.classList.add('egg-day-dialog','ed-intro');dialog.style.setProperty('--ed-scene','url('+art+'coop-scene.webp)');dialog.style.setProperty('--mini-scene','url('+art+'coop-scene.webp)');
  const host=dialog.querySelector('.mini-instructions'),picture=document.createElement('img');picture.className='ed-intro-picture';picture.src=art+'preview.webp';picture.alt='Hatching eggs and caring for little chicks';host.querySelector('p').before(picture);const controls=document.createElement('div');controls.className='ed-levels';controls.innerHTML='<button type="button" data-ed-easier>‹ Easier</button><span data-ed-level></span><button type="button" data-ed-harder>Harder ›</button>';host.append(controls);
  const update=()=>{const p=C.profile(g.classicLevel??g.level);controls.querySelector('[data-ed-level]').textContent='Level '+p.level+' · '+p.eggs+' eggs';controls.querySelector('[data-ed-easier]').disabled=p.tier===0;controls.querySelector('[data-ed-harder]').disabled=p.tier===3;};
  for(const [key,dir]of [['easier',-1],['harder',1]])controls.querySelector('[data-ed-'+key+']').onclick=()=>{const p=C.profile(g.classicLevel??g.level);g.classicLevel=C.stages[Math.max(0,Math.min(3,p.tier+dir))];g.level=g.classicLevel;update();sound('tap');};update();
  const start=dialog.querySelector('#mini-start'),old=start.onclick,token=++serial;let starting=false;start.disabled=true;start.textContent='Getting our nests ready…';start.onclick=e=>{if(start.disabled||starting)return;starting=true;old(e);};
  const ready=force=>load(force).then(()=>{if(token!==serial||!dialog.open||!dialog.classList.contains('ed-intro'))return;start.disabled=false;start.textContent='Let’s play';}).catch(()=>{if(token!==serial)return;start.disabled=true;start.textContent='Please load the artwork first';let retry=host.querySelector('[data-ed-reload]');if(!retry){retry=document.createElement('button');retry.dataset.edReload='';retry.textContent='Load artwork again';host.append(retry);}retry.onclick=()=>ready(true);});ready(false);
 }
 function layout(a){
  if(active!==a)return;const stage=a.hooks.$('.mini-stage').getBoundingClientRect(),old=a.field.getBoundingClientRect(),scale=Math.max(stage.width/1672,stage.height/941),offset=(stage.height-941*scale)/2;
  const head=a.hooks.$('.mini-header').getBoundingClientRect(),caption=a.hooks.$('.mini-caption').getBoundingClientRect(),top=Math.max(12,head.bottom-stage.top+8),bottom=Math.max(12,stage.bottom-caption.top+8),floor=offset+941*scale*.53;
  a.field.style.bottom=bottom+'px';
  a.field.style.top=(a.s.phase==='catch'?top:Math.max(top,Math.min(floor,stage.height-bottom-190)))+'px';
  const b=a.field.getBoundingClientRect();if(b.width&&b.height&&(a.s.width!==b.width||a.s.height!==b.height)){reset(a);a.s.resize(b.width,b.height);}
  a.s.sourceY=Math.max(.08,Math.min(.42,(stage.top+offset+941*scale*.33-b.top)/b.height));
  a.field.style.setProperty('--ed-nest',a.s.nestSize+'px');a.field.style.setProperty('--ed-basket',a.s.basketSize+'px');a.field.style.setProperty('--ed-unit',Math.min(b.width,b.height)+'px');
  for(const hen of a.hens)hen.style.top=a.s.sourceY*100+'%';
 }
 function mount(run,hooks){
  dispose();const dialog=hooks.actors.closest('dialog'),field=document.createElement('div');field.className='ed-field';field.setAttribute('role','group');field.setAttribute('aria-label','Eggs and little chicks');hooks.actors.replaceChildren(field);dialog.classList.add('egg-day-dialog');dialog.classList.remove('ed-intro');dialog.style.setProperty('--ed-scene','url('+art+'coop-scene.webp)');hooks.$('.mini-stage').style.backgroundImage='url('+art+'coop-scene.webp)';
  field.innerHTML='<div class="ed-hens">'+[0,1,2].map(i=>'<div class="ed-hen" style="left:'+([.18,.5,.82][i]*100)+'%">'+image(base+'hen.webp','A happy hen')+'</div>').join('')+'</div><div class="ed-falling"></div><button class="ed-basket ed-actor" data-source="basket" aria-label="Move the egg basket">'+image(base+'play-pieces/harvest-basket.webp')+'<b data-ed-caught></b></button><div class="ed-nests">'+[0,1,2].map(i=>'<button class="ed-nest ed-actor" data-nest="'+i+'" aria-label="'+names[i]+' nest">'+image(base+'play-pieces/nest.webp','','ed-nest-base')+'<i class="ed-badge ed-badge-'+i+'">'+badges[i]+'</i><span class="ed-nest-eggs">'+sprite(0)+'</span><span class="ed-babies">'+sprite(3,'ed-baby one')+sprite(3,'ed-baby two')+'</span><span class="ed-warmth" aria-hidden="true"></span><span class="ed-thought" aria-hidden="true"></span><span class="ed-care-pour" aria-hidden="true">• • •</span><span class="ed-care-grain" aria-hidden="true">● ● ●</span></button>').join('')+'</div><button class="ed-home ed-actor" data-home aria-label="Mum hen">'+image(base+'hen.webp','Mum hen')+'</button><div class="ed-footprints" aria-hidden="true">'+[0,1,2].map(()=>'<i>••</i>').join('')+'</div><div class="ed-dock"><button class="ed-sort-egg" data-source="egg" aria-label="Egg to match">'+sprite(0)+'<i class="ed-badge"></i></button>'+Object.entries(tools).map(([key,[url,label]])=>'<button class="ed-tool" data-source="'+key+'" aria-label="'+label+'">'+image(url)+'<span>'+label+'</span></button>').join('')+'</div><div class="ed-ghost" aria-hidden="true"></div><div class="ed-sparkles" aria-hidden="true"></div><button class="ed-listen" aria-label="Hear Farmer Jay">'+image(base+'guides/jay.webp')+'<span>🔊</span></button>';
  const s=new C.Game({level:run.game.classicLevel??run.game.level}),a=active={s,run,hooks,dialog,field,abort:new AbortController(),pointer:null,phase:null,finishDelay:0,finished:false,wasPaused:false,careVoice:-1,effect:null,effectUntil:0,eggNodes:new Map(),hens:[...field.querySelectorAll('.ed-hen')],nests:[...field.querySelectorAll('.ed-nest')],reduced:matchMedia('(prefers-reduced-motion:reduce)').matches};
  run.classic=true;run.game.goal=s.goal;run.resultVoice='egg114-jay-done';run.classicLayout=()=>{reset(a);layout(a);render(a);};run.classicFrame=paused=>{if(paused&&!a.wasPaused){reset(a);window.meadowAudio?.stopVoice();}field.classList.toggle('ed-paused',paused);if(!paused&&a.wasPaused&&s.phase!=='done')speak(s.phase);a.wasPaused=paused;};run.classicTick=dt=>{s.tick(dt);events(a);render(a);if(s.done){a.finishDelay+=dt;if(a.finishDelay>=.9&&!a.finished){a.finished=true;hooks.finish(true);}}};
  const on=(n,type,fn)=>n.addEventListener(type,fn,{signal:a.abort.signal});
  on(field,'pointerdown',e=>{if(run.paused||document.hidden||s.done||e.isPrimary===false||e.button>0||a.pointer!==null||e.target.closest('.ed-listen'))return;const p=point(a,e),source=e.target.closest('[data-source]')?.dataset.source||'';if(!s.start(p,source))return;e.preventDefault();a.pointer=e.pointerId;field.setPointerCapture(e.pointerId);if(source&&source!=='basket'&&!source.startsWith('nest')&&!source.startsWith('family')){const node=e.target.closest('[data-source]');a.ghost.innerHTML=node.innerHTML;a.ghost.hidden=false;a.ghost.style.left=p.x*100+'%';a.ghost.style.top=p.y*100+'%';}render(a);});
  a.ghost=field.querySelector('.ed-ghost');a.ghost.hidden=true;
  on(field,'pointermove',e=>{if(a.pointer!==e.pointerId||run.paused)return;e.preventDefault();const samples=e.getCoalescedEvents?.()||[e];for(const sample of samples.length?samples:[e]){const p=point(a,sample);s.move(p);a.ghost.style.left=p.x*100+'%';a.ghost.style.top=p.y*100+'%';}events(a);render(a);});
  on(field,'pointerup',e=>{if(a.pointer!==e.pointerId)return;e.preventDefault();if(!run.paused)s.end(point(a,e));reset(a,true);events(a);render(a);});
  for(const name of ['pointercancel','lostpointercapture'])on(field,name,e=>{if(a.pointer===e.pointerId){reset(a);render(a);}});
  for(const b of field.querySelectorAll('[data-source]'))on(b,'click',e=>{if(e.detail!==0||run.paused||s.busy)return;const r=b.getBoundingClientRect(),f=field.getBoundingClientRect(),p={x:(r.x+r.width/2-f.x)/f.width,y:(r.y+r.height/2-f.y)/f.height};s.start(p,b.dataset.source);s.end(p);render(a);});
  for(const b of a.nests)on(b,'click',e=>{if(e.detail!==0||run.paused||!s.selected)return;s.place(s.selected,s.nest(+b.dataset.nest));s.selected=null;events(a);render(a);});
  hooks.$('#mini-hint').onclick=()=>{if(!run.paused){s.requestHint();events(a);render(a);}};on(field.querySelector('.ed-listen'),'click',()=>{if(!run.paused)speak(s.phase);});
  a.resize=new ResizeObserver(()=>layout(a));a.resize.observe(hooks.$('.mini-header'));a.resize.observe(hooks.$('.mini-caption'));layout(a);render(a);return true;
 }
 function point(a,e){const r=a.field.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
 function reset(a,released=false){if(!released)a.s.cancel();a.pointer=null;if(a.ghost)a.ghost.hidden=true;}
 function events(a){for(const e of a.s.events.splice(0)){
  if(e.type==='success'){sound('care');a.hooks.$('.mini-caption').textContent=copy[a.s.phase];const p=document.createElement('i');p.textContent='★';a.field.querySelector('.ed-sparkles').append(p);a.hooks.later(()=>p.remove(),700);}
  if(e.type==='retry'){sound('tap');a.hooks.$('.mini-caption').textContent='Look for the matching picture. You can try again!';}
  if(e.type==='hintReady'){window.meadowAudio?.speak('classic72-jay-hint');a.hooks.$('.mini-caption').textContent='Need a hand? Tap the glowing hint button.';}
  if(e.type==='care'){a.effect=e;a.effectUntil=a.s.time+.8;}
  if(e.type==='hatch')sound('reward');
 }}
 function render(a){
  if(active!==a)return;const s=a.s,f=a.field,p=s.phase;
  const changed=a.phase!==p;if(changed){a.phase=p;f.dataset.phase=p;a.hooks.$('.mini-caption').textContent=copy[p];if(p!=='done')speak(p);}
  a.run.score=s.score;a.hooks.$('#mini-count').textContent='Lv '+s.profile.level+' · '+s.score+' / '+s.goal;a.hooks.$('#mini-timer').textContent='Take your time';a.hooks.$('#mini-status').textContent=(s.done?6:C.phases.indexOf(p)+1)+' / 6 · '+(phases[p]||'Lovely helping!');
  if(changed)layout(a);
  const hint=a.hooks.$('#mini-hint');hint.disabled=!s.hintReady||a.run.paused;hint.classList.toggle('ed-hint-ready',s.hintReady);hint.classList.toggle('ed-hint-hidden',!s.hintReady);hint.setAttribute('aria-hidden',String(!s.hintReady));
  f.querySelector('.ed-hens').hidden=p!=='catch';const basket=f.querySelector('.ed-basket');basket.hidden=p!=='catch';basket.style.left=s.basket*100+'%';basket.style.top='84%';f.querySelector('[data-ed-caught]').textContent=s.caught.length+' / '+s.profile.eggs;
  const layer=f.querySelector('.ed-falling'),live=new Set(s.eggs.map(e=>e.id));for(const [id,n]of a.eggNodes)if(!live.has(id)){n.remove();a.eggNodes.delete(id);}for(const egg of s.eggs){let n=a.eggNodes.get(egg.id);if(!n){n=document.createElement('div');n.className='ed-falling-egg';n.innerHTML=sprite(0)+'<i class="ed-badge ed-badge-'+egg.family+'">'+badges[egg.family]+'</i>';n.setAttribute('role','img');n.setAttribute('aria-label','Falling '+names[egg.family]+' egg');layer.append(n);a.eggNodes.set(egg.id,n);}n.style.left=egg.x*100+'%';n.style.top=egg.y*100+'%';}
  const request=p==='care'?s.care[s.careAt]:null;
  if(request&&!s.busy&&a.careVoice!==s.careAt){a.careVoice=s.careAt;if(s.careAt>0&&a.lastNeed!==request.need)speak(request.need);a.lastNeed=request.need;}
  for(const [i,n]of a.nests.entries()){
   const state=s.nests[i],pos=s.nest(i);n.hidden=['catch','done'].includes(p)||state.home;n.style.left=(p==='walk'&&s.walkOrder[s.walkAt]===i&&s.walkPoint?s.walkPoint.x:pos.x)*100+'%';n.style.top=(p==='walk'&&s.walkOrder[s.walkAt]===i&&s.walkPoint?s.walkPoint.y:pos.y)*100+'%';
   const source=p==='hatch'?'nest'+i:p==='walk'?'family'+i:null;if(source)n.dataset.source=source;else delete n.dataset.source;
   n.setAttribute('aria-label',p==='hatch'?(state.hatched?names[i]+' chicks have hatched':'Rub '+names[i]+' eggs to hatch'):p==='walk'?(s.walkOrder[s.walkAt]===i?'Glowing ':'Guide ')+names[i]+' chick family':request?.family===i?names[i]+' chicks need '+tools[request.need][1]:p==='warm'&&state.warm.every(v=>v>=1)?names[i]+' nest is cosy':names[i]+' nest');n.classList.toggle('ed-answer',s.hintShown&&s.hint?.family===i);n.classList.toggle('ed-requesting',request?.family===i);n.classList.toggle('ed-walking',p==='walk'&&s.walkOrder[s.walkAt]===i);n.classList.toggle('ed-hatched',state.hatched);
   n.querySelector('.ed-warmth').hidden=p!=='warm';n.style.setProperty('--warm',state.warm.reduce((a,b)=>a+b,0)/3);const eggs=n.querySelector('.ed-nest-eggs');eggs.hidden=state.hatched||p==='walk';eggs.style.opacity=state.eggs?'1':'.24';eggs.firstElementChild.style.backgroundPosition=((p==='hatch'&&state.hatch>.33?state.hatch>.72?2:1:0)%3*50)+'% 0%';
   const babies=n.querySelector('.ed-babies');babies.hidden=!state.hatched;babies.querySelector('.two').hidden=state.eggs<2;const step=p==='walk'&&s.walkOrder[s.walkAt]===i?3+Math.floor(s.time*5)%3:3;for(const b of babies.children)b.style.backgroundPosition=(step%3*50)+'% '+Math.floor(step/3)*100+'%';
   const thought=n.querySelector('.ed-thought');thought.hidden=request?.family!==i;if(request?.family===i&&thought.dataset.need!==request.need){thought.dataset.need=request.need;thought.innerHTML=image(tools[request.need][0]);}
   const effect=a.effect?.family===i&&s.time<a.effectUntil?a.effect.need:'';n.dataset.care=effect;
  }
  const dock=f.querySelector('.ed-dock');dock.hidden=!['sort','warm','care'].includes(p);for(const t of dock.querySelectorAll('[data-source]')){const src=t.dataset.source;t.hidden=p==='sort'?src!=='egg':p==='warm'?src!=='straw':src==='egg';t.classList.toggle('ed-selected',s.selected===src);t.classList.toggle('ed-answer',s.hintShown&&s.hint?.source===src);}
  const eggBadge=f.querySelector('.ed-sort-egg .ed-badge');if(p==='sort'){const family=s.caught[s.sorted];eggBadge.textContent=badges[family];eggBadge.className='ed-badge ed-badge-'+family;eggBadge.parentElement.setAttribute('aria-label','Egg with '+names[family]+' picture');}
  const home=f.querySelector('.ed-home');home.hidden=p!=='walk';home.style.left='88%';home.style.top='30%';home.classList.toggle('ed-answer',s.hintShown&&p==='walk');const prints=f.querySelector('.ed-footprints');prints.hidden=p!=='walk';if(p==='walk'&&s.walkAt<3){const route=s.route();[...prints.children].forEach((n,i)=>{n.style.left=route[i+1].x*100+'%';n.style.top=route[i+1].y*100+'%';n.classList.toggle('ed-answer',s.hintShown&&s.waypoint===i);n.classList.toggle('ed-visited',s.waypoint>i);});}

 }
 function dispose(){serial++;introDialog?.classList.remove('egg-day-dialog','ed-intro');introDialog=null;if(!active)return;const a=active;reset(a);a.abort.abort();a.resize?.disconnect();a.dialog.classList.remove('egg-day-dialog','ed-intro');active=null;}
 window.meadowGamePreviews ||= {};window.meadowGamePreviews.eggs=art+'preview.webp';
 window.meadowEggDay={prepare,decorateIntro,mount,dispose,cue,intro:()=>{speak('intro');return true;}};
})();
