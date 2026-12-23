import {valid,unpack} from './unpack.mjs'
const status = document.getElementById('message')
const button = document.getElementById('start')
const progress = document.querySelector('progress')
const cover = document.getElementById('cover')
const canvas = document.querySelector('canvas')
const size = bytes => Math.ceil(bytes / 1000000) + ' MB'
const localPreview=['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const packName='armies-at-war-packs-v43'
const releaseButton=document.getElementById('free-space')
let cache
let running=false,stopPresence
async function offerCleanup() {
  if (!globalThis.caches || !await caches.has(packName)) return
  releaseButton.hidden=false
  releaseButton.onclick=async()=>{
    if(button.disabled)return
    button.disabled=releaseButton.disabled=true
    try {
      // Only release this edition's re-downloadable art. Never touch the
      // Godot save filesystem or any of the other games on this origin.
      await caches.delete(packName)
      releaseButton.hidden=true
      status.textContent='Battlefield download cleared. Your saved game is unchanged.'
    } catch { status.textContent='Could not clear the battlefield download.' }
    finally { button.disabled=releaseButton.disabled=false }
  }
}
function retry() {
  running=false
  stopPresence?.()
  status.textContent='The game could not start. Check your connection and available memory, then retry.'
  button.textContent='RETRY'
  button.disabled=false
  button.onclick=()=>location.reload()
  cover.hidden=false
}
async function read(part) {
  const url='./packs/'+part.hash+'.bin'
  let cached
  try { cached=await cache?.match(url) } catch {}
  if (cached) {
    const value=await cached.arrayBuffer()
    if (await valid(value,part)) return value
  }
  const response=await fetch(url,{credentials:'omit',redirect:'error'})
  if (!response.ok) throw Error('Download paused')
  const value=await response.arrayBuffer()
  if (cache && await valid(value,part)) {
    try { await cache.put(url,new Response(value)) } catch { cache=null }
  }
  return value
}
async function launch(meta) {
  button.disabled=true
  releaseButton.hidden=true
  button.textContent='ASSEMBLING THE ARMY'
  progress.hidden=false
  status.textContent='Preparing the battlefield…'
  if (!localPreview) {
    try { cache=await caches.open(packName) } catch {}
  }
  const engine=new Engine({...meta.engine,canvas,onExit:retry})
  await engine.init('index')
  let data=await unpack(meta,read,(done,total)=>{
    progress.value=done/total
    status.textContent=size(done)+' of '+size(total)+' ready'
  })
  status.textContent='Forming ranks…'
  // Transfer a dedicated backing buffer. Passing the typed view to the
  // template would duplicate the entire game before MEMFS opens the file.
  engine.copyToFS('index.pck',data.buffer)
  data=null
  await engine.start({args:['--main-pack','index.pck']})
  cover.hidden=true
  canvas.focus()
  running=true
  import('./presence.mjs').then(({foreground})=>{
    if(running)stopPresence=foreground()
  }).catch(()=>{})
}
async function setup() {
  if (!globalThis.Engine || !crypto.subtle || !globalThis.DecompressionStream || Engine.getMissingFeatures({threads:false}).length) {
    status.textContent='Use a current WebGL 2 browser with WebAssembly, or play on Android.'
    return
  }
  const request=await fetch('./army.json',{cache:'no-store',credentials:'omit'})
  if (!request.ok) throw Error('Unavailable')
  const meta=await request.json()
  status.textContent='First download up to '+size(meta.download+meta.engine.fileSizes['index.wasm'])+'. Wi-Fi recommended.'
  button.disabled=false
  button.onclick=()=>launch(meta).catch(retry)
  await offerCleanup().catch(()=>{})
}
setup().catch(retry)
