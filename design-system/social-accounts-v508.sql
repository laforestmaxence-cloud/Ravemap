-- Isolated PostgreSQL prototype. Not a Supabase migration.
CREATE SCHEMA social_v508;
CREATE ROLE social_client_v508 NOLOGIN;
CREATE ROLE social_anon_v508 NOLOGIN;
CREATE TABLE social_v508.accounts(id uuid PRIMARY KEY,email text NOT NULL);
CREATE TABLE social_v508.profiles(id uuid PRIMARY KEY REFERENCES social_v508.accounts(id),pseudo text NOT NULL CHECK(pseudo ~ '^[a-z0-9_]{3,30}$'),UNIQUE(pseudo));
CREATE TABLE social_v508.friendships(sender uuid REFERENCES social_v508.accounts(id),recipient uuid REFERENCES social_v508.accounts(id),accepted boolean NOT NULL DEFAULT false,PRIMARY KEY(sender,recipient),CHECK(sender<>recipient));
CREATE UNIQUE INDEX friendship_pair ON social_v508.friendships(least(sender,recipient),greatest(sender,recipient));
CREATE TABLE social_v508.blocks(owner uuid REFERENCES social_v508.accounts(id),target uuid REFERENCES social_v508.accounts(id),PRIMARY KEY(owner,target),CHECK(owner<>target));
CREATE TABLE social_v508.preferences(owner uuid PRIMARY KEY REFERENCES social_v508.accounts(id),friend boolean NOT NULL DEFAULT true,invite boolean NOT NULL DEFAULT true,activity boolean NOT NULL DEFAULT true);
-- Test-only identity adapter. Replace with trusted auth.uid() before deployment.
CREATE FUNCTION social_v508.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.social_uid',true),'')::uuid$$;
CREATE FUNCTION social_v508.blocked(a uuid,b uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$SELECT CASE WHEN social_v508.uid() IN(a,b) THEN EXISTS(SELECT 1 FROM social_v508.blocks WHERE (owner=a AND target=b) OR (owner=b AND target=a)) ELSE true END$$;
REVOKE ALL ON FUNCTION social_v508.blocked(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION social_v508.blocked(uuid,uuid) TO social_client_v508;
ALTER TABLE social_v508.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_v508.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_v508.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_v508.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_v508.preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY profile_read ON social_v508.profiles FOR SELECT TO social_client_v508 USING(social_v508.uid() IS NOT NULL AND NOT social_v508.blocked(social_v508.uid(),id));
CREATE POLICY profile_update ON social_v508.profiles FOR UPDATE TO social_client_v508 USING(id=social_v508.uid()) WITH CHECK(id=social_v508.uid());
CREATE POLICY friend_read ON social_v508.friendships FOR SELECT TO social_client_v508 USING(social_v508.uid() IN(sender,recipient) AND NOT social_v508.blocked(sender,recipient));
CREATE POLICY friend_insert ON social_v508.friendships FOR INSERT TO social_client_v508 WITH CHECK(sender=social_v508.uid() AND NOT accepted AND NOT social_v508.blocked(sender,recipient));
CREATE POLICY friend_accept ON social_v508.friendships FOR UPDATE TO social_client_v508 USING(recipient=social_v508.uid() AND NOT accepted AND NOT social_v508.blocked(sender,recipient)) WITH CHECK(recipient=social_v508.uid() AND accepted AND NOT social_v508.blocked(sender,recipient));
CREATE POLICY friend_delete ON social_v508.friendships FOR DELETE TO social_client_v508 USING(social_v508.uid() IN(sender,recipient));
CREATE POLICY block_owner ON social_v508.blocks FOR ALL TO social_client_v508 USING(owner=social_v508.uid()) WITH CHECK(owner=social_v508.uid());
CREATE POLICY pref_owner ON social_v508.preferences FOR ALL TO social_client_v508 USING(owner=social_v508.uid()) WITH CHECK(owner=social_v508.uid());
GRANT USAGE ON SCHEMA social_v508 TO social_client_v508,social_anon_v508;
GRANT SELECT ON social_v508.profiles TO social_client_v508;
GRANT UPDATE(pseudo) ON social_v508.profiles TO social_client_v508;
GRANT SELECT,INSERT,DELETE ON social_v508.friendships TO social_client_v508;
GRANT UPDATE(accepted) ON social_v508.friendships TO social_client_v508;
GRANT SELECT,INSERT,DELETE ON social_v508.blocks TO social_client_v508;
GRANT SELECT,INSERT,UPDATE,DELETE ON social_v508.preferences TO social_client_v508;
-- accounts intentionally has no client grants or policies.

-- Serialize mutations of a pair and revoke the relationship on block.
CREATE FUNCTION social_v508.pair_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a uuid; b uuid;
BEGIN
 IF TG_TABLE_NAME='blocks' THEN a:=NEW.owner; b:=NEW.target; ELSE a:=NEW.sender; b:=NEW.recipient; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(least(a,b)::text||greatest(a,b)::text,0));
 IF TG_TABLE_NAME='blocks' THEN
 DELETE FROM social_v508.friendships WHERE (sender=a AND recipient=b) OR (sender=b AND recipient=a);
 ELSE
 IF EXISTS(SELECT 1 FROM social_v508.blocks WHERE (owner=a AND target=b) OR (owner=b AND target=a)) THEN RAISE EXCEPTION 'relationship unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION social_v508.pair_guard() FROM PUBLIC;
CREATE TRIGGER revoke_friend_on_block AFTER INSERT ON social_v508.blocks FOR EACH ROW EXECUTE FUNCTION social_v508.pair_guard();
CREATE TRIGGER guard_friend BEFORE INSERT OR UPDATE ON social_v508.friendships FOR EACH ROW EXECUTE FUNCTION social_v508.pair_guard();
