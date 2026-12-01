'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../meadow-market-littles'),cast={jade:'Hope - upbeat and clear',rhys:'Noah - YA Audiobooks Narrator',jay:'Mike - Animation, Explainers & Gaming'};
const required=['jade-cookies-intro','jade-cookies-done','rhys-train-intro','rhys-train-done','jay-bells-intro','jay-bells-done'].map(x=>'farm112-'+x);
const manifestPath=root+'/assets/audio/farm112-generation.json';assert(fs.existsSync(manifestPath),'Release held: six everyday farmer recordings must be generated and verified');
const manifest=JSON.parse(fs.readFileSync(manifestPath)),context={window:{}};vm.runInNewContext(fs.readFileSync(root+'/approved-voices.js','utf8'),context);
assert.equal(manifest.files.length,6);assert.equal(new Set(manifest.files.map(r=>r.id)).size,6);
for(const id of required){const row=manifest.files.find(r=>r.id===id);assert(row,id);const farmer=id.split('-')[1];assert.equal(row.farmer,farmer);assert.equal(row.voice,cast[farmer]);assert(!/christmas|xmas|jingle|reindeer|snowflake/i.test(row.text),id+' everyday wording');const b=fs.readFileSync(root+'/assets/audio/'+id+'.mp3');assert(b.length>4000);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),row.sha256,id+' original recording digest');assert.equal(context.window.meadowApprovedVoices.clips[id]?.voice,cast[farmer],id+' approved registry');assert(fs.readFileSync(root+'/sw.js','utf8').includes('./assets/audio/'+id+'.mp3'),id+' offline cache');}
console.log('Farm112: six original approved farmer recordings, everyday transcripts, registry and offline files verified.');
