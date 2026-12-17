// Full-size images are ordinary links when scripting or dialog support is unavailable.
const viewer=document.getElementById('shot-viewer');
if (viewer?.showModal) {
  const image=viewer.querySelector('img');
  let shots=[],index=0,title='',origin;
  function show(n) {
    index=(n+shots.length)%shots.length;
    const source=shots[index].querySelector('img');
    image.alt=source.alt;
    image.src=source.src;
    viewer.querySelector('p').textContent=title+' · '+(index+1)+' / '+shots.length;
    viewer.querySelector('span').textContent=source.alt;
  }
  function open(rail,i,button) {
    origin=button;
    shots=[...rail.querySelectorAll('.screen')];
    title=rail.closest('article').querySelector('h2').textContent;
    show(i);
    viewer.showModal();
    document.documentElement.classList.add('viewing-game');
  }
  viewer.addEventListener('close',()=>{
    document.documentElement.classList.remove('viewing-game');
    image.removeAttribute('src');
    origin?.focus({preventScroll:true});
  });
  viewer.querySelector('[data-close]').onclick=()=>viewer.close();
  viewer.querySelector('[data-prev]').onclick=()=>show(index-1);
  viewer.querySelector('[data-next]').onclick=()=>show(index+1);
  viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
  viewer.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      show(index+(e.key==='ArrowLeft'?-1:1));
    }
  });
  let start;
  image.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
  image.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    if(Math.abs(dx)>52&&Math.abs(dx)>2*Math.abs(e.changedTouches[0].clientY-start.clientY))show(index+(dx<0?1:-1));
    start=null;
  });
  for (const rail of document.querySelectorAll('.shot-rail')) {
    const button=rail.parentElement.querySelector('.view-shots');
    button.hidden=false;
    button.onclick=()=>open(rail,0,button);
    rail.querySelectorAll('.screen').forEach((link,i)=>{
      link.addEventListener('click',e=>{
        if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
        e.preventDefault();open(rail,i,link);
      });
    });
  }
}
const gifts=document.getElementById('gift-codes');
if(gifts){
  function refresh(){
    const cards=[...gifts.querySelectorAll('.gift')];
    for(const card of cards)card.hidden=!!card.dataset.until&&Date.parse(card.dataset.until)<=Date.now();
    gifts.hidden=cards.every(c=>c.hidden);
    document.querySelector('.jump-gifts').hidden=gifts.hidden;
  }
  refresh();
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  setInterval(refresh,30000);
  for(const button of gifts.querySelectorAll('.gift-copy')){
    const code=button.parentElement.querySelector('code');
    button.hidden=false;
    let reset;
    button.onclick=async()=>{
      refresh();
      if(button.closest('.gift').hidden)return;
      clearTimeout(reset);
      try{await navigator.clipboard.writeText(code.textContent);button.textContent='Copied ✓';}
      catch{
        const range=document.createRange();range.selectNodeContents(code);
        const selected=window.getSelection();
        selected.removeAllRanges();selected.addRange(range);
        button.textContent='Code selected';
      }
      reset=setTimeout(()=>button.textContent='Copy code',2500);
    };
  }
}

