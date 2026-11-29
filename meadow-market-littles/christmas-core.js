(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowChristmasCore=api;})(globalThis,()=>{
 'use strict';
 const gifts=['teddy','tractor','lamb','bauble','bell'],foods=['apple','carrot','corn','pumpkin','strawberry'];
 const ornaments=['bauble','bell','bow','snowflake','heart'];
 const ids={gifts:'christmas_gifts',tree:'christmas_tree',treats:'christmas_treats'};
 const level=n=>Math.min(9,Math.max(1,Number.isInteger(n)?n:1));
 const active=date=>{const d=date instanceof Date?date:new Date(date===undefined?Date.now():date);return Number.isFinite(d.getTime())&&d.getMonth()===11;};
 function random(seed){let s=(Number(seed)>>>0)||2654435761;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
 function shuffle(items,rng){const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
 function create(kind,n=1,seed=1){
  if(!Object.hasOwn(ids,kind))throw Error('Unknown Christmas game');
  n=level(n);const rng=random(seed),choiceCount=n<4?3:5,goal=kind==='tree'?(n<4?6:n<7?8:10):6+Math.floor((n-1)/2),pool=kind==='gifts'?gifts:foods,choices=shuffle(pool.slice(0,choiceCount),rng);
  const orders=[];while(orders.length<goal){const bag=shuffle(choices,rng);if(bag[0]===orders.at(-1))bag.reverse();orders.push(...bag);}orders.length=goal;
  return {kind,id:ids[kind],level:n,seed:Number(seed)>>>0,goal,choices,orders,index:0,misses:0,hint:false,phase:kind==='tree'?'decorate':kind==='gifts'?'choose':'feed',placed:{},star:false,ribbon:[],ribbonHits:[],completed:false};
 }
 function wrong(s){if(s.completed)return false;s.misses++;s.hint=false;return false;}
 function hint(s){if(s.completed||s.misses<2||!['choose','feed'].includes(s.phase))return false;s.hint=true;return true;}
 function choose(s,id){
  if(s.completed||!['choose','feed'].includes(s.phase)||!s.choices.includes(id))return false;
  if(id!==s.orders[s.index])return wrong(s);
  s.misses=0;s.hint=false;
  if(s.kind==='gifts'){s.phase='ribbon';s.ribbon=[];s.ribbonHits=[];}else s.phase='eating';
  return true;
 }
 function path(s){return s.level>=7?[[.12,.30],[.50,.70],[.88,.30]]:s.level>=4?[[.12,.68],[.88,.32]]:[[.12,.5],[.88,.5]];}
 function ribbonSamples(s){const points=path(s),out=[];for(let i=1;i<points.length;i++)for(let n=0;n<=16;n++){const t=n/16;out.push([points[i-1][0]+(points[i][0]-points[i-1][0])*t,points[i-1][1]+(points[i][1]-points[i-1][1])*t]);}return out;}
 function ribbonPoint(s,x,y){
  if(s.phase!=='ribbon'||!Number.isFinite(x)||!Number.isFinite(y))return false;
  const points=ribbonSamples(s),hits=new Set(s.ribbonHits);let touched=false;
  points.forEach((p,i)=>{if(Math.hypot(p[0]-x,p[1]-y)<=.12){hits.add(i);touched=true;}});
  s.ribbonHits=[...hits];if(touched){const last=s.ribbon.at(-1);if(!last||Math.hypot(last[0]-x,last[1]-y)>.004){if(s.ribbon.length>=512)s.ribbon=s.ribbon.filter((_,i)=>i%2===0);s.ribbon.push([x,y]);}}
  return touched;
 }
 function finishRibbon(s){const points=ribbonSamples(s),hits=new Set(s.ribbonHits);if(s.phase!=='ribbon'||hits.size/points.length<.78||!hits.has(0)||!hits.has(points.length-1))return false;s.phase='delivering';return true;}
 function advance(s){
  if(s.completed||!['eating','delivering'].includes(s.phase))return false;
  s.index++;s.misses=0;s.hint=false;
  if(s.index===s.goal){s.completed=true;s.phase='won';}else s.phase=s.kind==='gifts'?'choose':'feed';
  return true;
 }
 function place(s,item,slot){
  if(s.kind!=='tree'||s.completed||!Number.isInteger(slot)||slot<0||slot>=s.goal||!ornaments.includes(item))return false;
  s.placed[slot]=item;return true;
 }
 function remove(s,slot){if(s.kind!=='tree'||s.completed||!Object.hasOwn(s.placed,slot))return false;delete s.placed[slot];return true;}
 function star(s){if(s.kind!=='tree'||s.completed||Object.keys(s.placed).length<s.goal)return false;s.star=true;s.completed=true;s.phase='won';return true;}
 const branchSlots=[[.38,.32],[.65,.40],[.27,.51],[.53,.54],[.76,.63],[.36,.70],[.62,.76],[.20,.81],[.48,.85],[.80,.84]];
 return {gifts,foods,ornaments,ids,level,active,random,shuffle,create,choose,hint,path,ribbonSamples,ribbonPoint,finishRibbon,advance,place,remove,star,branchSlots};
});
