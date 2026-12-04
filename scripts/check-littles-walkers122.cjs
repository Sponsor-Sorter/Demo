'use strict';const a=require('node:assert/strict'),fs=require('node:fs'),C=require('../meadow-market-littles/hub-core.js'),atlas=require('../meadow-market-littles/assets/generated/hub122/walker-frames.json'),root=__dirname+'/../meadow-market-littles/';let count=0;
a.equal(atlas.renderSize,350);a(atlas.renderSize/310>1.12&&atlas.renderSize/310<1.14);count+=2;
const old=require(root+'assets/generated/hub119/walker-anchors.json');
for(const who of C.avatars){const sheet=atlas.avatars[who];a.equal(sheet.frames.length,8);a.equal(sheet.frames.flat().length,64);a(Math.abs(sheet.bodyHeight*sheet.scale-atlas.avatars.jade.bodyHeight)<.01,'Matching body height, despite different image resolutions');count+=3;
 if(who!=='jade'){const bytes=fs.readFileSync(root+sheet.file);a.equal(bytes.readUInt32BE(16),sheet.width);a.equal(bytes.readUInt32BE(20),sheet.height);count+=2;}
 for(let d=0;d<8;d++)for(let i=0;i<8;i++){const f=C.walkFrame(atlas,who,d,i);a(f,'Complete finite bounded frame');a(f.sx+f.sw<=sheet.width&&f.sy+f.sh<=sheet.height,'No adjacent-cell overflow');count+=2;if(who==='jade'){a.equal(f.footY,old.jade[d][i]);a.equal(f.flip,false);count+=2;}else if(d===0||d===4){a.equal(f.flip,i>=4,'Opposite-foot half cycle');count++;}else{a.equal(f.flip,d>=5,'Correct diagonal/profile direction');count++;}}
}
for(const patch of [{footY:0},{sx:-1},{sw:1e6},{flip:'true'},{originX:1e6}]){const bad=structuredClone(atlas);Object.assign(bad.avatars.rhys.frames[0][0],patch);a.equal(C.walkFrame(bad,'rhys',0,0),null);count++;}
a.equal(C.walkFrame(atlas,'unknown',0,0),null);a.equal(C.walkFrame(atlas,'jade',8,0),null);a.equal(C.walkFrame(atlas,'jade',0,8),null);count+=3;
const pixels=new Uint8ClampedArray([255,0,0,1,255,255,0,12,120,80,45,13,50,180,70,255]);a.equal(C.clearAlphaNoise(pixels),2);a.deepEqual([...pixels],[0,0,0,0,0,0,0,0,120,80,45,13,50,180,70,255]);a.throws(()=>C.clearAlphaNoise(new Uint8ClampedArray(3)));count+=3;
console.log('Walkers122 measured frames, matching scale, planted feet, direction and clean alpha PASS ('+count+' assertions)');
