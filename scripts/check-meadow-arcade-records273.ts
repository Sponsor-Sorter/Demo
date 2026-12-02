import {earnedTutorial} from './check-meadow-fixtures209.ts';
import {applyFarmCommands,FarmActionError} from '../supabase/functions/_shared/meadow-farm-actions204.ts';
const now=Date.parse('2026-12-02T00:00:00Z');
const state=()=>({version:1,tutorial:earnedTutorial(),coins:500,level:5,xp:0,active:'willow',farms:{willow:{objects:[],inventory:{},shop:{unlocked:false,stock:{}}}}});
const names=['eggs','milk','word_search','market_pack','market_weigh','harvest_slice','ant_smash','hidden_items'];
function run(records:any[]){return applyFarmCommands(state(),[{type:'shop.check',map:'willow'}],now,{roundRecords:records}).save;}
function assert(v:unknown){if(!v)throw Error('Arcade record contract failed');}
Deno.test('All eight canonical verified game records survive an ordinary farm command without granting goods',()=>{
 const rows=names.map((game,i)=>({game,level:i+1,wins:i,bestScore:i*1000})),s=run(rows);for(const r of rows){const record=s.minigames.records[r.game];assert(record.level===r.level&&record.wins===r.wins&&record.bestScore===r.bestScore);}assert(s.coins===500);
});
Deno.test('Unknown, excessive and malformed canonical records remain rejected',()=>{
 for(const records of [[...names,'unknown'].map(game=>({game,level:1,wins:0,bestScore:0})),[{game:'fake',level:1,wins:0,bestScore:0}],[{game:'harvest_slice',level:1,wins:0,bestScore:-1}]]){let caught;try{run(records);}catch(e){caught=e;}assert(caught instanceof FarmActionError);}
});
