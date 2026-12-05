const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
// Model the browser's queued close event, rather than dispatching it synchronously.
class Element extends EventTarget {
 constructor(){super();this.nodes=new Map();this.style={setProperty(){}};this.dataset={};this.open=false;this.disabled=false;}
 set innerHTML(value){this.nodes=new Map();this.html=value;}
 querySelector(key){if(!this.nodes.has(key)){const e=new Element();if(key==='[data-start]')e.disabled=true;this.nodes.set(key,e);}return this.nodes.get(key);}
 querySelectorAll(){return[];}
 setAttribute(){} append(){} replaceChildren(){this.nodes.clear();}
 getContext(){return{};}getBoundingClientRect(){return{left:0,top:0,width:390,height:700};}
 setPointerCapture(){}
 showModal(){this.open=true;}
 close(){if(!this.open)return;this.open=false;queueMicrotask(()=>this.dispatchEvent(new Event('close')));}
}
const document=new Element();document.body=new Element();document.createElement=()=>new Element();
const window=new Element(),sandbox={window,document,globalThis:null,devicePixelRatio:1,AbortController,performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout,clearTimeout,
 ResizeObserver:class{observe(){}disconnect(){}},Image:class{set src(value){queueMicrotask(()=>this.onload());}},fetch:async()=>({ok:true,json:async()=>({frames:{}})})};sandbox.globalThis=sandbox;
sandbox.meadowAdultBugPaint={setSkin(){}};
sandbox.meadowHiddenScenes=[{id:'orchard',name:'Orchard',image:'orchard.webp'}];
vm.runInNewContext(fs.readFileSync(process.env.MEADOW_ARCADE_SOURCE||'meadow-and-market/adult-arcade.js','utf8').replace('globalThis.meadowAdultArcade={','globalThis.currentArcade=()=>s;globalThis.meadowAdultArcade={'),sandbox);
sandbox.meadowAdultArcade.attach({state:()=>({friendCode:'fixture'}),canPlay:()=>true,menu(){},notify(){}});
(async()=>{
 for(const id of ['hidden_items','ant_smash','harvest_slice']){
 await sandbox.meadowAdultArcade.open(id);
 assert.equal(sandbox.currentArcade().q('[data-start]').disabled,false);
 // Play again closes and reopens the same native dialog in one handler.
 await sandbox.meadowAdultArcade.open(id);
 const replay=sandbox.currentArcade();
 assert(replay,'An old queued close event must not dispose the new round');
 assert.equal(replay.abort.signal.aborted,false,'The new buttons must keep their listeners');
 assert.equal(replay.q('[data-start]').disabled,false,'Artwork completion must enable Play after replay');
 sandbox.meadowAdultArcade.close(false);await Promise.resolve();
 assert.equal(sandbox.currentArcade(),null,'Actually closing must still dispose the active round');
 }
 console.log('Arcade278: all three games retain loaded replay/listeners across queued native closes and dispose real closes.');
})().catch(e=>{console.error(e);process.exitCode=1;});
