-- Family invitations have their own capped star balance. No purchase or save writes.
-- Default-off. Only an authenticated verified parent in the quality cohort may use it.
create table meadow_littles_private.invite_policy (
 singleton boolean primary key default true check (singleton),
 enabled boolean not null default false,
 install_bonus boolean not null default false
);
insert into meadow_littles_private.invite_policy(singleton) values(true);
create table meadow_littles_private.invite_cards (
 owner_id uuid primary key references public.meadow_littles_profiles(user_id) on delete cascade,
 code text unique check (code ~ '^LIT-([A-HJ-NP-Z2-9]{4}-){2}[A-HJ-NP-Z2-9]{4}$'),
 issued_at timestamptz, attempts int not null default 0,
 window_start timestamptz not null default now(),
 constraint invite_card_pair check ((code is null) = (issued_at is null))
);
create table meadow_littles_private.invite_acceptances (
 id uuid primary key default gen_random_uuid(),
 sender uuid references public.meadow_littles_profiles(user_id) on delete set null,
 recipient uuid unique references public.meadow_littles_profiles(user_id) on delete set null,
 issued_at timestamptz not null, accepted_at timestamptz not null,
 challenge uuid unique, challenged_at timestamptz, reserved boolean not null default false, checks int not null default 0,
 install_hash text unique, first_play_at timestamptz,
 check (sender <> recipient),
 check (install_hash is null or install_hash ~ '^[a-f0-9]{64}$'),
 check ((install_hash is null) = (first_play_at is null))
);
create index littles_invites_by_sender on meadow_littles_private.invite_acceptances(sender);
create table meadow_littles_private.invite_stars (
 recipient uuid not null references public.meadow_littles_profiles(user_id) on delete cascade,
 acceptance uuid not null references meadow_littles_private.invite_acceptances(id),
 reason text not null check (reason in ('accepted','first_play')),
 amount int generated always as (case when reason='accepted' then 3 else 5 end) stored,
 primary key(recipient,acceptance,reason)
);
alter table meadow_littles_private.invite_policy enable row level security;
alter table meadow_littles_private.invite_cards enable row level security;
alter table meadow_littles_private.invite_acceptances enable row level security;
alter table meadow_littles_private.invite_stars enable row level security;
revoke all on meadow_littles_private.invite_policy,meadow_littles_private.invite_cards,
 meadow_littles_private.invite_acceptances,meadow_littles_private.invite_stars from public,anon,authenticated;

create function meadow_littles_private.invite_parent(u uuid) returns boolean
language plpgsql set search_path='' as $$
begin
 if u is null then return false;end if;
 perform meadow_littles_private.guard_read(u);
 return exists(select from auth.users a join public.meadow_littles_profiles p on p.user_id=a.id
 where a.id=u and a.email_confirmed_at is not null and a.is_anonymous is false
 and (a.banned_until is null or a.banned_until<=now()));
exception when insufficient_privilege then return false;
end $$;
revoke all on function meadow_littles_private.invite_parent(uuid) from public,anon,authenticated;
create function meadow_littles_private.invite_enabled(u uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(select from meadow_littles_private.invite_policy p,meadow_littles_private.weekly_config c
 where p.singleton and p.enabled and c.singleton and
 (c.quality_build>=138 or (c.quality_preview_build>=138 and u=any(c.quality_preview_users))))
$$;
revoke all on function meadow_littles_private.invite_enabled(uuid) from public,anon,authenticated;

create function meadow_littles_private.family_invite(p_action text,p_code text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=meadow_littles_private.require_actor();
 stamp timestamptz:=clock_timestamp();
 mine meadow_littles_private.invite_cards;
 card meadow_littles_private.invite_cards;
 referral meadow_littles_private.invite_acceptances;
 answer jsonb:=jsonb_build_object('contract','littles-invite-v1');
 result text:='ok';
 alphabet constant text:='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 random_bits bit(60);
 fresh text:='LIT';
 joined timestamptz;
 bonus boolean;
 total int;
begin
 if not meadow_littles_private.invite_parent(actor) then
  raise exception using errcode='42501',message='LITTLES_PARENT_REQUIRED';
 end if;
 if p_action is null or p_action not in ('status','create','accept','challenge','bound','reserve')
  or (p_action in ('accept','reserve'))<>(p_code is not null)
  or length(p_code)>(case when p_action='reserve' then 36 else 32 end) then
  raise exception 'LITTLES_INVALID_INVITE_ACTION';
 end if;
 select coalesce(sum(amount),0) into total from meadow_littles_private.invite_stars where recipient=actor;
 if not meadow_littles_private.invite_enabled(actor) then
  return answer||jsonb_build_object('enabled',false,'stars',total,'result','disabled');
 end if;
 select install_bonus into bonus from meadow_littles_private.invite_policy where singleton;
 select created_at into joined from public.meadow_littles_profiles where user_id=actor;
 -- Serialize both sides in a stable order. The sender row lock also protects
 -- the lifetime cap against several different recipients accepting together.
 if p_action in ('create','accept','challenge') then
  insert into meadow_littles_private.invite_cards(owner_id) values(actor) on conflict do nothing;
  perform 1 from meadow_littles_private.invite_cards where owner_id=actor or (p_action='accept' and code=p_code)
   order by owner_id for update;
  select * into mine from meadow_littles_private.invite_cards where owner_id=actor;
 end if;
 select * into referral from meadow_littles_private.invite_acceptances where recipient=actor;
 if p_action='create' then
  if not exists(select from meadow_littles_private.weekly_rounds where user_id=actor and scored and finished_at is not null)
   then result:='play_first';
  elsif (select count(*) from meadow_littles_private.invite_acceptances where sender=actor)>=5 then result:='limit';
  else
   if mine.code is null or mine.issued_at<=stamp-interval '14 days' then
    -- 60 unbiased bits from the random tail of a v4 UUID (skip variant bits).
    random_bits:=('x'||right(replace(gen_random_uuid()::text,'-',''),15))::bit(60);
    for i in 0..11 loop
     if i%4=0 then fresh:=fresh||'-';end if;
     fresh:=fresh||substr(alphabet,1+substring(random_bits from 5*i+1 for 5)::int,1);
    end loop;
    update meadow_littles_private.invite_cards set code=fresh,issued_at=stamp where owner_id=actor returning * into mine;
   end if;
   answer:=answer||jsonb_build_object('code',mine.code,'expires',mine.issued_at+interval '14 days');
  end if;
 elsif p_action='accept' then
  if mine.window_start<=stamp-interval '1 hour' then mine.window_start:=stamp;mine.attempts:=0;end if;
  if referral.id is not null then result:='already';
  elsif mine.attempts>=8 then result:='slow_down';
  else
   update meadow_littles_private.invite_cards set attempts=mine.attempts+1,window_start=mine.window_start where owner_id=actor;
   select * into card from meadow_littles_private.invite_cards where code=p_code;
   if card.owner_id is null or card.owner_id=actor or card.issued_at<=stamp-interval '14 days'
    or not meadow_littles_private.invite_parent(card.owner_id)
    or not meadow_littles_private.invite_enabled(card.owner_id)
    or joined<card.issued_at or joined<stamp-interval '7 days'
    or (select count(*) from meadow_littles_private.invite_acceptances where sender=card.owner_id)>=5
   then result:='unavailable';
   else
    insert into meadow_littles_private.invite_acceptances(sender,recipient,issued_at,accepted_at)
     values(card.owner_id,actor,card.issued_at,stamp) returning * into referral;
    insert into meadow_littles_private.invite_stars values(card.owner_id,referral.id,'accepted',default);
    result:='accepted';
   end if;
  end if;
 end if;
 if p_action in ('challenge','bound','reserve') then
  if not bonus or referral.id is null or referral.install_hash is not null
   or stamp>referral.accepted_at+interval '7 days' then result:='unavailable';
  elsif not exists(select from meadow_littles_private.weekly_rounds where user_id=actor
   and started_at>=joined and finished_at>=started_at+interval '3 seconds' and scored)
   then result:='play_first';
  elsif p_action='challenge' then
   if referral.checks>=10 then result:='limit';
   elsif referral.challenged_at>stamp-interval '30 seconds' then result:='slow_down';
   else
    update meadow_littles_private.invite_acceptances set challenge=gen_random_uuid(),challenged_at=stamp,reserved=false,checks=checks+1
     where id=referral.id and install_hash is null returning * into referral;
   end if;
  end if;
  if result='ok' and p_action='reserve' then
   -- Exactly one authenticated request may spend a provider call for a nonce.
   update meadow_littles_private.invite_acceptances set reserved=true
    where recipient=actor and challenge::text=p_code and not reserved and install_hash is null
    and challenged_at>clock_timestamp()-interval '3 minutes' returning * into referral;
   if not found then result:='unavailable';end if;
  end if;
  if result='ok' and referral.challenged_at>stamp-interval '3 minutes' then
   answer:=answer||jsonb_build_object('challenge',referral.challenge);
  elsif result='ok' then result:='unavailable';end if;
 end if;
 select coalesce(sum(amount),0) into total from meadow_littles_private.invite_stars where recipient=actor;
 return answer||jsonb_build_object('result',result,'enabled',true,'stars',total,
  'joined',referral.id is not null,'bonus',bonus,'credited',referral.first_play_at is not null,
  'can_check',coalesce(bonus and referral.install_hash is null and stamp<=referral.accepted_at+interval '7 days',false));
end $$;
revoke all on function meadow_littles_private.family_invite(text,text) from public,anon,authenticated;
grant execute on function meadow_littles_private.family_invite(text,text) to authenticated;
create function public.littles_family_invite(p_action text,p_code text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select meadow_littles_private.family_invite(p_action,p_code)
$$;
revoke all on function public.littles_family_invite(text,text) from public,anon;
grant execute on function public.littles_family_invite(text,text) to authenticated;

-- Only the server verifier can attest installation. A caller-supplied install
-- flag, a valid invite, or a WebView's local storage is never proof.
create function public.littles_verified_first_play(p_challenge uuid,p_install_hash text,p_installed_at timestamptz)
returns boolean language plpgsql security definer set search_path='' as $$
declare
 r meadow_littles_private.invite_acceptances;
 joined timestamptz;
 first_play timestamptz;
 stamp timestamptz:=clock_timestamp();
begin
 select * into r from meadow_littles_private.invite_acceptances where challenge=p_challenge for update;
 if r.id is null or not r.reserved or p_installed_at is null or p_install_hash is null or p_install_hash !~ '^[a-f0-9]{64}$'
  or r.sender is null or r.recipient is null or r.challenged_at<=stamp-interval '3 minutes'
  or r.accepted_at<stamp-interval '7 days' or p_installed_at<r.issued_at
  or not meadow_littles_private.invite_parent(r.recipient) or not meadow_littles_private.invite_parent(r.sender)
  or not meadow_littles_private.invite_enabled(r.recipient) or not meadow_littles_private.invite_enabled(r.sender)
  or not exists(select from meadow_littles_private.invite_policy where singleton and install_bonus)
 then return false;end if;
 if r.install_hash is not null then return r.install_hash=p_install_hash;end if;
 select created_at into joined from public.meadow_littles_profiles where user_id=r.recipient;
 if joined is null or p_installed_at>joined or joined>p_installed_at+interval '24 hours' then return false;end if;
 select min(finished_at) into first_play from meadow_littles_private.weekly_rounds where user_id=r.recipient
  and scored and started_at>=joined and finished_at>=started_at+interval '3 seconds' and finished_at<=stamp;
 if first_play is null then return false;end if;
 begin
  update meadow_littles_private.invite_acceptances set install_hash=p_install_hash,first_play_at=first_play where id=r.id;
 exception when unique_violation then return false;end;
 insert into meadow_littles_private.invite_stars(recipient,acceptance,reason)
 values(r.sender,r.id,'first_play'),(r.recipient,r.id,'first_play');
 return true;
end $$;
revoke all on function public.littles_verified_first_play(uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.littles_verified_first_play(uuid,text,timestamptz) to service_role;
