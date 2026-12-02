-- Carry the already authenticated game session into service-role database calls.
-- No player data, balances, private game rules or other games are modified.
drop function public.meadow_market_arcade_start273(uuid,uuid,text,int,numeric,int,text);
drop function public.meadow_market_arcade_ticket273(uuid,uuid);
drop function public.meadow_market_arcade_finish273(uuid,uuid,jsonb);

create function public.meadow_market_arcade_start273(p_user uuid,p_request uuid,p_game text,p_level int,p_aspect numeric,p_scene int,p_map text,p_session uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
begin
 perform set_config('meadow.control_session',p_session::text,true);
 perform meadow_private.control_guard('ranked',p_user,p_session);
 return meadow_private.arcade_start273(p_user,p_request,p_game,p_level,p_aspect,p_scene,p_map);
end $$;
create function public.meadow_market_arcade_ticket273(p_user uuid,p_id uuid,p_session uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
begin
 perform set_config('meadow.control_session',p_session::text,true);
 perform meadow_private.control_guard('read',p_user,p_session);
 return meadow_private.arcade_ticket273(p_user,p_id);
end $$;
create function public.meadow_market_arcade_finish273(p_user uuid,p_id uuid,p_result jsonb,p_session uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
begin
 perform set_config('meadow.control_session',p_session::text,true);
 perform meadow_private.control_guard('play',p_user,p_session);
 return meadow_private.arcade_finish273(p_user,p_id,p_result);
end $$;
revoke all on function public.meadow_market_arcade_start273(uuid,uuid,text,int,numeric,int,text,uuid),public.meadow_market_arcade_ticket273(uuid,uuid,uuid),public.meadow_market_arcade_finish273(uuid,uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.meadow_market_arcade_start273(uuid,uuid,text,int,numeric,int,text,uuid),public.meadow_market_arcade_ticket273(uuid,uuid,uuid),public.meadow_market_arcade_finish273(uuid,uuid,jsonb,uuid) to service_role;
