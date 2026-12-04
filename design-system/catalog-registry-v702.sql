-- Disposable B05 candidate. Not a production migration.
BEGIN;
CREATE FUNCTION b05_stage.iso702(v timestamptz) RETURNS text LANGUAGE plpgsql STABLE STRICT SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF NOT isfinite(v) OR v<>date_trunc('milliseconds',v) OR extract(year FROM v AT TIME ZONE 'UTC') NOT BETWEEN 1 AND 9999 THEN RAISE EXCEPTION 'Unsupported timestamp precision/range'; END IF;
 RETURN to_char(v AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
END $$;
REVOKE ALL ON FUNCTION b05_stage.iso702(timestamptz) FROM PUBLIC;
CREATE VIEW b05_stage.export702 WITH(security_invoker=true) AS
SELECT h.proof_id AS sort_key, 'observation'::text AS kind, jsonb_build_object('kind','observation','proofId',h.proof_id,'origin',s.origin,'row',jsonb_build_object('source',h.source,'occurrence',h.occurrence,'updated',b05_stage.iso702(h.updated),'observed',b05_stage.iso702(h.observed),'status',h.status,'title',h.title,'start',b05_stage.iso702(h.starts),'end',b05_stage.iso702(h.ends),'venue',h.venue,'department',h.department,'verified',true,'url',h.url)) AS line FROM b05_stage.history h JOIN b05_stage.sources s USING(source)
UNION ALL SELECT jsonb_build_array(c.source,c.occurrence)::text,'state',jsonb_build_object('kind','state','source',c.source,'occurrence',c.occurrence,'state',c.state,'updated',b05_stage.iso702(c.updated),'observed',b05_stage.iso702(c.last_observed),'currentProof',c.current_proof) FROM b05_stage.current c;
REVOKE ALL ON b05_stage.export702 FROM PUBLIC;
-- Whole-snapshot fence: unrelated observations can invalidate review conservatively.
CREATE FUNCTION b05_stage.version702() RETURNS text LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path='' AS $$
 SELECT encode(sha256(convert_to(coalesce(jsonb_agg(line ORDER BY sort_key COLLATE "C")::text,'[]'),'UTF8')),'hex') FROM b05_stage.export702 WHERE kind='observation'
$$;
REVOKE ALL ON FUNCTION b05_stage.version702() FROM PUBLIC;
-- Serialize accepted observation writes and decisions. Source/proof administrators are trusted; ordinary roles cannot mutate proofs.
CREATE FUNCTION b05_stage.lock_observation702() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$ BEGIN PERFORM pg_advisory_xact_lock(7020501); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION b05_stage.lock_observation702() FROM PUBLIC;
CREATE TRIGGER a_lock702 BEFORE INSERT ON b05_stage.observations FOR EACH ROW EXECUTE FUNCTION b05_stage.lock_observation702();
CREATE TABLE b05_stage.review702(
 snapshot text NOT NULL CHECK(snapshot ~ '^[0-9a-f]{64}$'), left_proof text NOT NULL REFERENCES b05_stage.observations(proof_id), right_proof text NOT NULL REFERENCES b05_stage.observations(proof_id),
 expected_revision integer NOT NULL CHECK(expected_revision>=0), decision text NOT NULL CHECK(decision IN ('separate','verify')),
 pair_key text NOT NULL, revision integer NOT NULL CHECK(revision>0), reviewer name NOT NULL, decided_at timestamptz NOT NULL,
 PRIMARY KEY(pair_key,revision)
);
REVOKE ALL ON b05_stage.review702 FROM PUBLIC;
CREATE FUNCTION b05_stage.check_review702() RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path='' AS $$
DECLARE a record; b record; k text; rev integer;
BEGIN
 IF current_setting('transaction_isolation') <> 'read committed' THEN RAISE EXCEPTION 'Review requires read committed' USING ERRCODE='40001'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 IF NEW.snapshot IS DISTINCT FROM b05_stage.version702() THEN RAISE EXCEPTION 'Stale snapshot' USING ERRCODE='40001'; END IF;
 SELECT h.* INTO a FROM b05_stage.history h JOIN b05_stage.current c ON c.current_proof=h.proof_id WHERE h.proof_id=NEW.left_proof AND c.state='scheduled' AND c.ends>clock_timestamp();
 IF NOT FOUND THEN RAISE EXCEPTION 'Invalid review member' USING ERRCODE='23514'; END IF;
 SELECT h.* INTO b FROM b05_stage.history h JOIN b05_stage.current c ON c.current_proof=h.proof_id WHERE h.proof_id=NEW.right_proof AND c.state='scheduled' AND c.ends>clock_timestamp();
 IF NOT FOUND THEN RAISE EXCEPTION 'Invalid review member' USING ERRCODE='23514'; END IF;
 -- A conservative subset of V700 candidates: exact titles, same verified venue and times. Never merge.
 IF ROW(a.source,a.occurrence)=ROW(b.source,b.occurrence) OR ROW(a.title,a.venue,a.starts,a.ends) IS DISTINCT FROM ROW(b.title,b.venue,b.starts,b.ends) THEN RAISE EXCEPTION 'Not a review pair' USING ERRCODE='23514'; END IF;
 SELECT jsonb_agg(x ORDER BY x::text COLLATE "C")::text INTO k FROM (VALUES (jsonb_build_array(a.source,a.occurrence)),(jsonb_build_array(b.source,b.occurrence))) AS pairs(x);
 SELECT coalesce(max(revision),0) INTO rev FROM b05_stage.review702 WHERE pair_key=k;
 IF NEW.expected_revision IS DISTINCT FROM rev OR rev=2147483647 THEN RAISE EXCEPTION 'Stale decision' USING ERRCODE='40001'; END IF;
 NEW.pair_key=k; NEW.revision=rev+1; NEW.reviewer=current_user; NEW.decided_at=clock_timestamp(); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION b05_stage.check_review702() FROM PUBLIC;
CREATE TRIGGER validate_review702 BEFORE INSERT ON b05_stage.review702 FOR EACH ROW EXECUTE FUNCTION b05_stage.check_review702();
COMMIT;
