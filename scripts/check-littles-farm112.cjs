'use strict';
const fs=require('fs'),assert=require('assert/strict'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'../meadow-market-littles'),C=require(root+'/christmas-more-core.js'),X=require(root+'/christmas-core.js');let checks=0;
const ok=(v,m)=>{checks++;assert(v,m);};
for(const level of [1,5,9])for(let seed=1;seed<=100;seed++)for(const kind of ['cookies','train','bells']){
 const farm=C.create(kind,level,seed,{everyday:true}),festive=C.create(kind,level,seed);
 ok(farm.id===C.regularIds[kind]&&festive.id===C.ids[kind],'Separate stable completion/allowance IDs');
 ok(farm.everyday&&!festive.everyday,'Edition snapshot survives a calendar boundary');
 if(kind==='cookies'){
  ok(!farm.choices.includes('tree')&&farm.choices.length>=3,'Everyday shapes contain no Christmas tree');
  ok(farm.orders.every(x=>farm.choices.includes(x)),'Every cookie order has its visible cutter');
  ok(farm.goal===festive.goal,'Same meaningful creative progression');
 }else{
  const a={...farm},b={...festive};for(const s of [a,b]){delete s.id;delete s.everyday;}
  ok(JSON.stringify(a)===JSON.stringify(b),'Seasonal art does not change validated puzzle rules');
 }
}
let quality=112,date=new Date(2027,0,1),ctx={window:{meadowChristmasMoreCore:C,meadowChristmasCore:X,addEventListener(){}},document:{addEventListener(){}},Date,Map,Set,setInterval(){},setTimeout(){},clearTimeout(){}};
vm.runInNewContext(fs.readFileSync(root+'/christmas-more.js','utf8'),ctx);const view=ctx.window.meadowChristmasMore;view.attach({quality:()=>quality,now:()=>date});
ok(view.regularGames.length===3&&new Set([...view.regularGames,...view.games].map(g=>g.id)).size===6,'Three distinct replacement pairs');
for(const year of [2026,2027,2028,2036])for(let month=0;month<12;month++)for(const day of [1,new Date(year,month+1,0).getDate()]){
 date=new Date(year,month,day,23,59,59);ok(view.available()===(month===11),'Festive calendar boundaries');ok(view.regularAvailable()===(month!==11),'Everyday calendar boundaries');
 ok([...view.games,...view.regularGames].filter(g=>g.available()).length===3,'Exactly one edition of each game visible');
 for(const kind of ['cookies','train','bells'])ok(!view.open(kind,month===11?'farm':'christmas'),'Unavailable edition cannot start from stale menu/book');
}
for(const bad of [111,undefined,null,'112',112.1,NaN,Infinity,10000]){quality=bad;date=new Date(2027,0,1);ok(!view.regularAvailable()&&!view.open('cookies','farm'),'Private gate fails closed');}
quality=112;date=new Date(NaN);ok(!view.regularAvailable(),'Invalid date cannot open regular edition');
const source=fs.readFileSync(root+'/christmas-more.js','utf8'),book=fs.readFileSync(root+'/sticker-book.js','utf8');
ok(source.includes("k!=='snowflakes'"),'Everyday decoration palette omits snowflakes');
ok(source.includes("'Blue circle'"),'Everyday blue bell has its own non-holiday symbol');
ok(book.includes('g.stickerEarned||!g.available||g.available()'),'Earned everyday keepsakes remain visible during December');
ok(book.includes("game.returnLabel||'Back in December'"),'Locked regular sticker correctly says January');
const index=fs.readFileSync(root+'/index.html','utf8'),sw=fs.readFileSync(root+'/sw.js','utf8');
for(const file of ['christmas-more-core.js','christmas-more.js','christmas-more.css','sticker-book.js'])ok(index.includes(file+'?v=3')&&sw.includes('./'+file+'?v=3'),'Atomic updated controller/style '+file);
for(const f of fs.readdirSync(root+'/assets/generated/farm112'))ok(sw.includes('./assets/generated/farm112/'+f),'New art available offline '+f);
console.log('Farm112: '+checks+' edition, calendar, ID, progression and offline checks passed.');
