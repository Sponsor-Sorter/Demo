/* Stickers are keepsakes of completed play, never a purchase or a daily streak. */
(() => {
 'use strict';
 const C=window.meadowStickerBookCore,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let api={},games=[],dialog=null,page=0,filter='all',year,returnFocus,pending=null,unsubscribes=[],starting=new Map(),lastPageSize=8;
 const pageSize=()=>window.innerHeight>window.innerWidth?6:window.innerHeight<500?4:8;
 const now=()=>api.now?.()||new Date(),state=()=>api.state?.(),ready=()=>{const n=api.quality?.()??window.meadowWeeklyFair?.getQualityBuild?.();return Number.isInteger(n)&&n>=106&&n<=9999;};
 const eligible=()=>games.filter(g=>!g.qualityBuild||(api.quality?.()??0)>=g.qualityBuild),cutout=g=>!!g.stickerImage&&(api.quality?.()??0)>=107,picture=g=>cutout(g)?g.stickerImage:g.image;
 const getGame=id=>games.find(g=>g.id===id),hasParent=()=>[...document.querySelectorAll('dialog[open]')].some(d=>d!==dialog);
 function attach(options={}){
  api=options;games=[...new Map((options.games||[]).filter(g=>C.safeId(g.id)).map(g=>[g.id,g])).values()];
  unsubscribes.forEach(fn=>fn?.());starting.clear();
  unsubscribes=[window.meadowLittlesAccess?.subscribeBegin?.(id=>{const g=getGame(id),date=now(),parts=C.dateParts(date);if(g&&parts)starting.set(id,{date,earned:C.earned(state(),g,parts.year)});}),window.meadowLittlesAccess?.subscribeComplete?.(id=>record(id))];refresh();
 }
 function record(id,date=now()){
  if(!ready())return {earned:false};const game=getGame(id),s=state();if(!s||!game)return {earned:false};
  const start=starting.get(id);starting.delete(id);
  const result=C.collect(s,game,start?.date||date,{firstCompletion:start?.earned===false});
  if(result.earned){pending={...result,at:Date.now()};api.save?.();refresh();window.dispatchEvent(new CustomEvent('meadow-sticker-earned',{detail:{game:id}}));}
  return result;
 }
 function rows(){
  let list=C.catalogue(state(),eligible(),{date:now(),seasonYear:year});
  if(filter==='collected')list=[...list.filter(g=>!g.seasonal&&g.stickerEarned),...C.years(state(),now()).flatMap(y=>C.catalogue(state(),eligible(),{date:now(),seasonYear:y}).filter(g=>g.seasonal&&g.stickerEarned))];
  if(filter==='christmas')list=list.filter(g=>g.seasonal);
  if(filter==='all')list=list.filter(g=>!g.seasonalReplacement||g.stickerEarned||!g.available||g.available());
  if(filter==='all'&&C.dateParts(now()).month!==12)list.sort((a,b)=>Number(!!a.seasonal)-Number(!!b.seasonal));
  return list;
 }
 function summary(){const list=C.catalogue(state(),eligible(),{date:now()}),seasonal=C.years(state(),now()).flatMap(y=>C.catalogue(state(),eligible(),{date:now(),seasonYear:y}).filter(g=>g.seasonal));return {collected:list.filter(g=>!g.seasonal&&g.stickerEarned).length+seasonal.filter(g=>g.stickerEarned).length,total:list.filter(g=>!g.seasonal).length+seasonal.length};}
 function refresh(){
  const button=document.querySelector('#progress-button');if(button){button.setAttribute('aria-label',ready()?'My sticker book':'My progress');button.title=ready()?'My sticker book':'My progress';button.classList.toggle('sticker-book-new',ready()&&!!pending);}
  if(dialog?.open)render();
 }
 function close(){if(!dialog)return;dialog.close();dialog.remove();dialog=null;window.meadowAudio?.stopVoice();returnFocus?.focus?.({preventScroll:true});}
 function open(selection={}){
  if(!ready()||dialog?.open)return false;
  returnFocus=document.activeElement;year=Number.isInteger(selection.year)?selection.year:C.dateParts(now()).year;page=0;lastPageSize=pageSize();filter=summary().collected>0?'collected':'all';
  const initialRows=rows(),wantedIndex=initialRows.findIndex(g=>g.stickerEarned&&g.id===selection.game&&(!g.seasonal||g.stickerYear===selection.year)),wanted=initialRows[wantedIndex];if(wantedIndex>=0)page=Math.floor(wantedIndex/pageSize());
  dialog=document.createElement('dialog');dialog.className='sticker-album';dialog.setAttribute('aria-label','My farm sticker book');dialog.addEventListener('cancel',e=>{e.preventDefault();close();});document.body.append(dialog);dialog.showModal();render();dialog.querySelector('[data-sb-close]').focus({preventScroll:true});window.meadowAudio?.speak('christmas106-jade-book');pending=null;refresh();if(wanted)detail(wanted.stickerKey);return true;
 }
 function render(){
  if(!dialog?.open)return;const size=pageSize();if(size!==lastPageSize)page=Math.floor(page*lastPageSize/size);lastPageSize=size;const list=rows(),pages=Math.max(1,Math.ceil(list.length/size));page=Math.min(page,pages-1);
  const s=summary(),years=C.years(state(),now()),show=list.slice(page*size,page*size+size);
  dialog.innerHTML=`<section class="sb-scene"><header class="sb-head"><div><h1>My sticker book</h1><p>${s.collected} lovely ${s.collected===1?'sticker':'stickers'} collected</p></div><button class="sb-close" data-sb-close aria-label="Back to games">×</button></header><nav class="sb-tabs" aria-label="Sticker pages">${[['all','All stickers'],['collected','My stickers'],['christmas','Christmas']].map(([id,name])=>`<button data-sb-filter="${id}" aria-pressed="${filter===id}">${name}</button>`).join('')}${filter==='christmas'?`<label class="sb-year">Year <select aria-label="Christmas sticker year">${years.map(y=>`<option value="${y}" ${year===y?'selected':''}>${y}</option>`).join('')}</select></label>`:''}</nav><main class="sb-pages ${filter==='christmas'?'sb-christmas':''} ${size===4?'sb-compact':''}" aria-label="Page ${page+1}">${show.map((g,i)=>`<button class="sb-sticker ${g.stickerEarned?'sb-earned':'sb-waiting'}" data-sb-key="${esc(g.stickerKey)}" aria-label="${esc(g.name)} · ${g.stickerEarned?'collected':'play to collect'}" style="--sb-turn:${[-3,2,-2,3,-1,2][i]}deg"><span class="sb-picture ${cutout(g)?'sb-cutout':''}"><img src="${esc(picture(g))}" alt="">${g.stickerEarned?'<span class="sb-seal" aria-hidden="true">★</span>':'<span class="sb-outline" aria-hidden="true">✦</span>'}</span><strong>${esc(g.name)}</strong>${g.seasonal?`<small>Christmas ${g.stickerYear}</small>`:''}</button>`).join('')}${show.length?'':`<section class="sb-empty"><img src="assets/generated/guides/jade.webp" alt="Farmer Jade"><h2>Your little collection starts here</h2><p>Finish a game to keep its picture sticker.</p><button data-sb-all>Show all stickers</button></section>`}</main><footer class="sb-footer"><button data-sb-prev aria-label="Previous sticker page" ${page===0?'disabled':''}>‹</button><p>Page ${page+1} of ${pages}<small>${filter==='christmas'?'Christmas games return every December. Your stickers stay.':'One picture sticker for every completed game.'}</small></p><button data-sb-next aria-label="Next sticker page" ${page+1===pages?'disabled':''}>›</button></footer></section>`;
  dialog.querySelector('[data-sb-close]').onclick=close;
  dialog.querySelectorAll('[data-sb-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.sbFilter;page=0;render();});
  dialog.querySelector('select')?.addEventListener('change',e=>{year=Number(e.target.value);page=0;render();});
  dialog.querySelector('[data-sb-prev]').onclick=()=>turn(-1);dialog.querySelector('[data-sb-next]').onclick=()=>turn(1);
  dialog.querySelector('[data-sb-all]')?.addEventListener('click',()=>{filter='all';render();});
  dialog.querySelectorAll('[data-sb-key]').forEach(b=>b.onclick=()=>detail(b.dataset.sbKey));
  let start=null;const pagesBox=dialog.querySelector('.sb-pages');pagesBox.onpointerdown=e=>{start={x:e.clientX,y:e.clientY,id:e.pointerId};};pagesBox.onpointerup=e=>{if(start&&start.id===e.pointerId&&Math.abs(e.clientX-start.x)>70&&Math.abs(e.clientY-start.y)<50)turn(e.clientX<start.x?1:-1);start=null;};pagesBox.onpointercancel=()=>{start=null;};
 }
 function turn(n){const pages=Math.max(1,Math.ceil(rows().length/pageSize())),next=Math.min(pages-1,Math.max(0,page+n));if(next===page)return;page=next;render();dialog.querySelector('.sb-pages').classList.add(n>0?'sb-turn-next':'sb-turn-prev');}
 function detail(key){
  const game=rows().find(g=>g.stickerKey===key);if(!game)return;const parent=hasParent(),available=!game.available||game.available();
  dialog.querySelector('.sb-pages').innerHTML=`<section class="sb-detail"><img class="sb-big-sticker ${cutout(game)?'sb-cutout':''}" src="${esc(picture(game))}" alt="${esc(game.name)}"><div><h2>${esc(game.name)}</h2><p>${game.stickerEarned?'You collected this lovely sticker!':'Finish this game to keep its picture sticker.'}</p>${game.seasonal?`<p>Christmas ${game.stickerYear} · games open each December</p>`:''}<div class="sb-detail-actions"><button data-sb-back>Back to my book</button>${parent?'<button data-sb-return>Back to your game</button>':`<button data-sb-play ${available?'':'disabled'}>${available?(game.stickerEarned?'Play again':'Let’s collect it'):esc(game.returnLabel||'Back in December')}</button>`}</div></div></section>`;
  dialog.querySelector('[data-sb-back]').onclick=render;dialog.querySelector('[data-sb-return]')?.addEventListener('click',close);
  dialog.querySelector('[data-sb-play]')?.addEventListener('click',()=>{if(!available)return;close();game.open();});
 }
 function decorateWin(root){
  if(!ready()||!pending||Date.now()-pending.at>30000||root.querySelector('.sb-earned-notice'))return;
  const game=getGame(pending.game),earned={...pending};if(!game)return;
  const notice=document.createElement('section');notice.className='sb-earned-notice';notice.setAttribute('aria-label','New picture sticker');notice.innerHTML=`<img src="${esc(picture(game))}" alt=""><span>New sticker!</span><button>Open my sticker book</button>`;notice.querySelector('button').onclick=()=>open(earned);root.append(notice);pending=null;refresh();
 }
 window.addEventListener('meadow-quality-change',refresh);
 window.addEventListener('meadow-season-change',refresh);
 window.addEventListener('resize',()=>{if(dialog?.open)render();});
 window.meadowStickerBook={attach,open,close,refresh,record,decorateWin,summary};
})();
