/* Parent review preferences. Separate from children's progress and purchase data. */
(function(root){
 'use strict';
 const DAY=86400000,COOLDOWN=30*DAY,DESTINATIONS=['website','google_play'],PREFIX='meadow-littles-reviews-v1:';
 const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);
 const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,1000000):0;
 const fresh=()=>({version:1,sessions:0,completed:0,session:'',deferUntil:0,disabled:false,reported:{website:false,google_play:false},pending:[]});
 function read(value){
  if(value==null)return fresh();const x=JSON.parse(value);
  if(!x||x.version!==1||!Number.isSafeInteger(x.sessions)||x.sessions<0||!Number.isSafeInteger(x.completed)||x.completed<0||typeof x.session!=='string'||typeof x.disabled!=='boolean'||!Number.isFinite(x.deferUntil)||x.deferUntil<0||!x.reported||DESTINATIONS.some(k=>typeof x.reported[k]!=='boolean')||!Array.isArray(x.pending)||x.pending.length>8)throw Error('Invalid review preference');
  for(const p of x.pending)if(!p||!uuid(p.request_id)||!['later','never','already_reviewed'].includes(p.choice)||!DESTINATIONS.includes(p.destination))throw Error('Invalid queued preference');
  return {version:1,sessions:count(x.sessions),completed:count(x.completed),session:x.session.slice(0,100),deferUntil:x.deferUntil,disabled:x.disabled,reported:{website:x.reported.website,google_play:x.reported.google_play},pending:x.pending.map(p=>({...p}))};
 }
 function remote(value){
  if(!value||value.schema_version!==1||value.game!=='littles'||typeof value.can_submit!=='boolean'||!value.preferences)throw Error('Review status unavailable');
  const p=value.preferences,a=p.already_reviewed;if(typeof p.disabled!=='boolean'||!a||['website','google_play','steam'].some(k=>typeof a[k]!=='boolean'))throw Error('Review status unavailable');
  const until=p.later_until===null?0:Date.parse(p.later_until);if(!Number.isFinite(until))throw Error('Review status unavailable');
  if(value.review!==null&&(!value.review||typeof value.review.id!=='string'||!['pending','approved','rejected','hidden'].includes(value.review.status)))throw Error('Review status unavailable');
  // Review text, names and ratings are never retained by the child game.
  return {disabled:p.disabled,deferUntil:until,reported:{website:a.website,google_play:a.google_play},steamReported:a.steam,websiteReview:value.review!==null,websiteStatus:value.review?.status||null,canSubmit:value.can_submit};
 }
 function create(options){
  const storage=options.storage,now=options.now||Date.now,token=options.sessionToken,makeId=options.uuid;
  let actor=null,identityStamp='',epoch=0,state=fresh(),healthy=false,known=false,websiteReview=false,websiteStatus=null,canSubmit=false,steamReported=false,chain=Promise.resolve();
  const key=()=>PREFIX+(actor||'signed-out');
  function persist(){try{storage.setItem(key(),JSON.stringify(state));healthy=true;return true;}catch{healthy=false;return false;}}
  function bind(){
   const identity=options.identity?.()||{},next=uuid(identity.userId)?identity.userId:null,stamp=next+':'+String(identity.sessionKey||'');
   if(stamp===identityStamp)return false;identityStamp=stamp;actor=next;epoch++;known=false;websiteReview=false;websiteStatus=null;canSubmit=false;steamReported=false;chain=Promise.resolve();
   try{state=read(storage.getItem(key()));healthy=true;}catch{state=fresh();healthy=false;}
   return true;
  }
  function touch(){bind();if(!options.enabled?.()||!actor||!healthy)return;let changed=false;
   if(state.session!==token){state.session=token;state.sessions=Math.min(1000000,state.sessions+1);changed=true;}
   const completed=count(options.completedRounds?.());if(completed>state.completed){state.completed=completed;changed=true;}if(changed)persist();
  }
  function snapshot(){touch();return {actor,epoch,sessions:state.sessions,completed:state.completed,disabled:state.disabled,reported:{...state.reported},deferUntil:state.deferUntil,storageHealthy:healthy,remoteKnown:known,websiteReview,websiteStatus,canSubmit,pending:state.pending.length};}
  function eligible({parentArea=false,steam=false}={}){touch();return !!(options.enabled?.()&&actor&&parentArea&&!steam&&healthy&&known&&state.sessions>=2&&state.completed>=3&&!state.disabled&&!state.reported.website&&!state.reported.google_play&&!steamReported&&!websiteReview&&now()>=state.deferUntil);}
  function completed(){bind();if(!actor||!healthy||!options.enabled?.())return;const before=state.completed;touch();state.completed=Math.min(1000000,Math.max(before+1,state.completed));persist();}
  function shown(){touch();if(!healthy)return false;state.deferUntil=Math.max(state.deferUntil,now()+COOLDOWN);return persist();}
  function choose(choice,destination='website'){
   touch();if(!['later','never','already_reviewed'].includes(choice)||!DESTINATIONS.includes(destination))throw Error('Invalid review choice');
   if(choice==='never')state.disabled=true;else if(choice==='already_reviewed')state.reported[destination]=true;
   state.deferUntil=Math.max(state.deferUntil,now()+COOLDOWN);
   if(actor&&!state.pending.some(p=>p.choice===choice&&(choice!=='already_reviewed'||p.destination===destination))){const request_id=makeId();if(!uuid(request_id))throw Error('Invalid request reference');state.pending.push({request_id,choice,destination});}
   return persist();
  }
  async function refresh(){
   touch();if(!actor||!options.enabled?.()||typeof options.request!=='function'){known=false;return snapshot();}
   const bound=actor,stamp=epoch;
   const task=chain.catch(()=>{}).then(async()=>{
    bind();if(actor!==bound||epoch!==stamp)return false;
    try{
     while(state.pending.length){const p={...state.pending[0]},ack=await options.request('preferences',p);if(ack?.ok!==true)throw Error('Review preference unavailable');remote(ack);bind();if(actor!==bound||epoch!==stamp)return false;if(state.pending[0]?.request_id===p.request_id){state.pending.shift();persist();}}
     const answer=remote(await options.request('status',{}));bind();if(actor!==bound||epoch!==stamp)return false;
     state.disabled=state.disabled||answer.disabled;for(const d of DESTINATIONS)state.reported[d]=state.reported[d]||answer.reported[d];state.deferUntil=Math.max(state.deferUntil,answer.deferUntil);
     websiteReview=answer.websiteReview;websiteStatus=answer.websiteStatus;canSubmit=answer.canSubmit;steamReported=answer.steamReported;known=true;persist();return true;
    }catch{if(actor===bound&&epoch===stamp)known=false;return false;}
   });chain=task;await task;return snapshot();
  }
  return {snapshot,eligible,completed,shown,choose,refresh,bind,constants:{COOLDOWN}};
 }
 const api={create,read,remote,COOLDOWN,PREFIX};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.meadowLittlesReviewCore=api;
})(typeof window!=='undefined'?window:null);
