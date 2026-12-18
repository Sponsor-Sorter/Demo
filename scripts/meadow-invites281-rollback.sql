-- Append after the candidate migration inside ONE transaction; always ROLLBACK.
create temp table qa281_ids(n int primary key,u uuid,s uuid) on commit drop;
create function pg_temp.qa281_user(i int,lv int default 1,anonymous boolean default false) returns uuid language plpgsql as $$
declare u uuid:=extensions.gen_random_uuid();s uuid:=extensions.gen_random_uuid();prior text:=current_setting('request.jwt.claims',true);begin
 -- Fixture creation uses the same backend-only role required by farm startup.
 perform set_config('request.jwt.claims','{"role":"service_role"}',true);
 insert into auth.users(id,email,email_confirmed_at,created_at,updated_at,is_anonymous,raw_app_meta_data,raw_user_meta_data)
 values(u,u||'@meadow-invites281.invalid',now(),clock_timestamp(),now(),anonymous,'{"provider":"email","providers":["email"]}','{}');
 insert into auth.sessions(id,user_id,created_at,updated_at) values(s,u,now(),now());
 insert into public.meadow_market_profiles(user_id,friend_code) values(u,'MEADOW-QA281-'||i||'-'||substr(u::text,1,6));
 insert into public.meadow_market_saves(user_id,save_data,save_protocol) values(u,jsonb_build_object('version',1,'level',lv,'coins',250,'xp',0,'active','willow','farms','{"willow":{"objects":[],"inventory":{}}}'::jsonb),4);
 insert into meadow_private.farm_command_accounts(user_id) values(u);
 insert into qa281_ids values(i,u,s);perform set_config('request.jwt.claims',coalesce(prior,'{}'),true);return u;
end $$;
create function pg_temp.qa281_login(i int) returns void language plpgsql as $$
declare r record;begin select * into r from qa281_ids where n=i;perform set_config('request.jwt.claims',jsonb_build_object('sub',r.u,'role','authenticated','session_id',r.s)::text,true);end $$;
create function pg_temp.qa281_assert(ok boolean,message text) returns void language plpgsql as $$begin if ok is distinct from true then raise exception 'QA281: %',message;end if;end $$;
create function pg_temp.qa281_reject(op text,data jsonb) returns void language plpgsql as $$begin
 begin perform public.meadow_market_invites281(op,data);exception when others then return;end;
 raise exception 'QA281: expected rejection for %',op;
end $$;
do $$
declare inviter uuid;newbie uuid;code text;r jsonb;req uuid:=extensions.gen_random_uuid();i int;n int;projected jsonb;receipt public.meadow_market_economy_receipts;
begin
 perform pg_temp.qa281_assert(not has_function_privilege('anon','public.meadow_market_invites281(text,jsonb)','EXECUTE'),'anonymous RPC denied');
 perform pg_temp.qa281_assert(has_function_privilege('authenticated','public.meadow_market_invites281(text,jsonb)','EXECUTE'),'authenticated RPC available');
 perform pg_temp.qa281_assert(not has_table_privilege('authenticated','meadow_private.invites281','SELECT,INSERT,UPDATE,DELETE'),'private rows denied');
 inviter:=pg_temp.qa281_user(1,3);perform pg_temp.qa281_login(1);r:=public.meadow_market_invites281('issue');code:=r->>'code';
 perform pg_temp.qa281_assert(code ~ '^MM-[0-9A-HJKMNP-TV-Z]{26}$','random private format');
 perform pg_temp.qa281_assert(public.meadow_market_invites281('issue')->>'code'=code,'stable code replay');
 perform pg_temp.qa281_reject('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));
 perform public.meadow_market_invites281('preferences',jsonb_build_object('request_id',req,'choice','never'));
 perform pg_temp.qa281_assert((public.meadow_market_invites281('status')->>'disabled')::boolean,'never persisted');
 perform pg_temp.qa281_reject('preferences',jsonb_build_object('request_id',req,'choice','later'));
 r:=public.meadow_market_invites281('preferences',jsonb_build_object('request_id',req,'choice','never'));
 perform pg_temp.qa281_assert((r->>'duplicate')::boolean,'exact retry idempotent');
 newbie:=pg_temp.qa281_user(2);perform pg_temp.qa281_login(2);
 perform pg_temp.qa281_reject('issue','{}');
 req:=extensions.gen_random_uuid();r:=public.meadow_market_invites281('accept',jsonb_build_object('request_id',req,'code',code));
 perform pg_temp.qa281_assert((r->>'accepted')::boolean,'new farmer acceptance');
 perform pg_temp.qa281_assert(auth.uid()=newbie and auth.jwt()->>'role'='authenticated','moderation adapter restores initiating identity');
 r:=public.meadow_market_invites281('accept',jsonb_build_object('request_id',req,'code',code));
 perform pg_temp.qa281_assert((r->>'duplicate')::boolean,'accept retry no repeat gold');
 select count(*) into n from public.meadow_market_economy_receipts where user_id=inviter and kind='friend_accept281';
 perform pg_temp.qa281_assert(n=1,'one acceptance receipt');
 perform pg_temp.qa281_assert(not exists(select 1 from public.meadow_market_economy_receipts where user_id=inviter and claim_key like '%'||newbie::text||'%'),'receipt key never reveals friend identity');
 perform pg_temp.qa281_assert(not (public.meadow_market_invites281('check','{"installed":true,"onboarded":true}')->>'bonus_paid')::boolean,'forged flags do not grant');
 perform pg_temp.qa281_reject('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));
 insert into meadow_private.farm_command_receipts(user_id,request_id,body_hash,revision,summary,created_at)
 values(newbie,extensions.gen_random_uuid(),repeat('0',64),1,'{"events":[{"event":"plant","amount":1},{"event":"water","amount":1}],"results":[{"type":"plot.plant"},{"type":"plot.water"}]}',clock_timestamp());
 perform pg_temp.qa281_assert(not(public.meadow_market_invites281('check')->>'bonus_paid')::boolean,'partial onboarding held');
 insert into meadow_private.farm_command_receipts(user_id,request_id,body_hash,revision,summary,created_at)
 values(newbie,extensions.gen_random_uuid(),repeat('0',64),2,'{"events":[{"event":"harvest","amount":1}],"results":[{"type":"workers.step"}]}',clock_timestamp());
 perform pg_temp.qa281_assert(not(public.meadow_market_invites281('check')->>'bonus_paid')::boolean,'background workers do not complete player onboarding');
 insert into meadow_private.farm_command_receipts(user_id,request_id,body_hash,revision,summary,created_at)
 values(newbie,extensions.gen_random_uuid(),repeat('0',64),3,'{"events":[{"event":"harvest","amount":1}],"results":[{"type":"plot.harvest"}]}',clock_timestamp());
 r:=public.meadow_market_invites281('check');perform pg_temp.qa281_assert((r->>'bonus_paid')::boolean,'authoritative first harvest');
 perform public.meadow_market_invites281('check');
 select count(*) into n from public.meadow_market_economy_receipts where user_id in(inviter,newbie) and kind='friend_first_harvest281';
 perform pg_temp.qa281_assert(n=2,'one first harvest receipt each');
 perform pg_temp.qa281_user(3,3);perform pg_temp.qa281_login(3);perform pg_temp.qa281_reject('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));
 perform pg_temp.qa281_user(4,1,true);perform pg_temp.qa281_login(4);perform pg_temp.qa281_reject('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));
 perform pg_temp.qa281_user(10);update meadow_private.farm_command_accounts set enrolled_at=clock_timestamp()-interval '1 year' where user_id=(select qa.u from qa281_ids qa where qa.n=10);perform pg_temp.qa281_login(10);perform pg_temp.qa281_reject('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));
 perform pg_temp.qa281_user(11);update auth.users set created_at=clock_timestamp()-interval '1 year' where id=(select qa.u from qa281_ids qa where qa.n=11);perform pg_temp.qa281_login(11);perform public.meadow_market_invites281('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));
 for i in 5..7 loop perform pg_temp.qa281_user(i);perform pg_temp.qa281_login(i);perform public.meadow_market_invites281('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));end loop;
 perform pg_temp.qa281_user(9);perform pg_temp.qa281_login(9);perform pg_temp.qa281_reject('accept',jsonb_build_object('request_id',extensions.gen_random_uuid(),'code',code));
 perform pg_temp.qa281_login(1);perform pg_temp.qa281_assert((public.meadow_market_invites281('status')->>'acceptances')::int=5,'monthly cap');
 select count(*) into n from public.meadow_market_economy_receipts where user_id=inviter and kind='friend_accept281';perform pg_temp.qa281_assert(n=5,'cap limits actual grants');
 perform pg_temp.qa281_assert(not exists(select 1 from public.meadow_market_wallets where user_id in(select u from qa281_ids) and (gems>0 or vip_xp>0)),'no premium wallet grants');
 perform pg_temp.qa281_assert(not exists(select 1 from public.meadow_market_saves where user_id in(select u from qa281_ids) and save_data->>'coins'<>'250'),'no direct farm overwrite');
 select save_data into projected from public.meadow_market_saves where user_id=inviter;
 for receipt in select * from public.meadow_market_economy_receipts where user_id=inviter order by created_at,id loop projected:=meadow_private.apply_farm_receipt(projected,receipt);end loop;
 perform pg_temp.qa281_assert((projected->>'coins')::int=600,'existing protected receipt projection delivers inviter gold');
 select save_data into projected from public.meadow_market_saves where user_id=newbie;
 for receipt in select * from public.meadow_market_economy_receipts where user_id=newbie order by created_at,id loop projected:=meadow_private.apply_farm_receipt(projected,receipt);end loop;
 perform pg_temp.qa281_assert((projected->>'coins')::int=350,'existing protected receipt projection delivers new farmer gold');
 perform set_config('request.jwt.claims','{"role":"anon"}',true);perform pg_temp.qa281_reject('status','{}');
end $$;
