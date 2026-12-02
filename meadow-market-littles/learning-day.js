/* Full-scene workshop and listening garden. Existing solo callbacks own saves and rewards. */
(() => {
  'use strict';
  const C=window.meadowLearningDayCore,base='assets/generated/',art=base+'learning115/';
  const games={shape_shadows:{kind:'shapes',farmer:'rhys',name:'Shape Match Workshop',scene:'workshop-scene.webp',description:'Collect shapes, fix our windows, then build and try three little farm toys.'},first_sounds:{kind:'first',farmer:'jade',name:'First Sounds Garden',scene:'garden-scene.webp',description:'Listen, plant and water. Pick and pack our first-letter harvest.'}};
  const titles={gather:'Collect shapes',windows:'Fix the windows',build:'Build a farm toy',test:'Try your toy',listen:'Listen for the first letter',plant:'Plant picture seeds',water:'Water our garden',harvest:'Pick the harvest',pack:'Pack the first-letter crates'};
  const instructions={gather:'Bring the matching shape to the box.',windows:'Fit the shape in our window. Turn it if needed.',build:'Fit the wooden piece into the glowing space.',test:'Move your toy along the little path to the shelf.',listen:'Listen. Which letter comes first?',plant:'Match a picture seed to the letter on the bed.',water:'Choose the can. Brush water across each little bed.',harvest:'Listen. Pick that food and bring it to the basket.',pack:'Match the first letter on the crate.'};
  let session=null,dialog;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const image=(src,alt='',cls='')=>'<img draggable="false" src="'+src+'" alt="'+esc(alt)+'" class="'+cls+'">';
  const wordArt=w=>base+'minigames/produce/'+w+'.webp';
  const shapeName=s=>({rect:'Rectangle',circle:'Circle',square:'Square',triangle:'Triangle',oval:'Oval',diamond:'Diamond'}[s]);
  const active=s=>session===s&&!s.closed;
  const play=id=>window.meadowAudio?.play(id);
  const completedToy=id=>'<span class="ld-detailed-toy" style="background-position:'+(['tractor','birdhouse','wagon'].indexOf(id)*50)+'% 50%" aria-hidden="true"></span>';
  function shape(key,turn=0,{outline=false,color='#e9bd78',id='piece'}={}){
    const form={circle:'<circle cx="50" cy="50" r="39"/>',square:'<rect x="12" y="12" width="76" height="76" rx="5"/>',triangle:'<path d="M50 9 94 89H6Z"/>',rect:'<rect x="5" y="25" width="90" height="50" rx="5"/>',oval:'<ellipse cx="50" cy="50" rx="44" ry="28"/>',diamond:'<path d="m50 5 31 45-31 45-31-45Z"/>'}[key];
    const name='ld-'+id.replace(/[^\w-]/g,'')+'-'+key;
    return '<svg class="ld-shape" viewBox="0 0 100 100" aria-hidden="true" style="--ld-turn:'+turn+'deg"><defs><linearGradient id="'+name+'" x2=".2" y2="1"><stop stop-color="'+color+'"/><stop offset=".5" stop-color="'+color+'"/><stop offset="1" stop-color="#ad7c48"/></linearGradient><clipPath id="'+name+'-clip">'+form+'</clipPath><pattern id="'+name+'-grain" width="100" height="100" patternUnits="userSpaceOnUse"><image href="'+base+'play-pieces/wood-plank.webp" width="100" height="100" preserveAspectRatio="none"/></pattern></defs><g fill="'+(outline?'#fff8dc':'url(#'+name+')')+'" stroke="'+(outline?'#886c46':'#80532f')+'" stroke-width="5" stroke-linejoin="round">'+form+'</g>'+(!outline?'<g clip-path="url(#'+name+'-clip)" opacity=".16" fill="url(#'+name+'-grain)"><rect width="100" height="100"/></g>':'')+'</svg>';
  }
  function toyPicture(s,{complete=false,mini=false}={}){
    const m=s.model,t=m.toy||C.toys.find(t=>t.id===m.shelved.at(-1)),plan=m.toyPlan;
    if(!t)return '';
    if(complete)return completedToy(t.id);
    return '<div class="ld-toy-art '+(mini?'ld-mini-toy':'')+'">'+t.parts.map((p,i)=>{const filled=complete||plan?.fixed.includes(i)||plan?.placed.includes(i);return '<span class="ld-toy-part '+(filled?'ld-filled':'')+'" style="left:'+p.x/2+'%;top:'+p.y/2+'%;width:'+p.w/2+'%;height:'+p.h/2+'%">'+shape(p.shape,0,{outline:!filled,color:p.color,id:'toy-'+t.id+'-'+i})+'</span>';}).join('')+'</div>';
  }
  function spoken(s,phase=s.model?.phase||'intro'){return 'learn115-'+s.g.farmer+'-'+phase;}
  function narrate(s,{phase=false}={}){
    if(!active(s)||s.mode==='paused'||s.mode==='won')return;
    const m=s.model,id=m?spoken(s):spoken(s,'intro');
    if(!m)return window.meadowAudio?.speak(id);
    if(m.kind==='shapes'||m.phase==='water')return phase?window.meadowAudio?.speak(id):undefined;
    if(m.phase==='plant'||m.phase==='pack')return phase?window.meadowAudio?.speak(id):undefined;
    return window.meadowAudio?.speak(phase?[id,'produce-'+m.word]:'produce-'+m.word);
  }
  function wait(s,ms){return new Promise(resolve=>{if(!active(s))return resolve(false);s.tasks.push({left:ms,resolve});});}
  function tick(s,time){
    if(!active(s)||s.mode==='paused'||s.mode==='won')return;
    const dt=s.last?Math.max(0,time-s.last):0;s.last=time;
    if(s.mode==='playing')s.elapsed+=dt;
    for(const task of s.tasks)task.left-=dt;
    const done=s.tasks.filter(t=>t.left<=0);s.tasks=s.tasks.filter(t=>t.left>0);for(const t of done)t.resolve(true);
    if(s.model?.phase==='test'&&s.mode==='playing')s.root.querySelector('[data-ld-toy]')?.style.setProperty('--ld-bob',Math.sin(time/170)*2+'px');
    s.frame=requestAnimationFrame(t=>tick(s,t));
  }
  function cancelDrag(s){const d=s.drag;s.drag=null;s.ghost?.remove();s.ghost=null;d?.node.classList.remove('ld-dragging');if(d?.node.hasPointerCapture?.(d.id))d.node.releasePointerCapture(d.id);}
  function close(){const s=session;if(s){s.closed=true;cancelDrag(s);s.abort.abort();s.resize?.disconnect();cancelAnimationFrame(s.frame);for(const a of s.animations)a.cancel();for(const t of s.tasks)t.resolve(false);s.tasks=[];session=null;}window.meadowAudio?.stopVoice();dialog?.close();}
  function busy(s,value){s.busy=value;s.root.setAttribute('aria-busy',String(value));for(const n of s.root.querySelectorAll('.ld-board button,.ld-tray button,[data-ld-hint],[data-ld-turn],[data-ld-hear]'))n.disabled=value||n.hidden;}
  function bind(s,node,event,fn){node?.addEventListener(event,fn,{signal:s.abort.signal});}
  function overlay(s,content,cls=''){const n=document.createElement('section');n.className='ld-overlay '+cls;n.innerHTML=content;s.root.append(n);return n;}
  function pause(s){
    if(!active(s)||s.mode!=='playing')return;cancelDrag(s);s.mode='paused';s.root.classList.add('ld-paused');window.meadowAudio?.stopVoice();cancelAnimationFrame(s.frame);for(const a of s.animations)a.pause();
    for(const n of s.root.querySelectorAll(':scope>.ld-header,:scope>.ld-board,:scope>.ld-dock'))n.inert=true;
    const n=overlay(s,'<div class="ld-paper"><h2>A little pause</h2><p>Your adventure will wait.</p><button data-resume>Keep playing</button><button data-exit>Back to games</button></div>','ld-pause');
    n.querySelector('[data-exit]').onclick=close;n.querySelector('[data-resume]').onclick=()=>{if(!active(s)||document.hidden)return;n.remove();for(const n of s.root.querySelectorAll('[inert]'))n.inert=false;s.mode='playing';s.last=0;s.root.classList.remove('ld-paused');for(const a of s.animations)a.play();s.frame=requestAnimationFrame(t=>tick(s,t));if(!s.busy)narrate(s,{phase:true});};
  }
  function layout(s){if(!active(s))return;cancelDrag(s);const b=s.board.getBoundingClientRect(),r=s.root.getBoundingClientRect(),scale=Math.max(r.width/1672,r.height/941),top=(r.height-941*scale)/2,surface=top+941*scale*.8-(b.top-r.top);s.board.style.setProperty('--ld-surface',Math.max(Math.min(b.height-12,surface),b.height*.56)+'px');}
  function source(key,label,content,cls=''){return '<button type="button" class="ld-source '+cls+'" data-ld-source="'+key+'" aria-label="'+esc(label)+'" aria-current="false">'+content+'</button>';}
  function target(label,content,cls=''){return '<button type="button" class="ld-target '+cls+'" data-ld-target aria-label="'+esc(label)+'">'+content+'</button>';}
  function gardens(s,{water=false}={}){
    return '<div class="ld-beds">'+s.model.beds.map((bed,i)=>'<button type="button" data-ld-bed="'+i+'" class="ld-garden-bed '+(bed.water.every(Boolean)?'ld-grown':'')+'" aria-label="'+bed.letter+' garden bed'+(bed.water.every(Boolean)?' is watered':' needs water')+'"><span class="ld-prop ld-bed-prop"></span><span class="ld-soil-hit" data-ld-soil="'+i+'"></span><span class="ld-bed-crops">'+bed.words.slice(0,3).map((w,j)=>image(wordArt(w),'','ld-growing-crop ld-crop-'+j)).join('')+'</span><strong>'+bed.letter+'</strong><span class="ld-water-shine" style="--ld-wet:'+bed.water.filter(Boolean).length/8+'"></span></button>').join('')+'</div>';
  }
  function board(s){
    const m=s.model;
    if(m.kind==='shapes'){
      if(m.phase==='gather')return '<div class="ld-collected">'+m.collected.slice(-6).map((key,i)=>shape(key,0,{id:'collected'+i})).join('')+'</div>'+target(shapeName(m.wanted)+' shape box','<span class="ld-prop ld-crate-prop"></span><span class="ld-box-shape">'+shape(m.wanted,0,{outline:true,id:'box'})+'</span>','ld-shape-box');
      if(m.phase==='windows')return '<div class="ld-window"><div class="ld-window-room"></div><div class="ld-window-friend">'+image(base+['hen','sheep','goat'][m.at%3]+'.webp','Our farm friend')+'</div>'+image(base+'solo85/window-frame.webp','','ld-window-frame')+target(shapeName(m.wanted)+' window, '+m.rotation+' degrees',shape(m.wanted,m.rotation,{outline:true,id:'window'}),'ld-window-hit')+'<span class="ld-shutter left"></span><span class="ld-shutter right"></span></div>';
      if(m.phase==='build'){
        const part=m.activePart;
        return '<div class="ld-blueprint" aria-label="'+m.toy.name+' wooden toy">'+toyPicture(s)+target('Fit '+shapeName(part.shape)+' in '+m.toy.name+', '+m.rotation+' degrees','', 'ld-toy-target')+'</div><div class="ld-toy-label">'+m.toy.name+' · '+(m.toyPart+1)+' / '+m.profile.parts+'</div>';
      }
      if(m.phase==='test')return '<div class="ld-track"><svg class="ld-trail" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path d="M140 144 Q260 115 370 128 T640 152 T860 132"/></svg>'+C.route.map((p,i)=>'<span class="ld-route-dot '+(i<m.routeAt?'passed':'')+'" data-ld-waypoint="'+i+'" style="left:'+p.x*100+'%;top:'+p.y*100+'%" role="img" aria-label="Toy path point '+(i+1)+'">'+(i<m.routeAt?'★':'•')+'</span>').join('')+'<span class="ld-toy-shelf"></span><button class="ld-running-toy" data-ld-toy aria-label="Move '+m.toy.name+' along the path">'+toyPicture(s,{complete:true})+'</button></div>';
    }
    if(m.phase==='listen')return '<div class="ld-word-picture">'+image(wordArt(m.word),m.word)+'<button data-ld-word aria-label="Hear the word '+m.word+'">Hear the word</button></div>'+target('First letter seed packet','<span class="ld-letter-slot">?</span>','ld-seed-packet');
    if(m.phase==='plant')return '<div class="ld-planted-count">'+m.planted.slice(-6).map(w=>image(wordArt(w),w)).join('')+'</div>'+target(m.wantedLetter+' seed bed','<span class="ld-prop ld-bed-prop"></span><strong class="ld-bed-letter">'+m.wantedLetter+'</strong><span class="ld-seed-sprout"></span>','ld-plant-bed');
    if(m.phase==='water')return gardens(s,{water:true});
    if(m.phase==='harvest')return '<div class="ld-harvest-crops">'+m.choices.map(key=>source(key,'Pick '+key,'<span class="ld-prop ld-bed-prop"></span>'+image(wordArt(key),key),'ld-harvest-crop')).join('')+'</div><div class="ld-harvest-request">'+image(wordArt(m.word),m.word)+'<button data-ld-word aria-label="Hear the word '+m.word+'">Hear the word</button></div>'+target('Harvest basket',image(base+'play-pieces/harvest-basket.webp')+'<span class="ld-packed-food">'+m.harvested.slice(-3).map(w=>image(wordArt(w))).join('')+'</span>','ld-harvest-basket');
    if(m.phase==='pack')return target(m.wantedLetter+' first letter crate','<span class="ld-prop ld-crate-prop"></span><strong class="ld-crate-letter">'+m.wantedLetter+'</strong><span class="ld-crate-food">'+m.packed.slice(-3).map(w=>image(wordArt(w))).join('')+'</span>','ld-first-crate');
    return '';
  }
  function choices(s){const m=s.model;return m.choices.map((key,i)=>m.kind==='shapes'?source(key,shapeName(key)+' wooden shape, '+m.turns[key]+' degrees',shape(key,m.turns[key],{id:'source-'+key}),'ld-shape-source'):m.phase==='listen'?source(key,'Letter '+m.form(key,i),'<span>'+m.form(key,i)+'</span>','ld-letter-source'):m.phase==='water'?source('water','Watering can',image(base+'animal-care/water.webp'),'ld-can-source'):source(key,key+(m.phase==='pack'?' harvest food':' picture seed'),image(wordArt(key),key),'ld-picture-source')).join('');}
  function render(s){
    if(!active(s)||s.model.done)return;cancelDrag(s);s.selected=null;s.lastHintReady=false;
    const m=s.model;s.root.dataset.phase=m.phase;s.root.querySelector('[data-ld-phase]').textContent=titles[m.phase];s.root.querySelector('[data-ld-progress]').textContent=m.steps+' / '+m.total;s.root.querySelector('[data-ld-note]').textContent=instructions[m.phase];
    s.board.innerHTML=board(s);s.tray.innerHTML=m.phase==='harvest'?'':choices(s);const turn=s.root.querySelector('[data-ld-turn]');turn.hidden=m.kind!=='shapes'||!m.profile.turns||m.phase==='gather'||m.phase==='test';turn.disabled=s.busy||turn.hidden;
    s.root.querySelector('.ld-shelf-stars').innerHTML=(m.kind==='shapes'?m.shelved:[...m.beds.filter(b=>b.water.every(Boolean))]).map(()=>'<span aria-hidden="true">★</span>').join('');
    if(m.phase==='build'){const p=m.activePart,n=s.board.querySelector('.ld-toy-target');Object.assign(n.style,{left:p.x/2+'%',top:p.y/2+'%',width:p.w/2+'%',height:p.h/2+'%'});}
    if(m.phase==='test'){s.toyPoint=null;positionToy(s);}syncHelp(s);layout(s);
  }
  function syncHelp(s){
    const m=s.model,n=s.root.querySelector('[data-ld-hint]'),ready=m.misses>=2&&!m.done;n.hidden=!ready;n.disabled=s.busy;n.setAttribute('aria-expanded',String(m.hintShown));
    s.root.querySelectorAll('.ld-answer').forEach(n=>n.classList.remove('ld-answer'));
    if(m.hintShown){const key=m.kind==='shapes'?m.wanted:m.phase==='listen'?m.wantedLetter:m.word;s.root.querySelector('[data-ld-source="'+key+'"]')?.classList.add('ld-answer');s.board.querySelector('[data-ld-target]')?.classList.add('ld-answer');if(m.kind==='shapes'&&!C.sameTurn(key,m.turns[key],m.rotation))s.root.querySelector('[data-ld-turn]')?.classList.add('ld-answer');}
    if(ready&&!s.lastHintReady)window.meadowAudio?.speak(s.g.farmer==='jade'?'classic72-jade-hint':'discovery70-rhys-hint');s.lastHintReady=ready;
  }
  function choose(s,node){if(s.busy||s.mode!=='playing'||node.disabled)return;s.selected=node.dataset.ldSource;for(const n of s.root.querySelectorAll('[data-ld-source]')){n.classList.toggle('ld-selected',n===node);n.setAttribute('aria-current',String(n===node));}play('tap');if(s.model.kind==='first'&&['plant','pack'].includes(s.model.phase))window.meadowAudio?.speak('produce-'+s.selected);}
  async function animate(s,node,frames,ms){if(!active(s)||!node)return false;const a=node.animate(frames,{duration:s.reduced?Math.min(ms,150):ms,easing:'cubic-bezier(.2,.75,.3,1)',fill:'forwards'});s.animations.add(a);const ok=await a.finished.then(()=>active(s)).catch(()=>false);s.animations.delete(a);return ok;}
  async function place(s,node){
    if(!active(s)||s.mode!=='playing'||s.busy||!s.selected||node.disabled)return;
    const sourceNode=s.root.querySelector('[data-ld-source="'+s.selected+'"]'),from=sourceNode?.getBoundingClientRect(),to=node.getBoundingClientRect(),result=s.model.place(s.selected);
    if(result.ignored)return;
    if(!result.ok){play('tap');syncHelp(s);s.board.classList.remove('ld-nudge');void s.board.offsetWidth;s.board.classList.add('ld-nudge');return;}
    busy(s,true);syncHelp(s);play('place');
    if(sourceNode&&from){const ghost=sourceNode.cloneNode(true),root=s.root.getBoundingClientRect();ghost.className='ld-flying '+(s.model.kind==='first'&&result.previous.phase==='listen'?'ld-letter-source':'');ghost.removeAttribute('data-ld-source');if(result.previous.phase==='harvest')ghost.querySelector('.ld-prop')?.remove();ghost.setAttribute('aria-hidden','true');Object.assign(ghost.style,{left:from.left-root.left+'px',top:from.top-root.top+'px',width:from.width+'px',height:from.height+'px'});s.root.append(ghost);await animate(s,ghost,[{transform:'translate(0,0) scale(1)'},{transform:'translate('+(to.left+to.width/2-from.left-from.width/2)+'px,'+(to.top+to.height/2-from.top-from.height/2)+'px) scale(.75)'}],650);ghost.remove();}
    if(!active(s))return;
    const phase=result.previous.phase;
    if(phase==='windows'){s.board.querySelector('.ld-window')?.classList.add('ld-open');play('care');}
    if(phase==='plant')s.board.querySelector('.ld-plant-bed')?.classList.add('ld-seeded');
    if(phase==='gather'||phase==='pack'||phase==='harvest')node.classList.add('ld-bounce');
    if(phase==='build')s.board.querySelector('.ld-blueprint')?.classList.add('ld-bounce');
    stars(s,to);if(!await wait(s,phase==='windows'?1100:650))return;
    if(s.model.done)return win(s);
    busy(s,false);render(s);narrate(s,{phase:result.phaseChanged});
  }
  function stars(s,rect){const b=s.root.getBoundingClientRect(),n=document.createElement('span');n.className='ld-local-stars';n.setAttribute('aria-hidden','true');n.textContent='★ ✦ ★';Object.assign(n.style,{left:rect.left+rect.width/2-b.left+'px',top:rect.top+rect.height/2-b.top+'px'});s.root.append(n);wait(s,950).then(()=>n.remove());play('care');}
  function positionToy(s){const m=s.model,p=s.toyPoint||C.route[Math.max(0,m.routeAt-1)],n=s.board.querySelector('[data-ld-toy]');if(n)Object.assign(n.style,{left:p.x*100+'%',top:p.y*100+'%'});for(const dot of s.board.querySelectorAll('[data-ld-waypoint]'))dot.classList.toggle('passed',Number(dot.dataset.ldWaypoint)<m.routeAt);}
  async function toyMove(s,points){
    if(!active(s)||s.mode!=='playing'||s.busy)return;const result=s.model.moveToy(points);if(result.ignored)return;const point=points.at(-1);if(point)s.toyPoint={x:Math.max(.1,Math.min(.9,point.x)),y:Math.max(.2,Math.min(.9,point.y))};if(!result.toyDone){positionToy(s);return;}
    busy(s,true);const node=s.board.querySelector('[data-ld-toy]'),b=node.getBoundingClientRect();stars(s,b);play('reward');await animate(s,node,[{transform:'translate(-50%,-50%) scale(1)'},{transform:'translate(-50%,-70%) scale(.75)'}],650);if(!await wait(s,600))return;if(s.model.done)return win(s);busy(s,false);render(s);narrate(s,{phase:true});
  }
  async function water(s,index,points){
    if(!active(s)||s.mode!=='playing'||s.busy)return;const result=s.model.water(index,points);if(result.ignored)return;const b=s.board.querySelector('[data-ld-bed="'+index+'"]'),bed=s.model.beds[index];b.style.setProperty('--ld-growth',bed.water.filter(Boolean).length/8);b.querySelector('.ld-water-shine')?.style.setProperty('--ld-wet',bed.water.filter(Boolean).length/8);b.classList.add('ld-pouring');
    if(result.bedDone===undefined)return;b.classList.add('ld-grown');b.setAttribute('aria-label',bed.letter+' garden bed is watered');s.root.querySelector('[data-ld-progress]').textContent=s.model.steps+' / '+s.model.total;stars(s,b.getBoundingClientRect());
    if(!result.phaseChanged)return;busy(s,true);if(!await wait(s,1000))return;busy(s,false);render(s);narrate(s,{phase:true});
  }
  function win(s){
    if(!active(s)||s.mode!=='playing'||s.finished)return;s.finished=true;s.complete(Math.max(s.level+1,C.challenge(s.level,1)));s.mode='won';cancelDrag(s);busy(s,false);cancelAnimationFrame(s.frame);for(const n of s.root.querySelectorAll(':scope>.ld-header,:scope>.ld-board,:scope>.ld-dock'))n.inert=true;window.meadowAudio?.stopVoice();window.meadowAudio?.speak(spoken(s,'done'));play('reward');
    const seconds=Math.max(1,Math.round(s.elapsed/1000)),summary=s.g.kind==='shapes'?'Windows repaired and three toys built!':'Seeds planted and a lovely harvest packed!';
    const collection=s.g.kind==='shapes'?'<div class="ld-toy-collection">'+s.model.shelved.map(id=>'<span>'+completedToy(id)+'</span>').join('')+'</div>':'';
    const n=overlay(s,'<div class="ld-paper ld-win"><div class="ld-win-stars" aria-label="Three stars"><span>★</span><span>★</span><span>★</span></div>'+collection+image(base+'guides/'+s.g.farmer+'.webp','Farmer '+s.g.farmer)+'<h2>What a wonderful helper!</h2><p>'+summary+'</p><p>'+Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s · '+s.model.steps+' little jobs</p><button class="ld-primary ld-next" data-next>Next adventure</button><button data-again>Play this level again</button><button data-exit>No thanks</button></div>','ld-win-overlay');
    n.querySelector('[data-exit]').onclick=close;n.querySelector('[data-again]').onclick=()=>open(s.id,s.level,s.complete);n.querySelector('[data-next]').onclick=()=>open(s.id,C.challenge(s.level,1),s.complete);
  }
  function start(s){if(!active(s)||s.mode!=='intro')return;if(window.meadowLittlesAccess?.begin(s.id,close)===false)return;s.root.querySelector('.ld-overlay')?.remove();s.root.classList.remove('ld-at-intro');s.mode='playing';s.elapsed=0;s.last=0;s.model=new C.Round(s.g.kind,{seed:(Date.now()^Math.floor(Math.random()*4294967295))>>>0,level:s.level});render(s);s.frame=requestAnimationFrame(t=>tick(s,t));narrate(s,{phase:true});}
  function intro(s){
    s.mode='intro';s.root.classList.add('ld-at-intro');const n=overlay(s,'<div class="ld-intro"><div class="ld-intro-portrait">'+image(base+'guides/'+s.g.farmer+'.webp','Farmer '+s.g.farmer)+'</div><h2>'+s.g.name+'</h2><p>'+s.g.description+'</p><div class="ld-levels"><button data-easier>Easier</button><strong data-level></strong><button data-harder>Harder</button></div><p data-detail></p><div class="ld-intro-actions"><button data-hear>Hear that again</button><button class="ld-primary" data-start>Let’s play</button><button data-exit>No thanks</button></div></div>','ld-intro-overlay');
    const update=()=>{const p=C.profile(s.level);n.querySelector('[data-level]').textContent='Level '+p.level;n.querySelector('[data-detail]').textContent=s.g.kind==='shapes'?p.choices+' shapes · '+(p.turns?'turning pieces · ':'')+'3 farm toys':p.choices+' choices · '+p.wordTasks+' picture words'+(p.lower?' · small letters':'');n.querySelector('[data-easier]').disabled=p.stage===0;n.querySelector('[data-harder]').disabled=p.stage===5;};
    n.querySelector('[data-easier]').onclick=()=>{s.level=C.challenge(s.level,-1);update();};n.querySelector('[data-harder]').onclick=()=>{s.level=C.challenge(s.level,1);update();};n.querySelector('[data-hear]').onclick=()=>narrate(s);n.querySelector('[data-start]').onclick=()=>start(s);n.querySelector('[data-exit]').onclick=close;update();narrate(s);
  }
  async function readyImage(url,signal){return new Promise((resolve,reject)=>{const n=new Image(),timer=setTimeout(()=>{cleanup();reject(Error('Farm artwork unavailable'));},12000);function cleanup(){clearTimeout(timer);signal.removeEventListener('abort',abort);}function abort(){cleanup();resolve(false);}signal.addEventListener('abort',abort,{once:true});n.onload=()=>{cleanup();resolve(true);};n.onerror=()=>{cleanup();reject(Error('Farm artwork unavailable'));};n.src=url;});}
  async function open(id,level,complete){
    close();const g=games[id];if(!g)return;if(typeof complete!=='function')throw Error('Existing completion callback required');
    if(!dialog){dialog=document.createElement('dialog');dialog.className='ld-dialog';dialog.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(dialog);}
    dialog.setAttribute('aria-label',g.name);dialog.innerHTML='<main class="ld-scene ld-'+g.kind+'" style="--ld-scene:url('+art+g.scene+')"><header class="ld-header">'+image(base+'guides/'+g.farmer+'.webp','Farmer '+g.farmer)+'<div><small>MEADOW MARKET LITTLES</small><h2>'+g.name+'</h2><span data-ld-phase></span></div><span class="ld-shelf-stars"></span><strong data-ld-progress></strong><button data-ld-hear aria-label="Hear Farmer '+g.farmer+'">🔊</button><button data-ld-pause aria-label="Pause game">Ⅱ</button><button data-ld-close aria-label="Back to games">×</button></header><section class="ld-board" aria-label="Interactive farm scene"></section><footer class="ld-dock"><p data-ld-note role="status" aria-live="polite"></p><button data-ld-hint hidden>Show me a hint</button><div class="ld-tray"></div><button data-ld-turn hidden aria-label="Turn the chosen shape">↻ Turn</button></footer></main>';dialog.showModal();
    const s={id,g,complete,level:C.profile(level).level,root:dialog.firstElementChild,abort:new AbortController(),mode:'loading',closed:false,finished:false,busy:false,model:null,selected:null,animations:new Set(),tasks:[],elapsed:0,frame:0,last:0,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches};session=s;s.board=s.root.querySelector('.ld-board');s.tray=s.root.querySelector('.ld-tray');s.resize=new ResizeObserver(()=>layout(s));s.resize.observe(s.root);
    bind(s,s.root.querySelector('[data-ld-close]'),'click',close);bind(s,s.root.querySelector('[data-ld-pause]'),'click',()=>pause(s));bind(s,s.root.querySelector('[data-ld-hear]'),'click',()=>narrate(s,{phase:true}));bind(s,document,'visibilitychange',()=>{if(document.hidden)pause(s);});
    bind(s,s.root.querySelector('[data-ld-hint]'),'click',()=>{if(s.busy||s.mode!=='playing')return;cancelDrag(s);s.model.hint();syncHelp(s);});
    bind(s,s.root.querySelector('[data-ld-turn]'),'click',()=>{if(s.busy||s.mode!=='playing'||!s.selected)return;s.model.rotate(s.selected);const n=s.root.querySelector('[data-ld-source="'+s.selected+'"]');n.querySelector('svg').style.setProperty('--ld-turn',s.model.turns[s.selected]+'deg');n.setAttribute('aria-label',shapeName(s.selected)+' wooden shape, '+s.model.turns[s.selected]+' degrees');syncHelp(s);play('tap');});
    bind(s,s.root,'click',e=>{if(s.busy||s.mode!=='playing'||performance.now()<(s.ignoreUntil||0))return;const n=e.target.closest('[data-ld-source]'),t=e.target.closest('[data-ld-target]');if(n)choose(s,n);else if(t)place(s,t);else if(e.target.closest('[data-ld-word]'))narrate(s);});
    function pointIn(node,event){const r=node.getBoundingClientRect();return {x:(event.clientX-r.left)/r.width,y:(event.clientY-r.top)/r.height};}
    function move(event){const d=s.drag;if(!d||d.id!==event.pointerId||s.mode!=='playing'||s.busy)return;if(Math.hypot(event.clientX-d.x,event.clientY-d.y)>10)d.moved=true;
      const coalesced=event.getCoalescedEvents?.(),samples=coalesced?.length?coalesced:[event];
      if(d.toy){const track=s.board.querySelector('.ld-track');toyMove(s,samples.map(e=>pointIn(track,e)));return;}
      if(s.model.phase==='water'&&(d.water||s.selected==='water')){for(const node of s.board.querySelectorAll('[data-ld-soil]')){const points=samples.map(e=>pointIn(node,e));if(points.some(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1))water(s,Number(node.dataset.ldSoil),points);}return;}
      if(d.moved){if(!s.ghost){d.node.classList.add('ld-dragging');s.ghost=d.node.cloneNode(true);if(s.model.phase==='harvest')s.ghost.querySelector('.ld-prop')?.remove();s.ghost.className='ld-drag-ghost'+(s.model.phase==='listen'?' ld-letter-source':'');s.ghost.removeAttribute('data-ld-source');s.ghost.setAttribute('aria-hidden','true');s.root.append(s.ghost);}const r=s.root.getBoundingClientRect();Object.assign(s.ghost.style,{left:event.clientX-r.left+'px',top:event.clientY-r.top+'px'});}
    }
    bind(s,s.root,'pointerdown',e=>{if(s.busy||s.mode!=='playing'||e.button>0||e.isPrimary===false||s.drag)return;const node=e.target.closest('[data-ld-source],[data-ld-toy],[data-ld-bed]');if(!node||node.disabled)return;const water=s.model.phase==='water';if(node.hasAttribute('data-ld-bed')&&(!water||s.selected!=='water'))return;e.preventDefault();if(node.dataset.ldSource)choose(s,node);s.drag={id:e.pointerId,node,x:e.clientX,y:e.clientY,moved:false,toy:node.hasAttribute('data-ld-toy'),water};node.setPointerCapture?.(e.pointerId);if(s.drag.toy)move(e);});
    bind(s,s.root,'pointermove',move);
    bind(s,s.root,'pointerup',e=>{const d=s.drag;if(!d||d.id!==e.pointerId)return;move(e);if(!s.drag)return;cancelDrag(s);s.board.querySelectorAll('.ld-pouring').forEach(n=>n.classList.remove('ld-pouring'));if(!d.moved)return;s.ignoreUntil=performance.now()+400;if(d.toy||d.water)return;const target=s.board.querySelector('[data-ld-target]');if(!target)return;const r=target.getBoundingClientRect();if(e.clientX>=r.left-18&&e.clientX<=r.right+18&&e.clientY>=r.top-18&&e.clientY<=r.bottom+18)place(s,target);});
    for(const name of ['pointercancel','lostpointercapture'])bind(s,s.root,name,()=>{cancelDrag(s);s.board.querySelectorAll('.ld-pouring').forEach(n=>n.classList.remove('ld-pouring'));});
    const loader=overlay(s,'<div class="ld-loading"><p>Getting our farm ready…</p><button data-exit>Back to games</button></div>');loader.querySelector('[data-exit]').onclick=close;
    const assets=[art+g.scene,art+'props.webp',base+'guides/'+g.farmer+'.webp',base+'play-pieces/wood-plank.webp',...(g.kind==='shapes'?[art+'toys.webp',base+'solo85/window-frame.webp',...['hen','sheep','goat'].map(a=>base+a+'.webp')]:[base+'solo85/seed-packet.webp',base+'animal-care/water.webp',base+'play-pieces/harvest-basket.webp',...C.words.map(wordArt)])];
    try{await Promise.all(assets.map(src=>readyImage(src,s.abort.signal)));if(!active(s))return;loader.remove();intro(s);}catch{if(!active(s))return;loader.innerHTML='<div class="ld-paper"><h2>Let’s load our farm pictures</h2><button data-retry>Try again</button><button data-exit>Back to games</button></div>';loader.querySelector('[data-retry]').onclick=()=>open(id,s.level,complete);loader.querySelector('[data-exit]').onclick=close;}
  }
  window.meadowLearningDay={open,close,games};
  window.meadowGamePreviews||={};window.meadowGamePreviews.shape_shadows=art+'shapes-preview.webp';window.meadowGamePreviews.first_sounds=art+'sounds-preview.webp';
})();
