/* Review reminders are UI preferences, never farm, reward or rating authority. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowReviewCore=api;})(globalThis,()=>{
 'use strict';
 const DAY=86400000,COOLDOWN=30*DAY,SESSION_GAP=30*60000,destinations=['website','google_play','steam'];
 const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
 const count=v=>Number.isSafeInteger(v)&&v>=0?Math.min(v,1000000000):0;
 const time=v=>{const n=typeof v==='string'?Date.parse(v):v;return Number.isFinite(n)&&n>=0&&n<8640000000000000-COOLDOWN?n:0;};
 function preferences(p){
  if(!p||typeof p.disabled!=='boolean'||!p.already_reviewed||destinations.some(k=>typeof p.already_reviewed[k]!=='boolean')||!(p.later_until===null||typeof p.later_until==='string'&&Number.isFinite(Date.parse(p.later_until))))return null;
  return {disabled:p.disabled,later_until:p.later_until,already_reviewed:Object.fromEntries(destinations.map(k=>[k,p.already_reviewed[k]]))};
 }
 const empty=()=>({disabled:false,later_until:null,already_reviewed:{website:false,google_play:false,steam:false}});
 function progress(p={}){return {sessions:count(p.sessions),completed:count(p.completed),lastVisit:time(p.lastVisit),lastPrompt:time(p.lastPrompt),launch:typeof p.launch==='string'?p.launch.slice(0,80):'',rounds:[...new Set((Array.isArray(p.rounds)?p.rounds:[]).filter(uuid))].slice(-128)};}
 function visit(p,launch,now){p=progress(p);if(!p.sessions||p.launch!==launch&&now-p.lastVisit>=SESSION_GAP){p.sessions++;p.lastVisit=now;p.launch=launch;}return p;}
 function complete(p,id,legacy=0){p=progress(p);if(!uuid(id)||p.rounds.includes(id))return p;p.rounds.push(id);p.rounds=p.rounds.slice(-128);p.completed=Math.max(p.completed+1,count(legacy));return p;}
 function pending(p,entries,now){p=preferences(p)||empty();for(const e of entries){if(e.choice==='never')p.disabled=true;else if(e.choice==='already_reviewed'&&destinations.includes(e.destination))p.already_reviewed[e.destination]=true;else if(e.choice==='later')p.later_until=new Date(Math.max(time(p.later_until),time(e.at)+COOLDOWN)).toISOString();}return p;}
 function eligible({progress:p,prefs,review,now,platform,online,ready,safe,shown,farmActivities=0}){
  p=progress(p);prefs=preferences(prefs);return !!prefs&&platform!=='steam'&&online&&ready&&safe&&!shown&&!prefs.disabled&&!Object.values(prefs.already_reviewed).some(Boolean)&&!uuid(review?.id)&&p.sessions>=2&&(p.completed>=3||count(farmActivities)>=3)&&now>=time(prefs.later_until)&&(!p.lastPrompt||now-p.lastPrompt>=COOLDOWN);
 }
 function status(value){if(value?.schema_version!==1||value.game!=='meadow'||typeof value.can_submit!=='boolean'||!preferences(value.preferences)||!(value.review===null||uuid(value.review?.id)&&['pending','approved','rejected','hidden'].includes(value.review.status)))return null;return{preferences:preferences(value.preferences),review:value.review?{id:value.review.id,status:value.review.status}:null,can_submit:value.can_submit};}
 return {DAY,COOLDOWN,SESSION_GAP,destinations,uuid,time,count,preferences,empty,progress,visit,complete,pending,eligible,status};
});
