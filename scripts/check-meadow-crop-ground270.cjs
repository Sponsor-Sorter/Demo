'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.env.MEADOW_CROP_SOURCE||path.resolve(__dirname,'../meadow-and-market'),game=fs.readFileSync(root+'/game.js','utf8'),measurements=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../tools/fixtures/meadow-crop-ground270.json'),'utf8'));
const assetRoot=process.env.MEADOW_CROP_ASSET_ROOT||root+'/assets/generated/crop-growth';
const c={growthCrops:new Set(measurements.map(m=>m.crop)),plotSide:o=>o.tier+1,plotWatered:()=>true,plotYield:()=>1,cropNeedBadge:()=>'',growthPlant:()=>'',window:{meadowRotations:{angle:o=>o.rotation||0}}};vm.createContext(c);vm.runInContext(game.slice(game.indexOf('  function plotArt('),game.indexOf('  function showPlotUpgrade')),c);
let checked=0;
for(const crop of measurements){const bytes=fs.readFileSync(path.join(assetRoot,crop.crop+'.webp'));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),crop.sha256,'Remeasure planting ground if artwork changes: '+crop.crop);
 for(let rotation=0;rotation<4;rotation++)for(let tier=0;tier<4;tier++)for(let stage=0;stage<4;stage++){
  const side=tier+1,o={crop:crop.crop,tier,rotation,plantedAt:1,x:4,y:5},before=JSON.stringify(o),html=c.plotArt(o,stage,stage/3*100,0),plants=[...html.matchAll(/--plant-left:([^%]+)%;--plant-top:([^%]+)%;--plant-width:([^%]+)%;--plant-height:([^%]+)%/g)];assert.equal(plants.length,side*side);assert.equal(JSON.stringify(o),before,'Rendering never changes logical farm state');assert(html.includes('soil-tilled-'+side+(rotation?'-r'+rotation:'')+'.svg'),'Soil uses the original exact rotated grid footprint');
  for(const [i,p]of plants.entries()){const x=i%side,y=Math.floor(i/side),left=+p[1],top=+p[2],w=+p[3],h=+p[4],cx=50+(x-y)*50/side,cy=(x+y+1)*50/side,m=crop.frames[stage];
   const visibleX=left+w*(m.bounds.left+m.bounds.right)/2/512,groundY=top+h*m.rootBandCentre[1]/512;
   assert(Math.abs(visibleX-cx)<.1/side,crop.crop+' visible width is horizontally centred');
   assert(Math.abs(groundY-cy)<1.5/side,crop.crop+' '+stage+' planting band is centred on its cell, not the rear half');
   assert(html.includes('--plant-depth:'+(20+(o.x+o.y+x+y)*2)), 'Existing worker/crop depth is retained');checked++;
  }
 }
}
// Apple is a single trunk, not a multi-stem strip. Its original contact and
// scaling remain anchored at the centre, including legacy saved apple plots.
for(let tier=0;tier<4;tier++){const side=tier+1,html=c.plotArt({crop:'apple',tier,plantedAt:1},3,100,0);assert(html.includes('crop-plants/apple.png'));for(const [i,p]of [...html.matchAll(/--plant-left:([^%]+)%;--plant-top:([^%]+)%;--plant-width:([^%]+)%;--plant-height:([^%]+)%/g)].entries()){assert(Math.abs(+p[2]+ +p[4]-(Math.floor(i/side)+i%side+1)*50/side)<1e-8);}}
// The unchanged flower-box geometry already centres this same 448/512 band:
// bottom30%, height164% => top -94%, ground -94 +164*.875 =49.5%.
const css=fs.readFileSync(root+'/style.css','utf8');assert(css.includes('bottom:30%!important;top:auto!important;width:82%!important;height:164%!important'));assert(Math.abs(-94+164*.875-50)<1);
console.log('Crop ground270: '+checked+' measured stage/tile contacts, eight pinned strips, unchanged soil/save/depth, legacy apples and existing flower ground passed.');
