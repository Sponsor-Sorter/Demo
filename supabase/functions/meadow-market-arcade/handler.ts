// @ts-nocheck
const uuid=(x)=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const allowed=new Set(['https://sponsorsorter.com','https://localhost','http://localhost:8771']);
async function read(req){const reader=req.body?.getReader();if(!reader)throw Error('Choose a game.');let length=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>1500000){await reader.cancel();throw Error('Game recording is too large.');}chunks.push(value);}}finally{reader.releaseLock();}const bytes=new Uint8Array(length);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.length;}return JSON.parse(new TextDecoder().decode(bytes));}
export function arcadeHandler(services){return async(req)=>{
 const origin=req.headers.get('origin')||'',headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Origin':allowed.has(origin)?origin:'https://sponsorsorter.com','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS'};
 const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!allowed.has(origin))return reply(403,{error:'This game origin is unavailable.',code:'42501'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return reply(405,{error:'POST required.'});
 try{
  const token=(req.headers.get('authorization')||'').match(/^Bearer (\S+)$/i)?.[1];if(!token)return reply(401,{error:'Sign in to your farm.'});
  const user=await services.identity(token);if(!uuid(user?.id)||!uuid(user?.session_id))return reply(401,{error:'Sign in again to reconnect your farm.'});
  const body=await read(req);if(!body||body.arcade!==273||!['start','finish'].includes(body.action))return reply(400,{error:'Invalid arcade request.',code:'P0001'});
  const data=body.data;if(!data||typeof data!=='object'||Array.isArray(data)||!uuid(data.id))return reply(400,{error:'Invalid round ID.',code:'P0001'});
  if(body.action==='start'){
   if(!globalThis.meadowAdultArcadeCore.kinds.includes(data.game)||!Number.isFinite(data.aspect)||data.aspect<.35||data.aspect>3.8||!Number.isSafeInteger(data.level)||data.level<1||data.level>30||!Number.isSafeInteger(data.scene)||data.scene<0||data.scene>2||typeof data.map!=='string'||data.map.length>32)return reply(400,{error:'Choose a valid game and farm.',code:'P0001'});
   return reply(200,await services.rpc('meadow_market_arcade_start273',{p_user:user.id,p_session:user.session_id,p_request:data.id,p_game:data.game,p_level:data.level,p_aspect:data.aspect,p_scene:data.scene,p_map:data.map}));
  }
  const ticket=await services.rpc('meadow_market_arcade_ticket273',{p_user:user.id,p_session:user.session_id,p_id:data.id});if(ticket.result)return reply(200,ticket.result);
  if(ticket.closed||Date.parse(ticket.expires_at)<Date.now())return reply(400,{error:'This round expired. Start another game.',code:'P0001'});
  let result;try{result=globalThis.meadowAdultArcadeCore.replay(ticket,data.actions,data.ticks);}catch{return reply(400,{error:'The actions do not match a valid round.',code:'P0001'});}
  if(!result.done||result.ticks!==data.ticks)return reply(400,{error:'Finish the game before submitting.',code:'P0001'});
  const wall=Math.max(0,(Date.now()-Date.parse(ticket.started_at))/1000);if(!Number.isFinite(wall))return reply(400,{error:'Invalid round clock.',code:'P0001'});
  const lostBonus=Math.min(result.timeBonus,Math.ceil(Math.max(0,wall-result.ticks/60)*10));result.points-=lostBonus;result.timeBonus-=lostBonus;
  // Only the server replay supplies score, completion, level and win status.
  return reply(200,await services.rpc('meadow_market_arcade_finish273',{p_user:user.id,p_session:user.session_id,p_id:data.id,p_result:result}));
 }catch(e){const code=String(e?.code||'');if(['P0001','22P02','22023','42501'].includes(code))return reply(400,{error:String(e.message).slice(0,160),code:'P0001'});return reply(503,{error:'Your round is saved. Reconnect to verify it.',code:'RETRY'});}
};}
