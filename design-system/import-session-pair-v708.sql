-- Fixture-only paired operator sessions. Never install on the active database.
BEGIN;
CREATE TABLE b05_stage.pair708(
 read_id uuid PRIMARY KEY REFERENCES b05_stage.session708,
 action_id uuid NOT NULL UNIQUE REFERENCES b05_stage.session708,
 CHECK(read_id<>action_id));
REVOKE ALL ON b05_stage.pair708 FROM PUBLIC;
CREATE FUNCTION b05_stage.issue_pair708(r uuid,a uuid,op text,rh text,ah text,ttl integer) RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM b05_stage.issue708(r,op,rh,'read',ttl);
 PERFORM b05_stage.issue708(a,op,ah,'action',ttl);
 INSERT INTO b05_stage.pair708 VALUES(r,a); RETURN r;
END $$;
CREATE FUNCTION b05_stage.require_pair708(rh text,ah text DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE r uuid; a uuid;
BEGIN
 r:=b05_stage.require708(rh,'read');
 SELECT action_id INTO a FROM b05_stage.pair708 WHERE read_id=r;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM b05_stage.session708 WHERE session_id=a AND scope='action' AND revoked_at IS NULL AND expires_at>clock_timestamp()) THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF;
 IF ah IS NOT NULL AND b05_stage.require708(ah,'action') IS DISTINCT FROM a THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF;
 RETURN r;
END $$;
CREATE FUNCTION b05_stage.close_pair708(rh text) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE r uuid; a uuid;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(rh,'') !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT p.read_id,p.action_id INTO r,a FROM b05_stage.pair708 p JOIN b05_stage.session708 s ON s.session_id=p.read_id WHERE s.token_hash=rh;
 IF NOT FOUND THEN RETURN false; END IF;
 PERFORM b05_stage.revoke708(r); PERFORM b05_stage.revoke708(a); RETURN true;
END $$;
CREATE FUNCTION b05_stage.pair_status708(rh text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN PERFORM b05_stage.require_pair708(rh); RETURN b05_stage.status707(); END $$;
CREATE FUNCTION b05_stage.pair_snapshot708(rh text,ah text,t text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN IF ah IS NULL THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF; PERFORM b05_stage.require_pair708(rh,ah); RETURN b05_stage.snapshot706(t); END $$;
CREATE FUNCTION b05_stage.pair_finish708(rh text,ah text,p jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s jsonb;
BEGIN
 IF ah IS NULL THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF;
 PERFORM b05_stage.require_pair708(rh,ah);
 s:=b05_stage.summary706(p->>'ticket');
 IF s->>'state'='committed' THEN RETURN s; END IF;
 RETURN b05_stage.finish708(ah,p);
END $$;
REVOKE ALL ON FUNCTION b05_stage.issue_pair708(uuid,uuid,text,text,text,integer),b05_stage.require_pair708(text,text),b05_stage.close_pair708(text),b05_stage.pair_status708(text),b05_stage.pair_snapshot708(text,text,text),b05_stage.pair_finish708(text,text,jsonb) FROM PUBLIC;
CREATE ROLE b05_pair_gateway708 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_pair_gateway708;
GRANT EXECUTE ON FUNCTION b05_stage.issue_pair708(uuid,uuid,text,text,text,integer) TO b05_session_admin708;
GRANT EXECUTE ON FUNCTION b05_stage.require_pair708(text,text),b05_stage.close_pair708(text),b05_stage.pair_status708(text),b05_stage.pair_snapshot708(text,text,text),b05_stage.pair_finish708(text,text,jsonb) TO b05_pair_gateway708;
COMMIT;
