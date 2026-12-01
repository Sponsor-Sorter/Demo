/* Guarded localhost QA only: no production authentication or live saves. */
(() => {
 'use strict';
 let date=new Date(2027,0,1,12);const now=()=>new Date(date),quality=()=>112;
 window.meadowLittlesCloud.init=()=>Promise.resolve({fixture:true});
 window.meadowWeeklyFair.getQualityBuild=quality;
 for(const module of [window.meadowChristmasPlay,window.meadowChristmasMore,window.meadowChristmasExtra,window.meadowChristmasFarm,window.meadowStickerBook]){
  const attach=module.attach;module.attach=options=>attach({...options,now,quality});
 }
 Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{register:()=>Promise.resolve({}),getRegistration:()=>Promise.resolve(undefined),controller:null,addEventListener(){},removeEventListener(){}}});
 const state=window.meadowLittlesSaveState.defaults();state.stars=123;state.minigames.records.sticker_words={wins:20,level:1};
 localStorage.setItem('meadow-littles-save-v1',JSON.stringify(state));
 window.meadowFarm112FixtureSetDate=iso=>{const [y,m,d]=iso.split('-').map(Number);date=new Date(y,m-1,d,12);window.dispatchEvent(new Event('focus'));};
 document.documentElement.dataset.fixture='farm112-no-production-auth';
})();
