/* Home offers only describe Plus. Every purchase stays behind the grown-up gate. */
(() => {
 'use strict';
 const welcome=document.querySelector('.welcome'),buttons=[...document.querySelectorAll('[data-vip-sticker]')];
 if(!welcome||buttons.length!==2)return;
 const price=document.querySelector('[data-vip-price]'),terms=document.querySelector('[data-vip-terms]');
 let offer=null,sequence=0,pending=null,lastCheck=-Infinity;
 const enabled=()=>{const build=window.meadowWeeklyFair?.getQualityBuild?.();return Number.isSafeInteger(build)&&build>=118&&build<=9999;};
 function render(){
  const visible=enabled()&&window.meadowLittlesCommerce?.getStatus().plus!==true;
  buttons.forEach(button=>{button.hidden=!visible;});welcome.classList.toggle('welcome-vip',visible);
  price.textContent=offer?.price?offer.price+' / month':'Monthly VIP plan';
  terms.textContent=offer?.price?(offer.reference?'Reference price · renews monthly':'Renews monthly · cancel anytime'):'Price in grown-up settings';
 }
 async function refresh(force=false){
  render();if(!enabled()||window.meadowLittlesCommerce?.getStatus().plus===true)return;
  if(pending)return pending;if(!force&&Date.now()-lastCheck<60000)return;
  const stamp=++sequence;lastCheck=Date.now();
  const work=(async()=>{try{const next=await window.meadowLittlesCommerce.getOffer();if(stamp===sequence&&next)offer=next;}catch{if(stamp===sequence)offer=null;}if(stamp===sequence)render();})();
  pending=work;try{await work;}finally{if(pending===work)pending=null;}
 }
 buttons.forEach(button=>button.addEventListener('click',()=>{if(!enabled()||window.meadowLittlesCommerce.getStatus().plus)return;window.meadowLittlesCommerce.open();}));
 window.addEventListener('meadow-quality-change',()=>{void refresh();});
 window.addEventListener('meadow-commerce-change',()=>{sequence++;offer=null;pending=null;lastCheck=-Infinity;void refresh(true);});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
 void refresh();
})();
