/* Local full-app fixture. No production Auth, provider requests or purchase calls. */
(() => {
 'use strict';
 if(!window.vip118QA){
  const calls={products:0,purchases:0,remote:0},state={plus:false,quality:118,product:{id:'ml_plus',basePlan:'monthly',period:'P1M',price:'A$4.99'},fail:false};
  window.vip118QA={calls,state,setPlus(value){state.plus=value;window.dispatchEvent(new Event('meadow-commerce-change'));},setProduct(value){state.product=value;state.fail=false;window.dispatchEvent(new Event('meadow-commerce-change'));},failPrice(){state.fail=true;window.dispatchEvent(new Event('meadow-commerce-change'));},setQuality(value){state.quality=value;window.dispatchEvent(new Event('meadow-quality-change'));}};
  const missingStore=new URL(location.href).searchParams.get('store')==='missing';
  window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:name=>!missingStore&&name==='LittlesStore',Plugins:{LittlesStore:{capabilities:async()=>({contract:'littles-play-v1',package:'com.meadowmarket.littles'}),products:async()=>{calls.products++;if(state.fail)throw Error('Fixture unavailable');return state.product;},purchase:async()=>{calls.purchases++;throw Error('Purchases are forbidden in this fixture');},cancelCheckout:async()=>{},addListener(){},restore:async()=>({purchases:[]})}}};
 }
 if(window.meadowLittlesCloud)window.meadowLittlesCloud.init=()=>Promise.resolve({fixture:true});
 if(window.meadowWeeklyFair)window.meadowWeeklyFair.getQualityBuild=()=>window.vip118QA.state.quality;
 if(window.meadowLittlesCommerce&&!window.vip118QA.wrapped){const read=window.meadowLittlesCommerce.getStatus;window.meadowLittlesCommerce.getStatus=()=>({...read(),plus:window.vip118QA.state.plus});window.vip118QA.wrapped=true;}
 Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{register:()=>Promise.resolve({}),getRegistration:()=>Promise.resolve(undefined),controller:null,addEventListener(){},removeEventListener(){}}});
 document.documentElement.dataset.fixture='vip118-no-production-auth';
})();
