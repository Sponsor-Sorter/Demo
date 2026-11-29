-- Register three completed-round IDs. This does not activate the frontend,
-- change billing/ads, modify saved progress or grant any extra round.
DO $christmas106$
DECLARE before_definition text;before_body text;after_body text;
 old_anchor constant text := '''letter_tracing'',''name_tracing'',''sticker_words'',''balloon_letters''';
 new_anchor constant text := '''letter_tracing'',''name_tracing'',''sticker_words'',''balloon_letters'',''christmas_gifts'',''christmas_tree'',''christmas_treats''';
BEGIN
 SELECT pg_get_functiondef(p.oid),p.prosrc INTO STRICT before_definition,before_body
 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF encode(sha256(convert_to(before_definition,'UTF8')),'hex')<>'f49c4af5a500f5d5ea055adee6fad69cf270d5657ea4e7b6b455524f4e3ea5d5'
 OR encode(sha256(convert_to(before_body,'UTF8')),'hex')<>'07963ab0773a44c5fae4ebe20192412fdd790a8a9cee8204c43c2a20176277be'
 THEN RAISE EXCEPTION 'CHRISTMAS106_WEEKLY_SOURCE_DRIFT';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS106_WEEKLY_ACCESS_DRIFT';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proowner::regrole::text='postgres' AND NOT p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS106_WRAPPER_DRIFT';END IF;
 IF (length(before_definition)-length(replace(before_definition,old_anchor,'')))<>length(old_anchor)
 THEN RAISE EXCEPTION 'CHRISTMAS106_ALLOWLIST_ANCHOR';END IF;
 EXECUTE replace(before_definition,old_anchor,new_anchor);
 SELECT prosrc INTO STRICT after_body FROM pg_proc WHERE oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF replace(after_body,new_anchor,old_anchor) IS DISTINCT FROM before_body
 OR encode(sha256(convert_to(after_body,'UTF8')),'hex')<>'40b5b635155134832e170a59e89bc0dc2f4ddac041efe4cc9a27787e66d5341e'
 THEN RAISE EXCEPTION 'CHRISTMAS106_UNEXPECTED_DELTA';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS106_ACCESS_CHANGED';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}') THEN RAISE EXCEPTION 'CHRISTMAS106_WRAPPER_CHANGED';END IF;
END $christmas106$;
