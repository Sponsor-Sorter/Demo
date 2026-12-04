/* Local fixture only. Visible controls simulate the seasonal event without
   changing the device clock, production account or app storage. */
(() => {
 'use strict';
 let december=new URL(location.href).searchParams.get('season')!=='normal';
 const attach=window.meadowLittlesHub.attach;
 window.meadowLittlesHub.attach=options=>attach({...options,christmas:()=>december});
 const tools=document.createElement('aside');tools.id='hub125-season-tools';
 tools.style.cssText='position:fixed;z-index:2147483647;left:90px;bottom:76px;display:flex;gap:6px';
 for(const [text,value]of [['QA: January room',false],['QA: December room',true]]){const b=document.createElement('button');b.textContent=text;b.style.cssText='min-height:44px;padding:8px;border-radius:12px';b.onclick=()=>{december=value;window.dispatchEvent(new Event('meadow-season-change'));};tools.append(b);}
 document.body.append(tools);
})();
