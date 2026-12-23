import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root = new URL('../', import.meta.url);
export const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function validateCatalogue(data) {
  const ids = new Set();
  for (const entry of data.entries) {
    if (!/^[a-z0-9-]+$/.test(entry.id) || ids.has(entry.id)) throw Error('Invalid or duplicate entry ID');
    ids.add(entry.id);
    for (const key of ['title','type','tagline','description','image','imageAlt','status','build','requirements','instructionsTitle','notes']) if (!entry[key]) throw Error(`Missing ${key}`);
    if (!['App','Game'].includes(entry.type) || !entry.instructions?.length || !Array.isArray(entry.actions)||(entry.preview?entry.type!=='Game'||entry.actions.length!==0||!entry.shots?.length:!entry.actions.length)) throw Error('Incomplete entry');
    for (const action of entry.actions) {
      const url = new URL(action.url);
      if (url.protocol !== 'https:' || url.username || url.password || !action.label) throw Error('Invalid public action URL');
    }
    if (!/^\.\/[a-zA-Z0-9/_.-]+$/.test(entry.image)) throw Error('Image must be a local asset');
    if (entry.sha256 && !/^[A-F0-9]{64}$/.test(entry.sha256)) throw Error('Invalid artifact hash');
  }
  validateExtras(data);
  return data;
}
function validateExtras(data) {
  for(const e of data.entries){
    if(!e.shots)continue;
    if(e.type!=='Game'||!Array.isArray(e.shots)||e.shots.length<2||e.shots.length>4)throw Error('Invalid gallery');
    e.shots.forEach((s,i)=>{if(s.src!=='./games-assets/screens/'+e.id+'-'+(i+1)+'.jpg'||!s.alt?.trim())throw Error('Invalid screenshot');});
  }
  const seen=new Set();
  for(const g of data.gifts||[]){
    const key=g.game+':'+g.code.toUpperCase();
    if(seen.has(key)||!data.entries.some(e=>e.type==='Game'&&!e.preview&&e.id===g.game)||!/^[a-z0-9]{8,40}$/i.test(g.code)||!g.reward||!g.where||!g.valid||(g.expires!==null&&!Number.isFinite(Date.parse(g.expires))))throw Error('Invalid public gift');
    seen.add(key);
  }
}
function giftStrip(data) {
  if(!data.gifts?.length)return '';
  return '<section class="wrap gifts" id="gift-codes" aria-label="Current gift codes"><div class="gift-head"><h2>Gift codes</h2><p>One claim per account in the game shown.</p></div><div class="gift-grid">'+data.gifts.map(g=>{
    const game=data.entries.find(e=>e.id===g.game);
    return '<article class="gift"'+(g.expires?' data-until="'+escape(g.expires)+'"':'')+'><div><a href="#'+game.id+'">'+escape(game.title)+'</a><strong>'+escape(g.reward)+'</strong></div><div class="copy-side"><code>'+escape(g.code)+'</code><button type="button" class="gift-copy" aria-live="polite" hidden>Copy code</button></div><p>'+escape(g.where)+' <span>'+escape(g.valid)+'</span></p></article>';
  }).join('')+'</div></section>';
}
function gameCard(e) {
 const wide=!e.portrait;
 const watch=['armies-at-war','hollow-crown'].includes(e.id)&&!e.actions.some(a=>a.url.startsWith("https://play.google.com/"))?' data-play-watch':'';
 const size=s=>[s.width,s.height].every(n=>Number.isSafeInteger(n)&&n>0)?' width="'+s.width+'" height="'+s.height+'"':"";
 const screen=(s,i)=>'<a class="screen" href="'+s.src+'" aria-label="Enlarge '+escape(s.alt)+'" data-number="'+i+'"><img src="'+s.src+'"'+size(s)+' alt="'+escape(s.alt)+'" loading="'+(e.id==='orchard-twist'?'eager':'lazy')+'" decoding="async"></a>';
 const media='<div class="shot-rail '+(wide?'wide':'upright')+'" role="group" aria-label="'+escape(e.title)+' screenshots">'+e.shots.map(screen).join('')+'</div>';
 const actions=e.actions.length?'<div class="actions">'+e.actions.map(a=>'<a class="button '+(a.primary?'primary':'secondary')+'" href="'+escape(a.url)+'">'+escape(a.label)+'</a>').join('')+'</div>':'';
 const guide='<details><summary>'+escape(e.instructionsTitle)+'</summary><ol>'+e.instructions.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ol><p>'+escape(e.notes)+'</p></details>';
 const qr='<details class="scan"><summary>Open on your phone</summary><a href="https://sponsorsorter.com/games.html#'+e.id+'"><img width="148" height="148" loading="lazy" alt="QR code for '+escape(e.title)+'" src="./games-assets/'+e.id+'-qr.svg"></a></details>';
 const credits=e.id==='hollow-crown'?'<details><summary>Early build art credits</summary><p>Adapted character rigs and animation for <a href="https://sketchfab.com/3d-models/strong-knight-9d912e0fedb44b619fbd2a083bbf174f">Strong Knight</a> and <a href="https://sketchfab.com/3d-models/paladin-4f1c320f2cec49dc9bf38c6aad2d8ea9">Paladin</a> by DJMaesen and a recoloured, re-rigged <a href="https://sketchfab.com/3d-models/fox-4e37c303f8a241aaa2511bd9f3019273">Fox</a> by Alexei Ostapenko. <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p></details>':'';
 const release=e.releaseManifest?' data-game-release="'+e.id+'" data-release-manifest="'+escape(e.releaseManifest)+'"':'';
 const heading='<div class="game-heading"><img src="'+escape(e.image)+'" alt="'+escape(e.imageAlt)+'" loading="lazy" width="62" height="62"><div><span>'+escape(e.genre)+' · '+escape(e.status)+'</span><h2 id="'+e.id+'-title">'+escape(e.title)+'</h2></div></div>';
 return '<article class="panel games-entry spotlight"'+watch+' id="'+e.id+'" aria-labelledby="'+e.id+'-title"><div class="game-media">'+media+'<button type="button" class="view-shots" hidden>View all '+e.shots.length+' screenshots</button></div><div class="games-details">'+heading+'<p class="games-build"'+release+'>'+escape(e.build)+'</p><p>'+escape(e.description)+'</p>'+actions+'<p class="games-requirements">'+escape(e.requirements)+'</p>'+guide+qr+credits+'</div></article>';
}
export function renderEntry(entry) {
  if(entry.shots)return gameCard(entry);
  return `<article class="panel games-entry" id="${entry.id}" aria-labelledby="${entry.id}-title">
  <div class="games-art"><img src="${escape(entry.image)}" alt="${escape(entry.imageAlt)}" width="160" height="160" loading="lazy"><p class="games-kind">${escape(entry.type)}</p><p class="games-tagline">${escape(entry.tagline)}</p></div>
  <div class="games-details"><div class="games-entry-heading"><h2 id="${entry.id}-title">${escape(entry.title)}</h2><span class="games-status">${escape(entry.status)}</span></div>
  <p class="games-build" ${entry.releaseManifest ? `data-game-release="${escape(entry.id)}" data-release-manifest="${escape(entry.releaseManifest)}"` : ''}>${escape(entry.build)}</p><p>${escape(entry.description)}</p>
  <div class="actions">${entry.actions.map(action=>`<a class="button ${action.primary?'primary':'secondary'}" href="${escape(action.url)}"${action.url.endsWith('.apk')?' referrerpolicy="no-referrer"':''}>${escape(action.label)}</a>`).join('')}</div>
  <p class="games-requirements">${escape(entry.requirements)}</p>
  <details><summary>${escape(entry.instructionsTitle)}</summary><ol>${entry.instructions.map(step=>`<li>${escape(step)}</li>`).join('')}</ol><p>${escape(entry.notes)}</p></details>
  ${entry.sha256?`<details><summary>Download verification</summary><p>SHA-256 of the listed Android package</p><code>${entry.sha256}</code></details>`:''}</div>
  <aside class="games-qr"><img src="./games-assets/${entry.id}-qr.svg" alt="QR code for the ${escape(entry.title)} catalogue entry" width="148" height="148" loading="lazy"><strong>Open on your phone</strong><p>Scan for the current play and download links.</p><a href="https://sponsorsorter.com/games.html#${entry.id}">Open this entry</a></aside>
</article>`;
}
export function playShelf(data) {
  const tiles=data.entries.filter(e=>e.type==='Game' && !e.preview).map(e=>{
    const action=e.actions.find(a=>a.primary && a.label==='Play in browser');
    if(!action)return '';
    const url=new URL(action.url);
    if(url.origin!=='https://sponsorsorter.com'||!/^\/[a-z0-9-]+\/$/.test(url.pathname)||url.hash||url.search)throw Error('Invalid browser game path');
    return '<li><a class="launch" href="'+escape(action.url)+'" aria-label="Play '+escape(e.title)+' in browser"><img alt="" src="'+escape(e.image)+'" width="56" height="56"><span><strong>'+escape(e.shortTitle||e.title)+'</strong><small>'+escape(e.playHint||e.genre)+'</small></span><span class="play-arrow" aria-hidden="true">▶</span></a><a class="game-info" href="#'+e.id+'" aria-label="'+escape(e.title)+' instructions and downloads">Details</a></li>';
  });
  return '<nav aria-label="Play in browser"><ul class="play-shelf">'+tiles.join('')+'</ul></nav>';
}

export function buildCatalogue() {
 const data=validateCatalogue(JSON.parse(readFileSync(new URL('content/games-catalogue.json',root),'utf8')));
 const footer=readFileSync(new URL('index.html',root),'utf8').match(/<footer class="site-footer"[\s\S]*?<\/footer>/)?.[0];
 if (!footer?.includes('games.html')) throw Error('Shared footer must include Games');
 const page=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Games & apps | Sponsor Sorter</title><meta name="description" content="Explore Fairplay games. Play Armies at War, Frontlines, Orchard Twist, Drift &amp; Bloom, Meadow Markets and Littles in your browser. Explore Hollow Crown. Find current gift codes and official downloads."><link rel="icon" href="./favicon.ico"><link rel="canonical" href="https://sponsorsorter.com/games.html"><link rel="stylesheet" href="./homepage.css?v=20261010-home2"><link rel="stylesheet" href="./site-shell.css?v=20261011-shell1"><link rel="stylesheet" href="./content-pages.css?v=20261012-pages1"><link rel="stylesheet" href="./games-catalogue.css?v=20261223-play"><script type="module" src="./js/connectionHeader.js?v=20261018-calm1"></script><script type="module" src="./js/gamesCatalogue.mjs?v=20261026-refresh1"></script><script type="module" src="./js/gamePlayAvailability.mjs?v=20261223-1"></script><script type="module" src="./js/gameGallery.mjs?v=20261217-1"></script></head>
 <body id="site-top" data-page="games"><a class="page-skip-link" href="#main">Skip to content</a><header class="wrap header"><a class="brand" href="./index.html" aria-label="Sponsor Sorter home"><img src="./logos.png" width="46" height="46" alt=""><span>Sponsor Sorter</span></a><nav aria-label="Main navigation"><a href="./index.html">Home</a><a href="./finder.html">Finder</a><a href="./games.html" aria-current="page">Games</a><a href="./install.html">Install the app</a></nav></header>
 <main id="main" tabindex="-1"><section class="wrap games-intro"><p class="eyebrow">Fairplay Gaming</p><h1>Games & apps</h1><p class="lead">Pick a game to play in your browser. On iPhone and iPad, open this page in Safari.</p>${playShelf(data)}<nav class="games-jump" aria-label="More on this page"><a class="jump-gifts" href="#gift-codes">Gift codes</a><a href="#game-guides">Game guides &amp; downloads</a>${data.entries.filter(e=>e.preview||e.type==="App").map(e=>`<a href="#${e.id}">${escape(e.title)}</a>`).join("")}</nav></section>${giftStrip(data)}<dialog id="shot-viewer" aria-label="Game screenshots"><div class="view-tools"><p aria-live="polite"></p><button type="button" data-close>Close ✕</button></div><div class="shot-stage"><img alt=""></div><div class="view-tools"><button type="button" data-prev aria-label="Previous screenshot">←</button><span></span><button type="button" data-next aria-label="Next screenshot">→</button></div></dialog><section id="game-guides" class="wrap games-list" aria-label="Available games and apps">${data.entries.map(renderEntry).join('\n')}</section><section class="wrap games-help"><h2>One place for the latest links</h2><p>Tap a screenshot to enlarge it. Scan the QR code for a game to open its page on your phone. Your save may be specific to your device or browser.</p><p>Need help getting started? <a href="./contact.html">Contact us</a>.</p></section></main>${footer}</body></html>`;
 writeFileSync(new URL('games.html',root),page.replace('</head>','<script type="module" src="./js/gameReviewsCatalogue.mjs?v=20261218-2"></script></head>'),'utf8');
 return data;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) buildCatalogue();
