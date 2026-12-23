import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyPublicListings, checkListings} from '../js/gamePlayAvailability.mjs';

const A='com.fairplaygaming.armiesatwar', H='com.sponsorsorter.hollowcrown';
const state=(...available)=>({version:1,available});
const url=pkg=>'https://play.google.com/store/apps/details?id='+pkg;
function fixture() {
  function makeActions() {
    return {
      items: [],
      append(a) { this.items.push(a); },
      querySelector(s) { return this.items.find(a=>s==='.primary'?a.className.includes('primary'):s==='a[href="'+a.href+'"]'); }
    };
  }
  function card(browser) {
    const base=makeActions();
    if(browser) base.append({className:'button primary',href:'https://sponsorsorter.com/armies-at-war/'});
    const fields={'.game-heading span':{textContent:browser?'Browser':'Android preview'},
      '.games-build':{textContent:browser?'32 battlefields':'Google Play review pending'},
      '.games-requirements':{textContent:browser?'856 MB':'Coming soon'},':scope > details > p':{textContent:'Pending'}};
    const details={actions:browser?base:null,
      querySelector(s) {return s===':scope > .actions'?this.actions:fields[s];},
      insertBefore(a,ref){assert.equal(ref,fields['.games-requirements']);this.actions=a;}};
    return {
      watching:true, fields, details, hasAttribute(k){return k==='data-play-watch'&&this.watching;},
      removeAttribute(k){assert.equal(k,'data-play-watch');this.watching=false;},
      querySelector(s){return s==='.games-details'?details:null;},
      links(){return this.details.actions?.items.map(a=>a.href)||[];}
    };
  }
  const a=card(true), h=card(false);
  return {a,h,getElementById(id){return {'armies-at-war':a,'hollow-crown':h}[id];},
    createElement(type){if(type==='div')return makeActions();assert.equal(type,'a');return {};}};
}

test('only the two pending games opt in and six web games stay available',()=>{
  const page=readFileSync(new URL('../games.html',import.meta.url),'utf8');
  assert.deepEqual(Array.from(page.matchAll(/ data-play-watch id="([^"]+)"/g),m=>m[1]),['armies-at-war','hollow-crown']);
  assert.equal((page.match(/class="launch"/g)||[]).length,6);
  assert.match(page,/gamePlayAvailability\.mjs/);
  assert.ok(!page.includes(url(A))&&!page.includes(url(H)));
});

for (const first of [A,H]) test('independent publication order, first '+first,()=>{
  const doc=fixture(), web=doc.a.links()[0];
  assert.equal(applyPublicListings(state(),doc),false);
  assert.equal(applyPublicListings(state(first),doc),false);
  assert.equal(doc.a.links().includes(url(A)),first===A);
  assert.equal(doc.h.links().includes(url(H)),first===H);
  assert.equal(doc.a.watching,first!==A); assert.equal(doc.h.watching,first!==H);
  for(const value of [state(A,H),state(H,A),state()]) applyPublicListings(value,doc);
  assert.deepEqual(doc.a.links(),[web,url(A)]);
  assert.deepEqual(doc.h.links(),[url(H)]);
  assert.equal(doc.a.details.actions.items[1].className,'button secondary');
  assert.equal(doc.h.details.actions.items[0].className,'button primary');
  assert.equal(doc.a.fields['.games-requirements'].textContent,'856 MB');
  assert.equal(doc.a.fields['.games-build'].textContent,'32 battlefields');
  for(const c of [doc.a,doc.h]) assert.doesNotMatch(JSON.stringify(c.fields),/pending|preview|coming soon/i);
});
test('malformed data never supplies a destination',()=>{
  for(const bad of [null,[],state(H,H),state(A,'https://other.example'),state('bad'),{version:2,available:[H]}]){
    const d=fixture(); assert.equal(applyPublicListings(bad,d),false);assert.ok(d.a.watching&&d.h.watching);
  }
});
test('transient errors keep buttons usable and retry does not duplicate',async()=>{
  const d=fixture();
  let n=0;
  for(const packet of [state(A),null,'invalid','timeout',state(A,H)]){
    const runtime={AbortController,setTimeout:()=>42,clearTimeout(id){assert.equal(id,42);n++;},
      async fetch(target,opts) {
        assert.equal(new URL(target).hostname,'raw.githubusercontent.com');
        assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
        if(packet==='timeout')throw Error();
        return {ok:!!packet,json(){if(packet==='invalid')throw Error();return packet;}};
      }};
    await checkListings(d,runtime);
    assert.equal(d.a.links().length,2);
  }
  assert.equal(n,5); assert.deepEqual(d.h.links(),[url(H)]);
});
