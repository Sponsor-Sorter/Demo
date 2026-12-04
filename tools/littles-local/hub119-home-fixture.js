/* Local mocked full-app hub; the guarded server blocks production Auth/network. */
(() => {
 'use strict';
 if(!window.vip118QA)throw Error('Local commerce fixture must load first');
 window.vip118QA.state.quality=119;
 if(window.meadowLittlesCloud)window.meadowLittlesCloud.init=()=>Promise.resolve({fixture:true});
 if(window.meadowWeeklyFair)window.meadowWeeklyFair.getQualityBuild=()=>119;
 document.documentElement.dataset.fixture='hub119-no-production-auth';
 document.title='Meadow Market Littles · Hub preview';
})();
