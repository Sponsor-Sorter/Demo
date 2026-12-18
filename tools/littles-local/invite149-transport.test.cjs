'use strict';
require('./qa-network.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../meadow-market-littles/littles-cloud.js'),'utf8');
function fixture(){
 let user={id:crypto.randomUUID(),email_confirmed_at:'fixture',is_anonymous:false};
 const calls=[],result={contract:'littles-invite-v1',result:'ok',enabled:true,stars:3};
 const client={auth:{getUser:async()=>({data:{user}}),getSession:async()=>({data:{session:{user,access_token:'fixture'}}})}};
 const context=vm.createContext({console,AbortSignal,fetch:async(url,opts)=>{
  calls.push({url,body:JSON.parse(opts.body),credentials:opts.credentials});
  return {ok:true,json:async()=>result};
 }});
 vm.runInContext(source.replace('globalThis.meadowLittlesCloud={','globalThis.fixture=(c,u)=>{user=u;client=c;giftAuthEpoch++;};globalThis.meadowLittlesCloud={'),context);
 context.fixture(client,user);
 return {api:context.meadowLittlesCloud,calls,result,context,change:()=>{user={...user,id:crypto.randomUUID()};context.fixture(client,user);}};
}
test('Only bounded parent invite operations, no arbitrary grant, identifier or review metadata',async()=>{
 const f=fixture();
 for(const action of ['award','verify','review','bound','challenge','reserve'])await assert.rejects(f.api.invite(action));
 await assert.rejects(f.api.invite('accept','NOT-A-CODE'));
 assert.equal(f.calls.length,0);
 await f.api.invite('accept','LIT-AAAA-BBBB-CCCC');
 assert.deepEqual(f.calls[0].body,{p_action:'accept',p_code:'LIT-AAAA-BBBB-CCCC'});
 assert.equal(f.calls[0].credentials,'omit');
 f.result.stars=500;
 await assert.rejects(f.api.invite('status'));
});
test('No native receipt or stale owner can contact the install verifier',async()=>{
 const f=fixture();
 assert.equal((await f.api.invite('check')).result,'update_required');
 f.result.challenge=crypto.randomUUID();
 f.context.Capacitor={Plugins:{LittlesInvites:{proof:async()=>{f.change();return {};}}}};
 await assert.rejects(f.api.invite('check'),/ACCOUNT_CHANGED/);
 assert.deepEqual(f.calls.map(x=>x.body.p_action),['status','challenge']);
});
