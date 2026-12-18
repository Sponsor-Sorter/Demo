-- Earned gold only. No farm snapshots, payment entitlements or reviews are changed.
begin;
create table meadow_private.invite_codes281(
 user_id uuid primary key references public.meadow_market_profiles(user_id) on delete cascade,
 code text not null unique check(code ~ '^MM-[0-9A-HJKMNP-TV-Z]{26}$'),
 issued_at timestamptz not null default clock_timestamp(),
 disabled boolean not null default false,later_until timestamptz
);
create table meadow_private.invites281(
 id uuid not null unique default extensions.gen_random_uuid(),
 new_user uuid primary key references public.meadow_market_profiles(user_id) on delete cascade,
 inviter uuid references public.meadow_market_profiles(user_id) on delete set null,
 accepted_at timestamptz not null default clock_timestamp(),
 bonus_paid boolean not null default false,check(new_user<>inviter)
);
create index invites281_inviter_time on meadow_private.invites281(inviter,accepted_at desc);
create table meadow_private.invite_requests281(
 user_id uuid not null references public.meadow_market_profiles(user_id) on delete cascade,
 request_id uuid not null,body_hash text not null,response jsonb not null,created_at timestamptz not null default clock_timestamp(),
 primary key(user_id,request_id)
);
alter table meadow_private.invite_codes281 enable row level security;
alter table meadow_private.invites281 enable row level security;
alter table meadow_private.invite_requests281 enable row level security;
create index invite_requests281_recent on meadow_private.invite_requests281(user_id,created_at desc);
revoke all on meadow_private.invite_codes281,meadow_private.invites281,meadow_private.invite_requests281 from public,anon,authenticated;

create function meadow_private.invite_steps281(p_user uuid,p_since timestamptz)
returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$
 select coalesce(jsonb_agg(name order by name),'[]'::jsonb) from (
  select distinct e->>'event' name from meadow_private.farm_command_receipts r
  cross join lateral jsonb_array_elements(coalesce(r.summary->'events','[]'::jsonb)) e
  where r.user_id=p_user and r.created_at>=p_since and e->>'event' in ('plant','water','harvest') and (e->>'amount')::numeric>0
   and exists(select 1 from jsonb_array_elements(coalesce(r.summary->'results','[]'::jsonb)) action where action->>'type'='plot.'||(e->>'event'))
 ) q;
$$;
revoke all on function meadow_private.invite_steps281(uuid,timestamptz) from public,anon,authenticated;

-- Same bounded backend moderation adapter as control_state, returning no identity
-- or moderation details to the caller. Only the owning RPC can execute it.
create function meadow_private.invite_allowed281(p_user uuid) returns boolean
language plpgsql security definer set search_path=pg_catalog,public as $$
declare prior text:=current_setting('request.jwt.claims',true);s jsonb;
begin
 if p_user is null or not exists(select 1 from public.meadow_market_profiles where user_id=p_user) or exists(select 1 from meadow_private.account_deletions where user_id=p_user) then return false;end if;
 perform set_config('request.jwt.claims','{"role":"service_role"}',true);
 begin s:=public.fairplay_game_moderation_status('meadow',p_user);
 exception when others then perform set_config('request.jwt.claims',coalesce(prior,''),true);raise;end;
 perform set_config('request.jwt.claims',coalesce(prior,''),true);
 return not coalesce((s->>'banned')::boolean,false) and not coalesce((s->>'restricted')::boolean,false);
end $$;
revoke all on function meadow_private.invite_allowed281(uuid) from public,anon,authenticated;

create function public.meadow_market_invites281(p_op text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,extensions as $$
declare u uuid:=auth.uid(); other uuid; old jsonb; payload text; req uuid; c meadow_private.invite_codes281;
 relation meadow_private.invites281; eligible boolean; steps jsonb:='[]'; n int; v text; bytes bytea;
 alphabet text:='0123456789ABCDEFGHJKMNPQRSTVWXYZ'; answer jsonb; mature boolean;
begin
 if u is null then raise exception 'Connect your farm account first' using errcode='28000';end if;
 perform meadow_private.control_guard('social',u);
 if not exists(select 1 from auth.users where id=u and not coalesce(is_anonymous,false) and email_confirmed_at is not null)
 or not exists(select 1 from public.meadow_market_profiles where user_id=u)
 or exists(select 1 from meadow_private.account_deletions where user_id=u)
 then raise exception 'Use your saved Meadow Markets account for invitations' using errcode='42501';end if;
 if p_op is null or p_op not in ('status','issue','accept','check','preferences') or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>1024 then raise exception 'Choose an invitation option';end if;
 if p_op in ('accept','preferences') then
  req:=(p_data->>'request_id')::uuid;if req is null then raise exception 'Request identifier required';end if;
  payload:=encode(extensions.digest(convert_to(jsonb_build_object('op',p_op,'data',p_data)::text,'UTF8'),'sha256'),'hex');
 end if;
 -- All referral operations lock users in UUID order before touching wallets.
 if p_op='accept' then
  v:=upper(trim(p_data->>'code'));
  if v is null or v!~'^MM-[0-9A-HJKMNP-TV-Z]{26}$' then raise exception 'Check the invitation code';end if;
  select user_id into other from meadow_private.invite_codes281 where code=v;
 elsif p_op='check' then select inviter into other from meadow_private.invites281 where new_user=u;
 end if;
 if other is not null and other<u then perform pg_advisory_xact_lock(hashtextextended(other::text,281));end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,281));
 if other is not null and other>u then perform pg_advisory_xact_lock(hashtextextended(other::text,281));end if;
 if req is not null then
  select response,body_hash into old,v from meadow_private.invite_requests281 where user_id=u and request_id=req;
  if found then if v<>payload then raise exception 'This request belongs to another action';end if;return old||'{"duplicate":true}'::jsonb;end if;
  if (select count(*) from meadow_private.invite_requests281 where user_id=u and created_at>=clock_timestamp()-interval '1 day')>=60 then raise exception 'Please try your invitation again tomorrow';end if;
 end if;
 select coalesce((save_data->>'level')::int,1)>=3 into mature from public.meadow_market_saves where user_id=u;
 eligible:=coalesce(mature,false);
 if p_op='issue' then
  if not eligible then raise exception 'Invitations unlock at farm level 3';end if;
  if not exists(select 1 from meadow_private.invite_codes281 where user_id=u) then
   bytes:=extensions.gen_random_bytes(26);v:='MM-';
   for n in 0..25 loop v:=v||substr(alphabet,(get_byte(bytes,n)%32)+1,1);end loop;
   insert into meadow_private.invite_codes281(user_id,code) values(u,v);
  end if;
 elsif p_op='accept' then
  select * into c from meadow_private.invite_codes281 where user_id=other;
  if other is null or other=u or not meadow_private.invite_allowed281(other)
  or exists(select 1 from meadow_private.invites281 where new_user=u)
  or not exists(select 1 from meadow_private.farm_command_accounts where user_id=u and enrolled_at>=c.issued_at and enrolled_at>=clock_timestamp()-interval '7 days')
  or exists(select 1 from public.meadow_market_saves where user_id=u and coalesce((save_data->>'level')::int,1)>=3)
  or exists(select 1 from public.meadow_market_play_runs where user_id=u and verified)
  or meadow_private.invite_steps281(u,'epoch'::timestamptz) ? 'harvest'
  then raise exception 'This invitation is for a new farmer who has not harvested yet';end if;
  if (select count(*) from meadow_private.invites281 where inviter=other and accepted_at>=date_trunc('month',clock_timestamp() at time zone 'UTC') at time zone 'UTC')>=5 then raise exception 'This farmer has reached this month’s five invitation rewards';end if;
  insert into meadow_private.invites281(new_user,inviter) values(u,other) returning * into relation;
  -- Receipt is durable; the existing protected save protocol settles its gold.
  insert into public.meadow_market_economy_receipts(user_id,request_id,kind,claim_key,delivery)
  values(other,extensions.gen_random_uuid(),'friend_accept281','friend281:'||relation.id||':accept','{"gold":50}');
 elsif p_op='check' then
  select * into relation from meadow_private.invites281 where new_user=u for update;
  if found and relation.inviter is not null and not relation.bonus_paid and meadow_private.invite_allowed281(relation.inviter) then
   steps:=meadow_private.invite_steps281(u,relation.accepted_at);
   if steps @> '["plant","water","harvest"]'::jsonb then
    insert into public.meadow_market_economy_receipts(user_id,request_id,kind,claim_key,delivery)
    values(u,extensions.gen_random_uuid(),'friend_first_harvest281','friend281:'||relation.id||':first_harvest','{"gold":100}'),
     (relation.inviter,extensions.gen_random_uuid(),'friend_first_harvest281','friend281:'||relation.id||':first_harvest','{"gold":100}');
    update meadow_private.invites281 set bonus_paid=true where new_user=u;
   end if;
  end if;
 elsif p_op='preferences' then
  if p_data->>'choice' not in ('later','never') or p_data->>'choice' is null then raise exception 'Choose a reminder option';end if;
  -- Create a private code only for eligible inviters; never expose it automatically.
  if not exists(select 1 from meadow_private.invite_codes281 where user_id=u) then raise exception 'Open your invitation first';end if;
  update meadow_private.invite_codes281 set disabled=disabled or p_data->>'choice'='never',later_until=case when p_data->>'choice'='later' then greatest(coalesce(later_until,'epoch'),clock_timestamp()+interval '30 days') else later_until end where user_id=u;
 end if;
 select * into c from meadow_private.invite_codes281 where user_id=u;
 select * into relation from meadow_private.invites281 where new_user=u;
 if found then steps:=meadow_private.invite_steps281(u,relation.accepted_at);end if;
 select count(*) into n from meadow_private.invites281 where inviter=u and accepted_at>=date_trunc('month',clock_timestamp() at time zone 'UTC') at time zone 'UTC';
 answer:=jsonb_build_object('version',1,'ok',true,'duplicate',false,'eligible',eligible,'code',c.code,'disabled',coalesce(c.disabled,false),'later_until',c.later_until,'accepted',relation.new_user is not null,'bonus_paid',coalesce(relation.bonus_paid,false),'steps',steps,'acceptances',n,'accept_gold',50,'first_harvest_gold',100,'monthly_cap',5);
 if req is not null then insert into meadow_private.invite_requests281(user_id,request_id,body_hash,response) values(u,req,payload,answer);end if;
 return answer;
end;
$$;
revoke all on function public.meadow_market_invites281(text,jsonb) from public,anon;
grant execute on function public.meadow_market_invites281(text,jsonb) to authenticated;
commit;
