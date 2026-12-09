'use strict';
require('../tools/littles-local/qa-network.cjs');
const fs=require('fs'),path=require('path'),vm=require('vm'),a=require('assert/strict'),root=path.resolve(__dirname,'../meadow-market-littles'),ctx={window:{}};
vm.runInNewContext(fs.readFileSync(root+'/art-core.js','utf8'),ctx);const core=ctx.window.meadowArtCore,N=512;
const mask=new Uint16Array(N*N);for(let y=60;y<450;y++)for(let x=20;x<490;x++)if(x<248||x>264)mask[y*N+x]=x<248?1:2;
const coverage=core.fillCoverage(mask);a(coverage&&coverage.length===mask.length);for(let i=0;i<mask.length;i++){a(coverage[i]>=0);if(mask[i])a.equal(coverage[i],i,'Existing playable region pixels never move');a(mask[coverage[i]]>0);}
const run={mask,coverage,paint:new Uint8ClampedArray(N*N*4),mode:'colourbynumber',tool:'bucket',color:0,data:{palette:[[200,50,20],[20,100,200]],regions:[{id:1,paint:0,area:228*390},{id:2,paint:1,area:225*390}]},undo:[],redo:[]};
core.snapshot(run);core.stamp(run,80,90);for(let i=0;i<mask.length;i++){if(mask[i]===2)a.equal(run.paint[i*4+3],0,'A fill must never paint another valid area');if(mask[coverage[i]]===1)a.equal(run.paint[i*4+3],255,'No unpainted fringe remains in owned coverage');}
const marks=run.paint.slice();core.progress(run);a.equal(run.done,1,'Underpaint does not auto-complete another area');run.color=1;core.stamp(run,390,90);a(run.paint.every((v,i)=>i%4!==3||v===255),'Completing both areas leaves zero transparent speckles');core.progress(run);a.equal(run.done,2);
run.paint=run.undo.pop();a(run.paint.every(v=>v===0),'Undo restores the untouched canvas including underpaint');
const old={...run,paint:marks.slice()};for(let i=0;i<mask.length;i++)if(!mask[i])old.paint[i*4+3]=0;const before=old.paint.slice(),rendered=core.coveredPaint(old);a.deepEqual(old.paint,before,'Rendering an old draft never mutates saved artwork');for(let i=0;i<mask.length;i++)if(mask[coverage[i]]===1)a.equal(rendered[i*4+3],255,'Previously filled artwork also renders without old gaps');
const anchors=core.labelAnchors(mask);for(const [id,r]of Object.entries(anchors)){a.equal(mask[r.y*N+r.x],Number(id));a(r.radius>20,'Number guide sits well inside its own large area');}
const blank=new Uint16Array(N*N);a.equal(core.fillCoverage(blank),null,'Blank free drawing never invents a fill region');
vm.runInNewContext(fs.readFileSync(root+'/art-scenes.js','utf8'),ctx);const scenes=ctx.window.meadowArtScenes.filter(s=>!s.drawingOnly);a.equal(scenes.length,47);a(scenes.filter(s=>s.paintAreas<=42&&!s.detailed).length>=10);for(const s of scenes){a(s.paintAreas>0);const data=JSON.parse(fs.readFileSync(root+'/assets/generated/art-fill134/'+s.id+'.json'));a.equal(s.paintAreas,data.regions.length);}
console.log('Art134: full fringe coverage, adjacent-area isolation, old-draft preservation, undo, progress, number anchors and all47 sheet metadata PASS.');

const bundle=JSON.parse(fs.readFileSync(root+'/assets/generated/art-fill134/bundle.json'));a.equal(bundle.contract,'littles-art-fill-v134');a.equal(Object.keys(bundle.sheets).length,47);for(const s of scenes){const entry=bundle.sheets[s.id];a.deepEqual(entry.data,JSON.parse(fs.readFileSync(root+'/assets/generated/art-fill134/'+s.id+'.json')));a.equal(entry.mask,'data:image/png;base64,'+fs.readFileSync(root+'/assets/generated/art-fill134/'+s.id+'-mask.png').toString('base64'));}
