-- Synthetic capture ledger; no link to publication or live provider tables.
BEGIN;
CREATE TABLE b05_stage.capture_policy711(dossier_hash text NOT NULL CHECK(dossier_hash ~ '^[0-9a-f]{64}$'),revision int NOT NULL CHECK(revision>0),issuer text NOT NULL CHECK(issuer ~ '^fixture-[a-z0-9-]{1,60}$'),origin text NOT NULL CHECK(origin ~ '^https://fixture-[a-z0-9-]+[.]invalid/$'),valid_from bigint NOT NULL,valid_until bigint NOT NULL CHECK(valid_until>valid_from),revoked boolean NOT NULL,PRIMARY KEY(dossier_hash,revision));
CREATE TABLE b05_stage.capture711(attestation_hash text PRIMARY KEY CHECK(attestation_hash ~ '^[0-9a-f]{64}$'),dossier_hash text NOT NULL,revision int NOT NULL,receipt jsonb NOT NULL,FOREIGN KEY(dossier_hash,revision) REFERENCES b05_stage.capture_policy711);
REVOKE ALL ON b05_stage.capture_policy711,b05_stage.capture711 FROM PUBLIC;
CREATE FUNCTION b05_stage.policy711(h text,expected int,i text,o text,f bigint,u bigint,revoked boolean) RETURNS int LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE old b05_stage.capture_policy711%ROWTYPE;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR expected IS NULL OR expected<0 OR expected>=1024 OR f IS NULL OR f<0 OR u IS NULL OR u<=f OR revoked IS NULL THEN RAISE EXCEPTION 'Invalid capture policy' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO old FROM b05_stage.capture_policy711 WHERE dossier_hash=h ORDER BY revision DESC LIMIT 1;
 IF coalesce(old.revision,0)<>expected OR (old.revision IS NOT NULL AND (old.revoked OR NOT revoked OR ROW(old.issuer,old.origin,old.valid_from,old.valid_until) IS DISTINCT FROM ROW(i,o,f,u))) OR (expected=0 AND revoked) THEN RAISE EXCEPTION 'Stale or invalid capture policy' USING ERRCODE='40001'; END IF;
 IF (SELECT count(*) FROM b05_stage.capture_policy711)>=256 THEN RAISE EXCEPTION 'Capture policy capacity' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.capture_policy711 VALUES(h,expected+1,i,o,f,u,revoked);RETURN expected+1;
END $$;
-- The dedicated verifier must authenticate the Ed25519 envelope before invoking this function.
CREATE FUNCTION b05_stage.record_capture711(p jsonb,expected int) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE k b05_stage.capture_policy711%ROWTYPE; old b05_stage.capture711%ROWTYPE; n bigint; v bigint; h text:=p->>'attestationHash';
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR jsonb_typeof(p) IS DISTINCT FROM 'object' OR NOT (p ?& ARRAY['kind','providerSignature','photoRights','publication','dossierHash','issuer','origin','scope','observed','payloadHash','payloadBytes','attestationHash']) OR (SELECT count(*) FROM jsonb_object_keys(p))<>12 OR p->>'kind' IS DISTINCT FROM 'internal-capture-attestation' OR p->'providerSignature' IS DISTINCT FROM 'false'::jsonb OR p->'photoRights' IS DISTINCT FROM 'false'::jsonb OR p->'publication' IS DISTINCT FROM 'false'::jsonb OR coalesce(h,'') !~ '^[0-9a-f]{64}$' OR coalesce(p->>'payloadHash','') !~ '^[0-9a-f]{64}$' OR coalesce(p->>'scope','') !~ '^fixture-[a-z0-9-]{1,60}$' OR coalesce(p->>'observed','') !~ '^[0-9]{1,16}$' OR coalesce(p->>'payloadBytes','') !~ '^[0-9]{1,6}$' OR (p->>'payloadBytes')::int NOT BETWEEN 1 AND 262144 THEN RAISE EXCEPTION 'Invalid capture receipt' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO k FROM b05_stage.capture_policy711 WHERE dossier_hash=p->>'dossierHash' ORDER BY revision DESC LIMIT 1;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;v:=(p->>'observed')::bigint;
 IF NOT FOUND OR k.revision IS DISTINCT FROM expected OR k.revoked OR k.issuer IS DISTINCT FROM p->>'issuer' OR k.origin IS DISTINCT FROM p->>'origin' OR n<k.valid_from OR n>=k.valid_until OR v<k.valid_from OR v>n OR n-v>60000 THEN RAISE EXCEPTION 'Capture policy not current' USING ERRCODE='40001'; END IF;
 SELECT * INTO old FROM b05_stage.capture711 WHERE attestation_hash=h;
 IF FOUND THEN IF old.receipt IS DISTINCT FROM p OR old.revision IS DISTINCT FROM expected THEN RAISE EXCEPTION 'Capture collision' USING ERRCODE='23514'; END IF;RETURN false;END IF;
 IF (SELECT count(*) FROM b05_stage.capture711)>=1024 THEN RAISE EXCEPTION 'Capture capacity' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.capture711 VALUES(h,k.dossier_hash,k.revision,p);RETURN true;
END $$;
REVOKE ALL ON FUNCTION b05_stage.policy711(text,int,text,text,bigint,bigint,boolean),b05_stage.record_capture711(jsonb,int) FROM PUBLIC;
CREATE ROLE b05_capture_admin711 NOLOGIN;
CREATE ROLE b05_capture_verifier711 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_capture_admin711,b05_capture_verifier711;
GRANT EXECUTE ON FUNCTION b05_stage.policy711(text,int,text,text,bigint,bigint,boolean) TO b05_capture_admin711;
GRANT EXECUTE ON FUNCTION b05_stage.record_capture711(jsonb,int) TO b05_capture_verifier711;
COMMIT;
