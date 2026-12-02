-- Meadow Markets adult arcade. No Littles, auth, commerce or existing round tables are changed.
create table if not exists meadow_private.arcade_rounds273 (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.meadow_market_profiles(user_id) on delete cascade,
 request_id uuid not null,game text not null check(game in ('harvest_slice','ant_smash','hidden_items')),
 level integer not null check(level between 1 and 30),seed bigint not null,aspect numeric not null check(aspect between .35 and 3.8),
 scene integer not null check(scene between 0 and 2),map text not null,
 started_at timestamptz not null default clock_timestamp(),expires_at timestamptz not null default clock_timestamp()+interval '2 hours',
 closed boolean not null default false,result jsonb,unique(user_id,request_id)
);
alter table meadow_private.arcade_rounds273 enable row level security;
revoke all on meadow_private.arcade_rounds273 from public,anon,authenticated;
create index if not exists arcade_rounds273_owner_start on meadow_private.arcade_rounds273(user_id,started_at desc);

create or replace function meadow_private.arcade_start273(p_user uuid,p_request uuid,p_game text,p_level int,p_aspect numeric,p_scene int,p_map text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r meadow_private.arcade_rounds273; ceiling int;
begin
 if coalesce(current_setting('request.jwt.claims',true)::jsonb->>'role','')<>'service_role' then raise exception 'Backend only' using errcode='42501';end if;
 perform meadow_private.control_guard('ranked',p_user);
 if p_user is null or p_request is null or p_game is null or p_game not in ('harvest_slice','ant_smash','hidden_items') or p_aspect is null or p_aspect not between .35 and 3.8 or p_scene is null or p_scene not between 0 and 2 or p_level is null or p_level not between 1 and 30 then raise exception 'Invalid arcade round';end if;
 if not exists(select 1 from public.meadow_market_profiles where user_id=p_user) or exists(select 1 from meadow_private.account_deletions where user_id=p_user) then raise exception 'Connect your farm account first';end if;
 if not exists(select 1 from public.meadow_market_saves where user_id=p_user and save_data->'farms' ? p_map) then raise exception 'Farm not found';end if;
 insert into public.meadow_market_wallets(user_id) values(p_user) on conflict do nothing;
 perform 1 from public.meadow_market_wallets where user_id=p_user for update;
 select * into r from meadow_private.arcade_rounds273 where user_id=p_user and request_id=p_request;
 if found then
  if r.game<>p_game or r.closed or r.expires_at<clock_timestamp() then raise exception 'This round has ended';end if;
  return jsonb_build_object('round',to_jsonb(r)-'user_id'-'request_id'-'result');
 end if;
 if (select count(*) from meadow_private.arcade_rounds273 where user_id=p_user and started_at>clock_timestamp()-interval '1 minute')>=10 then raise exception 'Please wait before starting another round';end if;
 insert into meadow_private.round_progress(user_id,game,legacy_level) values(p_user,p_game,1) on conflict do nothing;
 select least(30,coalesce(max(level) filter(where verified and won),0)+1) into ceiling from public.meadow_market_play_runs where user_id=p_user and game=p_game;
 update meadow_private.arcade_rounds273 set closed=true where user_id=p_user and not closed;
 insert into meadow_private.arcade_rounds273(user_id,request_id,game,level,seed,aspect,scene,map)
 values(p_user,p_request,p_game,least(p_level,ceiling),floor(random()*4294967295)::bigint,p_aspect,p_scene,p_map) returning * into r;
 return jsonb_build_object('round',to_jsonb(r)-'user_id'-'request_id'-'result');
end $$;

create or replace function meadow_private.arcade_ticket273(p_user uuid,p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare r meadow_private.arcade_rounds273;
begin
 if coalesce(current_setting('request.jwt.claims',true)::jsonb->>'role','')<>'service_role' then raise exception 'Backend only' using errcode='42501';end if;
 select * into r from meadow_private.arcade_rounds273 where user_id=p_user and id=p_id;
 if not found then raise exception 'Round not found on this account';end if;
 return to_jsonb(r)-'user_id'-'request_id';
end $$;

create or replace function meadow_private.arcade_finish273(p_user uuid,p_id uuid,p_result jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare r meadow_private.arcade_rounds273;w public.meadow_market_wallets;receipt public.meadow_market_economy_receipts;delivery jsonb;output jsonb;paid int;points int;won boolean;ticks int;
begin
 if coalesce(current_setting('request.jwt.claims',true)::jsonb->>'role','')<>'service_role' then raise exception 'Backend only' using errcode='42501';end if;
 perform meadow_private.control_guard('play',p_user);
 if exists(select 1 from meadow_private.account_deletions where user_id=p_user) then raise exception 'Account unavailable';end if;
 select * into w from public.meadow_market_wallets where user_id=p_user for update;
 if not found then raise exception 'Connect your farm first';end if;
 select * into r from meadow_private.arcade_rounds273 where id=p_id and user_id=p_user for update;
 if not found then raise exception 'Round not found on this account';end if;
 if r.result is not null then return r.result||jsonb_build_object('duplicate',true,'wallet',to_jsonb(w));end if;
 if r.closed or r.expires_at<clock_timestamp() then raise exception 'Round expired or replaced';end if;
 points:=(p_result->>'points')::int;won:=(p_result->>'won')::boolean;ticks:=(p_result->>'ticks')::int;
 if p_result->>'game' is distinct from r.game or (p_result->>'level')::int is distinct from r.level or points is null or points not between 0 and 1000000 or won is null or ticks is null or ticks not between 0 and 12000 or ticks/60.0>extract(epoch from clock_timestamp()-r.started_at)+1 then raise exception 'Invalid verified round';end if;
 insert into public.meadow_market_play_runs(id,user_id,game,week,level,points,won,verified) values(r.id,p_user,r.game,date_trunc('week',now() at time zone 'UTC')::date,r.level,points,won,true);
 if won then
  select count(*) into paid from public.meadow_market_economy_receipts e where e.user_id=p_user and e.kind='game_reward' and e.delivery->>'game'=r.game and e.created_at>=(date_trunc('day',now() at time zone 'UTC') at time zone 'UTC');
  if paid<3 then
   delivery:=jsonb_build_object('gold',30,'xp',8,'items','{"apple":2}'::jsonb,'game',r.game,'map',r.map);
   insert into public.meadow_market_economy_receipts(user_id,request_id,kind,claim_key,delivery) values(p_user,r.id,'game_reward','round:'||r.id,delivery) returning * into receipt;
  end if;
 end if;
 output:=jsonb_build_object('wallet',to_jsonb(w),'points',points,'verified',true,'rewarded',receipt.id is not null,'receipt',case when receipt.id is not null then to_jsonb(receipt) else null end,'level',r.level,'won',won);
 update meadow_private.arcade_rounds273 set closed=true,result=output where id=r.id;
 return output;
end $$;

revoke all on function meadow_private.arcade_start273(uuid,uuid,text,int,numeric,int,text),meadow_private.arcade_ticket273(uuid,uuid),meadow_private.arcade_finish273(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function meadow_private.arcade_start273(uuid,uuid,text,int,numeric,int,text),meadow_private.arcade_ticket273(uuid,uuid),meadow_private.arcade_finish273(uuid,uuid,jsonb) to service_role;
create or replace function public.meadow_market_arcade_start273(p_user uuid,p_request uuid,p_game text,p_level int,p_aspect numeric,p_scene int,p_map text) returns jsonb language sql security invoker set search_path='' as $$select meadow_private.arcade_start273(p_user,p_request,p_game,p_level,p_aspect,p_scene,p_map)$$;
create or replace function public.meadow_market_arcade_ticket273(p_user uuid,p_id uuid) returns jsonb language sql security invoker set search_path='' as $$select meadow_private.arcade_ticket273(p_user,p_id)$$;
create or replace function public.meadow_market_arcade_finish273(p_user uuid,p_id uuid,p_result jsonb) returns jsonb language sql security invoker set search_path='' as $$select meadow_private.arcade_finish273(p_user,p_id,p_result)$$;
revoke all on function public.meadow_market_arcade_start273(uuid,uuid,text,int,numeric,int,text),public.meadow_market_arcade_ticket273(uuid,uuid),public.meadow_market_arcade_finish273(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.meadow_market_arcade_start273(uuid,uuid,text,int,numeric,int,text),public.meadow_market_arcade_ticket273(uuid,uuid),public.meadow_market_arcade_finish273(uuid,uuid,jsonb) to service_role;

-- Extend only the canonical verified-record filter; all control/session/receipt logic stays intact.
do $$
declare definition text;old_filter text:=$needle$p.game in ('eggs','milk','word_search','market_pack','market_weigh')$needle$;new_filter text:=$needle$p.game in ('eggs','milk','word_search','market_pack','market_weigh','harvest_slice','ant_smash','hidden_items')$needle$;
begin
 select pg_get_functiondef('meadow_private.read_farm_command(uuid,uuid,jsonb)'::regprocedure) into definition;
 if strpos(definition,new_filter)=0 then
  if strpos(definition,old_filter)=0 or length(definition)-length(replace(definition,old_filter,''))<>length(old_filter) then raise exception 'Review the canonical game-record filter before applying arcade273';end if;
  execute replace(definition,old_filter,new_filter);
 end if;
end $$;
