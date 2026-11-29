(() => {
  'use strict';
  const key='meadow-littles-audio-v1', base='assets/audio/';
  const defaults={music:0.32,effects:0.65,ambience:0.2,voice:0.8,muted:false};
  let prefs={...defaults};
  try{prefs={...defaults,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
  for(const channel of ['music','effects','ambience','voice'])prefs[channel]=Math.max(0,Math.min(1,Number(prefs[channel])||0));
  let context,master,musicGain,effectsGain,ambientGain,voiceGain,speaker,voiceToken=0,started=false,loading;
  const buffers=new Map(),pending=new Map(),voices=new Set(),last=new Map();
  const loops=[],musicHolds=new Set();
  const musicLevel=()=>musicHolds.size?0:prefs.music*(speaker?.3:1);
  function setMusicHold(owner,hold){if(!owner)return;if(hold)musicHolds.add(owner);else musicHolds.delete(owner);if(context)musicGain.gain.setTargetAtTime(musicLevel(),context.currentTime,.08);}
  const pinnedBuffers=new Set(['farm-theme','meadow-ambience']),bufferBudget=32*1024*1024;
  function trimBuffers(){let bytes=0;for(const [id,b] of buffers)if(!pinnedBuffers.has(id))bytes+=b.length*b.numberOfChannels*4;for(const [id,b] of buffers){if(bytes<=bufferBudget)break;if(pinnedBuffers.has(id))continue;buffers.delete(id);bytes-=b.length*b.numberOfChannels*4}}
  function load(id){
    if(buffers.has(id)){const b=buffers.get(id);buffers.delete(id);buffers.set(id,b);return Promise.resolve(b)}
    if(pending.has(id))return pending.get(id);
    const task=fetch(base+id+'.mp3?v='+(id.startsWith('harvest58-')?'58':'56')).then(r=>{if(!r.ok)throw Error('Audio unavailable: '+id);return r.arrayBuffer()}).then(b=>context.decodeAudioData(b)).then(b=>{buffers.set(id,b);trimBuffers();pending.delete(id);return b}).catch(()=>{pending.delete(id);return null});
    pending.set(id,task);return task;
  }
  function volumes(){if(!context)return;const t=context.currentTime;master.gain.setTargetAtTime(prefs.muted?0:1,t,.08);musicGain.gain.setTargetAtTime(musicLevel(),t,.15);effectsGain.gain.setTargetAtTime(prefs.effects,t,.04);ambientGain.gain.setTargetAtTime(prefs.ambience,t,.15);voiceGain.gain.setTargetAtTime(prefs.voice,t,.06)}
  async function loop(id,gain){const buffer=await load(id);if(!buffer)return;const crossfade=Math.min(id==='farm-theme'?2.5:.6,buffer.duration/8);let nextAt=context.currentTime+.05;const schedule=()=>{if(document.hidden||context.state!=='running'||nextAt>context.currentTime+1)return;const at=Math.max(nextAt,context.currentTime+.02),source=context.createBufferSource(),fade=context.createGain();source.buffer=buffer;source.connect(fade);fade.connect(gain);fade.gain.setValueAtTime(0,at);fade.gain.linearRampToValueAtTime(1,at+crossfade);fade.gain.setValueAtTime(1,at+buffer.duration-crossfade);fade.gain.linearRampToValueAtTime(0,at+buffer.duration);source.start(at);nextAt=at+buffer.duration-crossfade;loops.push(source);source.onended=()=>{const i=loops.indexOf(source);if(i>=0)loops.splice(i,1);fade.disconnect()}};schedule();setInterval(schedule,300)}
  async function unlock(){
    if(!context){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;context=new Audio();master=context.createGain();master.connect(context.destination);musicGain=context.createGain();effectsGain=context.createGain();ambientGain=context.createGain();voiceGain=context.createGain();for(const g of [musicGain,effectsGain,ambientGain,voiceGain])g.connect(master);volumes()}
    if(document.hidden)return;
    try{await context.resume()}catch{return}
    document.documentElement.dataset.audioState=context.state;if(!started){started=true;loading=Promise.all([loop('farm-theme',musicGain),loop('meadow-ambience',ambientGain)])}
  }
  async function play(id){if(window.meadowApprovedVoices?.clips[id]||window.meadowApprovedVoices?.aliases[id])return speak(id);
    if(prefs.muted||!prefs.effects||document.hidden)return;
    const now=performance.now();if(now-(last.get(id)||-1000)<110)return;last.set(id,now);
    await unlock();if(!context)return;const buffer=await load(id);if(!buffer||document.hidden||prefs.muted)return;
    if(voices.size>=6){const oldest=voices.values().next().value;oldest.stop();voices.delete(oldest)}
    const source=context.createBufferSource();source.buffer=buffer;source.connect(effectsGain);voices.add(source);source.onended=()=>voices.delete(source);source.start();document.documentElement.dataset.lastSound=id;document.documentElement.dataset.lastSoundDuration=String(buffer.duration);
  }
  function stopVoice(){voiceToken++;if(speaker){try{speaker.stop()}catch{}speaker=null}if(context)musicGain.gain.setTargetAtTime(musicLevel(),context.currentTime,.2)}
  async function speak(id,options={}){const approved=window.meadowApprovedVoices;const resolve=key=>approved?.aliases[key]||key;id=Array.isArray(id)?id.map(resolve):resolve(id);if(!(Array.isArray(id)?id:[id]).every(key=>approved?.clips[key])){console.warn("Unapproved narration blocked:",id);return 0;}stopVoice();if(!id||prefs.muted||!prefs.voice||document.hidden)return 0;const token=voiceToken;await unlock();if(!context)return 0;const ids=Array.isArray(id)?id:[id],clips=await Promise.all(ids.map(load));if(clips.some(b=>!b)||token!==voiceToken||document.hidden||prefs.muted||!prefs.voice)return 0;let buffer=clips[0];if(clips.length>1){const gap=Math.round(context.sampleRate*Math.max(0,Math.min(.8,Number(options.gap??.12)))),length=clips.reduce((n,b)=>n+b.length,0)+gap*(clips.length-1);buffer=context.createBuffer(Math.max(...clips.map(b=>b.numberOfChannels)),length,context.sampleRate);let offset=0;for(const clip of clips){for(let c=0;c<buffer.numberOfChannels;c++)buffer.copyToChannel(clip.getChannelData(Math.min(c,clip.numberOfChannels-1)),c,offset);offset+=clip.length+gap}}speaker=context.createBufferSource();const source=speaker;source.buffer=buffer;source.connect(voiceGain);musicGain.gain.setTargetAtTime(musicLevel(),context.currentTime,.12);source.onended=()=>{if(speaker===source){speaker=null;musicGain.gain.setTargetAtTime(musicLevel(),context.currentTime,.3)}};source.start();document.documentElement.dataset.lastVoice=ids.join(',');document.documentElement.dataset.lastVoiceDuration=String(buffer.duration);return buffer.duration}
  function settings(){return `<section class="task-card audio-settings"><h3>Music & sound</h3><label class="audio-mute"><input id="audio-muted" type="checkbox" ${prefs.muted?'checked':''}> Mute all sound</label>${[['music','Music'],['effects','Sound effects'],['ambience','Outdoor ambience'],['voice','Character voices']].map(([id,label])=>`<label class="audio-slider" for="audio-${id}"><span>${label}</span><input id="audio-${id}" type="range" min="0" max="100" value="${Math.round(prefs[id]*100)}"><output id="audio-${id}-value">${Math.round(prefs[id]*100)}%</output></label>`).join('')}<button class="small-button" id="audio-preview">Preview sound</button><p class="sheet-copy">Sound starts after your first tap and pauses when the game is in the background.</p></section>`}
  function bind(){const persist=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}volumes()};document.querySelector('#audio-muted')?.addEventListener('change',e=>{prefs.muted=e.target.checked;if(prefs.muted)stopVoice();persist();unlock()});for(const id of ['music','effects','ambience','voice'])document.querySelector('#audio-'+id)?.addEventListener('input',e=>{prefs[id]=Number(e.target.value)/100;if(id==='voice'&&!prefs.voice)stopVoice();document.querySelector('#audio-'+id+'-value').value=e.target.value+'%';persist();unlock()});document.querySelector('#audio-preview')?.addEventListener('click',()=>play('reward'))}
  document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVoice();for(const source of voices){try{source.stop()}catch{}}voices.clear();context?.suspend()}else if(started)unlock()});
  // Bell notes share the existing effects volume, mute and background lifecycle.
  async function chime(note=0){
    if(prefs.muted||!prefs.effects||document.hidden||!Number.isFinite(note))return;
    await unlock();if(!context||prefs.muted||!prefs.effects||document.hidden)return;
    while(voices.size>3){const oldest=voices.values().next().value;try{oldest.stop()}catch{}voices.delete(oldest);}
    const t=context.currentTime,frequency=523.25*Math.pow(2,Math.max(-12,Math.min(24,note))/12);
    for(const [harmonic,volume] of [[1,.22],[2.76,.07]]){
      const source=context.createOscillator(),envelope=context.createGain();source.type='sine';source.frequency.value=frequency*harmonic;
      envelope.gain.setValueAtTime(0,t);envelope.gain.linearRampToValueAtTime(volume,t+.008);envelope.gain.exponentialRampToValueAtTime(.001,t+.8);
      source.connect(envelope);envelope.connect(effectsGain);voices.add(source);source.onended=()=>{voices.delete(source);envelope.disconnect();source.disconnect();};source.start(t);source.stop(t+.85);
    }
    document.documentElement.dataset.lastBellNote=String(note);
  }
  window.meadowAudio={play,speak,chime,stopVoice,setMusicHold,settings,bind};
})();
