-- Synthetic disposable B05 candidate; not a production migration.
BEGIN;
CREATE TABLE b05_stage.trust705(
 key_id text NOT NULL CHECK(key_id ~ '^[0-9a-f]{64}$'), revision integer NOT NULL CHECK(revision>0),
 policy jsonb NOT NULL, PRIMARY KEY(key_id,revision));
CREATE TABLE b05_stage.import_trust705(
 source text NOT NULL, batch text NOT NULL, key_id text NOT NULL, revision integer NOT NULL,
 verified_at bigint NOT NULL CHECK(verified_at>=0), PRIMARY KEY(source,batch),
 FOREIGN KEY(source,batch) REFERENCES b05_stage.import704,
 FOREIGN KEY(key_id,revision) REFERENCES b05_stage.trust705);
REVOKE ALL ON b05_stage.trust705,b05_stage.import_trust705 FROM PUBLIC;
CREATE FUNCTION b05_stage.register705(p jsonb,expected integer) RETURNS integer LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE der bytea; k text:=p->>'keyId'; old b05_stage.trust705%ROWTYPE; rev integer;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR jsonb_typeof(p) IS DISTINCT FROM 'object' OR NOT (p ?& ARRAY['keyId','source','origin','authority','authorization','from','until','revoked','spki','scope']) OR (SELECT count(*) FROM jsonb_object_keys(p))<>10 OR p->>'source' IS DISTINCT FROM 'v704synthetic' OR p->>'origin' IS DISTINCT FROM 'https://v704synthetic.invalid/' OR p->>'scope' IS DISTINCT FROM 'event' OR coalesce(p->>'authority','') !~ '^[A-Za-z0-9._:-]{1,120}$' OR coalesce(p->>'authorization','') !~ '^[A-Za-z0-9._:-]{1,120}$' OR coalesce(p->>'spki','') !~ '^[A-Za-z0-9_-]{59}$' OR coalesce(p->>'from','') !~ '^[0-9]{1,16}$' OR coalesce(p->>'until','') !~ '^[0-9]{1,16}$' OR (p->>'from')::bigint >= (p->>'until')::bigint OR (p->>'until')::bigint>9007199254740991 OR (p->'revoked'<>'null'::jsonb AND (coalesce(p->>'revoked','') !~ '^[0-9]{1,16}$' OR (p->>'revoked')::bigint>9007199254740991)) THEN RAISE EXCEPTION 'Invalid trust policy' USING ERRCODE='23514'; END IF;
 der:=decode(translate(p->>'spki','-_','+/')||'=','base64');
 IF length(der)<>44 OR substring(der from 1 for 12)<>decode('302a300506032b6570032100','hex') OR encode(sha256(der),'hex') IS DISTINCT FROM k OR rtrim(translate(encode(der,'base64'),'+/','-_'),'=') IS DISTINCT FROM p->>'spki' THEN RAISE EXCEPTION 'Invalid key archive' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO old FROM b05_stage.trust705 WHERE key_id=k ORDER BY revision DESC LIMIT 1;
 rev:=coalesce(old.revision,0);
 IF expected IS DISTINCT FROM rev OR rev=2147483647 THEN RAISE EXCEPTION 'Stale trust policy' USING ERRCODE='40001'; END IF;
 IF old.policy=p THEN RETURN rev; END IF;
 IF rev>0 AND ((old.policy-'until'-'revoked') IS DISTINCT FROM (p-'until'-'revoked') OR (p->>'until')::bigint>(old.policy->>'until')::bigint OR (old.policy->'revoked'<>'null'::jsonb AND old.policy->'revoked' IS DISTINCT FROM p->'revoked')) THEN RAISE EXCEPTION 'Nonmonotonic policy' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.trust705 VALUES(k,rev+1,p); RETURN rev+1;
END $$;
REVOKE ALL ON FUNCTION b05_stage.register705(jsonb,integer) FROM PUBLIC;
CREATE FUNCTION b05_stage.ingest705(p jsonb,expected integer) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE k text:=p->>'keyId'; s text:=p->>'source'; b text:=p->>'batch'; t bigint; current_policy b05_stage.trust705%ROWTYPE; committed boolean;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR s IS DISTINCT FROM 'v704synthetic' OR p->>'origin' IS DISTINCT FROM 'https://v704synthetic.invalid/' OR coalesce(p->>'verifiedAt','') !~ '^[0-9]{1,16}$' THEN RAISE EXCEPTION 'Invalid trust candidate' USING ERRCODE='23514'; END IF;
 t:=(p->>'verifiedAt')::bigint;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO current_policy FROM b05_stage.trust705 WHERE key_id=k ORDER BY revision DESC LIMIT 1;
 IF NOT FOUND OR current_policy.revision IS DISTINCT FROM expected OR current_policy.policy IS DISTINCT FROM p->'verificationKey' THEN RAISE EXCEPTION 'Stale or unknown trust' USING ERRCODE='40001'; END IF;
 IF t<(current_policy.policy->>'from')::bigint OR t>=(current_policy.policy->>'until')::bigint OR (current_policy.policy->>'revoked' IS NOT NULL AND t>=(current_policy.policy->>'revoked')::bigint) THEN RAISE EXCEPTION 'Inactive trust' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM b05_stage.import704 WHERE source=s AND batch=b) THEN
  IF NOT EXISTS(SELECT 1 FROM b05_stage.import_trust705 WHERE source=s AND batch=b AND key_id=k) THEN RAISE EXCEPTION 'Unarchived prior lot' USING ERRCODE='23514'; END IF;
  RETURN b05_stage.ingest704(p);
 END IF;
 -- Conservative guard: new historical/equal revisions are not inserted; existing exact proofs can replay.
 IF jsonb_typeof(p->'rows') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'rows')>1000 THEN RAISE EXCEPTION 'Invalid rows' USING ERRCODE='23514'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p->'rows') x GROUP BY x->>'occurrence',x->>'updated' HAVING count(DISTINCT x->>'proofId')>1) OR EXISTS(SELECT 1 FROM jsonb_array_elements(p->'rows') x WHERE NOT EXISTS(SELECT 1 FROM b05_stage.history h WHERE h.proof_id=x->>'proofId') AND (EXISTS(SELECT 1 FROM b05_stage.history h WHERE h.source=s AND h.occurrence=x->>'occurrence' AND h.updated>=(x->>'updated')::timestamptz) OR EXISTS(SELECT 1 FROM b05_stage.current c WHERE c.source=s AND c.occurrence=x->>'occurrence' AND c.state='review'))) THEN RAISE EXCEPTION 'Uncertain historical revision' USING ERRCODE='23514'; END IF;
 committed:=b05_stage.ingest704(p);
 IF committed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Unexpected replay' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.import_trust705 VALUES(s,b,k,expected,t); RETURN true;
END $$;
REVOKE ALL ON FUNCTION b05_stage.ingest705(jsonb,integer) FROM PUBLIC;
CREATE ROLE b05_trust_admin705 NOLOGIN;
CREATE ROLE b05_import_verifier705 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_trust_admin705,b05_import_verifier705;
GRANT EXECUTE ON FUNCTION b05_stage.register705(jsonb,integer) TO b05_trust_admin705;
GRANT EXECUTE ON FUNCTION b05_stage.ingest705(jsonb,integer) TO b05_import_verifier705;
COMMIT;
