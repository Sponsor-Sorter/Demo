/* Invitation links contain only a private random code. Rewards are server-owned. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowInviteCore=api;})(globalThis,()=>{
 'use strict';
 const CODE=/^MM-[0-9A-HJKMNP-TV-Z]{26}$/,DAY=86400000;
 function code(value){const v=typeof value==='string'?value.trim().toUpperCase():'';return CODE.test(v)?v:'';}
 function link(value){const c=code(value);if(!c)throw Error('Choose a valid invitation code.');return 'https://sponsorsorter.com/meadow-and-market/#invite='+c;}
 function takeLink(location,history){
  const params=new URLSearchParams(String(location.hash||'').replace(/^#/,''));if(!params.has('invite'))return '';
  const c=code(params.get('invite'));params.delete('invite');const rest=params.toString();
  history.replaceState(history.state,'',location.pathname+location.search+(rest?'#'+rest:''));return c;
 }
 function state(value){
  if(value?.version!==1||typeof value.eligible!=='boolean'||typeof value.accepted!=='boolean'||typeof value.bonus_paid!=='boolean'||!Array.isArray(value.steps)||!value.steps.every(x=>['plant','water','harvest'].includes(x))||!Number.isSafeInteger(value.acceptances)||value.acceptances<0||value.acceptances>5||!(value.code===null||code(value.code))||typeof value.disabled!=='boolean'||!(value.later_until===null||typeof value.later_until==='string'&&Number.isFinite(Date.parse(value.later_until))))throw Error('Invitation status is unavailable.');
  return {...value,code:value.code||'',steps:[...new Set(value.steps)]};
 }
 function eligible({status,now,progress,safe,online,shown}){return !!status&&!status.disabled&&status.eligible&&!shown&&safe&&online&&progress.sessions>=2&&progress.farmActivities>=5&&(!status.later_until||now>=Date.parse(status.later_until));}
 function activityChecker(a){
  const now=a.now||Date.now,schedule=a.schedule||setTimeout,cancel=a.cancel||clearTimeout;let timer=0,flight=false,last=-Infinity;
  function reset(){if(timer)cancel(timer);timer=0;last=-Infinity;}
  function activity(){const s=a.snapshot(),who=a.owner();if(!s?.accepted||s.bonus_paid||timer||flight||now()-last<15000)return;
   timer=schedule(async()=>{timer=0;if(a.owner()!==who||!a.ready())return;flight=true;last=now();try{const next=await a.check();if(a.owner()===who&&next?.bonus_paid){a.settle();a.changed?.(next);}}catch{}finally{flight=false;}},2000);
  }
  return {activity,reset};
 }
 return {DAY,code,link,takeLink,state,eligible,activityChecker};
});
