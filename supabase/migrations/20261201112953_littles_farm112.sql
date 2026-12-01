-- Register three completed-round IDs. This does not activate the frontend,
-- change billing/ads, modify saved progress or grant any extra round.
DO $farm112$
DECLARE before_definition text;before_body text;after_body text;
 old_anchor constant text := '''christmas_snowfriend'',''christmas_stockings'',''christmas_sleigh''';
 new_anchor constant text := '''christmas_snowfriend'',''christmas_stockings'',''christmas_sleigh'',''farm_cookies'',''farm_train'',''farm_bells''';
BEGIN
 SELECT pg_get_functiondef(p.oid),p.prosrc INTO STRICT before_definition,before_body
 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF encode(sha256(convert_to(before_definition,'UTF8')),'hex')<>'e41216f761c517c82bcd9d95111467fb85404b551365c9e6ef9bca43ea5a5140'
 OR encode(sha256(convert_to(before_body,'UTF8')),'hex')<>'ccadc8da6809cd2b90ec3bb6c4730a2a4de33d0eeaec695ed3d9c7e473967a7c'
 THEN RAISE EXCEPTION 'FARM112_WEEKLY_SOURCE_DRIFT';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}') THEN RAISE EXCEPTION 'FARM112_WEEKLY_ACCESS_DRIFT';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proowner::regrole::text='postgres' AND NOT p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'FARM112_WRAPPER_DRIFT';END IF;
 IF (length(before_definition)-length(replace(before_definition,old_anchor,'')))<>length(old_anchor)
 THEN RAISE EXCEPTION 'FARM112_ALLOWLIST_ANCHOR';END IF;
 EXECUTE replace(before_definition,old_anchor,new_anchor);
 SELECT prosrc INTO STRICT after_body FROM pg_proc WHERE oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF replace(after_body,new_anchor,old_anchor) IS DISTINCT FROM before_body
 OR encode(sha256(convert_to(after_body,'UTF8')),'hex')<>'9ca55e8f0a0ed0a58ee0a7c5cb3cdaebf99161f2b242167b94fe2875992b3964'
 THEN RAISE EXCEPTION 'FARM112_UNEXPECTED_DELTA';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}') THEN RAISE EXCEPTION 'FARM112_ACCESS_CHANGED';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'FARM112_WRAPPER_CHANGED';END IF;
END $farm112$;
