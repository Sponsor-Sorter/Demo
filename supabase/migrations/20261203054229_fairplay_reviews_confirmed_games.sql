-- Barge is a shopping app, outside the confirmed game-review rollout. No rows are deleted.
create or replace function fairplay_reviews_private.member(p_game text,p_actor uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select case p_game when 'frontlines' then exists(select 1 from public.frontliners_profiles where user_id=p_actor)
 when 'meadow' then exists(select 1 from public.meadow_market_profiles where user_id=p_actor)
 when 'littles' then exists(select 1 from public.meadow_littles_profiles where user_id=p_actor)
 else false end
$$;

create or replace function fairplay_reviews_private.published(p_game text,p_page integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if p_game is null or p_game not in ('frontlines','meadow','littles') or p_page is null or p_page not between 0 and 10000 then raise exception 'Choose a public game and valid page';end if;
 with approved as materialized(select * from fairplay_reviews_private.reviews where game=p_game and status='approved' and privacy_checked),page as(select * from approved order by submitted_at desc,id limit 20 offset p_page*20)
 select jsonb_build_object('schema_version',1,'game',p_game,'source','Fairplay website reviews','count',(select count(*) from approved),'average',(select round(avg(rating),2) from approved),
 'distribution',(select jsonb_object_agg(n,(select count(*) from approved where rating=n)) from generate_series(1,5)n),'page',p_page,'has_more',(select count(*) from approved)>(p_page+1)*20,
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',id,'rating',rating,'title',title,'body',body,'author','Verified player','submitted_at',submitted_at) order by submitted_at desc,id) from page),'[]'::jsonb)) into result;
 return result;
end$$;

create or replace function fairplay_reviews_private.admin_api(p_actor uuid,p_game text,p_op text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;r fairplay_reviews_private.reviews%rowtype;prior fairplay_reviews_private.requests%rowtype;req uuid;v_status text:=coalesce(p_data->>'status','pending');v_page integer:=coalesce((p_data->>'page')::integer,0);note text;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' or not public.fairplay_admin_cap(p_actor,'moderation',p_game) or p_game is null or p_game not in ('frontlines','meadow','littles') then raise exception 'Review moderation access denied' using errcode='42501';end if;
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
