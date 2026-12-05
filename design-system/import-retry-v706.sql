-- Disposable synthetic queue. Do not install in production.
BEGIN;
CREATE TABLE b05_stage.queue706(
 ticket text PRIMARY KEY CHECK(ticket ~ '^[a-f0-9]{64}$'),
 key_id text NOT NULL CHECK(key_id ~ '^[a-f0-9]{64}$'), raw text NOT NULL CHECK(octet_length(raw)<=6291456),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE TABLE b05_stage.attempt706(
 ticket text NOT NULL REFERENCES b05_stage.queue706, revision integer NOT NULL CHECK(revision>0),
 trust_revision integer NOT NULL CHECK(trust_revision>=0), state text NOT NULL CHECK(state IN ('refused','committed')),
 reason text CHECK(reason IN ('KEY_UNKNOWN','KEY_OUTSIDE_WINDOW','KEY_REVOKED','PROOF_INVALID','B05_REJECTED')),
 source text, batch text, at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(ticket,revision), FOREIGN KEY(source,batch) REFERENCES b05_stage.import_trust705,
 CHECK((state='committed' AND reason IS NULL AND source IS NOT NULL AND batch IS NOT NULL) OR
       (state='refused' AND reason IS NOT NULL AND source IS NULL AND batch IS NULL)));
REVOKE ALL ON b05_stage.queue706,b05_stage.attempt706 FROM PUBLIC;
CREATE FUNCTION b05_stage.summary706(t text) RETURNS jsonb LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('ticket',q.ticket,'state',coalesce(a.state,'pending'),'attempts',coalesce(a.revision,0),'reason',a.reason)
 FROM b05_stage.queue706 q LEFT JOIN LATERAL(SELECT * FROM b05_stage.attempt706 WHERE ticket=q.ticket ORDER BY revision DESC LIMIT 1)a ON true WHERE q.ticket=t
$$;
CREATE FUNCTION b05_stage.enqueue706(p jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE t text:=p->>'ticket'; k text:=p->>'keyId'; payload text:=p->>'raw'; b jsonb; old b05_stage.queue706%ROWTYPE;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR jsonb_typeof(p) IS DISTINCT FROM 'object' OR coalesce(t,'') !~ '^[a-f0-9]{64}$' OR coalesce(k,'') !~ '^[a-f0-9]{64}$' OR payload IS NULL OR octet_length(payload)>6291456 OR encode(sha256(convert_to(k||':'||payload,'UTF8')),'hex') IS DISTINCT FROM t THEN RAISE EXCEPTION 'Invalid queue input' USING ERRCODE='23514'; END IF;
 b:=payload::jsonb;
 IF jsonb_typeof(b) IS DISTINCT FROM 'object' OR NOT (b ?& ARRAY['manifest','pages']) OR (SELECT count(*) FROM jsonb_object_keys(b))<>2 OR jsonb_typeof(b->'manifest') IS DISTINCT FROM 'object' OR NOT (b->'manifest' ?& ARRAY['body','signature']) OR (SELECT count(*) FROM jsonb_object_keys(b->'manifest'))<>2 OR jsonb_typeof(b->'manifest'->'body') IS DISTINCT FROM 'string' OR length(b->'manifest'->>'body')>43691 OR jsonb_typeof(b->'manifest'->'signature') IS DISTINCT FROM 'string' OR length(b->'manifest'->>'signature')>86 OR jsonb_typeof(b->'pages') IS DISTINCT FROM 'array' OR jsonb_array_length(b->'pages')>32 OR EXISTS(SELECT 1 FROM jsonb_array_elements(b->'pages') v WHERE jsonb_typeof(v)<>'string' OR length(v#>>'{}')>349526) THEN RAISE EXCEPTION 'Invalid queue shape' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO old FROM b05_stage.queue706 WHERE ticket=t;
 IF FOUND THEN
  IF old.key_id IS DISTINCT FROM k OR old.raw IS DISTINCT FROM payload THEN RAISE EXCEPTION 'Queue collision' USING ERRCODE='23514'; END IF;
  RETURN b05_stage.summary706(t);
 END IF;
 IF (SELECT count(*)>=32 OR coalesce(sum(octet_length(q.raw)),0)+octet_length(payload)>16777216 FROM b05_stage.queue706 q) THEN RAISE EXCEPTION 'Queue capacity' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.queue706(ticket,key_id,raw) VALUES(t,k,payload);
 RETURN b05_stage.summary706(t);
END $$;
CREATE FUNCTION b05_stage.list706() RETURNS jsonb LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(b05_stage.summary706(q.ticket) ORDER BY q.ticket),'[]'::jsonb) FROM b05_stage.queue706 q
$$;
CREATE FUNCTION b05_stage.snapshot706(t text) RETURNS jsonb LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('ticket',q.ticket,'keyId',q.key_id,'raw',q.raw,'state',coalesce(a.state,'pending'),'revision',coalesce(a.revision,0),'trustRevision',coalesce(k.revision,0),'policy',k.policy,'now',floor(extract(epoch FROM clock_timestamp())*1000)::bigint)
 FROM b05_stage.queue706 q LEFT JOIN LATERAL(SELECT * FROM b05_stage.attempt706 WHERE ticket=q.ticket ORDER BY revision DESC LIMIT 1)a ON true
 LEFT JOIN LATERAL(SELECT * FROM b05_stage.trust705 WHERE key_id=q.key_id ORDER BY revision DESC LIMIT 1)k ON true WHERE q.ticket=t
$$;
CREATE FUNCTION b05_stage.finish706(p jsonb) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE t text:=p->>'ticket'; q b05_stage.queue706%ROWTYPE; a b05_stage.attempt706%ROWTYPE; k b05_stage.trust705%ROWTYPE; expected integer; tr integer; r text:=p->>'reason'; c jsonb:=p->'candidate'; n bigint; v bigint; s text; b text;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(t,'') !~ '^[a-f0-9]{64}$' OR coalesce(p->>'expected','') !~ '^[0-9]{1,10}$' OR coalesce(p->>'trustRevision','') !~ '^[0-9]{1,10}$' THEN RAISE EXCEPTION 'Invalid finish request' USING ERRCODE='23514'; END IF;
 expected:=(p->>'expected')::integer; tr:=(p->>'trustRevision')::integer;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO q FROM b05_stage.queue706 WHERE ticket=t;
 IF NOT FOUND THEN RAISE EXCEPTION 'Unknown ticket' USING ERRCODE='23514'; END IF;
 SELECT * INTO a FROM b05_stage.attempt706 WHERE ticket=t ORDER BY revision DESC LIMIT 1;
 IF a.state='committed' THEN RETURN b05_stage.summary706(t); END IF;
 IF expected IS DISTINCT FROM coalesce(a.revision,0) OR expected>=100 THEN RAISE EXCEPTION 'Stale or exhausted attempt' USING ERRCODE='40001'; END IF;
 SELECT * INTO k FROM b05_stage.trust705 WHERE key_id=q.key_id ORDER BY revision DESC LIMIT 1;
 IF tr IS DISTINCT FROM coalesce(k.revision,0) THEN RAISE EXCEPTION 'Stale trust policy' USING ERRCODE='40001'; END IF;
 IF r IS NOT NULL THEN
  IF r NOT IN ('KEY_UNKNOWN','KEY_OUTSIDE_WINDOW','KEY_REVOKED','PROOF_INVALID') OR c IS DISTINCT FROM 'null'::jsonb OR (r='KEY_UNKNOWN') IS DISTINCT FROM (tr=0) THEN RAISE EXCEPTION 'Invalid refusal' USING ERRCODE='23514'; END IF;
 ELSE
  IF tr=0 OR jsonb_typeof(c) IS DISTINCT FROM 'object' OR c->>'keyId' IS DISTINCT FROM q.key_id OR c->'bundle' IS DISTINCT FROM q.raw::jsonb OR c->'verificationKey' IS DISTINCT FROM k.policy OR coalesce(c->>'verifiedAt','') !~ '^[0-9]{1,16}$' THEN RAISE EXCEPTION 'Invalid verified candidate' USING ERRCODE='23514'; END IF;
  n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint; v:=(c->>'verifiedAt')::bigint;
  IF v>n OR n-v>60000 OR n<(k.policy->>'from')::bigint OR n>=(k.policy->>'until')::bigint OR (k.policy->>'revoked' IS NOT NULL AND n>=(k.policy->>'revoked')::bigint) THEN RAISE EXCEPTION 'Trust no longer fresh' USING ERRCODE='40001'; END IF;
  BEGIN
   PERFORM b05_stage.ingest705(c,tr);
   s:=c->>'source'; b:=c->>'batch';
  EXCEPTION WHEN check_violation THEN r:='B05_REJECTED';
  END;
 END IF;
 INSERT INTO b05_stage.attempt706(ticket,revision,trust_revision,state,reason,source,batch) VALUES(t,expected+1,tr,CASE WHEN r IS NULL THEN 'committed' ELSE 'refused' END,r,s,b);
 RETURN b05_stage.summary706(t);
END $$;
REVOKE ALL ON FUNCTION b05_stage.summary706(text),b05_stage.enqueue706(jsonb),b05_stage.list706(),b05_stage.snapshot706(text),b05_stage.finish706(jsonb) FROM PUBLIC;
CREATE ROLE b05_queue_worker706 NOLOGIN;
CREATE ROLE b05_queue_reader706 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_queue_worker706,b05_queue_reader706;
GRANT EXECUTE ON FUNCTION b05_stage.enqueue706(jsonb),b05_stage.snapshot706(text),b05_stage.finish706(jsonb),b05_stage.list706() TO b05_queue_worker706;
GRANT EXECUTE ON FUNCTION b05_stage.list706() TO b05_queue_reader706;
COMMIT;
