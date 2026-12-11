'use strict';
// Verify the drawn tray assembly, without a browser, account, or game-state mutation.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../meadow-market-littles'),C=require(path.join(root,'kitchen-more-core.js'));
function context(){let matrix=[1,0,0,1,0,0];const stack=[],images=[];const mul=n=>{const[a,b,c,d,e,f]=matrix,[A,B,C,D,E,F]=n;matrix=[a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f];};const g=new Proxy({save(){stack.push([...matrix]);},restore(){assert(stack.length);matrix=stack.pop();},translate(x,y){mul([1,0,0,1,x,y]);},scale(x,y){mul([x,0,0,y,0,0]);},rotate(a){mul([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]);},transform(...m){mul(m);},drawImage(im,...args){images.push({asset:im.src||'paint',args,matrix:[...matrix]});}},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});return{g,images,balanced:()=>stack.length===0&&matrix.every((v,i)=>Math.abs(v-[1,0,0,1,0,0][i])<1e-7)};}
const world={window:{meadowKitchenMoreCore:C},document:{createElement:()=>({getContext:()=>context().g})},console};
vm.runInNewContext(fs.readFileSync(path.join(root,'kitchen-render.js'),'utf8'),world);
world.window.meadowKitchenRender.ovenFrame=(g,{contents,layout})=>contents?.(g,layout);
vm.runInNewContext(fs.readFileSync(path.join(root,'kitchen-more-render.js'),'utf8'),world);
const R=world.window.meadowKitchenMoreRender,images=new Map(R.assets.map(src=>[src,{src,width:src.includes('kitchen128/props')?2000:1600,height:1600}]));
const determinant=r=>r.matrix[0]*r.matrix[3]-r.matrix[1]*r.matrix[2];
function draw(w,h,level,phase,options={}){const c=context(),s=C.create('pizza',level);Object.assign(s,{phase,placed:['cheese','tomato','cucumber'],strokes:[]});const opts={door:1,...options};if(opts.motion)opts.motion={type:opts.motion,before:s,start:0,duration:1000};R.draw(c.g,images,C,s,w,h,options.time??1000,opts);assert(c.balanced(),'Every rendering path restores its canvas transform');return c.images;}
function tray(rows){const r=rows.find(x=>x.asset.endsWith('kitchen128/props.png')&&x.args[0]===1200&&x.args[1]===400);assert(r,'Tray must be drawn');return{x:r.matrix[4],y:r.matrix[5],size:r.args[6]};}
function samePose(a,b){for(const key of ['x','y','size'])assert(Math.abs(a[key]-b[key])<1e-7,'No tray pose jump at '+key);}
let cases=0;
for(const[w,h]of [[844,390],[1024,768]])for(const level of [1,7]){
 for(const phase of ['oven_load','oven_close','baking','oven_ready','oven_out']){
  const normal=draw(w,h,level,phase),explicitPublic=draw(w,h,level,phase,{trayProjection:false});assert.deepEqual(normal,explicitPublic,'The projection is opt-in until quality136 activation');const publishedFood=normal.filter(x=>x.asset.endsWith('kitchen131/props.png'));assert(publishedFood.length&&publishedFood.every(x=>Math.abs(determinant(x)-1)<1e-7));
  const projected=draw(w,h,level,phase,{trayProjection:true}),surface=tray(projected),food=projected.filter(x=>x.asset.endsWith('kitchen131/props.png'));assert(food.length);for(const item of food){const d=Math.abs(determinant(item));assert(d>.4&&d<.7,'Pizza and toppings must lie on the tray plane');if(item.args[0]===400&&item.args[1]===400){assert(item.args[6]<=surface.size*.9);assert(item.args[7]*d<=surface.size*.6,'Pizza height must fit the tray surface');}}
  cases++;
 }
 const opts={trayProjection:true};samePose(tray(draw(w,h,level,'oven_load',{...opts,motion:'load'})),tray(draw(w,h,level,'oven_close',opts)));samePose(tray(draw(w,h,level,'oven_out',{...opts,motion:'out'})),tray(draw(w,h,level,'oven_load',opts)));cases+=2;
}
console.log('PASS '+cases+' oven projection, public-default and complete-tray animation cases');
