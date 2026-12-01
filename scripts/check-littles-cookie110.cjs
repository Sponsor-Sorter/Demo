'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),C=require('../meadow-market-littles/christmas-more-core.js');let checks=0;const ok=(v,m)=>{checks++;assert(v,m);};
for(const level of [1,5,9])for(let seed=1;seed<=50;seed++){
 const s=C.create('cookies',level,seed);ok(!C.fillIcing(s,'#ee6677')&&!C.addTopping(s,'stars',.5,.5,'#ee6677'),'No decorating before baking');s.phase='decorate';
 const points=[[.4,.5],[.6,.5]];ok(C.ice(s,points,'#ee6677'),'Stroke begins');points[0][0]=.9;ok(s.icing[0][0].points[0][0]===.4,'Stored strokes own their input coordinates');
 const stroke=s.icing[0][0];stroke.points.push([.7,.6]);ok(s.icing[0][0].points.length===3,'Visible stroke is retained before pointer up or cancellation');
 for(const kind of C.toppingKinds)ok(C.addTopping(s,kind,.5,.5,'#ee6677'),'Each decoration accepted');const before=JSON.stringify(s.toppings[0]);ok(C.fillIcing(s,'#70bdeb'),'Bucket fills');ok(s.icing[0].length===2&&s.icing[0][0].fill&&s.icing[0][0].colour==='#70bdeb'&&s.icing[0][1]===stroke,'Base fill preserves the child’s actual drawing');ok(JSON.stringify(s.toppings[0])===before,'Changing icing preserves decorations on top');
 ok(C.ice(s,[[.5,.5]],'#ffd653'),'A new colour can draw over the fill');ok(s.icing[0][0].colour==='#70bdeb'&&s.icing[0][1].colour==='#ee6677'&&s.icing[0][2].colour==='#ffd653','No random or retroactive colour change');ok(C.fillIcing(s,'#70bd6d')&&s.icing[0].length===3&&s.icing[0][0].colour==='#70bd6d'&&s.icing[0][1]===stroke,'Repeated recolouring changes only the base');
 ok(!C.fillIcing(s,'red')&&!C.addTopping(s,'unknown',.5,.5,'#ffffff')&&!C.addTopping(s,'stars',NaN,.5,'#ffffff'),'Reject malformed tools and values');
 ok(C.decorated(s),'Cookie finishes once');ok(!C.decorated(s),'Next cookie starts untouched');ok(JSON.stringify(s.toppings[0])===before,'Next cookie preserves earlier work');
 while(s.decorateIndex<s.goal){C.addTopping(s,'sprinkles',.5,.5,'#ee6677');ok(C.decorated(s),'Creative decorations alone are allowed');}ok(s.completed&&!C.fillIcing(s,'#ffffff')&&!C.addTopping(s,'stars',.5,.5,'#ffffff'),'Won artwork is immutable');
}
const root=path.resolve(__dirname,'../meadow-market-littles');
const sw=fs.readFileSync(root+'/sw.js','utf8');for(const shape of C.shapes){const f='assets/generated/christmas110/icing-'+shape+'.png',b=fs.readFileSync(root+'/'+f);ok(b.readUInt32BE(16)===320&&b.readUInt32BE(20)===320,'Square exact-artwork icing mask');ok(sw.includes('./'+f),'Mask available offline');}
console.log('Cookie110: '+checks+' drawing persistence, colour, fill, decoration and tray checks passed.');
