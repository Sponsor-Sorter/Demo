(() => {
  'use strict';
// BEGIN Fairplay name safety 137 (generated from FairplayAdmin/contracts/name-safety137.json)
const fairplayName137=(()=>{
 const from='01345789@$!|аеіорсхуѕкмтвнјԁαειοκρτχυáàâäãåéèêëíìîïóòôöõúùûüçñ', to='oieastbgasilaeiopcxyskmtbhjdaeiokptxyaaaaaaeeeeiiiiooooouuuucn';
 const compound=/(b+i+g+|h+u+g+e+|l+o+n+g+|h+a+r+d+|b+l+a+c+k+|w+h+i+t+e+|s+u+c+k+(m+y+)?|e+a+t+(m+y+)?|l+o+v+e+|l+i+c+k+(m+y+)?|w+a+n+t+|r+i+d+e+(m+y+)?)(c+o+c+k+|d+i+c+k+|p+e+n+i+s+|p+u+s{2,}y+)|c+o+c+k+(s+u+c+k+|l+i+c+k+|m+u+n+c+h+|w+a+n+k+|w+h+o+r+e+)|d+i+c+k+(s+u+c+k+|l+i+c+k+|h+e+a+d+|p+i+c+)|b+l+o+w+j+o+b+|c+u+m+(s+l+u+t+|s+h+o+t+|d+u+m+p+|b+u+c+k+e+t+)|f+u+c+k+|s+e+x+(s+l+a+v+e+|t+a+p+e+|d+o+l{2,}|c+a+m+)|p+o+r+n+(h+u+b+|s+t+a+r+|v+i+d+e+o+)|c+h+i+l+d+p+o+r+n+|r+a+p+e+(k+i+d+s+|c+h+i+l+d+r+e+n+)|n+i+g{2,}e+r+|f+a+g{2,}o+t+/, exact=/^(c+o+c+k+|c+o+c+k+s+|d+i+c+k+s+|p+e+n+i+s+|p+u+s{2,}y+|c+u+n+t+|c+u+n+t+s+|f+u+c+k+|f+u+c+k+s+|f+u+c+k+i+n+g+|s+h+i+t+|b+i+t+c+h+|b+i+t+c+h+e+s+|s+l+u+t+|w+h+o+r+e+|p+o+r+n+|p+o+r+n+o+|s+e+x+|n+u+d+e+s+|a+s{2,}h+o+l+e+|w+a+n+k+e+r+|h+e+n+t+a+i+|n+i+g{2,}a+|n+i+g{2,}a+s+|n+i+g{2,}e+r+s+|f+a+g{2,}o+t+s+)$/, token=/(^|[^a-z])(c+o+c+k+|c+o+c+k+s+|d+i+c+k+s+|p+e+n+i+s+|p+u+s{2,}y+|c+u+n+t+|c+u+n+t+s+|f+u+c+k+|f+u+c+k+s+|f+u+c+k+i+n+g+|s+h+i+t+|b+i+t+c+h+|b+i+t+c+h+e+s+|s+l+u+t+|w+h+o+r+e+|p+o+r+n+|p+o+r+n+o+|s+e+x+|n+u+d+e+s+|a+s{2,}h+o+l+e+|w+a+n+k+e+r+|h+e+n+t+a+i+|n+i+g{2,}a+|n+i+g{2,}a+s+|n+i+g{2,}e+r+s+|f+a+g{2,}o+t+s+)([^a-z]|$)/;
 function unsafe(text){
   const raw=String(text).slice(0,128).normalize('NFKC').toLowerCase();
   const mapped=Array.from(raw,c=>{const i=from.indexOf(c);return i<0?c:to[i]}).join('');
   const joined=mapped.replace(/[^a-z]/g,'');
   return compound.test(joined)||exact.test(joined)||token.test(raw)||token.test(mapped);
 }
 const warnings=new WeakMap();
 function reject(field,locked=false){
   warnings.get(field)?.();
   const doc=field.ownerDocument, tip=doc.createElement('span');
   const prior=['aria-invalid','aria-describedby'].map(key=>[key,field.getAttribute(key)]);
   let index=1;
   while(doc.getElementById('name-warning-'+index))index++;
   tip.id='name-warning-'+index;
   tip.setAttribute('role','alert');
   tip.style.cssText='display:block;flex-basis:100%;box-sizing:border-box;padding:5px 10px;margin:4px 0;border-radius:8px;font:700 16px/1.3 system-ui,sans-serif;color:white;background:#a81529;text-align:center';
   (field.closest('label,.task-row')||field).after(tip);
   tip.textContent=locked?'Name locked. Contact support for a review.':'Invalid name';
   const keys=['background-color','color','outline','outline-offset','border-color'];
   const before=keys.map(k=>[k,field.style.getPropertyValue(k),field.style.getPropertyPriority(k)]);
   const style=['#ffe4e6','#7c1126','3px solid #c91331','-3px','#c91331'];
   keys.forEach((k,i)=>field.style.setProperty(k,style[i],'important'));
   field.setAttribute('aria-invalid','true');
   field.setAttribute('aria-describedby',[prior[1][1],tip.id].filter(Boolean).join(' '));
   let motion;
   function clear(){
     field.removeEventListener('input',clear);
     motion?.cancel();tip.remove();
     before.forEach(([key,value,priority])=>field.style.setProperty(key,value,priority));
     prior.forEach(([key,v])=>v===null?field.removeAttribute(key):field.setAttribute(key,v));
     warnings.delete(field);
   }
   warnings.set(field,clear);
   if(locked){field.readOnly=true;return false;}
   field.addEventListener('input',clear,{once:true});
   field.focus({preventScroll:true});
   if(!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
     motion=field.animate?.([0,-6,5,-4,3,-2,0].map(x=>({translate:x+'px 0'})),{duration:300,easing:'ease-out'});
   return false;
 }
 return Object.freeze({unsafe,reject});
})();
// END Fairplay name safety 137
  const usernamePattern=/^[a-z0-9_]{3,20}$/;
  const valid=(name,password)=>usernamePattern.test(String(name).trim().toLowerCase())&&typeof password==='string'&&password.length>=6&&new TextEncoder().encode(password).length<=72;
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let api,busy=false,info=null,mode='welcome',draftUsername='';
  const dialog=()=>document.querySelector('#accounts-dialog');
  function message(text){const el=dialog().querySelector('[role="status"]');if(el)el.textContent=text}
  function close(){if(busy||localStorage.getItem('meadow-markets-login-required'))return;localStorage.setItem('meadow-markets-login-seen','1');dialog().close()}
  function draw(){
    const root=dialog(),registered=!!info?.username;
    root.innerHTML=`<div class="account-layout"><div class="account-art"><span class="eyebrow">YOUR LITTLE CORNER OF THE WORLD</span><h1>Meadow<br> Markets</h1><p>Grow something wonderful.</p><div class="account-family">${['jade','rhys','jay'].map(p=>`<img src="assets/generated/guides/${p}.webp" alt="Farmer ${p==='jade'?'Jade':p==='rhys'?'Rhys':'Jay'}">`).join('')}</div></div><div class="account-form-panel"><button class="close-button account-close" aria-label="Return to farm">×</button><small class="eyebrow">${registered?'YOUR MEADOW MARKETS ACCOUNT':'WELCOME TO THE MEADOW'}</small><h2>${mode==='create'?'Create your farm account':mode==='login'?'Welcome back, farmer':registered?'Hello, '+escape(info.username):'Your farm, wherever you play'}</h2><p class="sheet-copy">${mode==='create'?'Just a username and password. Keep this farm and sign in on the website, phone or tablet.':mode==='login'?'Use your Meadow Markets username and password on the website or Android app to open the same farm.':registered?'Your farm is protected by your username and password. You can continue here or load another account.':'Create an account to keep your farm, or sign in to one you already have. No email needed.'}</p>${mode==='welcome'?`<button class="${registered?'primary-button':'small-button'} full-button" data-account="continue">${registered?'Continue as '+escape(info.username):'Play as guest'}</button><button class="small-button full-button" data-account="login">${registered?'Switch account':'Sign in'}</button>${!registered?'<button class="primary-button full-button" data-account="create">Create farm account</button>':'<button class="small-button full-button" data-account="guest">'+(info?.hasGuest?'Return to my guest farm':'Start a separate guest farm')+'</button>'}<p class="account-note">${registered?'Switching saves a backup before loading another farm.':'Guest progress stays with this device. A game account lets you continue on your other devices.'}</p>`:`<form id="meadow-account-form"><label for="meadow-username">Username</label><input id="meadow-username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" required enterkeyhint="next" aria-describedby="username-help" placeholder="e.g. meadow_farmer" value="${escape(draftUsername)}"><small id="username-help" class="account-note">3–20 letters, numbers or underscores</small><label for="meadow-password">Password</label><div class="account-password"><input id="meadow-password" name="password" type="password" autocomplete="${mode==='create'?'new-password':'current-password'}" minlength="${mode==='create'?8:6}" maxlength="72" required enterkeyhint="go" placeholder="${mode==='create'?'At least 8 characters':'Your password'}"><button type="button" class="small-button" id="show-account-password" aria-pressed="false">Show</button></div>${mode==='create'?'<p class="account-note">Save a recovery key after signing in so you can recover a forgotten password.</p>':''}<button class="primary-button full-button" type="submit">${mode==='create'?'Create account & keep my farm':'Sign in & load my farm'}</button></form><button class="small-button full-button" data-account="${mode==='create'?'login':'create'}">${mode==='create'?'Already have a farm? Sign in':'New farmer? Create an account'}</button><button class="small-button full-button" data-account="welcome">Back</button>`}<p class="account-status" role="status" aria-live="polite"></p><small class="account-scope">Meadow Markets only · separate from your other apps</small></div></div>`;
    root.scrollTop=0;
    const panel=root.querySelector('.account-form-panel');
    if(registered&&mode==='login')panel.querySelector('[data-account="create"]')?.remove();
    if(mode==='welcome'&&!registered){const guest=panel.querySelector('[data-account="continue"]');guest.before(panel.querySelector('[data-account="create"]'));guest.before(panel.querySelector('[data-account="login"]'));}
    if(mode==='login'||(mode==='welcome'&&registered)){const b=document.createElement('button');b.className='small-button full-button';b.id='account-recovery-open';b.textContent=registered&&mode==='welcome'?'Save or replace recovery key':'Forgot password? Recover my farm';b.onclick=()=>window.meadowRecovery.open(registered&&mode==='welcome'?'setup':'recover',info,()=>{mode='login';if(registered)mode='welcome';draw()});panel.querySelector('.account-status').before(b);}
    root.querySelector('.account-close').onclick=close;root.querySelector('.account-close').hidden=!!localStorage.getItem('meadow-markets-login-required');if(localStorage.getItem('meadow-markets-login-required'))root.querySelector('[data-account="create"]')?.remove();
    if(registered&&mode==='welcome'){const signout=document.createElement('button');signout.className='small-button full-button';signout.textContent='Sign out of this device';signout.onclick=()=>run(()=>api.logout());panel.querySelector('.account-status').before(signout);}
    root.querySelectorAll('[data-account]').forEach(b=>b.onclick=async()=>{const action=b.dataset.account;if(action==='create'&&info?.username){mode='welcome';draw();message('Open a separate guest farm to create another account. Your current farm stays protected.');return}if(action==='continue')return localStorage.getItem('meadow-markets-login-required')?run(()=>api.guest()):close();if(action==='guest'){mode='guest';root.querySelector('.account-form-panel').innerHTML='<h2>Open a guest farm?</h2><p class="sheet-copy">Your account stays saved online. A safety backup of this farm will also stay on this device. Your previous guest farm will reopen if it is available on this device. Sign in with your username and password to return to this account.</p><button id="confirm-account-guest" class="primary-button full-button">Save & open guest farm</button><button id="cancel-account-guest" class="small-button full-button">Keep this farm</button><p role="status" aria-live="polite"></p>';root.querySelector('#cancel-account-guest').onclick=()=>{mode='welcome';draw()};root.querySelector('#confirm-account-guest').onclick=()=>run(()=>api.guest());return}draftUsername=root.querySelector('#meadow-username')?.value||draftUsername;mode=action;draw()});
    root.querySelector('#show-account-password')?.addEventListener('click',e=>{const input=root.querySelector('#meadow-password'),show=input.type==='password';input.type=show?'text':'password';e.currentTarget.textContent=show?'Hide':'Show';e.currentTarget.setAttribute('aria-pressed',String(show))});
    root.querySelector('form')?.addEventListener('submit',e=>{e.preventDefault();const name=root.querySelector('#meadow-username').value.trim().toLowerCase(),password=root.querySelector('#meadow-password').value;if(mode==='create'&&(!usernamePattern.test(name)||fairplayName137.unsafe(name)))return fairplayName137.reject(root.querySelector('#meadow-username'));if(!usernamePattern.test(name)){message('Username: use 3–20 letters, numbers or underscores.');root.querySelector('#meadow-username').focus();return}if(!valid(name,password)||(mode==='create'&&password.length<8)){message(mode==='create'?'Choose a password of at least 8 characters (up to 72 bytes).':'Enter your password (6–72 bytes).');root.querySelector('#meadow-password').focus();return}run(()=>mode==='create'?api.register(name,password):api.login(name,password))});
  }
  async function run(work){if(busy)return;busy=true;dialog().querySelectorAll('button,input').forEach(el=>el.disabled=true);message('Saving your farm and connecting…');try{await work()}catch(error){message(error?.message||'Could not connect. Your current farm is safe.')}finally{busy=false;dialog().querySelectorAll('button,input').forEach(el=>el.disabled=false)}}
  async function open(){if(busy)return;mode='welcome';draftUsername='';info=null;draw();if(!dialog().open)dialog().showModal();message('Checking your account…');dialog().querySelectorAll('[data-account="create"],[data-account="login"]').forEach(b=>b.disabled=true);try{info=await api.info();if(mode==='welcome')draw()}catch{message('You can keep playing here. Connect to the internet to use an account.');dialog().querySelectorAll('[data-account="create"],[data-account="login"]').forEach(b=>b.disabled=false)}}
  function attach(callbacks){api=callbacks;const el=document.createElement('dialog');el.id='accounts-dialog';el.className='account-screen';el.setAttribute('aria-label','Meadow Markets login');document.body.append(el);el.addEventListener('cancel',e=>{e.preventDefault();close()});if(!localStorage.getItem('meadow-markets-login-seen')||localStorage.getItem('meadow-markets-login-required'))open()}
  window.meadowAccounts={attach,open,valid,nameSafety:fairplayName137};
})();
