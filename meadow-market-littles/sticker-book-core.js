(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowStickerBookCore=api;})(globalThis,()=>{
 'use strict';
 const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const safeId=id=>typeof id==='string'&&/^[a-z0-9_-]{1,80}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id);
 function dateParts(value=new Date()){
  const d=value instanceof Date?value:new Date(value);if(!Number.isFinite(d.getTime()))return null;
  const year=d.getFullYear(),month=d.getMonth()+1,day=d.getDate();if(year<2000||year>9999)return null;
  return {year,month,day,stamp:year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0')};
 }
 function validDate(text){if(typeof text!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(text))return false;const [y,m,d]=text.split('-').map(Number),date=new Date(y,m-1,d,12);return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d&&y>=2000;}
 function validBook(book){return object(book)&&book.schema===1&&object(book.stickers)&&Object.keys(book.stickers).length<=1024&&Object.entries(book.stickers).every(([key,date])=>{const [id,year,...extra]=key.split('@');return safeId(id)&&!extra.length&&(year===undefined||/^\d{4}$/.test(year)&&Number(year)>=2000)&&validDate(date)&&(!year||date.startsWith(year+'-12-'));});}
 function keyFor(game,year){if(!game||!safeId(game.id))return null;return game.seasonal?(Number.isInteger(year)&&year>=2000&&year<=9999?game.id+'@'+year:null):game.id;}
 function legacyWon(state,id){
  if(!safeId(id))return false;
  if(Number(state?.minigames?.records?.[id]?.wins)>0)return true;
  if(id.startsWith('together_'))return Number(state?.together?.[id.slice(9)])>0;
  if(id.startsWith('care_'))return Object.entries(state?.care||{}).some(([key,n])=>key.endsWith(':'+id.slice(5))&&Number(n)>0);
  return id==='market'&&Number(state?.market?.deliveries)>0;
 }
 function earned(state,game,year){const key=keyFor(game,year),book=state?.minigames?.stickerBook;return !!key&&((validBook(book)&&own(book.stickers,key))||!game.seasonal&&legacyWon(state,game.id));}
 function collect(state,game,date=new Date(),options={}){
  const parts=dateParts(date);if(!parts||!object(state?.minigames)||!game||game.seasonal&&parts.month!==12)return {earned:false};
  const key=keyFor(game,parts.year);if(!key)return {earned:false};
  const stamped=validBook(state.minigames.stickerBook)&&own(state.minigames.stickerBook.stickers,key);
  if(stamped||options.firstCompletion!==true&&earned(state,game,parts.year))return {earned:false};
  const old=state.minigames.stickerBook;if(old!==undefined&&!validBook(old))return {earned:false,protected:true};
  const book=old||{schema:1,stickers:{}};if(Object.keys(book.stickers).length>=1024)return {earned:false};
  book.stickers=Object.fromEntries([...Object.entries(book.stickers),[key,parts.stamp]]);state.minigames.stickerBook=book;
  return {earned:true,key,game:game.id,year:game.seasonal?parts.year:null,date:parts.stamp};
 }
 function years(state,date=new Date()){
  const current=dateParts(date)?.year||2026,result=new Set([current]),book=state?.minigames?.stickerBook;
  if(validBook(book))for(const key of Object.keys(book.stickers)){const year=key.split('@')[1];if(year)result.add(Number(year));}
  return [...result].sort((a,b)=>b-a);
 }
 function catalogue(state,games,{date=new Date(),seasonYear}={}){
  const year=seasonYear||dateParts(date)?.year||2026;
  return games.filter(g=>safeId(g.id)).map(g=>({...g,stickerKey:keyFor(g,year),stickerEarned:earned(state,g,year),stickerYear:g.seasonal?year:null}));
 }
 return {dateParts,validDate,validBook,keyFor,legacyWon,earned,collect,years,catalogue,safeId};
});
