'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),M=require('../meadow-market-littles/hub-play-core.js'),source=fs.readFileSync(__dirname+'/../meadow-market-littles/hub-play.js','utf8');
function endpoint(as){let now=1000,nextFrame=0,receive,connected=false;const frames=new Map(),out=[],elements=[];
 function element(){return {dataset:{},style:{},children:[],attrs:{},append(e){this.children.push(e);},before(e){this.layer=e;},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture(){return true;},remove(){this.removed=true;},querySelector(sel){return this.children.find(e=>sel==='[data-play-fixture="'+e.dataset.playFixture+'"]');}};}
 const anchor=element(),body={x:1500,y:1080,facing:6,room:'lounge'},peer={x:2100,y:1080,facing:2,room:'lounge'},state={canvas:{getBoundingClientRect:()=>({left:0,top:0})},cam:{x:0,scale:1},width:3600,height:1200,room:'lounge',actor:body,peer,peerSeen:1000,active:true,suspended:false,drawer:null},lan={role:as,get connected(){return connected;},on(fn){receive=fn;},send(type,payload){out.push({type,...payload});}};
 const window={meadowHubPlayCore:M,meadowTogetherLAN:lan,meadowAudio:{play(){}}},document={hidden:false,createElement(){const e=element();elements.push(e);return e;},addEventListener(){}};
 vm.runInNewContext(source,{window,document,performance:{now:()=>now},requestAnimationFrame:fn=>{frames.set(++nextFrame,fn);return nextFrame;},cancelAnimationFrame:id=>frames.delete(id),Map,Math,Number,Date});
 const api=window.meadowHubPlay;api.attach({dialog:{querySelector:()=>anchor},context:()=>state,tip(){},cancelWalk(){},walkToItem(){}});api.activate(true);
 return {api,state,out,elements,connect(){connected=true;receive('connected');},disconnect(){connected=false;receive('disconnected');},deliver(msg){receive('message',msg);},tick(ms=100){now+=ms;state.peerSeen=now;const work=[...frames.values()];frames.clear();for(const fn of work)fn(now);},button:id=>elements.find(e=>e.dataset.playItem===id),pending:()=>frames.size};
}
const host=endpoint('host'),guest=endpoint('guest');host.connect();guest.connect();
function relay(){let limit=100;while((host.out.length||guest.out.length)&&limit--){while(host.out.length)guest.deliver(host.out.shift());while(guest.out.length)host.deliver(guest.out.shift());}a(limit>0);}
relay();a.equal(guest.api.role(),'guest');a.equal(host.api.role(),'host');
// The real controller sends guest input through the existing 'hub' envelope.
host.state.actor.x=2100;host.state.peer.x=1500;guest.state.actor.x=1500;guest.state.peer.x=2100;
a(guest.api.take('ball'));relay();a.equal(host.api.items('lounge')[0].owner,'guest');a.equal(guest.api.items('lounge')[0].owner,'guest');
host.state.suspended=true;host.state.active=false;host.tick();guest.tick();relay();a(host.pending()>0,'linked authority must keep ticking while its hub is covered by a solo game');a.equal(host.api.items('lounge')[0].owner,'guest');
// A stale or malformed snapshot cannot replace a current held ball.
host.state.active=true;host.state.suspended=false;host.tick();const newest=host.out.at(-1);a(newest?.play?.kind==='snapshot');relay();guest.deliver({...newest,play:{...newest.play,serial:newest.play.serial-1,state:M.snapshot(M.create())}});a.equal(guest.api.items('lounge')[0].owner,'guest');const bad=structuredClone(newest);bad.play.serial+=100;bad.play.state.items[0].x=Infinity;guest.deliver(bad);a.equal(guest.api.items('lounge')[0].owner,'guest');
guest.disconnect();a.equal(guest.api.role(),'host');a.equal(guest.api.items('lounge')[0].owner,'host','disconnect preserves OUR held object, not the old host ownership');host.disconnect();a.equal(host.api.items('lounge')[0].owner,null,'old host releases absent guest possession');
// Old versions do not answer the new optional envelope. Toys still work solo.
const oldPeer=endpoint('guest');oldPeer.connect();a.equal(oldPeer.api.role(),'host');a(oldPeer.api.take('ball'));a.equal(oldPeer.api.items('lounge')[0].mode,'held');
// Ordinary pointer cancel follows undo, not release/throw, on the shipping handlers.
const solo=endpoint('host'),button=solo.button('ball');const event={pointerId:1,button:0,clientX:1470,clientY:1042,preventDefault(){},stopPropagation(){}};button.onpointerdown(event);button.onpointermove({...event,clientX:1700,clientY:800});button.onpointercancel({...event,clientX:1700,clientY:800});a.equal(solo.api.items('lounge')[0].mode,'free');a.equal(solo.api.items('lounge')[0].x,1470);
// A fixture at a scrolled room edge must never expose a clipped tiny target.
solo.state.cam={x:800,scale:.325};solo.state.width=844;solo.state.height=390;solo.api.place();const tower=solo.elements.find(e=>e.dataset.playFixture==='tower');a.equal(tower.hidden,true);solo.state.cam.x=690;solo.api.place();a.equal(tower.hidden,false);a.equal(tower.style.left,'40px');a(parseFloat(tower.style.top)+parseFloat(tower.style.height)/2<=390);
console.log('Hub125 controller PASS: actual two-endpoint envelopes, ownership, solo-game ticking, stale/malformed packets, disconnect, old-peer fallback, pointer cancellation and full-size edge targets.');
