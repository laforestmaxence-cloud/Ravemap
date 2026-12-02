\set ON_ERROR_STOP on
-- Run as fixture superuser in a NEW disposable database of the exact name below.
DO $guard$
BEGIN
 IF current_database()<>'ravemap_group_v642_test' THEN RAISE EXCEPTION 'Disposable database required'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname IN ('anon','authenticated') AND (rolsuper OR rolbypassrls)) THEN RAISE EXCEPTION 'Unsafe fixture roles'; END IF;
END $guard$;
CREATE SCHEMA auth;
-- Test-only identity stub; not real JWT verification, never install in Supabase.
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
REVOKE ALL ON FUNCTION auth.uid() FROM PUBLIC;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
\ir group-rls-v642.sql
BEGIN;
INSERT INTO today_group_v642.groups VALUES
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011',0),
 ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000013',0);
INSERT INTO today_group_v642.members VALUES
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011'),
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000012'),
 ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000013');
INSERT INTO today_group_v642.choices VALUES
 ('00000000-0000-0000-0000-000000000001','x'),('00000000-0000-0000-0000-000000000002','y');
INSERT INTO today_group_v642.votes VALUES
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','x'),
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000012','x');
INSERT INTO today_group_v642.invitations VALUES (decode(repeat('ab',32),'hex'),'00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000013',now()+interval '1 hour','pending');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
DO $$
BEGIN
 IF (SELECT count(*) FROM today_group_v642.groups)<>1 OR (SELECT count(*) FROM today_group_v642.choices)<>1 OR (SELECT count(*) FROM today_group_v642.members)<>1 OR (SELECT count(*) FROM today_group_v642.votes)<>1 THEN RAISE EXCEPTION 'Cross-group or individual vote leak'; END IF;
 IF EXISTS(SELECT FROM today_group_v642.groups WHERE id='00000000-0000-0000-0000-000000000002') THEN RAISE EXCEPTION 'Foreign group exposed'; END IF;
 BEGIN PERFORM * FROM today_group_v642.invitations; RAISE EXCEPTION 'Invitation visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE today_group_v642.groups SET revision=99; RAISE EXCEPTION 'Write allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN DELETE FROM today_group_v642.votes; RAISE EXCEPTION 'Vote delete allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
DELETE FROM today_group_v642.members WHERE user_id='00000000-0000-0000-0000-000000000012';
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF EXISTS(SELECT FROM today_group_v642.groups) OR EXISTS(SELECT FROM today_group_v642.choices) OR EXISTS(SELECT FROM today_group_v642.votes) THEN RAISE EXCEPTION 'Revoked member sees state'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$ BEGIN IF EXISTS(SELECT FROM today_group_v642.groups) THEN RAISE EXCEPTION 'Unauthenticated identity sees state'; END IF; END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN PERFORM * FROM today_group_v642.groups; RAISE EXCEPTION 'Anonymous read allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
ROLLBACK;
\echo PASS group RLS fixture (read isolation, no token access or client mutation, revocation)
