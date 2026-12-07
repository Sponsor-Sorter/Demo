(() => {
  'use strict';
  const enabled=window.Capacitor?.isNativePlatform?.()&&window.Capacitor?.isPluginAvailable?.('MeadowUpdates');
  const plugin=enabled?(window.Capacitor.Plugins?.MeadowUpdates||window.Capacitor.registerPlugin?.('MeadowUpdates')):null;
  let api,status=null,checking=false,busy=false,snooze=0,readyTimer=null;
  const dialog=()=>document.querySelector('#native-update-dialog');
  const downloading=()=>['pending','downloading'].includes(status?.updateState);
  const ready=()=>status?.flexible&&status.updateState==='downloaded';
  function scheduleReady(){
    clearTimeout(readyTimer);readyTimer=null;
    if(!ready()||dialog()?.open||document.hidden)return;
    const delay=Math.max(2000,snooze-Date.now());
    readyTimer=setTimeout(()=>{
      if(!ready())return;
      if(!busy&&!document.hidden&&api.canPrompt()){draw();dialog().showModal();}
      else scheduleReady();
    },delay);
  }
  function receive(next){
    if(!next)return;
    status=next;
    if(dialog()?.open&&!busy)draw();
    scheduleReady();
  }
  function draw(message=''){
    const root=dialog();if(!root)return;const available=!!status?.available;
    const flexible=status?.flexible,active=downloading(),installing=status?.updateState==='installing';
    let copy=available?status.store?'Google Play will install this app update. Your farm stays saved.':'Download the verified app update. Android will ask you to confirm installation. Your farm stays saved.':status?'Version '+status.installedVersion+' is current. Farm content updates separately inside the game.':'Checking for an app update…';
    if(flexible&&available)copy=ready()?'Your app update is ready. Restart when you’re ready to return to your saved farm.':active?'Downloading in the background. Close this panel and keep playing; we’ll ask before restarting.':installing?'Google Play is installing your app update.':'Download the app update in the background and keep playing. You choose when to restart.';
    root.innerHTML='<div class="sheet-head"><div><small class="eyebrow">ANDROID APP</small><h2></h2></div><button class="close-button" style="min-width:44px;min-height:44px" aria-label="Close app update">×</button></div><p class="sheet-copy" data-update-copy></p><p role="status" class="sheet-copy"></p>'+(active?'<progress aria-label="App update download" style="width:100%"></progress>':'')+(available&&!active&&!installing?'<button id="native-update-install" class="primary-button full-button" style="min-height:44px"></button>':'')+'<button id="native-update-later" class="small-button full-button" style="margin-top:8px;min-height:44px">'+(active?'Keep playing':available?'Later':'Done')+'</button>';
    root.querySelector('h2').textContent=ready()?'Ready to restart':active?'App update downloading':available?'App update '+(status.availableVersion||''):'Your Android app';
    root.querySelector('[data-update-copy]').textContent=copy;
    root.querySelector('[role="status"]').textContent=message;
    const progress=root.querySelector('progress');if(progress&&status.bytes>0){progress.max=status.bytes;progress.value=Math.min(status.bytes,Math.max(0,status.bytesDownloaded||0));root.querySelector('[role="status"]').textContent=Math.floor(progress.value/progress.max*100)+'% downloaded';}
    const close=()=>{if(busy)return;snooze=downloading()?0:Date.now()+1800000;root.close();scheduleReady()};root.querySelector('.close-button').onclick=close;root.querySelector('#native-update-later').onclick=close;
    const button=root.querySelector('#native-update-install');if(button)button.textContent=flexible?ready()?'Restart & update':status.flexibleAllowed===false?'Open Google Play':'Download in background':status.store?'Update in Google Play':status.canInstall?'Download & install · '+Math.ceil(status.bytes/1048576)+' MB':'Allow app updates';
    root.querySelector('#native-update-install')?.addEventListener('click',async()=>{
      if(busy)return;if(!status.canInstall){try{await plugin.allowInstalls()}catch(error){draw(error.message)}return;}
      if(ready()&&!api.canPrompt()){draw('Finish the current action before restarting.');return;}
      busy=true;root.querySelectorAll('button').forEach(b=>b.disabled=true);
      let feedback='';
      try{
        await api.save(!!ready());
        if(ready()){if(!api.canPrompt())throw Error('Finish the current action before restarting.');await plugin.complete();feedback='Restarting to finish your update…';}
        else if(flexible&&status.flexibleAllowed===false){await plugin.openStore();feedback='Google Play is open. Your saved farm stays here.';}
        else {
          const result=await plugin.install();
          if(result?.permissionRequired){status.canInstall=false;feedback='Android needs your permission to install this app update.';}
          else if(flexible){receive(result);if(downloading()){root.close();snooze=0;api.notify?.('App update downloading — keep playing');}else if(status?.updateState==='canceled'){snooze=Date.now()+1800000;root.close();}else if(ready())snooze=0;}
          else feedback=status.store?'Google Play is open. Install the update there, then return to your farm.':'The verified installer is open. Confirm the update in Android, then return to your farm.';
        }
      }catch(error){feedback=error.message||'Could not install this app update. Your current game is unchanged.';}
      finally{busy=false;draw(feedback);scheduleReady();}
    });
  }
  async function check(explicit=false){
    if(!plugin||checking||busy)return;checking=true;
    try{receive(await plugin.check());if(explicit||(status.available&&!downloading()&&status.updateState!=='installing'&&Date.now()>snooze&&api.canPrompt())){draw();if(!dialog().open)dialog().showModal();}else if(dialog().open)draw();}
    catch(error){if(explicit){draw(error.message||'Connect to check for an app update.');if(!dialog().open)dialog().showModal();}}
    finally{checking=false;}
  }
  window.meadowNativeUpdates={available:!!plugin,open:()=>check(true),attach(adapter){api=adapter;if(!plugin)return;const root=document.createElement('dialog');root.id='native-update-dialog';root.className='sheet';root.setAttribute('aria-label','Android app update');root.addEventListener('cancel',e=>{if(busy)e.preventDefault();else{snooze=Date.now()+1800000;setTimeout(scheduleReady,0)}});document.body.append(root);plugin.addListener?.('updateState',receive);setTimeout(()=>check(),12000);setInterval(()=>check(),600000);window.addEventListener('focus',()=>check());document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});}};
})();
