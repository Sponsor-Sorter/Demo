// Browser play is anonymous. Nothing is saved across page loads.
const endpoint='https://ejavqlyozqhzqogflqzr.supabase.co/functions/v1/armies-presence'
export function foreground(w=window) {
  const d=w.document
  if(w.location.origin!=='https://sponsorsorter.com'||!w.crypto?.randomUUID)return ()=>{}
  const session=w.crypto.randomUUID()
  let seq=0,ticket='',flight,timer,stopper,announced=false,disposed=false,page=true,delay=15000
  const ready=()=>!disposed&&page&&!d.hidden&&d.hasFocus()&&w.navigator.onLine!==false
  const post=async(data,signal,keepalive=false)=>{
    const r=await w.fetch(endpoint,{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
      headers:{'content-type':'text/plain'},signal,keepalive,body:JSON.stringify({game:'armies',session,...data})})
    if(r.status===401&&data.ticket===ticket)ticket=''
    if(!r.ok)throw Error()
    return r.json()
  }
  function stop(){
    w.clearTimeout(timer)
    flight?.abort()
    flight=null
    if(!announced||!ticket)return
    announced=false
    stopper?.abort()
    const c=stopper=new AbortController()
    const timeout=w.setTimeout(()=>c.abort(),5500)
    post({seq:++seq,ticket,online:false},c.signal,true).catch(()=>{}).finally(()=>{
      w.clearTimeout(timeout)
      if(stopper===c)stopper=null
    })
  }
  async function pulse(){
    if(!ready())return stop()
    if(flight)return
    w.clearTimeout(timer)
    const c=flight=new AbortController()
    const timeout=w.setTimeout(()=>c.abort(),6000)
    try{
      if(!ticket){
        const r=await post({open:true},c.signal)
        if(flight!==c||!ready())return
        if(r.ok!==true||typeof r.ticket!=='string'||!r.ticket)throw Error()
        ticket=r.ticket
      }
      announced=true
      const r=await post({seq:++seq,ticket,online:true},c.signal)
      if(flight!==c)return
      if(r.ok!==true)throw Error()
      if(typeof r.ticket==='string'&&r.ticket)ticket=r.ticket
      delay=15000
    }catch{if(flight===c)delay=Math.min(delay*2,120000)}
    finally{
      w.clearTimeout(timeout)
      if(flight===c){
        flight=null
        if(ready())timer=w.setTimeout(pulse,delay)
        else stop()
      }
    }
  }
  const hide=()=>{page=false;stop()}
  const show=()=>{page=true;pulse()}
  const hooks=[[d,'visibilitychange',pulse],[w,'blur',stop],[w,'focus',pulse],[w,'pagehide',hide],
    [w,'pageshow',show],[w,'offline',stop],[w,'online',pulse],[d,'freeze',hide],[d,'resume',show]]
  for(const [target,event,fn] of hooks)target.addEventListener(event,fn)
  pulse()
  return ()=>{disposed=true;for(const [target,event,fn] of hooks)target.removeEventListener(event,fn);stop()}
}

