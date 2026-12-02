const {PGlite}=require('@electric-sql/pglite'),fs=require('fs'),assert=require('assert/strict');
(async()=>{const db=new PGlite();try{
await db.exec(`create role anon;create role authenticated;create role service_role;create schema meadow_private;
create function meadow_private.control_guard(mode text,u uuid,s uuid default null) returns void language plpgsql as $$begin if u is null then raise exception 'No actor';end if;if coalesce(s,nullif(current_setting('meadow.control_session',true),'' )::uuid) is distinct from '00000000-0000-4000-8000-000000000099'::uuid then raise exception 'MEADOW_SESSION_EXPIRED';end if;end$$;
create table public.meadow_market_profiles(user_id uuid primary key);create table meadow_private.account_deletions(user_id uuid);create table public.meadow_market_saves(user_id uuid,save_data jsonb);
create table public.meadow_market_wallets(user_id uuid primary key,gems int default 0,premium boolean default false,reward_turns int default 0);
create table meadow_private.round_progress(user_id uuid,game text,legacy_level int,primary key(user_id,game));create function meadow_private.read_farm_command(p_user uuid,p_request_id uuid,p_body jsonb) returns jsonb language sql as $$ select coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) from meadow_private.round_progress p where p.user_id=p_user and p.game in ('eggs','milk','word_search','market_pack','market_weigh') $$;create table public.meadow_market_play_runs(id uuid primary key,user_id uuid,game text,week date,level int,points int,won boolean,verified boolean);
create table public.meadow_market_economy_receipts(id uuid default gen_random_uuid(),user_id uuid,request_id uuid,kind text,claim_key text,delivery jsonb,created_at timestamptz default clock_timestamp(),unique(user_id,request_id),unique(user_id,claim_key));
insert into public.meadow_market_profiles values('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');insert into public.meadow_market_saves select user_id,'{"farms":{"willow":{}}}'::jsonb from public.meadow_market_profiles;set request.jwt.claims='{"role":"service_role"}';`);
await db.exec(fs.readFileSync(require('path').resolve(__dirname,'../../supabase/migrations/20261202013827_meadow_adult_arcade273.sql'),'utf8'));
await db.exec(fs.readFileSync(require('path').resolve(__dirname,'../../supabase/migrations/20261202024800_meadow_arcade273_sessions.sql'),'utf8'));
const session='00000000-0000-4000-8000-000000000099';
const u='00000000-0000-4000-8000-000000000001',v='00000000-0000-4000-8000-000000000002';let cases=0;
async function start(n,game='harvest_slice'){const request='00000000-0000-4000-8000-'+String(100+n).padStart(12,'0');const rows=await db.query('select public.meadow_market_arcade_start273($1,$2,$3,30,1.2,0,\'willow\',$4) as value',[u,request,game,session]);return rows.rows[0].value.round;}
async function finish(r,extra={}){const result={game:r.game,level:r.level,won:true,done:true,points:1000,ticks:0,...extra};return(await db.query('select public.meadow_market_arcade_finish273($1,$2,$3,$4) as value',[u,r.id,result,session])).rows[0].value;}
await assert.rejects(db.query('select public.meadow_market_arcade_start273($1,gen_random_uuid(),\'harvest_slice\',1,1,0,\'willow\',null)',[u]),/SESSION_EXPIRED/);cases++;
await assert.rejects(db.query('select public.meadow_market_arcade_start273($1,gen_random_uuid(),\'harvest_slice\',1,1,0,\'willow\',$2)',[u,v]),/SESSION_EXPIRED/);cases++;
let r=await start(1);assert.equal(r.level,1);assert(r.seed>=0&&r.seed<4294967296);cases++;
await assert.rejects(db.query('select public.meadow_market_arcade_ticket273($1,$2,$3)',[v,r.id,session]),/not found/);cases++;
await assert.rejects(finish(r,{ticks:6000}),/Invalid verified/);cases++;
const first=await finish(r);assert(first.verified&&first.rewarded);const duplicate=await finish(r);assert(duplicate.duplicate);assert.equal((await db.query('select count(*)::int n from public.meadow_market_economy_receipts')).rows[0].n,1);cases++;
for(let n=2;n<=4;n++){r=await start(n);const f=await finish(r);assert.equal(f.rewarded,n<4);assert.equal(r.level,n);cases++;}
r=await start(5);const newer=await start(6);await assert.rejects(finish(r),/expired or replaced/);cases++;
await db.query('update meadow_private.arcade_rounds273 set expires_at=clock_timestamp()-interval \'1 second\' where id=$1',[newer.id]);await assert.rejects(finish(newer),/expired or replaced/);cases++;
await assert.rejects(db.query('select public.meadow_market_arcade_start273($1,gen_random_uuid(),\'harvest_slice\',1,1,0,\'foreign\',$2)',[u,session]),/Farm not found/);cases++;
const acl=await db.query("select has_function_privilege('authenticated','public.meadow_market_arcade_finish273(uuid,uuid,jsonb,uuid)','execute') auth,has_function_privilege('anon','public.meadow_market_arcade_start273(uuid,uuid,text,integer,numeric,integer,text,uuid)','execute') anon");assert(!acl.rows[0].auth&&!acl.rows[0].anon);cases++;
await db.exec("set request.jwt.claims='{\"role\":\"authenticated\"}'");await assert.rejects(finish(newer),/Backend only/);cases++;
console.log('Arcade273 SQL:',cases,'owner, replay/expiry, idempotency, progression, reward-cap and ACL cases passed.');
}finally{await db.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
