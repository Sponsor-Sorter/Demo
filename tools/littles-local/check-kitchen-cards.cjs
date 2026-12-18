'use strict';
const assert=require('node:assert/strict');
// Measure painted text. A span with max-width can hide overflow in its own box metrics.
module.exports=async page=>{
 const failures=await page.evaluate(()=>{
  const out=[];
  for(const b of document.querySelectorAll('.kitchen-choice[data-item]')){
   const id=b.dataset.item,box=b.getBoundingClientRect();
   if(!box.width)continue;
   const span=b.querySelector('span'),range=document.createRange();
   range.selectNodeContents(span);
   const ink=range.getBoundingClientRect();
   if(ink.width<=0||ink.left<box.left+1||ink.right>box.right-1||ink.top<box.top||ink.bottom>box.bottom)
    out.push({id,caption:span.textContent,width:ink.width,card:box.width});
   if(id==='jam'&&(span.textContent!=='Jam'||b.getAttribute('aria-label')!=='Strawberry jam'))
    out.push({id,wrongName:true});
   const recipe=document.querySelector('.kitchen-more [data-recipe-item="'+id+'"]');
   if(recipe&&id==='cheese'&&recipe.firstElementChild.outerHTML!==b.firstElementChild.outerHTML)
    out.push({id,wrongPicture:true});
  }
  return out;
 });
 assert.deepEqual(failures,[],'Every kitchen caption fits and the recipe matches its card');
};
