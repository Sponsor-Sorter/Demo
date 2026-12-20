'use strict';
const assert=require('node:assert/strict'),{create}=require('../meadow-and-market/presence.js');
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
(async()=>{
 let owner='a',ready=true,visible=true,time=0,n=0,calls=[],failure=false,pending=null;const client={};
 const p=create({owner:()=>owner,client:()=>client,ready:()=>ready,visible:()=>visible,now:()=>time,uuid:()=>`00000000-0000-4000-8000-${String(++n).padStart(12,'0')}`,session:async()=>({user:{id:owner},access_token:'token-'+owner}),send:(packet,token,signal,keepalive)=>{calls.push({packet,token,keepalive});if(pending)return new Promise(resolve=>pending.resolve=resolve);return failure?Promise.reject(Error('offline')):Promise.resolve({ok:true});}});
 p.tick();await flush();assert.equal(calls.length,1);assert.deepEqual(Object.keys(calls[0].packet).sort(),['p_game','p_online','p_seq','p_session']);assert.equal(calls[0].packet.p_online,true);
 for(let i=0;i<50;i++)p.tick();await flush();assert.equal(calls.length,1);time=15000;p.tick();await flush();assert.equal(calls.length,2);assert.equal(calls[1].packet.p_seq,2);
 p.pause();assert.equal(calls.at(-1).packet.p_online,false);assert(calls.at(-1).keepalive);await flush();time+=60000;p.tick();await flush();assert.equal(calls.length,3);
 p.resume();await flush();assert.equal(calls.length,4);assert.equal(calls.at(-1).packet.p_session,calls[0].packet.p_session);assert.equal(calls.at(-1).packet.p_seq,4);
 owner='b';p.tick();await flush();assert(calls.some(c=>c.packet.p_online===false&&c.token==='token-a'));assert.equal(calls.at(-1).token,'token-b');assert.notEqual(calls.at(-1).packet.p_session,calls[0].packet.p_session);
 ready=false;p.suspend();assert.equal(calls.at(-1).packet.p_online,false);await flush();const count=calls.length;time+=60000;p.tick();await flush();assert.equal(calls.length,count);
 ready=true;failure=true;p.sync();await flush();const failed=calls.length;time+=15000;p.tick();await flush();assert.equal(calls.length,failed,'errors back off');time+=15000;failure=false;p.tick();await flush();assert.equal(calls.length,failed+1);
 pending={};time+=15000;p.tick();await flush();const queued=calls.length;for(let i=0;i<100;i++){time+=1000;p.tick();}await flush();assert.equal(calls.length,queued,'one request, no queue growth');p.pause();assert.equal(calls.at(-1).packet.p_online,false);const old=pending;pending=null;old.resolve({ok:true});await flush();
 owner='';p.tick();await flush();const absent=calls.length;time+=200000;p.resume();await flush();assert.equal(calls.length,absent,'no account creation or anonymous inference');p.stop();
 let resolve;const late=[],q=create({owner:()=>owner,client:()=>client,ready:()=>true,visible:()=>true,uuid:()=>`00000000-0000-4000-8000-000000000099`,session:()=>new Promise(r=>resolve=r),send:packet=>late.push(packet)});owner='a';q.tick();q.pause();resolve({user:{id:'a'},access_token:'old'});await flush();assert.equal(late.length,0,'hidden session lookup cannot publish late online');q.stop();
 console.log('Presence284: foreground cadence, payload privacy, ordered offline/resume, account isolation, readiness, backoff, bounded flight, signed-out and late-session cases passed. No network or accounts.');
})().catch(e=>{console.error(e);process.exitCode=1;});
