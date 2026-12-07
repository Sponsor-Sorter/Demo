'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('meadow-and-market/native-updates.js','utf8');
function fixture(initial={store:true,flexible:true,available:true,canInstall:true,flexibleAllowed:true,availableVersion:'19',updateState:'available'}){
 let listener,now=100000,modal=false,saved=0,completed=0,installed=0,store=0,notice=[],state=initial,installResult;
 class Element{
   constructor(){this.open=false;this.nodes={};this.disabled=false;this.textContent='';}
   set innerHTML(html){this.html=html;this.nodes={};for(const selector of ['h2','.close-button','[data-update-copy]','[role="status"]','#native-update-later'])this.nodes[selector]=new Element();if(html.includes('id="native-update-install"'))this.nodes['#native-update-install']=new Element();if(html.includes('<progress'))this.nodes.progress=new Element();}
   querySelector(s){return this.nodes[s]||null;}querySelectorAll(s){return Object.entries(this.nodes).filter(([k])=>k.startsWith('#')||k==='.close-button').map(([,v])=>v);}
   addEventListener(name,fn){this[name]=fn;}setAttribute(){}showModal(){this.open=true;}close(){this.open=false;}
   async click(){if(this.disabled)return;return (this.clickHandler||this.onclick||this.clickEvent)?.();}
 }
 const timers=[],intervals=[],root=new Element();
 // Keep DOM event dispatch distinct from the test's click helper.
 Element.prototype.addEventListener=function(name,fn){this[name==='click'?'clickEvent':name]=fn;};
 const plugin={check:async()=>state,install:async()=>{installed++;return installResult??{...state,updateState:'pending'};},complete:async()=>{completed++;},openStore:async()=>{store++;},addListener:(name,fn)=>{assert.equal(name,'updateState');listener=fn;}};
 const document={hidden:false,querySelector:()=>root,createElement:()=>root,body:{append(){}},addEventListener(){}};
 const window={Capacitor:{isNativePlatform:()=>true,isPluginAvailable:()=>true,Plugins:{MeadowUpdates:plugin}},addEventListener(){}};
 const scope={window,document,Date:{now:()=>now},setTimeout:(fn,delay)=>{const t={fn,at:now+delay};timers.push(t);return t;},clearTimeout:t=>{if(t)t.off=true;},setInterval:fn=>intervals.push(fn)};
 vm.runInNewContext(source,scope);window.meadowNativeUpdates.attach({save:()=>{saved++;},notify:text=>notice.push(text),canPrompt:()=>!modal&&!document.hidden});
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
 return{root,plugin,document,open:()=>window.meadowNativeUpdates.open(),emit:s=>{state=s;listener(s);},advance:async ms=>{now+=ms;for(const t of [...timers])if(!t.off&&t.at<=now){t.off=true;t.fn();}await flush();},flush,setBlocked:v=>modal=v,setResult:v=>installResult=v,counts:()=>({saved,completed,installed,store,notice}),state:()=>state};
}
test('consent starts background download, closes panel and leaves restart under player control',async()=>{
 const f=fixture();await f.open();assert(f.root.open);assert.equal(f.root.querySelector('#native-update-install').textContent,'Download in background');
 await f.root.querySelector('#native-update-install').click();assert(!f.root.open);assert.equal(f.counts().installed,1);assert.equal(f.counts().completed,0);assert.equal(f.counts().saved,1);
 f.emit({...f.state(),updateState:'downloading',bytes:100,bytesDownloaded:40});assert(!f.root.open,'Progress never interrupts play');await f.open();assert.equal(f.root.querySelector('progress').value,40);assert(!f.root.querySelector('#native-update-install'));f.root.querySelector('#native-update-later').onclick();
 f.setBlocked(true);f.emit({...f.state(),updateState:'downloaded'});await f.advance(2100);assert(!f.root.open);assert.equal(f.counts().completed,0);
 f.setBlocked(false);await f.advance(2100);assert(f.root.open);assert.equal(f.root.querySelector('#native-update-install').textContent,'Restart & update');
 await f.root.querySelector('#native-update-install').click();assert.equal(f.counts().completed,1);assert.equal(f.counts().saved,2);
});
test('Later defers downloaded restart; no completion on a timer, resume or opening Settings',async()=>{
 const f=fixture({store:true,flexible:true,available:true,canInstall:true,updateState:'downloaded'});await f.open();f.root.querySelector('#native-update-later').onclick();await f.advance(10000);assert(!f.root.open);assert.equal(f.counts().completed,0);await f.advance(1800000);assert(f.root.open);assert.equal(f.counts().completed,0);
});
test('canceled consent and failed download leave farm playable and permit retry',async()=>{
 const f=fixture();await f.open();f.setResult({...f.state(),updateState:'canceled'});await f.root.querySelector('#native-update-install').click();assert(!f.root.open);assert.equal(f.counts().completed,0);
 f.emit({...f.state(),updateState:'failed'});await f.open();f.plugin.install=async()=>{throw Error('Offline');};await f.root.querySelector('#native-update-install').click();assert.equal(f.root.querySelector('[role="status"]').textContent,'Offline');assert(!f.root.querySelector('#native-update-install').disabled);
});
test('restart is rejected if play becomes busy; failed completion preserves downloaded retry',async()=>{
 const f=fixture({store:true,flexible:true,available:true,canInstall:true,updateState:'downloaded'});await f.open();f.setBlocked(true);await f.root.querySelector('#native-update-install').click();assert.equal(f.counts().completed,0);f.setBlocked(false);f.plugin.complete=async()=>{throw Error('Try later');};await f.root.querySelector('#native-update-install').click();assert.equal(f.root.querySelector('[role="status"]').textContent,'Try later');assert.equal(f.root.querySelector('#native-update-install').textContent,'Restart & update');
});
test('legacy Play17, direct APK and unsupported flexible flow retain explicit fallbacks',async()=>{
 const old=fixture({store:true,available:true,canInstall:true});await old.open();assert.equal(old.root.querySelector('#native-update-install').textContent,'Update in Google Play');await old.root.querySelector('#native-update-install').click();assert.match(old.root.querySelector('[role="status"]').textContent,/Google Play is open/);
 const direct=fixture({store:false,available:true,canInstall:true,bytes:5*1048576});await direct.open();assert.match(direct.root.querySelector('#native-update-install').textContent,/5 MB/);
 const unsupported=fixture({store:true,flexible:true,available:true,canInstall:true,flexibleAllowed:false});await unsupported.open();await unsupported.root.querySelector('#native-update-install').click();assert.equal(unsupported.counts().store,1);assert.equal(unsupported.counts().installed,0);
});
test('browser has no native UI; native safe-break gate excludes only its own sheet',()=>{
 const scope={window:{}};vm.runInNewContext(source,scope);assert.equal(scope.window.meadowNativeUpdates.available,false);scope.window.meadowNativeUpdates.attach({});
 const game=fs.readFileSync('meadow-and-market/game.js','utf8');assert(game.includes("modal:$$('dialog[open]').some(d=>d.id!=='native-update-dialog')"));
 const gate={};vm.runInNewContext(game.match(/  function gameUpdateCanPrompt\([^\n]+/)[0],gate);for(const flag of ['modal','hidden','pointers','travelling','build','busy','visit'])assert(!gate.gameUpdateCanPrompt({[flag]:true}));
});
test('shipping restart save waits for canonical actions and rejects pending/conflicted or switched accounts',async()=>{
 const game=fs.readFileSync('meadow-and-market/game.js','utf8'),fn=game.match(/  async function saveBeforeNativeUpdate\([^\n]+/)[0];
 let saved=0,flushed=0,finish;const command={active:()=>true,flush:async()=>{flushed++;await new Promise(r=>finish=r);},status:()=>({})};
 const scope={cloudUser:{id:'existing-player'},save:()=>saved++,window:{meadowCommandUI:command},replacingFarm:false};vm.runInNewContext(fn,scope);
 await scope.saveBeforeNativeUpdate(false);assert.equal(saved,1);assert.equal(flushed,0,'Download can start without waiting for farm network');
 let done=false;const pending=scope.saveBeforeNativeUpdate(true).then(()=>done=true);await Promise.resolve();assert(!done);finish();await pending;assert(done);
 command.flush=async()=>{};command.status=()=>({pending:true});await assert.rejects(scope.saveBeforeNativeUpdate(true),/Finish saving/);
 command.status=()=>({});command.flush=async()=>{scope.cloudUser={id:'another-player'};};await assert.rejects(scope.saveBeforeNativeUpdate(true),/account changed/);
});
test('legacy cloud farm must finish its snapshot and refuse failed sync before restart',async()=>{
 const game=fs.readFileSync('meadow-and-market/game.js','utf8'),fn=game.match(/  async function saveBeforeNativeUpdate\([^\n]+/)[0];let writes=0,flushed=0;
 const scope={cloudUser:{id:'existing-player'},state:{retained:true},cloudReady:true,cloudSaveTimer:1,clearTimeout(){},replacingFarm:false,save(){},window:{},cloudWriter:{enqueue:async(id,s)=>{writes++;assert.equal(id,'existing-player');assert(s.retained);return{};},flush:async()=>{flushed++;}}};vm.runInNewContext(fn,scope);await scope.saveBeforeNativeUpdate(true);assert.equal(writes,1);assert.equal(flushed,1);
 scope.cloudWriter.enqueue=async()=>({error:Error('Offline')});await assert.rejects(scope.saveBeforeNativeUpdate(true),/Could not sync/);assert.equal(flushed,1);
});
