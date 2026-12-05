-- Disposable fixture adapter only; never install in production.
BEGIN;
CREATE TABLE b05_stage.import704(
 source text NOT NULL REFERENCES b05_stage.sources, batch text NOT NULL, scope text NOT NULL,
 key_id text NOT NULL CHECK(key_id ~ '^[0-9a-f]{64}$'), digest text NOT NULL CHECK(digest ~ '^[0-9a-f]{64}$'), bundle jsonb NOT NULL,
 observations integer NOT NULL CHECK(observations BETWEEN 0 AND 1000),
 PRIMARY KEY(source,batch));
CREATE TABLE b05_stage.import_members704(
 source text NOT NULL, batch text NOT NULL, proof_id text NOT NULL REFERENCES b05_stage.observations,
 PRIMARY KEY(source,batch,proof_id), FOREIGN KEY(source,batch) REFERENCES b05_stage.import704);
-- Only trusted verified adapter may call this function. SQL checks relational identity, not signatures.
CREATE FUNCTION b05_stage.ingest704(p jsonb) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE s text:=p->>'source'; b text:=p->>'batch'; h text:=p->>'batchHash'; x jsonb; old record; prior record; actual record; pid text; sig text; predecessor text;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR p->>'schema' IS DISTINCT FROM '1' OR s IS DISTINCT FROM 'v704synthetic' OR p->>'origin' IS DISTINCT FROM 'https://v704synthetic.invalid/' OR h IS NULL OR h !~ '^[0-9a-f]{64}$' OR jsonb_typeof(p->'rows') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'rows') IS DISTINCT FROM (p->>'observations')::integer OR jsonb_array_length(p->'rows')>1000 THEN RAISE EXCEPTION 'Invalid fixture lot' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO old FROM b05_stage.import704 WHERE source=s AND batch=b;
 IF FOUND THEN
  IF old.digest IS DISTINCT FROM h OR old.key_id IS DISTINCT FROM p->>'keyId' OR old.bundle IS DISTINCT FROM p->'bundle' THEN RAISE EXCEPTION 'Conflicting batch' USING ERRCODE='23514'; END IF;
  RETURN false;
 END IF;
 INSERT INTO b05_stage.import704(source,batch,scope,key_id,digest,bundle,observations) VALUES(s,b,p->>'scope',p->>'keyId',h,p->'bundle',(p->>'observations')::integer);
 FOR x IN SELECT value FROM jsonb_array_elements(p->'rows') ORDER BY value->>'updated',value->>'proofId' LOOP
  pid:=x->>'proofId'; sig:=x->>'signal'; predecessor:=x->>'predecessor';
  IF pid IS NULL OR pid !~ '^[a-f0-9]{64}$' OR x->>'source' IS DISTINCT FROM s OR x->>'origin' IS DISTINCT FROM p->>'origin' OR x->>'identityKind' IS DISTINCT FROM 'stable-occurrence' OR x->'license'->>'scope' IS DISTINCT FROM 'event' OR x->'license'->>'id' IS DISTINCT FROM 'fixture-event-only' OR NOT coalesce((x->'license'->>'expires')::timestamptz>statement_timestamp(),false) THEN RAISE EXCEPTION 'Invalid proof' USING ERRCODE='23514'; END IF;
  -- Explicit predecessor must be the most recent earlier revision, with no conflict at that revision.
  SELECT * INTO prior FROM b05_stage.history WHERE source=s AND occurrence=x->>'occurrence' AND updated<(x->>'updated')::timestamptz ORDER BY updated DESC,observed DESC,proof_id LIMIT 1;
  IF sig='scheduled' THEN
   IF x->>'status' IS DISTINCT FROM 'scheduled' OR predecessor IS NOT NULL OR (prior.proof_id IS NOT NULL AND (prior.status<>'scheduled' OR prior.starts IS DISTINCT FROM (x->>'start')::timestamptz OR prior.ends IS DISTINCT FROM (x->>'end')::timestamptz)) THEN RAISE EXCEPTION 'Uncertain transition' USING ERRCODE='23514'; END IF;
  ELSIF sig IN ('cancelled','postponed','reinstated') THEN
   SELECT * INTO actual FROM b05_stage.history WHERE proof_id=predecessor AND source=s AND occurrence=x->>'occurrence';
   IF NOT FOUND OR prior.proof_id IS NULL OR actual.updated IS DISTINCT FROM prior.updated OR (SELECT count(DISTINCT ROW(status,title,starts,ends,venue,department,url)) FROM b05_stage.history WHERE source=s AND occurrence=x->>'occurrence' AND updated=prior.updated)>1 OR
    (sig='cancelled' AND (x->>'status' IS DISTINCT FROM 'cancelled' OR ROW(actual.starts,actual.ends) IS DISTINCT FROM ROW((x->>'start')::timestamptz,(x->>'end')::timestamptz))) OR
    (sig='postponed' AND (x->>'status' IS DISTINCT FROM 'postponed' OR ROW(actual.starts,actual.ends) IS NOT DISTINCT FROM ROW((x->>'start')::timestamptz,(x->>'end')::timestamptz))) OR
    (sig='reinstated' AND (x->>'status' IS DISTINCT FROM 'scheduled' OR actual.status='scheduled' OR ROW(actual.starts,actual.ends) IS DISTINCT FROM ROW((x->>'start')::timestamptz,(x->>'end')::timestamptz))) THEN RAISE EXCEPTION 'Uncertain transition' USING ERRCODE='23514'; END IF;
  ELSE RAISE EXCEPTION 'Invalid signal' USING ERRCODE='23514'; END IF;
  INSERT INTO b05_stage.proofs(proof_id,source,occurrence,updated,observed,status,title,starts,ends,venue,department,url) VALUES(pid,s,x->>'occurrence',(x->>'updated')::timestamptz,(x->>'observed')::timestamptz,x->>'status',x->>'title',(x->>'start')::timestamptz,(x->>'end')::timestamptz,x->>'venue',x->>'department',x->>'url') ON CONFLICT DO NOTHING;
  IF NOT EXISTS(SELECT 1 FROM b05_stage.proofs q WHERE q.proof_id=pid AND ROW(q.source,q.occurrence,q.updated,q.observed,q.status,q.title,q.starts,q.ends,q.venue,q.department,q.url) IS NOT DISTINCT FROM ROW(s,x->>'occurrence',(x->>'updated')::timestamptz,(x->>'observed')::timestamptz,x->>'status',x->>'title',(x->>'start')::timestamptz,(x->>'end')::timestamptz,x->>'venue',x->>'department',x->>'url')) THEN RAISE EXCEPTION 'Proof collision' USING ERRCODE='23514'; END IF;
  PERFORM b05_stage.observe(pid);
  INSERT INTO b05_stage.import_members704 VALUES(s,b,pid);
 END LOOP;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION b05_stage.ingest704(jsonb) FROM PUBLIC;
REVOKE ALL ON b05_stage.import704,b05_stage.import_members704 FROM PUBLIC;
CREATE ROLE b05_import_verifier704 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_import_verifier704;
GRANT SELECT ON b05_stage.sources,b05_stage.proofs,b05_stage.observations,b05_stage.history,b05_stage.import704,b05_stage.import_members704 TO b05_import_verifier704;
GRANT EXECUTE ON FUNCTION b05_stage.ingest704(jsonb) TO b05_import_verifier704;
INSERT INTO b05_stage.sources VALUES('v704synthetic','https://v704synthetic.invalid/');
COMMIT;
