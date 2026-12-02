\set ON_ERROR_STOP on
-- Fresh fixture database only. The V642 test creates schema, auth stub and roles.
\ir group-rls-v642.test.sql
\ir group-rpc-v645.sql
\ir group-token-v646.sql
BEGIN;
INSERT INTO today_group_v642.groups VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011',0);
INSERT INTO today_group_v642.members VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011');
INSERT INTO today_group_v642.choices VALUES ('00000000-0000-0000-0000-000000000001','x');
SET LOCAL ROLE authenticated;
DO $$
DECLARE g constant uuid:='00000000-0000-0000-0000-000000000001'; a constant uuid:='00000000-0000-0000-0000-000000000011'; b constant uuid:='00000000-0000-0000-0000-000000000012'; c constant uuid:='00000000-0000-0000-0000-000000000013'; r jsonb; tok text; tok2 text;
BEGIN
 PERFORM set_config('request.jwt.claim.sub',a::text,true);
 r:=today_group_v642.mutate_token_v646(g,'issue',0,b); tok:=r->>'token';
 IF r->>'status' IS DISTINCT FROM '200' OR tok IS NULL OR tok !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Issue failed'; END IF;
 BEGIN PERFORM today_group_v642.mutate_v645(g,'issue',1,c,sha256(decode(tok,'hex'))); RAISE EXCEPTION 'Raw hash RPC exposed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('request.jwt.claim.sub',c::text,true);
 IF today_group_v642.mutate_token_v646(g,'accept',NULL,NULL,tok)->>'status' IS DISTINCT FROM '403' THEN RAISE EXCEPTION 'Wrong recipient accepted'; END IF;
 PERFORM set_config('request.jwt.claim.sub',b::text,true);
 IF today_group_v642.mutate_token_v646(g,'accept',NULL,NULL,tok)->>'status' IS DISTINCT FROM '200' THEN RAISE EXCEPTION 'Accept failed'; END IF;
 IF today_group_v642.mutate_token_v646(g,'accept',NULL,NULL,tok)->>'status' IS DISTINCT FROM '403' THEN RAISE EXCEPTION 'Replay accepted'; END IF;
 IF today_group_v642.mutate_token_v646(g,'vote',1,NULL,NULL,'x')->>'status' IS DISTINCT FROM '409' THEN RAISE EXCEPTION 'Stale vote accepted'; END IF;
 IF today_group_v642.mutate_token_v646(g,'vote',2,NULL,NULL,'x')->>'status' IS DISTINCT FROM '200' THEN RAISE EXCEPTION 'Vote failed'; END IF;
 IF today_group_v642.mutate_token_v646(g,'remove',3,a)->>'status' IS DISTINCT FROM '403' THEN RAISE EXCEPTION 'Non-owner remove'; END IF;
 PERFORM set_config('request.jwt.claim.sub',a::text,true);
 r:=today_group_v642.mutate_token_v646(g,'issue',3,c); tok2:=r->>'token';
 IF r->>'status' IS DISTINCT FROM '200' OR tok2 IS NULL OR tok2=tok THEN RAISE EXCEPTION 'Second issue failed'; END IF;
 IF today_group_v642.mutate_token_v646(g,'revoke',4,NULL,tok2)->>'status' IS DISTINCT FROM '200' THEN RAISE EXCEPTION 'Revoke failed'; END IF;
 IF today_group_v642.mutate_token_v646(g,'remove',5,b)->>'status' IS DISTINCT FROM '200' THEN RAISE EXCEPTION 'Remove failed'; END IF;
 PERFORM set_config('request.jwt.claim.sub',b::text,true);
 IF today_group_v642.mutate_token_v646(g,'vote',6,NULL,NULL,'x')->>'status' IS DISTINCT FROM '403' THEN RAISE EXCEPTION 'Removed member vote allowed'; END IF;
 PERFORM set_config('request.jwt.claim.sub',c::text,true);
 IF today_group_v642.mutate_token_v646(g,'accept',NULL,NULL,tok2)->>'status' IS DISTINCT FROM '403' THEN RAISE EXCEPTION 'Revoked token accepted'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF EXISTS(SELECT FROM today_group_v642.votes) THEN RAISE EXCEPTION 'Vote cascade failed'; END IF;
 IF (SELECT revision FROM today_group_v642.groups)<>6 THEN RAISE EXCEPTION 'Unexpected revision'; END IF;
END $$;
ROLLBACK;
\echo PASS group RPC fixture
