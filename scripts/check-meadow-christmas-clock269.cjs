'use strict';
// Exercise the real event UI lifecycle with an isolated clock and DOM adapter.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.MEADOW_CLOCK_SOURCE||path.resolve(__dirname,'../meadow-and-market');
function fixture(iso){
 let time=Date.parse(iso),id=0,draws=0;const tasks=new Map(),events={},docEvents={},nodes=[];
 class Clock extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}}
 const content={scrollTop:0};
 function element(tag){let html='';const el={tag,open:false,isConnected:false,hidden:false,attrs:{},listeners:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this.listeners[k]=fn;},showModal(){this.open=true;},close(){this.open=false;},querySelector(s){if(s==='.xmas-content')return content;return null;},querySelectorAll(){return[];}};Object.defineProperty(el,'innerHTML',{get:()=>html,set:v=>{html=v;if(tag==='dialog')draws++;}});nodes.push(el);return el;}
 const document={hidden:false,createElement:element,body:{append(el){el.isConnected=true;}},querySelector:()=>({prepend(el){el.isConnected=true;}}),getElementById:()=>null,addEventListener(k,fn){docEvents[k]=fn;}};
 const state={seen:time,coins:100,level:5,active:'willow',farms:{willow:{inventory:{wheat:10},objects:[]}},christmas2026:{seals:0,gifts:[],deliveries:[],chapters:[],owned:[]}},badges=[];
 const window={addEventListener(k,fn){events[k]=fn;},meadowCollections:{owned:()=>false},meadowNotifications:{badge(el,count){el.count=count;badges.push(count);}},meadowCommandUI:{active:()=>false},meadowAudio:{stopVoice(){}}};
 const scope={window,document,Date:Clock,setTimeout(fn,ms){const key=++id;tasks.set(key,{fn,at:time+ms});return key;},clearTimeout:key=>tasks.delete(key),setInterval(){throw Error('Event must not poll');},clearInterval(){}};
 for(const name of ['christmas.js','christmas-ui.js'])vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),scope,{filename:name});
 window.meadowChristmasUI.attach({state:()=>state,user:()=>({id:'local-clock-fixture'}),canPlay:()=>true,notify(){},save(){},render(){}});
 return{window,document,state,content,nodes,tasks,badges,draws:()=>draws,now:()=>time,advance(iso){time=Date.parse(iso);for(const [key,t]of [...tasks])if(t.at<=time){tasks.delete(key);t.fn();}},focus(){events.focus();},visibility(hidden){document.hidden=hidden;docEvents.visibilitychange();},close(){nodes.find(n=>n.tag==='dialog').listeners.cancel({preventDefault(){}});}};
}
(async()=>{
 const f=fixture('2026-11-30T23:59:59.900Z');assert.equal(f.badges.at(-1),0);assert.equal(f.nodes.find(n=>n.tag==='button').hidden,true,'No seasonal HUD before December');assert.equal(f.tasks.size,1,'One opening-boundary timer');
 f.advance('2026-12-01T00:00:00.026Z');assert.equal(f.badges.at(-1),1,'Closed event advertises its first present at opening');assert.equal(f.tasks.size,1);
 f.state.christmas2026.gifts.push('2026-12-01');f.focus();assert.equal(f.badges.at(-1),0);
 await f.window.meadowChristmasUI.open();f.content.scrollTop=178;const before=f.draws();f.focus();assert.equal(f.draws(),before,'Ordinary focus does not rebuild the event');assert.equal(f.content.scrollTop,178);
 f.advance('2026-12-02T00:00:00.026Z');assert.equal(f.badges.at(-1),1);const dialog=f.nodes.find(n=>n.tag==='dialog');assert(dialog.innerHTML.includes('2026-12-02'),'Open gift target follows the UTC day');assert.equal(f.content.scrollTop,178,'Daily refresh retains scroll');
 f.close();assert.equal(dialog.open,false);assert.equal(f.tasks.size,1,'Closing leaves the farm notification scheduled');
 f.visibility(true);assert.equal(f.tasks.size,0,'No timers while backgrounded');const drawn=f.draws();f.advance('2026-12-05T15:00:00Z');f.visibility(false);assert.equal(f.tasks.size,1);assert.equal(f.draws(),drawn,'Closed event stays closed after resume');
 f.focus();f.focus();assert.equal(f.tasks.size,1,'Focus never accumulates timers');
 await f.window.meadowChristmasUI.open();assert(dialog.innerHTML.includes('2026-12-05'));f.advance('2027-01-01T00:00:00.026Z');assert.equal(f.tasks.size,0,'Ended event releases its timer');assert.equal(f.badges.at(-1),0);assert(dialog.innerHTML.includes('Event finished'));assert.equal(f.nodes.find(n=>n.tag==='button').hidden,true,'Ended unowned event leaves the HUD');
 const g=fixture('2026-12-31T23:59:59Z');g.state.christmas2026.owned.push('collection_xmas_tree');g.window.meadowCollections.owned=id=>g.state.christmas2026.owned.includes(id);g.advance('2027-01-01T00:00:00.026Z');assert.equal(g.nodes.find(n=>n.tag==='button').hidden,true,'Event HUD closes even when decorations are owned');assert.equal(g.tasks.size,0);assert(g.state.christmas2026.owned.includes('collection_xmas_tree'),'Permanent ownership survives the event close');assert(fs.readFileSync(path.join(root,'christmas.css'),'utf8').includes('#christmas-button[hidden]{display:none!important}'),'Shared icon CSS cannot override hidden');
 console.log('Christmas clock269 passed: opening, closed HUD daily rollover, active target, scroll, close, hidden/resume, focus deduplication, end and retained ownership. No account/network used.');
})().catch(e=>{console.error(e);process.exitCode=1;});
