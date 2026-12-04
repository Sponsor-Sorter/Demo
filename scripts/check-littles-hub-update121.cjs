'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const root=__dirname+'/../meadow-market-littles/',hub=fs.readFileSync(root+'hub.js','utf8'),app=fs.readFileSync(root+'app.js','utf8');
const idle=hub.match(/ function canOfferUpdate\(\)\{[^\n]+\}/)?.[0];a(idle,'Shipping hub update gate required');
let checks=0;
function gate(patch={}){const state={active:true,loaded:true,suspended:false,drawer:null,arrival:null,pointer:null,keys:new Set(),actor:{moving:false,route:[]},window:{meadowTogetherLAN:{connected:false}},document:{hidden:false},...patch};vm.createContext(state);vm.runInContext(idle+';result=canOfferUpdate()',state);return state.result;}
a.equal(gate(),true);checks++;
for(const patch of [{active:false},{loaded:false},{suspended:true},{drawer:'learning'},{arrival:{id:'market'}},{pointer:4},{keys:new Set(['ArrowRight'])},{actor:{moving:true,route:[]}},{actor:{moving:false,route:[{x:10,y:20}]}},{window:{meadowTogetherLAN:{connected:true}}},{document:{hidden:true}}]){a.equal(gate(patch),false,'Busy, hidden or linked hub defers update');checks++;}
const start=app.indexOf('function updateBreak()'),end=app.indexOf('// Keep failed or cancelled worker installs',start);a(start>0&&end>start);const source=app.slice(start,end);
async function attempt({open=[],idle=true,duringFetch=null,remoteBuild=122,fetchError=false,missingHub=false}={}){let reads=0,shown=0,current=open;const ctx={document:{querySelectorAll:()=>current},window:missingHub?{}:{meadowLittlesHub:{canOfferUpdate:()=>idle}},build:121,Date,$:id=>{a.equal(id,'#littles-update');return{showModal:()=>shown++};},fetch:async()=>{reads++;if(duringFetch)current=duringFetch;if(fetchError)throw Error('Offline');return{json:async()=>({build:remoteBuild})};}};vm.createContext(ctx);vm.runInContext(source,ctx);await ctx.updates();return{reads,shown};}
async function main(){
 const h={id:'littles-hub'},g={id:'writing-dialog'};
 for(const options of [{},{open:[h]}]){a.deepEqual(await attempt(options),{reads:1,shown:1});checks++;}
 for(const options of [{open:[g]},{open:[h,g]},{open:[h],idle:false},{open:[h],missingHub:true}]){a.deepEqual(await attempt(options),{reads:0,shown:0});checks++;}
 for(const options of [{duringFetch:[g]},{open:[h],duringFetch:[h,g]},{remoteBuild:121},{remoteBuild:120},{fetchError:true}]){a.deepEqual(await attempt(options),{reads:1,shown:0});checks++;}
 console.log('Hub121 update safe-break/race regressions PASS: '+checks+' assertions');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
