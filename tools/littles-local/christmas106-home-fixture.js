/* Only the guarded localhost /qa/christmas106-home page loads this fixture. */
(() => {
 'use strict';
 const date=()=>new Date(2026,11,1,12),quality=()=>106;
 // Block production identity provisioning even before the server's self-only CSP.
 window.meadowLittlesCloud.init=()=>Promise.resolve({fixture:true});
 window.meadowWeeklyFair.getQualityBuild=quality;
 const attachChristmas=window.meadowChristmasPlay.attach,attachBook=window.meadowStickerBook.attach;
 window.meadowChristmasPlay.attach=options=>attachChristmas({...options,now:date,quality});
 window.meadowStickerBook.attach=options=>attachBook({...options,now:date,quality});
 Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{register:()=>Promise.resolve({}),getRegistration:()=>Promise.resolve(undefined),controller:null,addEventListener(){},removeEventListener(){}}});
 const state=window.meadowLittlesSaveState.defaults();state.stars=123;state.minigames.records.memory={wins:2,level:3};state.minigames.records.sticker_words={wins:20,level:1};state.care['cow:feed']=1;state.market.deliveries=1;state.together={memoryduel:1};
 localStorage.setItem('meadow-littles-save-v1',JSON.stringify(state));
 document.documentElement.dataset.fixture='christmas106-no-production-auth';
})();
