/* Foreground presence only. No stored device ID, authentication or gameplay writes. */
((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.meadowPresence=api;})(globalThis,()=>{
 'use strict';
 function create(a){
  const now=a.now||(()=>performance.now());let epoch=null,flight=null,lookup=null,next=0,failures=0,wasReady=false,foreground=true,stopped=false;
  const active=()=>!stopped&&foreground&&a.visible()&&a.ready();
  function cancel(){if(flight){flight.cancelled=true;flight.abort.abort();}flight=null;}
  function transmit(e,online){
   cancel();const abort=new AbortController(),job={abort};flight=job;const packet={p_game:'meadow',p_session:e.session,p_seq:++e.seq,p_online:online};
   if(online)e.mightBeOnline=true;else e.mightBeOnline=false;
   let timer;const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{abort.abort();reject(Error('Presence timeout'));},4000);});
   const work=(async()=>{if(online){const waiting={};lookup=waiting;let s;try{s=await a.session(e.client);}finally{if(lookup===waiting)lookup=null;}if(epoch!==e||!active()||a.owner()!==e.owner||abort.signal.aborted)return null;if(s?.user?.id!==e.owner||!s.access_token)throw Error('No existing session');e.token=s.access_token;}
    if(!e.token||abort.signal.aborted)return null;return a.send(packet,e.token,abort.signal,!online);
   })();
   Promise.race([work,timeout]).then(result=>{if(epoch===e&&online&&!job.cancelled){if(result?.ok===true)failures=0;else{failures++;next=now()+Math.min(120000,15000*2**Math.min(failures,3));}}}).catch(()=>{if(epoch===e&&online&&!job.cancelled){failures++;next=now()+Math.min(120000,15000*2**Math.min(failures,3));}}).finally(()=>{clearTimeout(timer);if(flight===job){flight=null;if(epoch!==e||!active()||next===0)tick();}});
  }
  function offline(e){if(e?.mightBeOnline){if(e.token)transmit(e,false);else{e.mightBeOnline=false;cancel();}}}
  function tick(){
   if(stopped)return;const owner=a.owner()||'',client=a.client();
   if(epoch&&(epoch.owner!==owner||epoch.client!==client)){offline(epoch);epoch=null;next=0;failures=0;wasReady=false;}
   if(!owner||!client){wasReady=false;return;}
   if(!epoch){const session=a.uuid();if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(session))return;epoch={owner,client,session,seq:0,token:'',mightBeOnline:false};}
   if(!active()){offline(epoch);wasReady=false;return;}
   if(!wasReady){wasReady=true;if(!failures)next=0;}
   if(flight||lookup||now()<next)return;next=now()+15000;transmit(epoch,true);
  }
  return {tick,suspend(){offline(epoch);wasReady=false;},pause(){foreground=false;offline(epoch);wasReady=false;},resume(){foreground=true;tick();},sync(){tick();},stop(){offline(epoch);stopped=true;},snapshot:()=>({session:epoch?.session||null,seq:epoch?.seq||0,inFlight:!!flight,failures})};
 }
 function attach(a){
  let visible=true;const p=create({...a,visible:()=>visible&&!document.hidden&&document.visibilityState==='visible',uuid:()=>crypto.randomUUID(),session:async client=>(await client.auth.getSession()).data?.session,
   send:async(packet,token,signal,keepalive)=>{const response=await fetch('https://ejavqlyozqhzqogflqzr.supabase.co/rest/v1/rpc/fairplay_presence132',{method:'POST',headers:{apikey:'sb_publishable_NGAHium82O8-2idyjUON5w_37bUAezE',Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(packet),signal,keepalive});if(!response.ok)throw Error('Presence unavailable');return response.json();}});
  const hide=()=>{visible=false;p.pause();},show=()=>{visible=true;p.resume();};
  document.addEventListener('visibilitychange',()=>document.hidden?hide():show());window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show);document.addEventListener('pause',hide);document.addEventListener('resume',show);
  // Supported Capacitor lifecycle when the existing wrapper exposes App; never install a plugin here.
  try{const registration=window.Capacitor?.Plugins?.App?.addListener('appStateChange',s=>s.isActive?show():hide());registration?.catch?.(()=>{});}catch{}
  window.addEventListener('meadow-cloud-ready',()=>p.sync());setInterval(()=>p.tick(),1000);p.tick();api.pause=()=>p.suspend();api.sync=()=>p.sync();return p;
 }
 const api={create,attach};return api;
});
