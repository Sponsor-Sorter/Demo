/* Guarded localhost full-app integration. Never initializes production Auth. */
(() => {
 'use strict';
 window.meadowLittlesCloud.init=()=>Promise.resolve({fixture:true});
 window.meadowWeeklyFair.getQualityBuild=()=>117;
 Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{register:()=>Promise.resolve({}),getRegistration:()=>Promise.resolve(undefined),controller:null,addEventListener(){},removeEventListener(){}}});
 document.documentElement.dataset.fixture='reviews117-no-production-auth';
})();
