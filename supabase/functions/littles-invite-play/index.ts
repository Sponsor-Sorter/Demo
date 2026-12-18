// Deploy with platform JWT checks enabled. No token, install hash or account in logs.
import { base64url, PACKAGE, validInput, verified } from './verify.ts';
import { rpc } from '../littles-ad-rounds/backend.ts';

const encode = (s: string) => new TextEncoder().encode(s);
const origin = 'https://sponsorsorter.com';
const headers = { 'access-control-allow-origin':origin, 'access-control-allow-methods':'POST, OPTIONS',
  'access-control-allow-headers':'authorization, apikey, content-type', 'cache-control':'no-store' };
const reply = (ok: boolean, status = 200) => Response.json({verified:ok},{headers,status});
async function google(url: string, init: RequestInit) {
  const response = await fetch(url,{...init,method:'POST',redirect:'error',signal:AbortSignal.timeout(7500)});
  if (!response.ok) throw Error('Verification unavailable');
  return response.json();
}
async function decode(token: string) {
  // Dedicated verifier in the Play-linked project, never an Admin or billing login.
  const account = JSON.parse(Deno.env.get('LITTLES_INTEGRITY_SERVICE_ACCOUNT') || '{}');
  const now = Math.floor(Date.now()/1000), aud = 'https://oauth2.googleapis.com/token';
  const claim = {iss:account.client_email,scope:'https://www.googleapis.com/auth/playintegrity',aud,iat:now,exp:now+600};
  const body = base64url(encode('{"alg":"RS256","typ":"JWT"}'))+'.'+base64url(encode(JSON.stringify(claim)));
  const der = Uint8Array.from(atob(account.private_key.replace(/-----[^-]+-----/g,'').replace(/\s/g,'')),c=>c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const assertion = body+'.'+base64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,encode(body))));
  const auth = await google(aud,{body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
  if (!auth.access_token) throw Error('Verification unavailable');
  const result = await google('https://playintegrity.googleapis.com/v1/'+PACKAGE+':decodeIntegrityToken',{
    headers:{Authorization:'Bearer '+auth.access_token,'Content-Type':'application/json'},
    body:JSON.stringify({integrity_token:token})});
  return result.tokenPayloadExternal;
}
Deno.serve(async request=>{
  if (request.headers.get('origin')!==origin) return reply(false,403);
  if (request.method==='OPTIONS') return new Response(null,{headers,status:204});
  const bearer=request.headers.get('authorization')||'';
  if (request.method!=='POST'||!/^Bearer [^\s]+$/.test(bearer)) return reply(false,401);
  try {
    const raw=await request.text();
    if (raw.length>18000) return reply(false,400);
    const data=JSON.parse(raw), cert=Deno.env.get('LITTLES_PLAY_CERTIFICATE_SHA256_B64URL')||'';
    if (!validInput(data,Date.now())) return reply(false,400);
    if (!cert) return reply(false,503);
    const bound=await rpc('littles_family_invite',{p_action:'reserve',p_code:data.challenge},bearer);
    if (!bound?.enabled || bound.challenge!==data.challenge) return reply(false,403);
    if (!await verified(data,await decode(data.integrityToken),cert,Date.now())) return reply(false);
    const confirmed=await rpc('littles_family_invite',{p_action:'bound'},bearer);
    if (confirmed.challenge!==data.challenge) return reply(false,403);
    return reply(await rpc('littles_verified_first_play',{p_challenge:data.challenge,
      p_install_hash:data.installHash,p_installed_at:new Date(data.installedAt).toISOString()})===true);
  } catch { return reply(false,503); }
});
