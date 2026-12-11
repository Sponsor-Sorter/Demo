(() => {
 'use strict';
 const BUILD=142, TYPE='LITTLES_BUNDLE_STATUS', runtimeType='text/littles-runtime';
 const graph={idle:['probing'],probing:['updating','activating','reloading','loading','retry','cancelled'],updating:['activating','reloading','loading','running','retry','cancelled'],activating:['updating','reloading','running','retry','cancelled'],reloading:['cancelled'],loading:['running','retry','cancelled'],running:['updating'],retry:['probing'],cancelled:['reloading']};
 let state='idle',sequence=0,owner=null,managed='serviceWorker'in navigator,registration=null;
 const history=[];
 function transition(next){if(next===state)return;if(!graph[state]?.includes(next))throw Error('Invalid adventure startup transition');history.push({from:state,to:next});if(history.length>32)history.shift();state=next;}
 function current(op){if(owner!==op||op.controller.signal.aborted)throw Error('Startup cancelled');}
 function begin(parent){owner?.controller.abort();const op={sequence:++sequence,controller:new AbortController(),parent,unlink:null};if(parent){const abort=()=>op.controller.abort();parent.addEventListener('abort',abort,{once:true});op.unlink=()=>parent.removeEventListener('abort',abort);if(parent.aborted)op.controller.abort();}owner=op;op.timer=setTimeout(()=>{if(owner===op){op.timedOut=true;op.controller.abort();}},95000);return op;}
 function finish(op){clearTimeout(op.timer);op.unlink?.();if(owner===op)owner=null;}
 function owned(promise,op){return new Promise((resolve,reject)=>{const abort=()=>{clean();reject(Error('Startup cancelled'));},clean=()=>op.controller.signal.removeEventListener('abort',abort);op.controller.signal.addEventListener('abort',abort,{once:true});if(op.controller.signal.aborted)return abort();Promise.resolve(promise).then(value=>{clean();owner===op&&!op.controller.signal.aborted?resolve(value):reject(Error('Startup cancelled'));},error=>{clean();reject(error);});});}
 function pause(ms,signal){return new Promise((resolve,reject)=>{const abort=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);reject(Error('Startup cancelled'));},timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();});}
 function probe(worker,op){return new Promise(resolve=>{if(op.controller.signal.aborted||!worker||worker.state==='redundant')return resolve(null);const channel=new MessageChannel();let done=false,timer;const finish=value=>{if(done)return;done=true;clearTimeout(timer);op.controller.signal.removeEventListener('abort',abort);channel.port1.close();channel.port2.close();resolve(value);},abort=()=>finish(null);timer=setTimeout(()=>finish(null),750);channel.port1.onmessage=event=>{if(done||owner!==op||op.controller.signal.aborted)return;const v=event.data;if(v?.type===TYPE&&v.phase==='verifying'&&Number.isInteger(v.build)){clearTimeout(timer);timer=setTimeout(()=>finish(null),12000);return;}finish(owner===op&&!op.controller.signal.aborted&&v?.type===TYPE&&Number.isInteger(v.build)&&v.build>=1&&v.ready===true?{build:v.build}:null);};op.controller.signal.addEventListener('abort',abort,{once:true});try{worker.postMessage({type:TYPE},[channel.port2]);}catch{finish(null);} });}
 async function inspect(worker,op){if(!worker)return null;if(worker.state==='installing'||worker.state==='redundant')return null;return probe(worker,op);}
 async function coherent(target,op,{repair=false}={}){
  const service=navigator.serviceWorker,first=service.controller;let status=await probe(first,op);current(op);
  if(status?.build>=target)return {build:status.build,changed:false};
  transition('updating');
  try{registration ||= await owned(service.getRegistration(),op);}
  catch(error){current(op);if(!service.controller){managed=false;return {unsupported:true};}throw error;}
  current(op);
  let updateStarted=false,repairStarted=false;const until=Date.now()+95000;
  while(Date.now()<until){
   current(op);const controlled=service.controller,activeStatus=await inspect(controlled,op);current(op);if(activeStatus?.build>=target)return {build:activeStatus.build,changed:controlled!==first};
   if(registration){
    const candidate=registration.installing||registration.waiting;
    if(candidate){const available=await inspect(candidate,op);current(op);if(available?.build>=target){transition('activating');candidate.postMessage({type:'SKIP_WAITING',build:available.build});for(let i=0;i<200;i++){current(op);if(service.controller!==controlled){transition('updating');break;}if(candidate.state==='redundant')break;await pause(100,op.controller.signal);}if(state==='activating')transition('updating');continue;}}
   }
   if(!updateStarted){updateStarted=true;try{if(registration)await owned(registration.update(),op);else registration=await owned(service.register('./sw.js',{updateViaCache:'none'}),op);}catch(error){if(!service.controller){managed=false;return {unsupported:true};}if(!registration)throw error;}current(op);}
   else if(repair&&!repairStarted&&registration&&!registration.installing&&!registration.waiting){repairStarted=true;registration=await owned(service.register('./sw.js?bundle='+BUILD,{updateViaCache:'none'}),op);current(op);}
   await pause(200,op.controller.signal);
  }
  throw Error('Adventure update could not finish');
 }
 function reload(){transition('reloading');location.reload();}
 async function loadRuntime(op){transition('loading');for(const original of [...document.querySelectorAll('script[type="'+runtimeType+'"]')]){current(op);await new Promise((resolve,reject)=>{const script=document.createElement('script');for(const attr of original.attributes)if(attr.name!=='type')script.setAttribute(attr.name,attr.value);script.async=false;const clean=()=>{script.onload=null;script.onerror=null;op.controller.signal.removeEventListener('abort',abort);},abort=()=>{clean();script.remove();reject(Error('Startup cancelled'));};script.onload=()=>{clean();owner===op&&!op.controller.signal.aborted?resolve():reject(Error('Startup cancelled'));};script.onerror=()=>{clean();reject(Error('Adventure file unavailable'));};op.controller.signal.addEventListener('abort',abort,{once:true});original.replaceWith(script);});}current(op);if(!window.meadowLittlesApp)throw Error('Adventure could not open');transition('running');document.documentElement.removeAttribute('data-littles-booting');document.querySelector('#littles-startup')?.remove();}
 function showRetry(){const heading=document.querySelector('#littles-startup-title'),copy=document.querySelector('#littles-startup-copy'),button=document.querySelector('#littles-startup-retry');if(heading)heading.textContent='Let’s try opening your adventure again';if(copy)copy.textContent='Check your connection and try again. Your progress stays safe.';if(button){button.hidden=false;button.onclick=()=>location.reload();}}
 async function start(){
  transition('probing');const op=begin();
  try{
   let result={build:BUILD,changed:false};
   if(managed)result=await coherent(BUILD,op,{repair:true});
   current(op);if(result.changed||result.build>BUILD)return reload();
   await loadRuntime(op);
  }catch(error){
   if(owner===op&&state!=='cancelled'){
    if(op.controller.signal.aborted&&!op.timedOut){if(graph[state]?.includes('cancelled'))transition('cancelled');}
    else{transition('retry');showRetry();}
   }
  }finally{finish(op);}
 }
 window.addEventListener('pagehide',()=>{owner?.controller.abort();if(graph[state]?.includes('cancelled'))transition('cancelled');},{once:true});
 document.addEventListener('visibilitychange',()=>{if(!document.documentElement.hasAttribute('data-littles-booting'))return;if(document.hidden){owner?.controller.abort();if(graph[state]?.includes('cancelled'))transition('cancelled');}else if(state==='cancelled')reload();});
 window.meadowLittlesBoot={get managed(){return managed;},getStatus:()=>({state,build:BUILD,managed,history:history.map(x=>({...x}))}),installUpdate:async(target,signal)=>{if(state!=='running'||!Number.isInteger(target)||target<=BUILD)throw Error('Update not ready');const op=begin(signal);try{transition('updating');const result=await coherent(target,op);current(op);if(!result.unsupported&&result.build<target)throw Error('Update version unavailable');transition('running');return result;}catch(error){if(owner===op&&graph[state]?.includes('running'))transition('running');throw error;}finally{finish(op);}}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
