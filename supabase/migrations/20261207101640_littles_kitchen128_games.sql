-- Add only the three kitchen completed-round IDs. No activation, new account,
-- entitlement, ad, allowance, reward arithmetic or saved-progress changes.
DO $kitchen128$
DECLARE before_definition text; before_body text; after_body text;
 old_anchor constant text := '''farm_cookies'',''farm_train'',''farm_bells''';
 new_anchor constant text := '''farm_cookies'',''farm_train'',''farm_bells'',''kitchen_cakes'',''kitchen_toast'',''kitchen_recipes''';
BEGIN
 SELECT pg_get_functiondef(p.oid),p.prosrc INTO STRICT before_definition,before_body
 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF encode(sha256(convert_to(before_definition,'UTF8')),'hex')<>'4268350a11c60b05608389ae74e265a84bb5276bf81dff9b87a492dafd116b34'
 THEN RAISE EXCEPTION 'KITCHEN128_WEEKLY_SOURCE_DRIFT'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}')
 THEN RAISE EXCEPTION 'KITCHEN128_WEEKLY_ACCESS_DRIFT'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proowner::regrole::text='postgres' AND NOT p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}')
 THEN RAISE EXCEPTION 'KITCHEN128_WRAPPER_DRIFT'; END IF;
 IF (length(before_definition)-length(replace(before_definition,old_anchor,'')))<>length(old_anchor)
 THEN RAISE EXCEPTION 'KITCHEN128_ALLOWLIST_ANCHOR'; END IF;
 EXECUTE replace(before_definition,old_anchor,new_anchor);
 SELECT prosrc INTO STRICT after_body FROM pg_proc WHERE oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure;
 IF replace(after_body,new_anchor,old_anchor) IS DISTINCT FROM before_body
 THEN RAISE EXCEPTION 'KITCHEN128_UNEXPECTED_DELTA'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='meadow_littles_private.weekly(text,jsonb)'::regprocedure
 AND p.proowner::regrole::text='postgres' AND p.prosecdef AND p.proconfig=ARRAY['search_path=""']
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres}')
 THEN RAISE EXCEPTION 'KITCHEN128_ACCESS_CHANGED'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid='public.meadow_littles_weekly(text,jsonb)'::regprocedure
 AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex')='e1880a0dbe3d6ec48c1b03e943a9ec630e93d5339f083335deba79455431c3dd'
 AND p.proacl::text='{postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres}')
 THEN RAISE EXCEPTION 'KITCHEN128_WRAPPER_CHANGED'; END IF;
END $kitchen128$;
