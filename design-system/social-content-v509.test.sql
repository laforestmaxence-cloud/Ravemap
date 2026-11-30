\set ON_ERROR_STOP on
BEGIN;
\i /tmp/social-accounts-v508.sql
\i /tmp/social-content-v509.sql
INSERT INTO social_v508.accounts VALUES ('00000000-0000-0000-0000-000000000001','a@example.invalid'),('00000000-0000-0000-0000-000000000002','b@example.invalid'),('00000000-0000-0000-0000-000000000003','c@example.invalid');
INSERT INTO social_v508.preferences(owner) SELECT id FROM social_v508.accounts;
INSERT INTO social_v508.friendships VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',true);
INSERT INTO social_v508.publications VALUES ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','private','private'),('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','friends','friends'),('10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','public','public');
INSERT INTO social_v508.notifications VALUES ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','activity','10000000-0000-0000-0000-000000000002',false);
SET ROLE social_client_v508;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000002',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM social_v508.publications)<>2 THEN RAISE EXCEPTION 'friend visibility'; END IF;
 IF (SELECT count(*) FROM social_v508.notifications)<>1 THEN RAISE EXCEPTION 'notification visibility'; END IF;
 UPDATE social_v508.publications SET body='attack';
 IF EXISTS(SELECT 1 FROM social_v508.publications WHERE body='attack') THEN RAISE EXCEPTION 'foreign update'; END IF;
 UPDATE social_v508.preferences SET activity=false;
 IF EXISTS(SELECT 1 FROM social_v508.notifications) THEN RAISE EXCEPTION 'preference leak'; END IF;
 UPDATE social_v508.preferences SET activity=true;
END $$;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000003',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM social_v508.publications)<>1 THEN RAISE EXCEPTION 'public visibility'; END IF;
 IF EXISTS(SELECT 1 FROM social_v508.notifications) THEN RAISE EXCEPTION 'recipient leak'; END IF;
END $$;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000002',true);
INSERT INTO social_v508.blocks VALUES ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001');
DO $$ BEGIN IF EXISTS(SELECT 1 FROM social_v508.publications) OR EXISTS(SELECT 1 FROM social_v508.notifications) THEN RAISE EXCEPTION 'blocked content leak'; END IF; END $$;
DELETE FROM social_v508.blocks;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM social_v508.friendships) OR (SELECT count(*) FROM social_v508.publications)<>1 THEN RAISE EXCEPTION 'unblock resurrects friendship'; END IF; END $$;

RESET ROLE;
INSERT INTO social_v508.memories(id,owner,visibility,caption) VALUES ('30000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','private','hidden'),('30000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','friends','friends'),('30000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','public','public');
INSERT INTO social_v508.visited_places(id,owner,visibility,city) VALUES ('30000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','private','hidden'),('30000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','friends','friends'),('30000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','public','public');
INSERT INTO social_v508.participations(id,owner,visibility,event_id) VALUES ('30000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','private','hidden'),('30000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','friends','friends'),('30000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','public','public');
SET ROLE social_client_v508;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000003',true);
DO $ BEGIN
 IF (SELECT count(*) FROM social_v508.memories)<>1 THEN RAISE EXCEPTION 'memories visibility'; END IF;
 IF (SELECT count(*) FROM social_v508.visited_places)<>1 THEN RAISE EXCEPTION 'visited_places visibility'; END IF;
 IF (SELECT count(*) FROM social_v508.participations)<>1 THEN RAISE EXCEPTION 'participations visibility'; END IF;
END $;
RESET ROLE;
SET ROLE social_client_v508;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
 INSERT INTO social_v508.publications(id,owner,body) VALUES ('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','new');
 IF NOT EXISTS(SELECT 1 FROM social_v508.publications WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='private') THEN RAISE EXCEPTION 'publications insert/default'; END IF;
 UPDATE social_v508.publications SET visibility='public' WHERE id='40000000-0000-0000-0000-000000000001';
 IF NOT EXISTS(SELECT 1 FROM social_v508.publications WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='public') THEN RAISE EXCEPTION 'publications update'; END IF;
 DELETE FROM social_v508.publications WHERE id='40000000-0000-0000-0000-000000000001';
 IF EXISTS(SELECT 1 FROM social_v508.publications WHERE id='40000000-0000-0000-0000-000000000001') THEN RAISE EXCEPTION 'publications delete'; END IF;
 END $$;
DO $$ BEGIN
 INSERT INTO social_v508.memories(id,owner,caption) VALUES ('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','new');
 IF NOT EXISTS(SELECT 1 FROM social_v508.memories WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='private') THEN RAISE EXCEPTION 'memories insert/default'; END IF;
 UPDATE social_v508.memories SET visibility='public' WHERE id='40000000-0000-0000-0000-000000000001';
 IF NOT EXISTS(SELECT 1 FROM social_v508.memories WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='public') THEN RAISE EXCEPTION 'memories update'; END IF;
 DELETE FROM social_v508.memories WHERE id='40000000-0000-0000-0000-000000000001';
 IF EXISTS(SELECT 1 FROM social_v508.memories WHERE id='40000000-0000-0000-0000-000000000001') THEN RAISE EXCEPTION 'memories delete'; END IF;
 END $$;
DO $$ BEGIN
 INSERT INTO social_v508.visited_places(id,owner,city) VALUES ('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','new');
 IF NOT EXISTS(SELECT 1 FROM social_v508.visited_places WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='private') THEN RAISE EXCEPTION 'visited_places insert/default'; END IF;
 UPDATE social_v508.visited_places SET visibility='public' WHERE id='40000000-0000-0000-0000-000000000001';
 IF NOT EXISTS(SELECT 1 FROM social_v508.visited_places WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='public') THEN RAISE EXCEPTION 'visited_places update'; END IF;
 DELETE FROM social_v508.visited_places WHERE id='40000000-0000-0000-0000-000000000001';
 IF EXISTS(SELECT 1 FROM social_v508.visited_places WHERE id='40000000-0000-0000-0000-000000000001') THEN RAISE EXCEPTION 'visited_places delete'; END IF;
 END $$;
DO $$ BEGIN
 INSERT INTO social_v508.participations(id,owner,event_id) VALUES ('40000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','new');
 IF NOT EXISTS(SELECT 1 FROM social_v508.participations WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='private') THEN RAISE EXCEPTION 'participations insert/default'; END IF;
 UPDATE social_v508.participations SET visibility='public' WHERE id='40000000-0000-0000-0000-000000000001';
 IF NOT EXISTS(SELECT 1 FROM social_v508.participations WHERE id='40000000-0000-0000-0000-000000000001' AND visibility='public') THEN RAISE EXCEPTION 'participations update'; END IF;
 DELETE FROM social_v508.participations WHERE id='40000000-0000-0000-0000-000000000001';
 IF EXISTS(SELECT 1 FROM social_v508.participations WHERE id='40000000-0000-0000-0000-000000000001') THEN RAISE EXCEPTION 'participations delete'; END IF;
 END $$;
RESET ROLE;
RESET ROLE;
INSERT INTO social_v508.friendships(sender,recipient,accepted) VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002',false);
INSERT INTO social_v508.notifications(id,recipient,actor,kind) VALUES ('50000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','friend');
SET ROLE social_client_v508;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000002',true);
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM social_v508.notifications WHERE kind='friend') THEN RAISE EXCEPTION 'missing pending notification'; END IF; END $$;
UPDATE social_v508.friendships SET accepted=true;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM social_v508.notifications WHERE kind='friend') THEN RAISE EXCEPTION 'accepted request notification leak'; END IF; END $$;
RESET ROLE;
INSERT INTO social_v508.invitations VALUES ('60000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','event-demo');
INSERT INTO social_v508.notifications(id,recipient,actor,kind,invitation_id) VALUES ('50000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','invite','60000000-0000-0000-0000-000000000001');
SET ROLE social_client_v508;
SELECT set_config('test.social_uid','00000000-0000-0000-0000-000000000002',true);
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM social_v508.notifications WHERE kind='invite') THEN RAISE EXCEPTION 'missing invite'; END IF; END $$;
DELETE FROM social_v508.friendships;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM social_v508.notifications WHERE kind='invite') THEN RAISE EXCEPTION 'revoked invite leak'; END IF; END $$;
RESET ROLE;
ROLLBACK;
\echo PASS social content RLS visibility, preferences and block revocation
