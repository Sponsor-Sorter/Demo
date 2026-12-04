'use strict';
require('../tools/littles-local/qa-network.cjs');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../meadow-market-littles'),source=fs.readFileSync(path.join(root,'commerce.js'),'utf8');
function fixture(native=true,available=true,registered=true){
 let product={id:'ml_plus',basePlan:'monthly',period:'P1M',price:'€5.49'},purchaseCalls=0,fail=false;
 const store={products:async()=>{if(fail)throw Error('Unavailable');return typeof product==='function'?product():product;},cancelCheckout:async()=>{},purchase(){purchaseCalls++;throw Error('Purchase forbidden');}};
 const env={localStorage:{getItem:()=>null,removeItem(){}},document:{body:{style:{setProperty(){}}},querySelector:()=>null},Event:class{constructor(type){this.type=type;}},meadowLittlesCommerceConfig:{product:'ml_plus',basePlan:'monthly',currency:'AUD',referenceMonthlyPrice:4.99},meadowLittlesAccess:{configure(){}},meadowLittlesCloud:{getStatus:()=>({})},Capacitor:{isNativePlatform:()=>native,isPluginAvailable:name=>available&&name==='LittlesStore',Plugins:registered?{LittlesStore:store}:{},registerPlugin:()=>null},dispatchEvent(){}};env.window=env;
 vm.runInNewContext(source,env);
 return {commerce:env.meadowLittlesCommerce,product:value=>product=value,fail:()=>fail=true,purchases:()=>purchaseCalls};
}
(async()=>{
 const browser=fixture(false);assert.equal((await browser.commerce.getOffer()).price,'A$4.99');assert.equal((await browser.commerce.getOffer()).reference,true);
 for(const missing of [fixture(true,false),fixture(true,true,false)]){const result=await missing.commerce.getOffer();assert.equal(result.native,true);assert.equal(result.price,null);assert.equal(result.reference,false,'Missing native billing must not advertise the browser reference price');assert.equal(missing.purchases(),0);}
 const native=fixture();let result=await native.commerce.getOffer();assert.equal(result.price,'€5.49');assert.equal(result.reference,false);
 for(const product of [{id:'wrong',basePlan:'monthly',period:'P1M',price:'$1'},{id:'ml_plus',basePlan:'yearly',period:'P1M',price:'$1'},{id:'ml_plus',basePlan:'monthly',period:'P1Y',price:'$1'},{id:'ml_plus',basePlan:'monthly',period:'P1M',price:' '},null]){native.product(product);assert.equal((await native.commerce.getOffer()).price,null);}
 native.fail();assert.equal((await native.commerce.getOffer()).price,null,'Unavailable native price must not become a reference-price offer');
 const changing=fixture();let finish;changing.product(()=>new Promise(resolve=>finish=resolve));const pending=changing.commerce.getOffer();changing.commerce.accountChanged('new-fixture-account',false);finish({id:'ml_plus',basePlan:'monthly',period:'P1M',price:'old price'});assert.equal(await pending,null,'An old account response must not update the offer');
 assert.equal(native.purchases()+changing.purchases()+browser.purchases(),0);
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 assert.equal((html.match(/data-vip-sticker hidden/g)||[]).length,2,'Offers stay hidden before the quality/entitlement check');
 for(const file of ['vip-stickers.js?v=1','vip-stickers.css?v=1','assets/generated/vip118/crown.png','assets/generated/vip118/unlimited.png']){assert(html.includes(file));assert(sw.includes('./'+file));assert(fs.existsSync(path.join(root,file.split('?')[0])));}
 console.log('VIP118: native/reference pricing, wrong product/plan/period, unavailable price, stale account response, zero purchases and strict-cache dependencies passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
