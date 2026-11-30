\set ON_ERROR_STOP on
BEGIN;
\i /tmp/social-accounts-v508.sql
INSERT INTO social_v508.accounts VALUES ('00000000-0000-0000-0000-000000000001','alice@example.invalid'),('00000000-0000-0000-0000-000000000002','bob@example.invalid'),('00000000-0000-0000-0000-000000000003','carol@example.invalid');
INSERT INTO social_v508.profiles SELECT id,split_part(email,'@',1) FROM social_v508.accounts;
INSERT INTO social_v508.preferences(owner) SELECT id FROM social_v508.accounts;
SET ROLE social_client_v508;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM social_v508.profiles)<>3 THEN RAISE EXCEPTION 'profile discovery'; END IF;
 IF (SELECT count(*) FROM social_v508.preferences)<>1 THEN RAISE EXCEPTION 'preferences leak'; END IF;
 BEGIN PERFORM email FROM social_v508.accounts; RAISE EXCEPTION 'email leak'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 INSERT INTO social_v508.friendships(sender,recipient) VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002');
 UPDATE social_v508.friendships SET accepted=true;
 IF EXISTS(SELECT 1 FROM social_v508.friendships WHERE accepted) THEN RAISE EXCEPTION 'sender accepted own request'; END IF;
 BEGIN INSERT INTO social_v508.friendships(sender,recipient,accepted) VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003',true); RAISE EXCEPTION 'accepted insert'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000002',true);
UPDATE social_v508.friendships SET accepted=true;
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM social_v508.friendships WHERE accepted) THEN RAISE EXCEPTION 'recipient accept failed'; END IF; END $$;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000003',true);
DO $$ BEGIN IF EXISTS(SELECT 1 FROM social_v508.friendships) THEN RAISE EXCEPTION 'unrelated relationship leak'; END IF; END $$;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000002',true);
INSERT INTO social_v508.blocks VALUES ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001');
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM social_v508.profiles WHERE pseudo='bob') OR EXISTS(SELECT 1 FROM social_v508.friendships) THEN RAISE EXCEPTION 'block leak'; END IF;
END $$;
RESET ROLE;
SET ROLE social_anon_v508;
DO $$ BEGIN BEGIN PERFORM id FROM social_v508.profiles; RAISE EXCEPTION 'anon leak'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;
RESET ROLE;
ROLLBACK;
\echo PASS social RLS multiple users and anonymous
