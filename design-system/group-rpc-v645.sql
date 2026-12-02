-- Disposable fixture only, after group-rls-v642.sql. Not a production migration.
BEGIN;
DO $$ BEGIN IF current_database() <> 'ravemap_group_v642_test' THEN RAISE EXCEPTION 'Disposable database required'; END IF; END $$;
-- Dedicated non-login writer: explicit RLS policies rather than BYPASSRLS.
CREATE ROLE today_group_writer_v645 NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT;
GRANT USAGE ON SCHEMA today_group_v642,auth TO today_group_writer_v645;
GRANT EXECUTE ON FUNCTION auth.uid() TO today_group_writer_v645;
GRANT SELECT,UPDATE ON today_group_v642.groups TO today_group_writer_v645;
GRANT SELECT,INSERT,DELETE ON today_group_v642.members TO today_group_writer_v645;
GRANT SELECT ON today_group_v642.choices TO today_group_writer_v645;
GRANT SELECT,INSERT,UPDATE ON today_group_v642.invitations TO today_group_writer_v645;
GRANT SELECT,INSERT,UPDATE,DELETE ON today_group_v642.votes TO today_group_writer_v645;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['groups','members','choices','invitations','votes'] LOOP
 EXECUTE format('CREATE POLICY writer_internal ON today_group_v642.%I FOR ALL TO today_group_writer_v645 USING (true) WITH CHECK (true)',t);
END LOOP; END $$;
CREATE FUNCTION today_group_v642.mutate_v645(p_group uuid,p_op text,p_revision bigint,p_recipient uuid DEFAULT NULL,p_hash bytea DEFAULT NULL,p_event text DEFAULT NULL,p_ttl integer DEFAULT 3600)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor uuid := auth.uid(); g today_group_v642.groups%ROWTYPE; affected integer;
BEGIN
 IF actor IS NULL OR p_group IS NULL OR p_op IS NULL OR p_op NOT IN ('issue','accept','revoke','remove','vote') THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
 SELECT * INTO g FROM today_group_v642.groups WHERE id=p_group FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
 IF p_op='accept' THEN
  IF p_hash IS NULL OR octet_length(p_hash)<>32 OR EXISTS(SELECT 1 FROM today_group_v642.members WHERE group_id=p_group AND user_id=actor) THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
  UPDATE today_group_v642.invitations SET state='used' WHERE group_id=p_group AND token_hash=p_hash AND recipient_id=actor AND state='pending' AND expires_at>clock_timestamp();
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>1 THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
  INSERT INTO today_group_v642.members VALUES(p_group,actor);
 ELSE
  IF NOT EXISTS(SELECT 1 FROM today_group_v642.members WHERE group_id=p_group AND user_id=actor) OR (p_op IN ('issue','revoke','remove') AND actor<>g.owner_id) THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
  IF p_revision IS DISTINCT FROM g.revision THEN RETURN jsonb_build_object('ok',false,'status',409); END IF;
  CASE p_op
   WHEN 'issue' THEN
    IF p_recipient IS NULL OR p_hash IS NULL OR octet_length(p_hash)<>32 OR p_ttl IS NULL OR p_ttl NOT BETWEEN 1 AND 86400 OR EXISTS(SELECT 1 FROM today_group_v642.members WHERE group_id=p_group AND user_id=p_recipient) THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
    INSERT INTO today_group_v642.invitations VALUES(p_hash,p_group,p_recipient,clock_timestamp()+make_interval(secs=>p_ttl),'pending') ON CONFLICT DO NOTHING;
    GET DIAGNOSTICS affected=ROW_COUNT;
    IF affected<>1 THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
   WHEN 'revoke' THEN
    UPDATE today_group_v642.invitations SET state='revoked' WHERE group_id=p_group AND token_hash=p_hash AND state='pending';
    GET DIAGNOSTICS affected=ROW_COUNT;
    IF affected<>1 THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
   WHEN 'remove' THEN
    IF p_recipient IS NULL OR p_recipient=g.owner_id THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
    DELETE FROM today_group_v642.members WHERE group_id=p_group AND user_id=p_recipient;
    GET DIAGNOSTICS affected=ROW_COUNT;
    IF affected<>1 THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
    UPDATE today_group_v642.invitations SET state='revoked' WHERE group_id=p_group AND recipient_id=p_recipient AND state='pending';
   WHEN 'vote' THEN
    IF p_event IS NULL THEN DELETE FROM today_group_v642.votes WHERE group_id=p_group AND user_id=actor;
    ELSE
     IF NOT EXISTS(SELECT 1 FROM today_group_v642.choices WHERE group_id=p_group AND event_id=p_event) THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
     INSERT INTO today_group_v642.votes VALUES(p_group,actor,p_event) ON CONFLICT(group_id,user_id) DO UPDATE SET event_id=excluded.event_id;
    END IF;
  END CASE;
 END IF;
 UPDATE today_group_v642.groups SET revision=revision+1 WHERE id=p_group RETURNING revision INTO g.revision;
 RETURN jsonb_build_object('ok',true,'status',200,'version',g.revision);
END $$;
-- Hash input is a bearer-equivalent secret in this candidate: production must
-- derive it from a high-entropy raw token in a trusted gateway, never expose it.
GRANT CREATE ON SCHEMA today_group_v642 TO today_group_writer_v645;
ALTER FUNCTION today_group_v642.mutate_v645(uuid,text,bigint,uuid,bytea,text,integer) OWNER TO today_group_writer_v645;
REVOKE CREATE ON SCHEMA today_group_v642 FROM today_group_writer_v645;
REVOKE ALL ON FUNCTION today_group_v642.mutate_v645(uuid,text,bigint,uuid,bytea,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION today_group_v642.mutate_v645(uuid,text,bigint,uuid,bytea,text,integer) TO authenticated;
COMMIT;
