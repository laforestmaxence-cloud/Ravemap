-- C08 read-only PostgreSQL schema candidate. Never apply to a live project.
BEGIN;
DO $guard$
BEGIN
 IF current_database() <> 'ravemap_group_v642_test' THEN
  RAISE EXCEPTION 'Disposable group database required';
 END IF;
END $guard$;
CREATE SCHEMA today_group_v642;
REVOKE ALL ON SCHEMA today_group_v642 FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA today_group_v642 TO authenticated;
CREATE TABLE today_group_v642.groups (
 id uuid PRIMARY KEY, owner_id uuid NOT NULL, revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0)
);
CREATE TABLE today_group_v642.members (
 group_id uuid NOT NULL REFERENCES today_group_v642.groups(id) ON DELETE CASCADE,
 user_id uuid NOT NULL, PRIMARY KEY (group_id,user_id)
);
CREATE TABLE today_group_v642.choices (
 group_id uuid NOT NULL REFERENCES today_group_v642.groups(id) ON DELETE CASCADE,
 event_id text NOT NULL CHECK (length(event_id) BETWEEN 1 AND 300), PRIMARY KEY (group_id,event_id)
);
CREATE TABLE today_group_v642.invitations (
 token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash)=32),
 group_id uuid NOT NULL REFERENCES today_group_v642.groups(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL, expires_at timestamptz NOT NULL,
 state text NOT NULL CHECK (state IN ('pending','used','revoked'))
);
CREATE TABLE today_group_v642.votes (
 group_id uuid NOT NULL, user_id uuid NOT NULL, event_id text NOT NULL,
 PRIMARY KEY (group_id,user_id),
 FOREIGN KEY (group_id,user_id) REFERENCES today_group_v642.members(group_id,user_id) ON DELETE CASCADE,
 FOREIGN KEY (group_id,event_id) REFERENCES today_group_v642.choices(group_id,event_id) ON DELETE CASCADE
);
DO $rls$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['groups','members','choices','invitations','votes'] LOOP
  EXECUTE format('ALTER TABLE today_group_v642.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE today_group_v642.%I FORCE ROW LEVEL SECURITY',t);
 END LOOP;
END $rls$;
REVOKE ALL ON ALL TABLES IN SCHEMA today_group_v642 FROM PUBLIC, anon, authenticated;
GRANT SELECT ON today_group_v642.groups,today_group_v642.members,today_group_v642.choices,today_group_v642.votes TO authenticated;
CREATE POLICY member_self ON today_group_v642.members FOR SELECT TO authenticated
 USING (user_id=(SELECT auth.uid()));
CREATE POLICY group_member ON today_group_v642.groups FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM today_group_v642.members m WHERE m.group_id=groups.id AND m.user_id=(SELECT auth.uid())));
CREATE POLICY choice_member ON today_group_v642.choices FOR SELECT TO authenticated
 USING (EXISTS (SELECT 1 FROM today_group_v642.members m WHERE m.group_id=choices.group_id AND m.user_id=(SELECT auth.uid())));
CREATE POLICY vote_self ON today_group_v642.votes FOR SELECT TO authenticated
 USING (user_id=(SELECT auth.uid()) AND EXISTS (SELECT 1 FROM today_group_v642.members m WHERE m.group_id=votes.group_id AND m.user_id=(SELECT auth.uid())));
-- No direct invitation access, client writes, aggregate RPC or privileged function.
-- Future trusted writer must atomically lock the group revision and check auth.uid().
COMMIT;
