-- Register only the three new games. Existing auth, commerce, quota and score rules stay byte-identical.
DO $kitchen131$
DECLARE source_before text; source_after text;
BEGIN
 source_before := pg_get_functiondef('meadow_littles_private.weekly(text,jsonb)'::regprocedure);
 IF encode(sha256(source_before::bytea),'hex') <> '2f2633983ab64a207a406c0e4609aa0413fcb68bdad5c62fbf57fb950aaa58fc' THEN RAISE EXCEPTION 'Littles weekly source changed; re-review before registration'; END IF;
 source_after := replace(source_before, $$'kitchen_cakes','kitchen_toast','kitchen_recipes'$$, $$'kitchen_cakes','kitchen_toast','kitchen_recipes','kitchen_pancakes','kitchen_pizza','kitchen_sandwiches'$$);
 IF source_after = source_before OR replace(source_after, $$'kitchen_cakes','kitchen_toast','kitchen_recipes','kitchen_pancakes','kitchen_pizza','kitchen_sandwiches'$$, $$'kitchen_cakes','kitchen_toast','kitchen_recipes'$$) <> source_before THEN RAISE EXCEPTION 'Unexpected game registration delta'; END IF;
 EXECUTE source_after;
 IF pg_get_functiondef('meadow_littles_private.weekly(text,jsonb)'::regprocedure) <> source_after THEN RAISE EXCEPTION 'Unexpected function canonicalization'; END IF;
END;
$kitchen131$;
