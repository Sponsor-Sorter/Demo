-- Register three completed-round IDs. This does not activate the frontend,
-- change billing/ads, modify saved progress or grant any extra round.
DO $christmas109$
DECLARE before_definition text;before_body text;after_body text;
 old_anchor constant text := '''letter_tracing'',''name_tracing'',''sticker_words'',''balloon_letters'',''christmas_gifts'',''christmas_tree'',''christmas_treats'',''christmas_cookies'',''christmas_train'',''christmas_bells'',''christmas_globe'',''christmas_lights'',''christmas_bowling''';
 new_anchor constant text := '''letter_tracing'',''name_tracing'',''sticker_words'',''balloon_letters'',''christmas_gifts'',''christmas_tree'',''christmas_treats'',''christmas_cookies'',''christmas_train'',''christmas_bells'',''christmas_globe'',''christmas_lights'',''christmas_bowling'',''christmas_snowfriend'',''christmas_stockings'',''christmas_sleigh''';
BEGIN
 SELECT pg_get_functiondef(p.oid),p.prosrc INTO STRICT before_definition,before_body
 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF encode(sha256(convert_to(before_definition,'UTF8')),'hex')<>'9ecd5f1a61b32fada96cae0aba2d9dab188aa84505ee3768f0068719fe763ecf'
 OR encode(sha256(convert_to(before_body,'UTF8')),'hex')<>'d6c7bf599b10edc4226fb5f7bdec439c8e992fd572ebf8d4905933f121377637'
 THEN RAISE EXCEPTION 'CHRISTMAS109_WEEKLY_SOURCE_DRIFT';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS109_WEEKLY_ACCESS_DRIFT';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proowner::regrole::text='postgres' AND NOT p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS109_WRAPPER_DRIFT';END IF;
 IF (length(before_definition)-length(replace(before_definition,old_anchor,'')))<>length(old_anchor)
 THEN RAISE EXCEPTION 'CHRISTMAS109_ALLOWLIST_ANCHOR';END IF;
 EXECUTE replace(before_definition,old_anchor,new_anchor);
 SELECT prosrc INTO STRICT after_body FROM pg_proc WHERE oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF replace(after_body,new_anchor,old_anchor) IS DISTINCT FROM before_body
 OR encode(sha256(convert_to(after_body,'UTF8')),'hex')<>'ccadc8da6809cd2b90ec3bb6c4730a2a4de33d0eeaec695ed3d9c7e473967a7c'
 THEN RAISE EXCEPTION 'CHRISTMAS109_UNEXPECTED_DELTA';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS109_ACCESS_CHANGED';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS109_WRAPPER_CHANGED';END IF;
END $christmas109$;
