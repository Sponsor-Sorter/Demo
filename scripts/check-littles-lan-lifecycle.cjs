'use strict';
require('../tools/littles-local/qa-network.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../meadow-market-littles');
const source=fs.readFileSync(process.env.LITTLES_LAN_SOURCE||path.join(root,'together-lan.js'),'utf8');
const sdp='v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=candidate:1 1 udp 1 192.168.1.2 5000 typ host\r\n';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
const drain=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
function fixture(options={}){
 const peers=[],timers=new Map(),events=[],page={};let serial=0,quality=options.quality??134;
 class Channel{
  readyState='connecting';bufferedAmount=0;sent=[];
  close(){this.readyState='closed';}
  send(message){if(this.throws)throw Error('Channel changed state');this.sent.push(message);}
  open(){this.readyState='open';this.onopen?.();}
 }
 class Peer{
  iceGatheringState='complete';connectionState='new';listeners=new Set();closed=false;
  constructor(config){assert.equal(config.iceServers.length,0);peers.push(this);}
  createDataChannel(){return this.channel=new Channel();}
  createOffer(){return this.offer?.promise||Promise.resolve({type:'offer',sdp});}
  createAnswer(){return this.answer?.promise||Promise.resolve({type:'answer',sdp});}
  async setLocalDescription(d){if(this.closed)throw Error('Closed peer');this.localDescription=d;}
  async setRemoteDescription(d){if(this.closed)throw Error('Closed peer');this.remoteDescription=d;}
  addEventListener(type,fn){this.listeners.add(fn);}
  removeEventListener(type,fn){this.listeners.delete(fn);}
  gather(){this.iceGatheringState='complete';for(const fn of [...this.listeners])fn();}
  close(){this.closed=true;}
 }
 const window={meadowWeeklyFair:{getQualityBuild:()=>quality},addEventListener:(type,fn)=>page[type]=fn};
 const sandbox={window,RTCPeerConnection:Peer,crypto:{randomUUID:()=>`room-${++serial}`},TextEncoder,TextDecoder,Uint8Array,Date,Error,Set,Map,JSON,Object,Promise,Number,atob,btoa,
  setTimeout:(fn,ms)=>{const id=++serial;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id)};
 if(options.legacy)vm.runInNewContext(fs.readFileSync(path.join(root,'together-lan-legacy.js'),'utf8'),sandbox,{filename:'together-lan-legacy.js'});
 vm.runInNewContext(source,sandbox,{filename:'together-lan.js'});
 const api=window.meadowTogetherLAN;api.on((type,data)=>events.push({type,data}));
 return {api,peers,timers,events,page,Channel,setQuality(value){quality=value;},fire(ms){for(const [id,t] of [...timers])if(t.ms===ms){timers.delete(id);t.fn();}}};
}
const code=d=>'MLLAN1.j.'+btoa(JSON.stringify(d)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const room=(type='offer')=>({type,sdp,session:'other-local-room',colour:'blue',created:Date.now()});
const tests=[];const test=(name,fn)=>tests.push({name,fn});
test('close during ICE gathering cancels immediately and cannot write to a replacement peer',async()=>{
 const f=fixture();const first=f.api.offer('blue').catch(e=>e);const old=f.peers[0];
 old.iceGatheringState='gathering';await drain();const stale=[...old.listeners][0];
 f.api.close();const second=await f.api.offer('green');const error=await first;
 assert.equal(error.code,'LITTLES_PAIRING_CANCELLED');stale?.();assert.equal(old.listeners.size,0);
 const data=await f.api.unpack(second);assert.equal(data.colour,'green');assert.equal(f.peers[1].remoteDescription,undefined);assert.equal(f.api.getStatus().phase,'waiting');
});
test('late old channel callbacks cannot emit connection events or inject a new room message',async()=>{
 const f=fixture();const a=await f.api.offer('blue'),old=f.peers[0],open=old.channel.onopen,close=old.channel.onclose,message=old.channel.onmessage,peer=old.onconnectionstatechange;
 const b=await f.api.offer('green');old.channel.readyState='open';old.connectionState='failed';open();close();peer();message({data:JSON.stringify({type:'hello',session:(await f.api.unpack(b)).session})});
 assert.equal(f.events.length,0);assert.equal(f.api.connected,false);assert.notEqual(a,b);
});
test('data channel and peer opening notify once; temporary disconnect can recover',async()=>{
 const f=fixture();await f.api.offer('blue');const p=f.peers[0];p.channel.open();p.connectionState='connected';p.onconnectionstatechange();assert.equal(f.events.filter(e=>e.type==='connected').length,1);
 p.connectionState='disconnected';p.onconnectionstatechange();p.onconnectionstatechange();assert.equal(f.api.connected,false);assert.equal(f.events.filter(e=>e.type==='disconnected').length,1);
 p.connectionState='connected';p.onconnectionstatechange();assert.equal(f.api.connected,true);assert.equal(f.events.filter(e=>e.type==='connected').length,2);assert.equal(f.timers.size,0);
});
test('normal host/guest handshake retains the existing pairing protocol and message rules',async()=>{
 const host=fixture(),guest=fixture(),offer=await host.api.offer('purple'),answer=await guest.api.accept(offer,'purple');await host.api.finish(answer);
 assert.equal(host.api.getStatus().phase,'connecting');assert.equal(host.peers[0].remoteDescription.type,'answer');
 const ch=new guest.Channel();guest.peers[0].ondatachannel({channel:ch});host.peers[0].channel.open();ch.open();
 assert.equal(host.api.role,'host');assert.equal(guest.api.role,'guest');assert.equal(host.api.send('hub',{x:10}),true);
 ch.onmessage({data:host.peers[0].channel.sent[0]});assert.equal(guest.events.at(-1).data.x,10);
 ch.onmessage({data:JSON.stringify({type:'hub',session:'wrong'})});assert.equal(guest.events.filter(e=>e.type==='message').length,1);
});
test('caller data cannot replace reserved session/type fields and throwing sends stay recoverable',async()=>{
 const f=fixture(),offer=await f.api.offer('blue');f.peers[0].channel.open();assert.equal(f.api.send('hub',{type:'action',session:'wrong'}),true);
 const m=JSON.parse(f.peers[0].channel.sent[0]);assert.equal(m.type,'hub');assert.equal(m.session,(await f.api.unpack(offer)).session);
 f.peers[0].channel.bufferedAmount=70000;assert.equal(f.api.send('hub',{}),false);f.peers[0].channel.bufferedAmount=0;
 assert.equal(f.api.send('hub',{data:'x'.repeat(24001)}),false);f.peers[0].channel.throws=true;assert.equal(f.api.send('hub',{}),false);assert.equal(f.api.getStatus().phase,'disconnected');
});
test('connection deadline is terminal and captured late callbacks cannot resurrect it',async()=>{
 const f=fixture();await f.api.offer('blue');const p=f.peers[0],open=p.channel.onopen;f.fire(180000);assert.equal(f.api.getStatus().phase,'failed');assert.equal(p.closed,true);assert.equal(f.api.connected,false);open();assert.equal(f.events.length,1);assert.equal(f.events[0].type,'error');
});
test('gather timeout clears its own listener and close clears every pending timer',async()=>{
 const f=fixture(),attempt=f.api.offer('blue').catch(e=>e);f.peers[0].iceGatheringState='gathering';await drain();assert.equal(f.peers[0].listeners.size,1);f.fire(12000);assert.match((await attempt).message,/took too long/);assert.equal(f.peers[0].listeners.size,0);assert.equal(f.timers.size,0);f.api.close();assert.equal(f.api.getStatus().phase,'closed');
});
test('close while decoding a guest offer cannot create a fresh peer afterwards',async()=>{
 const f=fixture(),attempt=f.api.accept(code(room()),'blue').catch(e=>e);f.api.close();assert.equal((await attempt).code,'LITTLES_PAIRING_CANCELLED');assert.equal(f.peers.length,0);
});
test('duplicate guest channels never replace the established channel',async()=>{
 const f=fixture();await f.api.accept(code(room()),'blue');const p=f.peers[0],first=new f.Channel(),extra=new f.Channel();p.ondatachannel({channel:first});first.open();p.ondatachannel({channel:extra});assert.equal(extra.readyState,'closed');assert.equal(f.api.connected,true);assert.equal(f.api.send('hub',{}),true);assert.equal(first.sent.length,1);
});
test('invalid, expired, wrong-colour and relayed codes do not replace the current attempt',async()=>{
 const f=fixture();await f.api.offer('blue');for(const invalid of ['oops',code({...room(),created:Date.now()-700000}),code({...room(),colour:'red'}),code({...room(),sdp:sdp.replace('typ host','typ relay')})])await assert.rejects(f.api.accept(invalid,'blue'));assert.equal(f.peers.length,1);assert.equal(f.api.getStatus().phase,'waiting');
});
test('pagehide cancels and trace is bounded, copied, and contains no private connection data',async()=>{
 const f=fixture();for(let i=0;i<10;i++){await f.api.offer('blue');f.api.close();}await f.api.offer('blue');f.page.pagehide();const status=f.api.getStatus();assert.equal(status.phase,'closed');assert(status.history.length<=16);const text=JSON.stringify(status);for(const secret of ['192.168','MLLAN','other-local-room','sdp','room-'])assert(!text.includes(secret));status.history.length=0;assert(f.api.getStatus().history.length>0);
});
test('every recorded lifecycle transition is declared and invalid operations leave the state intact',async()=>{
 const f=fixture();await assert.rejects(f.api.finish(code(room('answer'))));await f.api.offer('blue');f.peers[0].channel.open();f.peers[0].channel.onclose();f.api.close();for(const row of f.api.getStatus().history)assert.equal(f.api.machine[row.event][row.from],row.to);
});
test('quality133 retains the exact accepted transport and an active room never changes implementation',async()=>{
 const f=fixture({legacy:true,quality:133});await f.api.offer('blue');assert.equal(f.api.getStatus().implementation,'legacy');f.peers[0].channel.open();f.setQuality(134);assert.equal(f.api.connected,true);assert.equal(f.api.getStatus().implementation,'legacy');f.api.close();await f.api.offer('blue');assert.equal(f.api.getStatus().implementation,'lifecycle');assert.equal(f.api.getStatus().phase,'waiting');
});
test('quality unavailable never opts a public client into the new implementation',async()=>{
 const f=fixture({quality:NaN});assert.throws(()=>f.api.offer('blue'),/still loading/);assert.equal(f.peers.length,0);f.setQuality(134);await f.api.offer('blue');assert.equal(f.api.getStatus().implementation,'lifecycle');
});
function viewFixture(){
 class Node{
  open=false;isConnected=false;nodes=new Map();textContent='';
  set innerHTML(html){this.html=html;this.nodes.clear();}get innerHTML(){return this.html||'';}
  querySelector(key){if(!this.nodes.has(key))this.nodes.set(key,new Node());return this.nodes.get(key);}
  querySelectorAll(){return [];}
  showModal(){this.open=true;}close(){this.open=false;}remove(){this.isConnected=false;}addEventListener(){}
 }
 let dialog;const offers=[],qr=[],notices=[],window={meadowWeeklyFair:{getQualityBuild:()=>134},meadowTogetherCore:{games:{connectfour:{name:'Four in a row',text:'Take turns'}}},meadowLittlesApp:{notify:text=>notices.push(text)},meadowLocalQR:{draw:(node,code)=>{qr.push(code);return Promise.resolve();}},meadowTogetherLAN:{connected:false,role:'host',on:()=>()=>{},send:()=>false,close(){},offer(){const d=deferred();offers.push(d);return d.promise;}}};
 vm.runInNewContext(fs.readFileSync(path.join(root,'together.js'),'utf8'),{window,document:{createElement:()=>dialog=new Node(),body:{append(node){node.isConnected=true;}}},cancelAnimationFrame(){},navigator:{},console},{filename:'together.js'});
 const node=key=>dialog.querySelector(key),host=()=>{window.meadowTogether.open('connectfour');node('#local-host').onclick();return node('#colour-ready').onclick();};
 return {window,get dialog(){return dialog;},node,offers,qr,notices,host};
}
test('leaving and reopening pairing cannot render an old QR or unlock a newer pending request',async()=>{
 const f=viewFixture(),old=f.host();f.window.meadowTogether.close();const next=f.host();f.offers[0].resolve('old-code');await old;
 assert.equal(f.qr.length,0);const duplicate=f.node('#colour-ready').onclick();assert.equal(f.offers.length,2);await duplicate;
 f.offers[1].resolve('new-code');await next;assert.deepEqual(f.qr,['new-code']);
});
test('late pairing failure cannot overwrite the replacement screen with an obsolete error',async()=>{
 const f=viewFixture(),old=f.host();f.window.meadowTogether.close();f.window.meadowTogether.open('connectfour');const note=f.node('#together-note');note.textContent='Choose your adventure';f.offers[0].reject(Error('obsolete failure'));await old;assert.equal(note.textContent,'Choose your adventure');assert.equal(f.notices.length,0);
});
test('each cancelled pairing view is detached; repeated entry owns one fresh view and rejects old completions',async()=>{
 const f=viewFixture(),oldViews=[],pending=[];
 for(let i=0;i<8;i++){pending.push(f.host());oldViews.push(f.dialog);assert.equal(f.dialog.isConnected,true);f.window.meadowTogether.close();assert.equal(f.dialog.open,false);assert.equal(f.dialog.isConnected,false);}
 f.window.meadowTogether.open('connectfour');const current=f.dialog;assert.equal(current.isConnected,true);assert(!oldViews.includes(current));
 for(const request of f.offers)request.resolve('retired-code');await Promise.all(pending);assert.equal(f.qr.length,0);assert.equal(f.dialog,current);assert.match(current.innerHTML,/Choose an adventure for two/);
});
test('retiring a connected game view preserves its transport and reopening reuses the same linked devices',async()=>{
 const f=viewFixture();f.window.meadowTogetherLAN.connected=true;f.window.meadowTogether.open('connectfour');const first=f.dialog;
 f.window.meadowTogether.close();assert.equal(first.isConnected,false);assert.equal(f.window.meadowTogetherLAN.connected,true);
 f.window.meadowTogether.open('connectfour');assert.notEqual(f.dialog,first);assert.equal(f.dialog.isConnected,true);assert.match(f.dialog.innerHTML,/Already linked!/);assert.equal(f.offers.length,0);
});
async function check(){let failed=0;const selected=tests.filter(t=>!process.env.LITTLES_LAN_CASE||t.name.includes(process.env.LITTLES_LAN_CASE));assert(selected.length,'No matching lifecycle scenarios');for(const {name,fn} of selected){try{await fn();console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}if(failed)throw Error(`${failed}/${selected.length} local lifecycle scenarios failed`);console.log(`Littles LAN: ${selected.length} offline lifecycle scenarios passed; no production network or accounts.`);}
if(require.main===module)check().catch(e=>{console.error(e.message);process.exitCode=1;});module.exports={check};
