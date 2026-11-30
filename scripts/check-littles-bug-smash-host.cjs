'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../meadow-market-littles'),run=f=>fs.readFileSync(root+'/'+f,'utf8');
// Execute the real app catalogue/accounting with isolated synthetic storage and host services.
const bag=new Map(),storage={getItem:k=>bag.has(k)?bag.get(k):null,setItem:(k,v)=>bag.set(k,v),removeItem:k=>bag.delete(k)},nodes=new Map(),listeners=new Map();
class N{constructor(){this.innerHTML='';this.textContent='';this.dataset={};this.classList={add(){},remove(){}};}querySelector(s){return node(s);}setAttribute(){}removeAttribute(){}addEventListener(){}showModal(){this.open=true;}close(){this.open=false;}}
const node=s=>{if(!nodes.has(s))nodes.set(s,new N());return nodes.get(s);};
let quality=95,bugHooks,picnicHooks,registeredGames,opens=0,picnicOpens=0,writingComplete,wordOpens=0;
const noop=()=>{},attach={attach:noop},window={addEventListener:(name,fn)=>listeners.set(name,fn),meadowMinigames:{games:[],attach:noop},meadowCreativePlay:attach,meadowWorldPlay:{games:[],attach:noop},meadowSoloPlay:attach,meadowWordSearch:attach,meadowStickerWriting:{attach:callback=>writingComplete=callback,open:()=>wordOpens++},meadowFarmersMarket:attach,meadowPlayLevels:{names:{}},meadowSlidingPicture:attach,meadowBeeShelter:attach,meadowHarvestSlice:attach,meadowLearning:{games:[],attach:noop},meadowTogetherCore:{games:{}},meadowPlayGuide:attach,meadowLittlesCommerce:{init:noop},meadowWeeklyFair:{setGames:games=>registeredGames=games,getQualityBuild:()=>quality},meadowBugPicnic:{attach:hooks=>picnicHooks=hooks,open:()=>picnicOpens++},meadowBugSmash:{attach:hooks=>bugHooks=hooks,open:()=>opens++}};
// These separately tested views are present in the real HTML before app.js.
let christmasHooks;
window.meadowChristmasPlay={games:[],attach:options=>christmasHooks=options,available:()=>false};
window.meadowChristmasMore={games:[],stickers:{},attach:options=>assert.equal(options,christmasHooks,'Both Christmas collections use the same accounting'),available:()=>false};
window.meadowChristmasFarm={games:[],stickers:{},attach:options=>assert.equal(options,christmasHooks,'New farm games share accounting'),available:()=>false};
window.meadowChristmasExtra={games:[],stickers:{},attach:options=>assert.equal(options,christmasHooks,'All Christmas games share accounting'),available:()=>false};
window.meadowStickerBook={attach:noop,refresh:noop,record:noop,open:()=>false};
const ctx={window,document:{querySelector:node,querySelectorAll:()=>[],addEventListener:noop},navigator:{},localStorage:storage,console,Date,URL,setTimeout:()=>1,clearTimeout:noop,setInterval:()=>1,location:{reload:noop}};
vm.runInNewContext(run('save-state.js'),ctx);window.meadowLittlesSaveState=ctx.meadowLittlesSaveState;vm.runInNewContext(run('play-access.js'),ctx);window.meadowLittlesAccess=ctx.meadowLittlesAccess;
const original=window.meadowLittlesSaveState.defaults();original.stars=41;original.minigames.records.memory={wins:7,level:3};storage.setItem('meadow-littles-save-v1',JSON.stringify(original));
vm.runInNewContext(run('app.js'),ctx);
assert(!node('#game-library').innerHTML.includes('data-play="bug_smash"'),'Candidate is absent from a public95 catalogue');
const bug=registeredGames.find(g=>g.id==='bug_smash');assert(bug);bug.open();assert.equal(opens,0,'Candidate open is gated too');
quality=96;listeners.get('meadow-quality-change')();assert(node('#game-library').innerHTML.includes('data-play="bug_smash"'),'Private96 account sees the game when quality response arrives');bug.open();assert.equal(opens,1);
assert.equal(picnicHooks,bugHooks,'Both versions share the exact same completion/ticket callback');quality=99;listeners.get('meadow-quality-change')();bug.open();assert.equal(picnicOpens,1);assert.equal(opens,1);assert(node('#game-library').innerHTML.includes('assets/generated/bug-picnic/preview.webp'));quality=96;listeners.get('meadow-quality-change')();assert(!node('#game-library').innerHTML.includes('assets/generated/bug-picnic/preview.webp'));
for(const invalid of [undefined,null,'96',NaN,Infinity,96.5]){quality=invalid;listeners.get('meadow-quality-change')();bug.open();assert.equal(opens,1,'Invalid quality cannot expose the candidate');assert(!node('#game-library').innerHTML.includes('data-play="bug_smash"'));}
const qualityProvider=window.meadowWeeklyFair.getQualityBuild;window.meadowWeeklyFair.getQualityBuild=()=>{throw Error('Unavailable provider');};listeners.get('meadow-quality-change')();bug.open();assert.equal(opens,1);window.meadowWeeklyFair.getQualityBuild=qualityProvider;quality=96;listeners.get('meadow-quality-change')();
const state=window.meadowLittlesApp.getState(),access=window.meadowLittlesAccess;access.configure({enabled:true,plus:false});
assert.equal(bugHooks.completed(1),false,'No shared ticket means no local reward');assert.equal(state.minigames.records.bug_smash,undefined);assert.equal(state.stars,41);
assert(access.begin('bug_smash'));assert(access.begin('bug_smash'),'An abandoned start does not charge a completed round');assert(bugHooks.completed(1));assert.equal(state.stars,44);assert.equal(state.minigames.records.bug_smash.wins,1);assert.equal(state.minigames.records.bug_smash.bugLevel,2);
assert.equal(bugHooks.completed(1),false,'Double finish cannot grant stars or wins');assert.equal(state.minigames.records.bug_smash.wins,1);
for(let level=2;level<=5;level++){assert(access.begin('bug_smash'));assert(bugHooks.completed(level));}
assert.equal(state.minigames.records.bug_smash.wins,5);assert.equal(state.stars,50,'Existing daily star cap is preserved');assert.equal(access.remaining('bug_smash'),0);assert.equal(access.begin('bug_smash'),false);assert.equal(bugHooks.completed(12),false);assert.equal(state.minigames.records.bug_smash.wins,5);
assert.equal(state.minigames.records.memory.wins,7,'An older game record stays intact');assert.equal(access.remaining('harvest_slice'),5,'The new game does not spend another game’s rounds');
quality=95;listeners.get('meadow-quality-change')();assert(!node('#game-library').innerHTML.includes('data-play="bug_smash"'));bug.open();assert.equal(opens,1,'Removing private quality closes the catalogue/open path');
// Writing uses its normal completion ticket and retains the existing per-game daily caps.
quality=100;listeners.get('meadow-quality-change')();assert(!node('#game-library').innerHTML.includes('data-play="sticker_words"'));
quality=101;listeners.get('meadow-quality-change')();assert(node('#game-library').innerHTML.includes('data-play="sticker_words"'));
const words=registeredGames.find(g=>g.id==='sticker_words');words.open();assert.equal(wordOpens,1);
for(let round=0;round<5;round++){assert(access.begin('sticker_words'));assert(access.complete('sticker_words'));writingComplete('sticker_words');}
assert.equal(state.minigames.records.sticker_words.wins,5);assert.equal(state.stars,59);assert.equal(access.begin('sticker_words'),false);
assert.equal(access.remaining('letter_tracing'),5);assert.equal(state.minigames.records.memory.wins,7);
for(const invalid of [undefined,null,'101',NaN,Infinity,101.5]){quality=invalid;listeners.get('meadow-quality-change')();assert(!node('#game-library').innerHTML.includes('data-play="sticker_words"'));}
const writingModule=window.meadowStickerWriting;window.meadowStickerWriting=undefined;quality=101;listeners.get('meadow-quality-change')();assert(!node('#game-library').innerHTML.includes('data-play="sticker_words"'));window.meadowStickerWriting=writingModule;
// Each new seasonal game retains the same five-completed-round allowance and daily star cap.
for(const id of ['christmas_cookies','christmas_train','christmas_bells','christmas_globe','christmas_lights','christmas_bowling','christmas_snowfriend','christmas_stockings','christmas_sleigh']){
 const before=state.stars;
 assert.equal(christmasHooks.completed(id,1,new Date().toISOString()),false,'No seasonal reward without a real begin ticket');
 for(let round=0;round<5;round++){assert(access.begin(id));assert(christmasHooks.completed(id,9,new Date().toISOString()));assert.equal(christmasHooks.completed(id,9,new Date().toISOString()),false,'Duplicate seasonal finish stays free of rewards');}
 assert.equal(access.remaining(id),0);assert.equal(access.begin(id),false);assert.equal(state.minigames.records[id].wins,5);assert.equal(state.minigames.records[id].christmasLevel,9);assert.equal(state.stars,before+9,'Only three seasonal star rewards a day');
}
assert.equal(state.minigames.records.memory.wins,7,'Christmas does not replace older records');assert.equal(access.remaining('harvest_slice'),5,'Each seasonal game has its own allowance');
// Close while the real view is still decoding images: no late start, voice or animation may escape.
async function lifecycle(){
 const pending=[],map=new Map();let created=0,disconnects=0,frames=0,spoken=0,quality=95;
 class ViewNode extends EventTarget{constructor(){super();this.style={};this.isConnected=true;}setAttribute(){}getAttribute(){return null;}getBoundingClientRect(){return{width:390,height:600,left:0,top:0};}querySelector(s){if(!map.has(s))map.set(s,new ViewNode());return map.get(s);}getContext(){return{setTransform(){}};}focus(){}append(){}close(){this.open=false;}showModal(){this.open=true;}remove(){}}
 const document=new ViewNode();document.body=new ViewNode();document.createElement=()=>{created++;return new ViewNode();};const v={document,Image:class{constructor(){pending.push(this);}set src(url){this.url=url;}},AbortController,ResizeObserver:class{observe(){}disconnect(){disconnects++;}},requestAnimationFrame:()=>{frames++;return 1;},cancelAnimationFrame(){},matchMedia:()=>({matches:false}),devicePixelRatio:1,meadowWeeklyFair:{getQualityBuild:()=>quality},meadowBugSmashCore:require(root+'/bug-smash-core.js'),meadowBugSmashPaint:{draw(){}},meadowAudio:{stopVoice(){},speak(){spoken++;}}};v.window=v;
 vm.runInNewContext(run('bug-smash.js'),v);await v.meadowBugSmash.open();assert.equal(created,0,'Real view refuses below private96');for(const invalid of [undefined,null,'96',NaN,Infinity,96.5]){quality=invalid;await v.meadowBugSmash.open();assert.equal(created,0);}quality=96;const opening=v.meadowBugSmash.open();v.meadowBugSmash.close();for(const image of pending)image.onload();await opening;assert.equal(disconnects,1);assert.equal(frames,0);assert.equal(spoken,0);assert.equal(map.has('[data-bsm-start]'),false,'A stale decode never enables a closed game');
}
lifecycle().then(()=>console.log('Bug Smash host: real catalogue/open private gate, quality changes, shared five completed rounds, free abandoned starts, duplicate finish protection, daily star cap, old-save isolation and close-during-load passed. No production account or phone state used.')).catch(e=>{console.error(e);process.exitCode=1;});
