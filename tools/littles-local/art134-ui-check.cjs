'use strict';
const assert=require('node:assert/strict');
// Ordinary full-app input. Read-only geometry chooses targets; no runtime save, state or entitlement injection.
module.exports=async function artUI({page,url,out}){
 const cases=[];
 async function open(game,sheet,{quality=134,pinQuality=false}={}){
  await page.goto(url+'/qa/hub119-home?quality='+quality,{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('[data-hub-library]').click();
  await page.locator('[data-hub-game="'+game+'"]').click();await page.locator('#mini-start').click();
  let release,started,held,route;if(pinQuality){held=new Promise(resolve=>release=resolve);const began=new Promise(resolve=>started=resolve);route=async request=>{started();await held;await request.continue();};await page.route('**/art-fill134/bundle.json?v=134',route);await page.locator('[data-art-scene="'+sheet+'"]').click();await Promise.race([began,new Promise((_,reject)=>setTimeout(()=>reject(Error('Geometry request not observed')),8000))]);await page.evaluate(()=>{meadowWeeklyFair.getQualityBuild=()=>133;});release();}else await page.locator('[data-art-scene="'+sheet+'"]').click();await page.locator('#art-canvas').waitFor();if(pinQuality){assert.match(await page.locator('#mini-count').innerText(),/\/\s*6$/,'In-flight page keeps its selected six-area geometry');await page.evaluate(()=>{meadowWeeklyFair.getQualityBuild=()=>134;});await page.unroute('**/art-fill134/bundle.json?v=134',route);cases.push('In-flight quality change cannot mix geometry versions');}
  await page.locator('[data-art-tool="bucket"]').click();
 }
 async function geometry(sheet){return page.evaluate(async id=>{
  const base='assets/generated/art-fill134/'+id,data=await fetch(base+'.json').then(r=>r.json()),image=new Image();image.src=base+'-mask.png';await image.decode();const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.drawImage(image,0,0);const b=ctx.getImageData(0,0,512,512).data,mask=Uint16Array.from({length:512*512},(_,i)=>b[i*4]+b[i*4+1]*256);return {data,anchors:meadowArtCore.labelAnchors(mask)};
 },sheet);}
 async function tap(point){const r=await page.locator('#art-canvas').boundingBox(),side=Math.min(r.width,r.height);await page.mouse.click(r.x+(r.width-side)/2+point.x/512*side,r.y+(r.height-side)/2+point.y/512*side);}
 await page.setViewportSize({width:844,height:390});
 const sheet='15-duck-pond-friends';await open('colourbynumber',sheet,{pinQuality:true});let shape=await geometry(sheet);const target=shape.data.regions[0],point=shape.anchors[target.id];
 await page.locator('[data-art-color="'+((target.paint+1)%shape.data.palette.length)+'"]').click();await tap(point);await assert.doesNotReject(()=>page.locator('#art-hint').isHidden().then(v=>assert(v)));await tap(point);await page.locator('#art-hint').waitFor();const beforeHint=await page.locator('#mini-count').innerText();await page.locator('#art-hint').click();assert.equal(await page.locator('#mini-count').innerText(),beforeHint,'Hint never paints, completes or rewards');cases.push('Two genuine wrong gestures offer a non-winning paint hint');
 await tap(point);const painted=await page.locator('#mini-count').innerText();await page.locator('#art-undo').click();assert.notEqual(await page.locator('#mini-count').innerText(),painted);await page.locator('#art-redo').click();assert.equal(await page.locator('#mini-count').innerText(),painted);cases.push('Actual bucket fill, undo and redo');
 await page.locator('#art-scenes').click();await page.locator('[data-art-scene="'+sheet+'"]').click();await page.locator('#art-canvas').waitFor();assert.equal(await page.locator('#mini-count').innerText(),painted);cases.push('Normal gallery exit restores the same saved picture');
 await page.locator('[data-art-tool="bucket"]').click();for(const region of shape.data.regions){await page.locator('[data-art-color="'+region.paint+'"]').click();await tap(shape.anchors[region.id]);}
 await page.screenshot({path:out+'/FULL-ROUND-LANDSCAPE.png'});assert.equal(await page.locator('#art-finish').isDisabled(),false);const download=page.waitForEvent('download');await page.locator('#art-save-picture').click();const file=await download;await file.saveAs(out+'/EXPORTED-DUCK.png');cases.push('Complete numbered-colouring round and real PNG export');
 await page.locator('#art-finish').click();await page.locator('.mini-result-overlay').waitFor();cases.push('Normal completion path');
 await page.setViewportSize({width:360,height:800});await open('matchpainting','16-hen-chick-egg');shape=await geometry('16-hen-chick-egg');for(const region of shape.data.regions){await page.locator('[data-art-color="'+region.paint+'"]').click();await tap(shape.anchors[region.id]);}assert.equal(await page.locator('#art-finish').isDisabled(),false);await page.screenshot({path:out+'/FULL-ROUND-COMPACT.png'});cases.push('Complete matching-paint round in compact portrait');
 await page.setViewportSize({width:1024,height:768});await page.screenshot({path:out+'/FULL-ROUND-TABLET.png'});cases.push('Tablet layout');
 const legacyRequests=[];page.on('request',request=>legacyRequests.push(request.url()));await open('colourbynumber',sheet,{quality:133});assert.match(await page.locator('#mini-count').innerText(),/\/\s*5$/,'Public133 retains the accepted five-area sheet');assert(!legacyRequests.some(url=>url.includes('/art-fill134/')),'Public133 does not request private geometry');cases.push('Public133 keeps accepted geometry during private staging');
 return cases;
};
