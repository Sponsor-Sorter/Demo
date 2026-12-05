/* Local mocked full-app hub; the guarded server blocks production Auth/network. */
(() => {
 'use strict';
 if(!window.vip118QA)throw Error('Local commerce fixture must load first');
 const quality=new URLSearchParams(location.search).get('quality')==='127'?127:125;
 window.vip118QA.state.quality=quality;
 if(window.meadowLittlesCloud)window.meadowLittlesCloud.init=()=>Promise.resolve({fixture:true});
 if(window.meadowWeeklyFair)window.meadowWeeklyFair.getQualityBuild=()=>quality;
 document.documentElement.dataset.fixture='hub119-no-production-auth';
 document.title='Meadow Market Littles · Hub preview';
})();
