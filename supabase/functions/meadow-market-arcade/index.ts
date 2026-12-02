import './slice-core.js';
import './journey-core.js';
import './ant-core.js';
import './hidden-scenes.js';
import './arcade-core.js';
import {arcadeHandler} from './handler.ts';
const base=Deno.env.get('SUPABASE_URL')!,secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function call(name:string,body:unknown,bearer=secret){const response=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',signal:AbortSignal.timeout(12000),headers:{apikey:secret,Authorization:'Bearer '+bearer,'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await response.json();if(!response.ok)throw Object.assign(Error(data?.message||'Game unavailable'),{code:data?.code});return data;}
Deno.serve(arcadeHandler({identity:token=>call('meadow_market_control_session',{},token),rpc:call}));
