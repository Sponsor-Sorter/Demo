'use strict';
// Local PostgreSQL, real migration, no network or real Auth fixtures.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const runtime=process.env.PGLITE_MODULE_ROOT||root+'/tools/littles-rewarded-tests/node_modules/@electric-sql/pglite';
const ids=Array.from({length:16},()=>crypto.randomUUID());
const [sender,friend,returning,second,other]=ids;
async function test(){
 const {PGlite}=await import(pathToFileURL(runtime+'/dist/index.js').href);
 const db=new PGlite();
 const one=async(sql,args=[])=>(await db.query(sql,args)).rows[0];
 const role=async(name,fn)=>{await db.exec('set role '+name);try{return await fn();}finally{await db.exec('reset role');}};
 async function call(actor,op,code=null){
  await db.query('update fixture.actor set id=$1',[actor]);
  return role('authenticated',async()=>(await one('select public.littles_family_invite($1,$2) v',[op,code])).v);
 }
 const score=u=>db.query("insert into meadow_littles_private.weekly_rounds values($1,now()-interval '10s',now(),true)",[u]);
 const award=(challenge,install,when)=>role('service_role',async()=>(await one('select public.littles_verified_first_play($1,$2,$3) v',[challenge,install,when])).v);
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
   create schema auth;create schema fixture;create schema meadow_littles_private;
   grant usage on schema meadow_littles_private to authenticated;
   create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean,banned_until timestamptz);
   create table fixture.actor(id uuid,active boolean default true,blocked uuid);insert into fixture.actor(id) values(null);
   create table public.meadow_littles_profiles(user_id uuid primary key,created_at timestamptz);
   create table meadow_littles_private.weekly_config(singleton boolean,quality_build int,quality_preview_build int,quality_preview_users uuid[]);
   insert into meadow_littles_private.weekly_config values(true,136,138,'{}');
   create table meadow_littles_private.weekly_rounds(user_id uuid,started_at timestamptz,finished_at timestamptz,scored boolean);
   create function meadow_littles_private.require_actor() returns uuid language plpgsql as $$begin
    if not (select active from fixture.actor) then raise exception 'inactive';end if;return (select id from fixture.actor);end$$;
   create function meadow_littles_private.guard_read(uuid) returns void language plpgsql as $$begin
   if $1=(select blocked from fixture.actor) then raise insufficient_privilege;end if;end$$;`);
  await db.exec(fs.readFileSync(root+'/supabase/migrations/20261218023500_littles_family_invites149.sql','utf8'));
  for(const id of ids){
   await db.query('insert into auth.users values($1,now(),false,null)',[id]);
   await db.query("insert into public.meadow_littles_profiles values($1,now()-interval '1 day')",[id]);
  }
  await assert.rejects(role('anon',()=>db.query("select public.littles_family_invite('status')")),/permission denied/);
  await assert.rejects(role('authenticated',()=>db.query('select * from meadow_littles_private.invite_cards')),/permission denied/);
  await assert.rejects(role('authenticated',()=>db.query("select public.littles_verified_first_play(null,null,now())")),/permission denied/);
  assert.equal((await call(sender,'create')).enabled,false);
  await db.exec('update meadow_littles_private.invite_policy set enabled=true');
  assert.equal((await call(sender,'create')).enabled,false);
  await db.query('update meadow_littles_private.weekly_config set quality_preview_users=array[$1::uuid]',[sender]);
  assert.equal((await call(sender,'create')).result,'play_first');
  assert.equal((await call(friend,'status')).enabled,false);
  await db.exec("update meadow_littles_private.weekly_config set quality_build=138;update fixture.actor set active=false");
  await assert.rejects(call(sender,'status'),/inactive/);
  await db.exec("update fixture.actor set active=true;update auth.users set is_anonymous=true");
  await assert.rejects(call(sender,'create'),/PARENT_REQUIRED/);
  await db.exec("update auth.users set is_anonymous=false");
  await score(sender);
  const {code}=await call(sender,'create');
  assert.match(code,/^LIT-([A-HJ-NP-Z2-9]{4}-){2}[A-HJ-NP-Z2-9]{4}$/);
  assert.equal((await call(sender,'create')).code,code);
  await assert.rejects(call(sender,'award'),/INVALID_INVITE_ACTION/);
  await assert.rejects(call(sender,'accept',null),/INVALID_INVITE_ACTION/);
  await assert.rejects(call(sender,'create',code),/INVALID_INVITE_ACTION/);
  assert.equal((await call(sender,'accept',code)).result,'unavailable');
  assert.equal((await call(returning,'accept',code)).result,'unavailable');
  assert.equal((await call(sender,'status')).stars,0);
  await db.exec("update meadow_littles_private.invite_cards set issued_at=now()-interval '60 minutes' where code is not null");
  const installed=new Date(Date.now()-1800000).toISOString(),install='a'.repeat(64);
  for(const id of ids.filter(x=>x!==sender&&x!==returning)){
   await db.query("update public.meadow_littles_profiles set created_at=now()-interval '20 minutes' where user_id=$1",[id]);
  }
  await db.query('update fixture.actor set blocked=$1',[sender]);
  assert.equal((await call(friend,'accept',code)).result,'unavailable');
  await db.exec('update fixture.actor set blocked=null');
  assert.equal((await call(friend,'accept',code)).result,'accepted');
  assert.equal((await call(friend,'accept',code)).result,'already');
  assert.equal((await call(sender,'status')).stars,3);
  assert.equal((await call(friend,'status')).stars,0);
  assert.equal((await call(friend,'challenge')).result,'unavailable');
  await db.exec('update meadow_littles_private.invite_policy set install_bonus=true');
  assert.equal((await call(friend,'challenge')).result,'play_first');
  await score(friend);
  const {challenge}=await call(friend,'challenge');
  assert.ok(challenge);
  assert.equal((await call(friend,'bound')).challenge,challenge);
  assert.equal((await call(other,'bound')).challenge,undefined);
  assert.equal((await call(friend,'challenge')).result,'slow_down');
  assert.equal(await award(challenge,install,installed),false);
  assert.equal((await call(other,'reserve',challenge)).result,'unavailable');
  assert.equal((await call(friend,'reserve',crypto.randomUUID())).result,'unavailable');
  assert.equal((await call(friend,'reserve',challenge)).challenge,challenge);
  assert.equal((await call(friend,'reserve',challenge)).result,'unavailable');
  assert.equal(await award(challenge,install,'2020-01-01'),false);
  assert.equal(await award(challenge,install,new Date().toISOString()),false);
  await db.query('update fixture.actor set blocked=$1',[sender]);
  assert.equal(await award(challenge,install,installed),false);
  await db.exec('update fixture.actor set blocked=null');
  assert.equal(await award(challenge,install,installed),true);
  assert.equal(await award(challenge,install,installed),true);
  assert.equal((await call(sender,'status')).stars,8);
  assert.equal((await call(friend,'status')).stars,5);
  assert.equal((await call(second,'accept',code)).result,'accepted');
  await score(second);
  const repeat=(await call(second,'challenge')).challenge;
  assert.equal((await call(second,'reserve',repeat)).challenge,repeat);
  assert.equal(await award(repeat,install,installed),false);
  assert.equal((await call(second,'status')).stars,0);
  assert.equal((await call(sender,'status')).stars,11);
  for(let i=0;i<8;i++)assert.equal((await call(other,'accept','no')).result,'unavailable');
  assert.equal((await call(other,'accept',code)).result,'slow_down');
  for(const id of ids.slice(5,8))assert.equal((await call(id,'accept',code)).result,'accepted');
  assert.equal((await call(ids[8],'accept',code)).result,'unavailable');
  assert.equal((await call(sender,'create')).result,'limit');
  assert.equal((await call(sender,'status')).stars,20);
  await score(other);
  const old=(await call(other,'create')).code;
  await db.query("update meadow_littles_private.invite_cards set issued_at=now()-interval '15 days' where owner_id=$1",[other]);
  assert.equal((await call(ids[12],'accept',old)).result,'unavailable');
  assert.notEqual((await call(other,'create')).code,old);
  assert.equal((await call(other,'status')).stars,0);
  assert.equal((await one('select count(*)::int as n from meadow_littles_private.invite_stars')).n,7);
  await db.exec('update meadow_littles_private.invite_policy set enabled=false');
  assert.equal((await call(sender,'status')).stars,20);
  console.log('PASS PostgreSQL roles, gate, invitation, limit, replay, first play, duplicate install and persistent star totals');
 }finally{await db.close();}
}
test().catch(error=>{console.error(error.message,error.stack?.split('\n').slice(1,4));process.exitCode=1;});
