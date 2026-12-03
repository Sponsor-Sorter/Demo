create schema fairplay_reviews_private;
revoke all on schema fairplay_reviews_private from public;
grant usage on schema fairplay_reviews_private to anon,authenticated,service_role;
create table fairplay_reviews_private.reviews(
 id uuid primary key default gen_random_uuid(),game text not null check(game in ('frontlines','meadow','littles','barge')),
 user_id uuid not null references auth.users(id) on delete cascade,rating integer not null check(rating between 1 and 5),
 title text not null check(length(title)<=80),body text not null check(length(body)<=1200),
 status text not null default 'pending' check(status in ('pending','approved','rejected','hidden')),revision integer not null default 1,
 submitted_at timestamptz not null default now(),reviewed_at timestamptz,reviewer uuid,review_note text,privacy_checked boolean not null default false,
 unique(game,user_id)
);
create index fairplay_reviews_queue on fairplay_reviews_private.reviews(game,status,submitted_at desc,id);
create table fairplay_reviews_private.preferences(
 user_id uuid not null references auth.users(id) on delete cascade,game text not null check(game in ('frontlines','meadow','littles','barge')),
 later_until timestamptz,disabled boolean not null default false,already_reviewed jsonb not null default '{"website":false,"google_play":false,"steam":false}',primary key(user_id,game)
);
create table fairplay_reviews_private.requests(
 actor uuid not null,request_id uuid not null,game text not null,op text not null,payload jsonb not null,response jsonb not null,created_at timestamptz not null default now(),primary key(actor,request_id)
);
create index fairplay_review_request_rate on fairplay_reviews_private.requests(actor,created_at desc);
create table fairplay_reviews_private.reports(
 id uuid primary key default gen_random_uuid(),review_id uuid not null references fairplay_reviews_private.reviews(id) on delete cascade,
 actor uuid not null references auth.users(id) on delete cascade,reason text not null check(reason in ('spam','personal_information','abuse','other')),
 details text not null check(length(details)<=500),created_at timestamptz not null default now(),resolved_at timestamptz,unique(review_id,actor)
);
create index fairplay_review_report_queue on fairplay_reviews_private.reports(review_id) where resolved_at is null;
alter table fairplay_reviews_private.reviews enable row level security;
alter table fairplay_reviews_private.preferences enable row level security;
alter table fairplay_reviews_private.requests enable row level security;
alter table fairplay_reviews_private.reports enable row level security;
revoke all on all tables in schema fairplay_reviews_private from public,anon,authenticated;
grant select,insert,update on all tables in schema fairplay_reviews_private to service_role;

create function fairplay_reviews_private.member(p_game text,p_actor uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select case p_game when 'frontlines' then exists(select 1 from public.frontliners_profiles where user_id=p_actor)
 when 'meadow' then exists(select 1 from public.meadow_market_profiles where user_id=p_actor)
 when 'littles' then exists(select 1 from public.meadow_littles_profiles where user_id=p_actor)
 when 'barge' then exists(select 1 from public.bb_sellers where user_id=p_actor) else false end
$$;
revoke all on function fairplay_reviews_private.member(text,uuid) from public,anon,authenticated;

create function fairplay_reviews_private.own_status(p_game text,p_actor uuid,p_verified boolean) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('schema_version',1,'game',p_game,'can_submit',p_verified,
 'review',(select jsonb_build_object('id',id,'rating',rating,'title',title,'body',body,'status',status,'revision',revision,'submitted_at',submitted_at) from fairplay_reviews_private.reviews where game=p_game and user_id=p_actor),
 'preferences',coalesce((select jsonb_build_object('later_until',later_until,'disabled',disabled,'already_reviewed',already_reviewed) from fairplay_reviews_private.preferences where game=p_game and user_id=p_actor),'{"later_until":null,"disabled":false,"already_reviewed":{"website":false,"google_play":false,"steam":false}}'::jsonb))
$$;
revoke all on function fairplay_reviews_private.own_status(text,uuid,boolean) from public,anon,authenticated;

create function fairplay_reviews_private.api(p_game text,p_op text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid();s uuid;verified boolean;req uuid;prior fairplay_reviews_private.requests%rowtype;
 r fairplay_reviews_private.reviews%rowtype;result jsonb;t text;b text;rating_value integer;expected integer;dest text;choice text;
begin
 if coalesce(auth.role(),'')<>'authenticated' or a is null then raise exception 'Sign in with your game account' using errcode='42501';end if;
 s:=nullif(auth.jwt()->>'session_id','')::uuid;
 if s is null or not exists(select 1 from auth.sessions where id=s and user_id=a and (not_after is null or not_after>statement_timestamp())) then raise exception 'Sign in again to continue' using errcode='42501';end if;
 if p_game is null or not fairplay_reviews_private.member(p_game,a) then raise exception 'Open a game you have played' using errcode='42501';end if;
 select not coalesce(is_anonymous,false) and email_confirmed_at is not null into verified from auth.users where id=a;
 if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>8000 then raise exception 'Invalid review request';end if;
 if p_op='status' then return fairplay_reviews_private.own_status(p_game,a,coalesce(verified,false));end if;
 if p_op is null or p_op not in ('submit','preferences','report') then raise exception 'Unknown review operation';end if;
 req:=(p_data->>'request_id')::uuid;if req is null then raise exception 'Request ID required';end if;
 perform pg_advisory_xact_lock(hashtextextended('fairplay-review:'||a::text,0));
 select * into prior from fairplay_reviews_private.requests where actor=a and request_id=req;
 if found then
  if prior.game<>p_game or prior.op<>p_op or prior.payload<>p_data then raise exception 'Review request ID conflict';end if;
  return prior.response||'{"duplicate":true}'::jsonb;
 end if;
 if (select count(*) from fairplay_reviews_private.requests where actor=a and created_at>statement_timestamp()-interval '1 hour')>=30 then raise exception 'Too many review changes; try later';end if;
 if p_op='preferences' then
  if exists(select 1 from jsonb_object_keys(p_data) k where k not in ('request_id','choice','destination')) then raise exception 'Unexpected preference field';end if;
  choice:=p_data->>'choice';dest:=p_data->>'destination';
  if choice is null or choice not in ('later','never','already_reviewed') or dest is null or dest not in ('website','google_play','steam') then raise exception 'Invalid review preference';end if;
  insert into fairplay_reviews_private.preferences(user_id,game) values(a,p_game) on conflict do nothing;
  update fairplay_reviews_private.preferences set later_until=case when choice='later' then statement_timestamp()+interval '30 days' else later_until end,
   disabled=disabled or choice='never',already_reviewed=case when choice='already_reviewed' then jsonb_set(already_reviewed,array[dest],'true') else already_reviewed end where user_id=a and game=p_game;
 elsif p_op='submit' then
  if not coalesce(verified,false) then raise exception 'A verified game account is required to post a review' using errcode='42501';end if;
  if exists(select 1 from jsonb_object_keys(p_data) k where k not in ('request_id','expected_revision','rating','title','body','grown_up_confirmed')) then raise exception 'Unexpected review field';end if;
  if p_game='littles' and p_data->'grown_up_confirmed' is distinct from 'true'::jsonb then raise exception 'A grown-up must submit Littles reviews';end if;
  if jsonb_typeof(p_data->'rating') is distinct from 'number' or jsonb_typeof(p_data->'expected_revision') is distinct from 'number' then raise exception 'Choose a rating and current revision';end if;
  rating_value:=(p_data->>'rating')::integer;expected:=(p_data->>'expected_revision')::integer;
  if rating_value not between 1 and 5 or expected<0 or (p_data->>'rating')::numeric<>rating_value or (p_data->>'expected_revision')::numeric<>expected then raise exception 'Invalid rating or revision';end if;
  if jsonb_typeof(p_data->'title') is distinct from 'string' or jsonb_typeof(p_data->'body') is distinct from 'string' then raise exception 'Review text required';end if;
  t:=btrim(p_data->>'title');b:=btrim(p_data->>'body');
  if length(t)>80 or length(b)>1200 then raise exception 'Review is too long';end if;
  if t||' '||b ~* '([[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}|https?://|www[.])' then raise exception 'Remove contact details and external links';end if;
  if (select count(*) from fairplay_reviews_private.requests where actor=a and op='submit' and created_at>statement_timestamp()-interval '1 hour')>=5 then raise exception 'Too many review edits; try later';end if;
  select * into r from fairplay_reviews_private.reviews where game=p_game and user_id=a for update;
  if found then
   if r.revision<>expected then raise exception 'Review changed; refresh before editing';end if;
   update fairplay_reviews_private.reviews set rating=rating_value,title=t,body=b,status='pending',revision=revision+1,submitted_at=statement_timestamp(),reviewed_at=null,reviewer=null,review_note=null,privacy_checked=false where id=r.id;
  else
   if expected<>0 then raise exception 'Review changed; refresh before editing';end if;
   insert into fairplay_reviews_private.reviews(game,user_id,rating,title,body) values(p_game,a,rating_value,t,b);
  end if;
 else
  if not coalesce(verified,false) then raise exception 'A verified game account is required to report reviews' using errcode='42501';end if;
  if exists(select 1 from jsonb_object_keys(p_data) k where k not in ('request_id','review_id','reason','details')) then raise exception 'Unexpected report field';end if;
  select * into r from fairplay_reviews_private.reviews where id=(p_data->>'review_id')::uuid and game=p_game and status='approved';
  if not found or r.user_id=a then raise exception 'Choose another published review';end if;
  if p_data->>'reason' is null or p_data->>'reason' not in ('spam','personal_information','abuse','other') or jsonb_typeof(p_data->'details') is distinct from 'string' or length(p_data->>'details')>500 then raise exception 'Choose a report reason';end if;
  insert into fairplay_reviews_private.reports(review_id,actor,reason,details) values(r.id,a,p_data->>'reason',btrim(p_data->>'details')) on conflict(review_id,actor) do nothing;
 end if;
 result:=fairplay_reviews_private.own_status(p_game,a,coalesce(verified,false))||'{"ok":true,"duplicate":false}'::jsonb;
 insert into fairplay_reviews_private.requests(actor,request_id,game,op,payload,response) values(a,req,p_game,p_op,p_data,result);
 return result;
end$$;
revoke all on function fairplay_reviews_private.api(text,text,jsonb) from public,anon;
grant execute on function fairplay_reviews_private.api(text,text,jsonb) to authenticated;
create function public.fairplay_reviews(p_game text,p_op text,p_data jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$ select fairplay_reviews_private.api(p_game,p_op,p_data) $$;
revoke all on function public.fairplay_reviews(text,text,jsonb) from public,anon;
grant execute on function public.fairplay_reviews(text,text,jsonb) to authenticated;

create function fairplay_reviews_private.published(p_game text,p_page integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if p_game is null or p_game not in ('frontlines','meadow','littles','barge') or p_page is null or p_page not between 0 and 10000 then raise exception 'Choose a public game and valid page';end if;
 with approved as materialized(select * from fairplay_reviews_private.reviews where game=p_game and status='approved' and privacy_checked),page as(select * from approved order by submitted_at desc,id limit 20 offset p_page*20)
 select jsonb_build_object('schema_version',1,'game',p_game,'source','Fairplay website reviews','count',(select count(*) from approved),'average',(select round(avg(rating),2) from approved),
 'distribution',(select jsonb_object_agg(n,(select count(*) from approved where rating=n)) from generate_series(1,5)n),'page',p_page,'has_more',(select count(*) from approved)>(p_page+1)*20,
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',id,'rating',rating,'title',title,'body',body,'author','Verified player','submitted_at',submitted_at) order by submitted_at desc,id) from page),'[]'::jsonb)) into result;
 return result;
end$$;
revoke all on function fairplay_reviews_private.published(text,integer) from public;
grant execute on function fairplay_reviews_private.published(text,integer) to anon,authenticated;
create function public.fairplay_reviews_public(p_game text,p_page integer default 0) returns jsonb
language sql stable security invoker set search_path='' as $$ select fairplay_reviews_private.published(p_game,p_page) $$;
revoke all on function public.fairplay_reviews_public(text,integer) from public;
grant execute on function public.fairplay_reviews_public(text,integer) to anon,authenticated;

create function fairplay_reviews_private.admin_api(p_actor uuid,p_game text,p_op text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;r fairplay_reviews_private.reviews%rowtype;prior fairplay_reviews_private.requests%rowtype;req uuid;v_status text:=coalesce(p_data->>'status','pending');v_page integer:=coalesce((p_data->>'page')::integer,0);note text;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' or not public.fairplay_admin_cap(p_actor,'moderation',p_game) or p_game is null or p_game not in ('frontlines','meadow','littles','barge') then raise exception 'Review moderation access denied' using errcode='42501';end if;
 if p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>8000 then raise exception 'Invalid moderation request';end if;
 if p_op='list' then
  if v_status not in ('','pending','approved','rejected','hidden') or v_page not between 0 and 10000 then raise exception 'Invalid review filters';end if;
  with chosen as materialized(select item.*,(select count(*) from fairplay_reviews_private.reports p where p.review_id=item.id and p.resolved_at is null) report_count from fairplay_reviews_private.reviews item where item.game=p_game and (v_status='' or item.status=v_status) and (nullif(p_data->>'id','') is null or item.id=(p_data->>'id')::uuid)),filtered as(select * from chosen where not coalesce((p_data->>'reported_only')::boolean,false) or report_count>0),page as(select * from filtered order by submitted_at desc,id limit 20 offset v_page*20)
  select jsonb_build_object('game',p_game,'page',v_page,'total',(select count(*) from filtered),'has_more',(select count(*) from filtered)>(v_page+1)*20,'reviews',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('reports',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'reason',x.reason,'details',x.details,'created_at',x.created_at)) from fairplay_reviews_private.reports x where x.review_id=p.id and x.resolved_at is null),'[]'::jsonb))) from page p),'[]'::jsonb)) into result;
  return result;
 elsif p_op<>'moderate' or p_op is null then raise exception 'Unknown review moderation operation';end if;
 req:=(p_data->>'request_id')::uuid;note:=btrim(p_data->>'reason');
 if req is null or v_status not in ('pending','approved','rejected','hidden') or note is null or length(note) not between 5 and 500 then raise exception 'Review decision and reason required';end if;
 if v_status='approved' and p_data->'privacy_checked' is distinct from 'true'::jsonb then raise exception 'Check for personal information before publishing';end if;
 perform pg_advisory_xact_lock(hashtextextended('fairplay-review:'||p_actor::text,0));
 select * into prior from fairplay_reviews_private.requests where actor=p_actor and request_id=req;
 if found then if prior.game<>p_game or prior.op<>'moderate' or prior.payload<>p_data then raise exception 'Review request ID conflict';end if;return prior.response||'{"duplicate":true}'::jsonb;end if;
 select * into r from fairplay_reviews_private.reviews where id=(p_data->>'id')::uuid and game=p_game for update;
 if not found then raise exception 'Website review not found';end if;
 if r.revision is distinct from (p_data->>'expected_revision')::integer then raise exception 'Review changed; refresh before editing';end if;
 update fairplay_reviews_private.reviews set status=v_status,revision=revision+1,reviewed_at=statement_timestamp(),reviewer=p_actor,review_note=note,privacy_checked=v_status='approved' where id=r.id;
 if coalesce((p_data->>'resolve_reports')::boolean,false) then update fairplay_reviews_private.reports set resolved_at=statement_timestamp() where review_id=r.id and resolved_at is null;end if;
 perform public.fairplay_admin_log(p_actor,'website_review.'||v_status,p_game,req::text,to_jsonb(r),jsonb_build_object('review',r.id,'status',v_status,'revision',r.revision+1,'privacy_checked',v_status='approved','reports_resolved',coalesce((p_data->>'resolve_reports')::boolean,false)),note);
 result:=jsonb_build_object('ok',true,'duplicate',false,'game',p_game,'id',r.id,'status',v_status,'revision',r.revision+1);
 insert into fairplay_reviews_private.requests(actor,request_id,game,op,payload,response) values(p_actor,req,p_game,'moderate',p_data,result);return result;
end$$;
revoke all on function fairplay_reviews_private.admin_api(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function fairplay_reviews_private.admin_api(uuid,text,text,jsonb) to service_role;
create function public.fairplay_admin_website_reviews(p_actor uuid,p_game text,p_op text,p_data jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$ select fairplay_reviews_private.admin_api(p_actor,p_game,p_op,p_data) $$;
revoke all on function public.fairplay_admin_website_reviews(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.fairplay_admin_website_reviews(uuid,text,text,jsonb) to service_role;

-- Extend existing staff-filtered notifications; no new notification table.
create or replace function fairplay_activity_private.notification_feed115(p_actor uuid)
returns table(key text,app text,kind text,title text,detail text,occurred_at timestamptz,destination jsonb)
language sql stable security invoker set search_path='' as $$
 with profiles as (
  select 'frontlines'::text app,user_id,display_name,created_at from public.frontliners_profiles
  union all select 'meadow',user_id,display_name,created_at from public.meadow_market_profiles
  union all select 'littles',user_id,display_name,created_at from public.meadow_littles_profiles
  union all select 'barge',user_id,display_name,created_at from public.bb_sellers
 ), feed as (
  select 'account:'||p.app||':'||p.user_id::text key,p.app,'account'::text kind,'New game account'::text title,left(p.display_name,100) detail,p.created_at occurred_at,jsonb_build_object('page','accounts','app',p.app,'id',p.user_id) destination
  from profiles p where public.fairplay_admin_cap(p_actor,'accounts',p.app)
  union all
  select 'bug:'||e.id,e.app,'bug','New bug report',left(coalesce(e.body->>'category','Other')||' · Build '||coalesce(e.body->>'build','unknown'),180),e.created_at,jsonb_build_object('page','bugs','app',e.app,'id',e.id)
  from public.fairplay_admin_game_events e where e.app='frontlines' and e.kind='user_issue' and e.body->>'source'='player_issue100' and public.fairplay_admin_cap(p_actor,'support',e.app)
  union all
  select 'case:'||d.id,d.app,'moderation','New player report',left(coalesce(d.body->>'title','Review player evidence'),180),d.created_at,jsonb_build_object('page','moderation','app',d.app,'id',d.id)
  from public.fairplay_admin_documents d where d.collection='cases' and public.fairplay_admin_cap(p_actor,'moderation',d.app)
  union all
  select 'flag:'||f.id,f.app,'moderation','Player flag needs review',left(f.reason,180),f.created_at,jsonb_build_object('page','moderation','app',f.app)
  from public.fairplay_admin_player_flags f where f.resolved_at is null and (f.expires_at is null or f.expires_at>statement_timestamp()) and public.fairplay_admin_cap(p_actor,'moderation',f.app)
  union all
  select 'approval:'||a.id,a.app,'approval','Change awaiting approval',left(a.kind||' · '||coalesce(a.body->>'reason','Review the proposed change'),180),a.created_at,jsonb_build_object('page','review','app',a.app)
  from public.fairplay_admin_actions a where a.status='pending' and public.fairplay_admin_cap(p_actor,'review',a.app)
  union all
  select 'appeal:'||a.id,a.app,'appeal','New player appeal',left(a.reason,180),a.created_at,jsonb_build_object('page','moderation','app',a.app,'tab','appeals')
  from public.fairplay_admin_appeals a where public.fairplay_admin_cap(p_actor,'moderation',a.app)
 
  union all
  select 'website:'||r.id::text||'_'||r.revision::text,r.game,'review','Website review awaiting moderation',left(r.rating::text||' / 5 · '||r.title,180),r.submitted_at,jsonb_build_object('page','moderation','app',r.game,'tab','reviews','id',r.id)
  from fairplay_reviews_private.reviews r where r.status='pending' and public.fairplay_admin_cap(p_actor,'moderation',r.game)
  union all
  select 'website_report:'||q.id::text,r.game,'review','Website review reported',left(q.reason,180),q.created_at,jsonb_build_object('page','moderation','app',r.game,'tab','reviews','id',r.id)
  from fairplay_reviews_private.reports q join fairplay_reviews_private.reviews r on r.id=q.review_id where q.resolved_at is null and public.fairplay_admin_cap(p_actor,'moderation',r.game)
 )select * from feed where occurred_at between statement_timestamp()-interval '30 days' and statement_timestamp();
$$;
revoke all on function fairplay_activity_private.notification_feed115(uuid) from public,anon,authenticated;
grant execute on function fairplay_activity_private.notification_feed115(uuid) to service_role;

create or replace function public.fairplay_admin_notifications115(p_actor uuid,p_op text,p_data jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path='' as $$
declare v_key text:=p_data->>'key';v_page integer:=coalesce((p_data->>'page')::integer,0);v_kind text:=coalesce(p_data->>'kind','');v_unread boolean:=coalesce((p_data->>'unread_only')::boolean,false);v_before timestamptz;v_item jsonb;v_result jsonb;
begin
 if coalesce(current_setting('request.jwt.claims',true)::jsonb->>'role','')<>'service_role' or not public.fairplay_admin_cap(p_actor,'read') then raise exception 'Staff access denied' using errcode='42501';end if;
 if p_op is null or p_op not in ('list','read','read_all') or jsonb_typeof(p_data) is distinct from 'object' then raise exception 'Unknown notification operation';end if;
 if p_op='read' then
  select to_jsonb(f) into v_item from fairplay_activity_private.notification_feed115(p_actor) f where f.key=v_key;
  if v_item is null then raise exception 'Notification is no longer available';end if;
  insert into public.fairplay_admin_notification_reads(actor,key) values(p_actor,v_key) on conflict do nothing;
 elsif p_op='read_all' then
  v_before:=(p_data->>'before')::timestamptz;
  if v_before is null or v_before>statement_timestamp() or v_before<statement_timestamp()-interval '30 days' then raise exception 'Invalid notification snapshot';end if;
  insert into public.fairplay_admin_notification_reads(actor,key)
  select p_actor,f.key from fairplay_activity_private.notification_feed115(p_actor) f where f.occurred_at<=v_before on conflict do nothing;
 elsif p_op<>'list' then raise exception 'Unknown notification operation';end if;
 if v_page not between 0 and 10000 or v_kind not in ('','account','bug','moderation','approval','appeal','review') then raise exception 'Invalid notification filters';end if;
 with feed as materialized (
  select f.*,r.read_at from fairplay_activity_private.notification_feed115(p_actor) f left join public.fairplay_admin_notification_reads r on r.actor=p_actor and r.key=f.key
 ), filtered as materialized(select * from feed where (not v_unread or read_at is null) and (v_kind='' or kind=v_kind)), page as (
  select * from filtered order by occurred_at desc,key limit 30 offset v_page*30
 )select jsonb_build_object('schema_version',1,'checked_at',statement_timestamp(),'unread_count',(select count(*) from feed where read_at is null),'total',(select count(*) from filtered),'page',v_page,'page_size',30,'has_more',(select count(*) from filtered)>(v_page+1)*30,'notifications',coalesce((select jsonb_agg(to_jsonb(p) order by p.occurred_at desc,p.key) from page p),'[]'),'opened',v_item,'window_days',30,'coverage','New game accounts, bug reports, moderation cases/flags, appeals and pending approvals. Website reviews and reports are included. Support email and unconnected provider events are not included.') into v_result;
 return v_result;
end$$;
revoke all on function public.fairplay_admin_notifications115(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.fairplay_admin_notifications115(uuid,text,jsonb) to service_role;

