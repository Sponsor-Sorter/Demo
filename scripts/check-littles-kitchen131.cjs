'use strict';
require('../tools/littles-local/qa-network.cjs');
const C=require('../meadow-market-littles/kitchen-more-core.js'),a=require('assert/strict');let checks=0,rounds=0;
function assert(fn){fn();checks++;}
assert(()=>a.throws(()=>C.create('unknown')));
for(const kind of Object.keys(C.ids))for(const level of [1,7,12])for(const seed of [1,17,131]){
 const s=C.create(kind,level,seed);let steps=0,wrong=false,paints=0,cuts=0;
 while(!s.completed&&steps++<1500){switch(s.phase){
 case'gather':case'toppings':case'layers':{const expected=C.expected(s);if(!wrong){const bad=C.choices(s).find(id=>id!==expected);a(bad);a(!C.choose(s,bad));a(!C.hint(s));a(!C.choose(s,bad));a(C.hint(s));a.equal(C.expected(s),expected);wrong=true;}a(C.choices(s).includes(expected));a(C.choose(s,expected));break;}
 case'mix':{const before=s.mix;for(let i=0;i<20;i++)C.mix(s,.74,.36);a.equal(s.mix,before);for(let i=0;i<=100;i++){const t=i/100*Math.PI*5;C.mix(s,.5+Math.cos(t)*.24,.36+Math.sin(t)*.10);}break;}
 case'pour':{const before=s.pour;C.pour(s,NaN);a.equal(s.pour,before);for(let i=0;i<30;i++)C.pour(s,.1);break;}
 case'cooking':case'cooking_again':case'baking':{const phase=s.phase,t=s.timer;C.tick(s,100);a(s.timer-t<=.100001);for(let i=0;i<100&&s.phase===phase;i++)C.tick(s,.1);break;}
 case'flip':a(!C.flip(s,0));a(C.flip(s,-.3));break;case'stack':a(C.stack(s));break;
 case'roll':case'wash':for(let y=.15;y<.9;y+=.07)for(let x=.15;x<.9;x+=.07)C.work(s,x,y);break;
 case'sauce':case'spread':case'drizzle':{if(s.phase==='spread'&&!s.spread){const ex=C.expected(s),bad=C.choices(s).find(x=>x!==ex);a(!C.choose(s,bad));a(!C.choose(s,bad));a(C.hint(s));a(C.choose(s,ex));wrong=true;}a(!C.finishPaint(s));C.startStroke(s);for(let y=.2;y<.85;y+=.055)for(let x=.2;x<.85;x+=.04)C.brush(s,x,y);C.stop(s);a(C.coverage(s)>=.42);a(C.finishPaint(s));paints++;break;}
 case'chop':case'slice':{const phase=s.phase;a(!C.cut(s,[[.1,.1],[.1,.1],[.1,.1],[.1,.1]]));for(const [from,to]of C.lines(s)){const points=Array.from({length:22},(_,i)=>[from[0]+(to[0]-from[0])*i/21,from[1]+(to[1]-from[1])*i/21]);C.cut(s,points);cuts++;if(s.phase!==phase)break;}break;}
 case'oven_open':case'oven_ready':a(C.oven(s,'open'));break;case'oven_load':a(C.oven(s,'load'));break;case'oven_close':a(C.oven(s,'close'));break;case'oven_out':a(C.oven(s,'out'));break;
 case'press':a(!C.press(s,0));a(C.press(s,.3));break;case'wrap':a(C.fold(s,s.folds.includes(0)?1:0));break;case'pack':case'serve':a(C.serve(s));break;default:throw Error('Unhandled '+s.phase);
 }}
 a(s.completed,kind+' complete actual action sequence');a.equal(s.order,level>=7?3:2);a(!C.serve(s));a(!C.oven(s,'open'));a(!C.choose(s,'flour'));a(wrong);if(kind!=='pancakes')a(cuts>0);a(paints>0);checks++;rounds++;
}
const p=C.create('pizza'),snapshot=JSON.stringify(p);for(const n of [NaN,Infinity,-1]){C.work(p,n,.5);C.work(p,.5,n);}assert(()=>a.equal(JSON.stringify(p),snapshot));
assert(()=>{const b={kind:'sandwiches'};a(C.inside(b,.5,.5));a(!C.inside(b,.03,.5));a(!C.inside(b,.5,.95));a(C.breadOutline.length>=8);const fs=require('fs'),root=require('path').join(__dirname,'../meadow-market-littles');a(fs.statSync(root+'/assets/generated/kitchen131/bread-states.png').size>10000);a(fs.readFileSync(root+'/sw.js','utf8').includes('assets/generated/kitchen131/bread-states.png'));});
const s=C.create('sandwiches');a.equal(s.phase,'wash');a(!C.serve(s));a(!C.fold(s,0));a(!C.oven(s,'load'));checks++;
assert(()=>{const fs=require('fs'),vm=require('vm'),context={window:{meadowKitchenMoreCore:C,addEventListener(){}},document:{addEventListener(){}}};vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'../meadow-market-littles/kitchen-more.js'),'utf8'),context);let quality;context.window.meadowKitchenMore.attach({quality:()=>quality});for(const bad of [undefined,null,NaN,Infinity,131.1,'131',130]){quality=bad;a.equal(context.window.meadowKitchenMore.available(),false);}quality=131;a.equal(context.window.meadowKitchenMore.available(),true);});
assert(()=>{const H=require('../meadow-market-littles/hub-core.js'),list=Object.values(C.ids).map(id=>({id}));a.deepEqual(H.gameList(list,'cooking').map(g=>g.id),list.map(g=>g.id));a.equal(new Set(Object.values(C.ids)).size,3);});
assert(()=>{const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),root=path.join(__dirname,'../meadow-market-littles'),audio=JSON.parse(fs.readFileSync(root+'/assets/audio/kitchen131-generation.json')),ctx={window:{}};vm.runInNewContext(fs.readFileSync(root+'/approved-voices.js','utf8'),ctx);const approved=ctx.window.meadowApprovedVoices; a.equal(audio.files.length,29);a.equal(new Set(audio.files.map(f=>f.id)).size,29);for(const f of audio.files){a.equal(f.voice,approved.cast[f.farmer]);a.equal(approved.clips[f.id].farmer,f.farmer);a.equal(approved.clips[f.id].evidence,'kitchen131-generation.json');a.equal(f.selectedGeneration,1);a.equal(f.settings.speed,.91);a.equal(f.settings.stability,.5);a.equal(f.settings.similarity,.75);a.equal(f.settings.speakerBoost,true);const bytes=fs.readFileSync(root+'/assets/audio/'+f.id+'.mp3');a.equal(bytes.length,f.bytes);a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),f.sha256);a(f.exportVerification.voiceAndTranscriptMatchedInPlayer);a(fs.readFileSync(root+'/sw.js','utf8').includes(f.id+'.mp3?v=56'));}for(const id of ['kitchen128-cakes-gather','kitchen128-cakes-mix','kitchen128-cakes-done','kitchen128-recipes-done'])a(approved.clips[id]);});
console.log(JSON.stringify({checks,fullRounds:rounds,normalGameStateOnly:true,productionNetwork:false}));
