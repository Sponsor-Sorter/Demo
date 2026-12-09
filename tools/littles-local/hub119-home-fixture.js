/* Local mocked full-app hub; the guarded server blocks production Auth/network. */
(() => {
 'use strict';
 if(!window.vip118QA)throw Error('Local commerce fixture must load first');
 const quality=new URLSearchParams(location.search).get('quality')==='136'?136:new URLSearchParams(location.search).get('quality')==='135'?135:new URLSearchParams(location.search).get('quality')==='134'?134:new URLSearchParams(location.search).get('quality')==='133'?133:new URLSearchParams(location.search).get('quality')==='132'?132:new URLSearchParams(location.search).get('quality')==='131'?131:new URLSearchParams(location.search).get('quality')==='130'?130:new URLSearchParams(location.search).get('quality')==='129'?129:new URLSearchParams(location.search).get('quality')==='128'?128:new URLSearchParams(location.search).get('quality')==='127'?127:125;
 window.vip118QA.state.quality=quality;
 if(window.meadowLittlesCloud)window.meadowLittlesCloud.init=()=>Promise.resolve({fixture:true});
 if(window.meadowWeeklyFair)window.meadowWeeklyFair.getQualityBuild=()=>quality;
 document.documentElement.dataset.fixture='hub119-no-production-auth';
 document.title='Meadow Market Littles · Hub preview';
})();
