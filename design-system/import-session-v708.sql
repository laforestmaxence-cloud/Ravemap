-- Disposable synthetic operator sessions. Not a production migration.
BEGIN;
CREATE TABLE b05_stage.session708(
 session_id uuid PRIMARY KEY, operator_id text NOT NULL CHECK(operator_id ~ '^fixture-[a-z0-9-]{1,60}$'),
 token_hash text NOT NULL UNIQUE CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 scope text NOT NULL CHECK(scope IN ('read','action')),
 issued_at timestamptz NOT NULL, expires_at timestamptz NOT NULL CHECK(expires_at>issued_at),
 revoked_at timestamptz CHECK(revoked_at>=issued_at));
CREATE TABLE b05_stage.action708(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 session_id uuid NOT NULL REFERENCES b05_stage.session708,
 ticket text NOT NULL REFERENCES b05_stage.queue706,
 attempt integer NOT NULL CHECK(attempt BETWEEN 1 AND 100),
 outcome text NOT NULL CHECK(outcome IN ('committed','refused')),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp());
REVOKE ALL ON b05_stage.session708,b05_stage.action708 FROM PUBLIC;
CREATE FUNCTION b05_stage.issue708(s uuid,op text,h text,permission text,ttl integer) RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE n timestamptz;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR ttl IS NULL OR ttl NOT BETWEEN 1 AND 900 THEN RAISE EXCEPTION 'Invalid session issuance' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 IF (SELECT count(*) FROM b05_stage.session708)>=128 THEN RAISE EXCEPTION 'Session capacity' USING ERRCODE='23514'; END IF;
 n:=clock_timestamp();
 INSERT INTO b05_stage.session708 VALUES(s,op,h,permission,n,n+make_interval(secs=>ttl),NULL);
 RETURN s;
END $$;
-- Shared lock with the B05 writer: a completed revocation fences a later commit.
CREATE FUNCTION b05_stage.require708(h text,permission text) RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s b05_stage.session708%ROWTYPE;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(h,'') !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO s FROM b05_stage.session708 WHERE token_hash=h;
 IF NOT FOUND OR s.scope IS DISTINCT FROM permission OR s.revoked_at IS NOT NULL OR clock_timestamp()>=s.expires_at THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF;
 RETURN s.session_id;
END $$;
CREATE FUNCTION b05_stage.revoke708(s uuid) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Invalid isolation' USING ERRCODE='40001'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 UPDATE b05_stage.session708 SET revoked_at=clock_timestamp() WHERE session_id=s AND revoked_at IS NULL;
 RETURN FOUND;
END $$;
CREATE FUNCTION b05_stage.close708(h text) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s uuid;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(h,'') !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Session denied' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT session_id INTO s FROM b05_stage.session708 WHERE token_hash=h;
 IF NOT FOUND THEN RETURN false; END IF;
 RETURN b05_stage.revoke708(s);
END $$;
CREATE FUNCTION b05_stage.status708(h text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM b05_stage.require708(h,'read'); RETURN b05_stage.status707();
END $$;
CREATE FUNCTION b05_stage.snapshot708(h text,t text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM b05_stage.require708(h,'action'); RETURN b05_stage.snapshot706(t);
END $$;
CREATE FUNCTION b05_stage.finish708(h text,p jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s uuid; result jsonb;
BEGIN
 s:=b05_stage.require708(h,'action');
 IF (SELECT count(*) FROM b05_stage.action708)>=4096 THEN RAISE EXCEPTION 'Action journal capacity' USING ERRCODE='23514'; END IF;
 result:=b05_stage.finish706(p);
 INSERT INTO b05_stage.action708(session_id,ticket,attempt,outcome) VALUES(s,result->>'ticket',(result->>'attempts')::integer,result->>'state');
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION b05_stage.issue708(uuid,text,text,text,integer),b05_stage.require708(text,text),b05_stage.revoke708(uuid),b05_stage.close708(text),b05_stage.status708(text),b05_stage.snapshot708(text,text),b05_stage.finish708(text,jsonb) FROM PUBLIC;
CREATE ROLE b05_session_admin708 NOLOGIN;
CREATE ROLE b05_session_gateway708 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_session_admin708,b05_session_gateway708;
GRANT EXECUTE ON FUNCTION b05_stage.issue708(uuid,text,text,text,integer),b05_stage.revoke708(uuid) TO b05_session_admin708;
GRANT EXECUTE ON FUNCTION b05_stage.close708(text),b05_stage.status708(text),b05_stage.snapshot708(text,text),b05_stage.finish708(text,jsonb) TO b05_session_gateway708;
COMMIT;
