-- V713 offline fixture audit: no production migration.
BEGIN;
ALTER TABLE b05_stage.anchor712 DROP CONSTRAINT anchor712_revision_check;
ALTER TABLE b05_stage.anchor712 ADD CHECK(revision BETWEEN 1 AND 256);
-- A new policy revision never rewrites the historical anchor or its pages.
CREATE FUNCTION b05_stage.transition713(p jsonb,expected int,action text) RETURNS int LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE old b05_stage.anchor712%ROWTYPE;h text:=p->>'dossierHash';spki text:=p->>'spki';f bigint;u bigint;n bigint;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR expected IS NULL OR expected NOT BETWEEN 1 AND 255 OR action IS NULL OR action NOT IN ('rotate','revoke') OR jsonb_typeof(p) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p))<>7 OR NOT(p ?& ARRAY['dossierHash','issuer','origin','spki','spkiHash','from','until']) OR coalesce(h,'') !~ '^[0-9a-f]{64}$' OR coalesce(spki,'') !~ '^302a300506032b6570032100[0-9a-f]{64}$' OR p->>'spkiHash' IS DISTINCT FROM encode(sha256(decode(spki,'hex')),'hex') OR coalesce(p->>'from','') !~ '^[0-9]{1,16}$' OR coalesce(p->>'until','') !~ '^[0-9]{1,16}$' THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='23514'; END IF;
 f:=(p->>'from')::bigint;u:=(p->>'until')::bigint;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO old FROM b05_stage.anchor712 WHERE dossier_hash=h ORDER BY revision DESC LIMIT 1;
 IF NOT FOUND OR old.revision<>expected OR old.origin IS DISTINCT FROM p->>'origin' THEN RAISE EXCEPTION 'Stale anchor' USING ERRCODE='40001';END IF;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF action='revoke' THEN
  IF old.revoked OR ROW(old.issuer,old.spki,old.valid_from,old.valid_until) IS DISTINCT FROM ROW(p->>'issuer',spki,f,u) THEN RAISE EXCEPTION 'Invalid revocation' USING ERRCODE='23514';END IF;
 ELSE
  IF f>n OR u<=n OR u>9007199254740991 OR EXISTS(SELECT 1 FROM b05_stage.anchor712 WHERE dossier_hash=h AND (key_hash=p->>'spkiHash' OR issuer=p->>'issuer')) THEN RAISE EXCEPTION 'Invalid rotation' USING ERRCODE='23514';END IF;
 END IF;
 IF (SELECT count(*) FROM b05_stage.anchor712)>=256 THEN RAISE EXCEPTION 'Anchor capacity' USING ERRCODE='23514';END IF;
 INSERT INTO b05_stage.anchor712 VALUES(h,expected+1,p->>'issuer',p->>'origin',spki,p->>'spkiHash',f,u,action='revoke');
 RETURN expected+1;
END $$;
-- Durable projection of committed rows, not a second mutable state cache.
-- Audit role cannot read raw pages, identities, envelopes, cursors or public keys.
CREATE FUNCTION b05_stage.audit713(h text,b text,sh text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE batchrow b05_stage.batch712%ROWTYPE;currentkey b05_stage.anchor712%ROWTYPE;historical b05_stage.anchor712%ROWTYPE;n bigint;lastpage b05_stage.page712%ROWTYPE;state text;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(h,'') !~ '^[0-9a-f]{64}$' OR coalesce(b,'') !~ '^fixture-[a-z0-9-]{1,60}$' OR coalesce(sh,'') !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid audit lookup' USING ERRCODE='23514';END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO batchrow FROM b05_stage.batch712 WHERE batch=b AND dossier_hash=h AND scope_hash=sh;
 IF NOT FOUND THEN RETURN NULL;END IF;
 SELECT * INTO historical FROM b05_stage.anchor712 WHERE dossier_hash=h AND revision=batchrow.policy_revision;
 SELECT * INTO currentkey FROM b05_stage.anchor712 WHERE dossier_hash=h ORDER BY revision DESC LIMIT 1;
 SELECT * INTO lastpage FROM b05_stage.page712 WHERE batch=b ORDER BY idx DESC LIMIT 1;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 state:=CASE WHEN currentkey.revoked THEN 'revoked' WHEN n<currentkey.valid_from OR n>=currentkey.valid_until THEN 'inactive' WHEN currentkey.revision<>batchrow.policy_revision THEN 'rotated' WHEN lastpage.meta->'next'='null'::jsonb THEN 'terminal' ELSE 'open' END;
 RETURN jsonb_build_object('scopeHash',sh,'revision',batchrow.policy_revision,'keyHash',historical.key_hash,'currentRevision',currentkey.revision,'writeState',state,'terminal',coalesce(lastpage.meta->'next'='null'::jsonb,false),'pages',coalesce(lastpage.idx,0),'records',(SELECT count(*) FROM b05_stage.identity712 WHERE batch=b),'receipts',(SELECT coalesce(jsonb_agg(jsonb_build_object('index',idx,'pageHash',page_hash,'attestationHash',receipt->>'attestationHash') ORDER BY idx),'[]'::jsonb) FROM b05_stage.page712 WHERE batch=b),'publication',false,'photoRights',false,'providerSignature',false);
END $$;
-- Recover an exact committed receipt without repeating an append or reopening its policy.
CREATE FUNCTION b05_stage.confirm713(h text,b text,sh text,i int,ph text,ah text) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE a jsonb; r jsonb;
BEGIN
 IF i IS NULL OR i NOT BETWEEN 1 AND 32 OR coalesce(ph,'') !~ '^[0-9a-f]{64}$' OR coalesce(ah,'') !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid confirmation' USING ERRCODE='23514';END IF;
 a:=b05_stage.audit713(h,b,sh);
 IF a IS NULL THEN RETURN 'unknown';END IF;
 r:=a->'receipts'->(i-1);
 IF r IS NULL THEN RETURN 'unknown';END IF;
 IF r->>'pageHash'=ph AND r->>'attestationHash'=ah THEN RETURN 'confirmed';END IF;
 RETURN 'conflict';
END $$;
CREATE ROLE b05_audit_reader713 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_audit_reader713;
REVOKE ALL ON FUNCTION b05_stage.transition713(jsonb,int,text),b05_stage.audit713(text,text,text),b05_stage.confirm713(text,text,text,int,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION b05_stage.transition713(jsonb,int,text) TO b05_anchor_admin712;
GRANT EXECUTE ON FUNCTION b05_stage.audit713(text,text,text),b05_stage.confirm713(text,text,text,int,text,text) TO b05_audit_reader713;
COMMIT;
