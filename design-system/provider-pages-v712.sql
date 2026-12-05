-- Offline fixture capture only; not a production migration.
BEGIN;
CREATE TABLE b05_stage.anchor712(
 dossier_hash text NOT NULL CHECK(dossier_hash ~ '^[0-9a-f]{64}$'),revision int NOT NULL CHECK(revision BETWEEN 1 AND 2),
 issuer text NOT NULL CHECK(issuer ~ '^fixture-[a-z0-9-]{1,60}$'),origin text NOT NULL CHECK(origin ~ '^https://fixture-[a-z0-9-]+[.]invalid/$'),
 spki text NOT NULL CHECK(spki ~ '^302a300506032b6570032100[0-9a-f]{64}$'),key_hash text NOT NULL CHECK(key_hash=encode(sha256(decode(spki,'hex')),'hex')),
 valid_from bigint NOT NULL CHECK(valid_from>=0),valid_until bigint NOT NULL CHECK(valid_until>valid_from),revoked boolean NOT NULL,PRIMARY KEY(dossier_hash,revision));
CREATE TABLE b05_stage.batch712(
 batch text PRIMARY KEY CHECK(batch ~ '^fixture-[a-z0-9-]{1,60}$'),dossier_hash text NOT NULL,policy_revision int NOT NULL,
 scope_hash text NOT NULL CHECK(scope_hash ~ '^[0-9a-f]{64}$'),scope jsonb NOT NULL,
 FOREIGN KEY(dossier_hash,policy_revision) REFERENCES b05_stage.anchor712);
CREATE TABLE b05_stage.page712(
 batch text NOT NULL REFERENCES b05_stage.batch712,idx int NOT NULL CHECK(idx BETWEEN 1 AND 32),
 raw bytea NOT NULL CHECK(octet_length(raw) BETWEEN 1 AND 131072),page_hash text NOT NULL CHECK(page_hash=encode(sha256(raw),'hex')),
 meta jsonb NOT NULL,envelope jsonb NOT NULL,receipt jsonb NOT NULL,PRIMARY KEY(batch,idx),UNIQUE(batch,page_hash));
CREATE TABLE b05_stage.identity712(
 batch text NOT NULL,idx int NOT NULL,identity text NOT NULL,PRIMARY KEY(batch,identity),FOREIGN KEY(batch,idx) REFERENCES b05_stage.page712);
REVOKE ALL ON b05_stage.anchor712,b05_stage.batch712,b05_stage.page712,b05_stage.identity712 FROM PUBLIC;
CREATE FUNCTION b05_stage.register_anchor712(p jsonb,expected int,revoke boolean) RETURNS int LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE old b05_stage.anchor712%ROWTYPE;h text:=p->>'dossierHash';spki text:=p->>'spki';f bigint;u bigint;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR expected IS NULL OR expected NOT BETWEEN 0 AND 1 OR revoke IS NULL OR coalesce(h,'') !~ '^[0-9a-f]{64}$' OR coalesce(spki,'') !~ '^302a300506032b6570032100[0-9a-f]{64}$' OR p->>'spkiHash' IS DISTINCT FROM encode(sha256(decode(spki,'hex')),'hex') OR coalesce(p->>'from','') !~ '^[0-9]{1,16}$' OR coalesce(p->>'until','') !~ '^[0-9]{1,16}$' OR (p->>'revision')::int IS DISTINCT FROM expected+1 THEN RAISE EXCEPTION 'Invalid anchor' USING ERRCODE='23514'; END IF;
 f:=(p->>'from')::bigint;u:=(p->>'until')::bigint;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO old FROM b05_stage.anchor712 WHERE dossier_hash=h ORDER BY revision DESC LIMIT 1;
 IF coalesce(old.revision,0)<>expected OR revoke IS DISTINCT FROM (expected=1) OR (expected=1 AND (old.revoked OR ROW(old.issuer,old.origin,old.spki,old.valid_from,old.valid_until) IS DISTINCT FROM ROW(p->>'issuer',p->>'origin',spki,f,u))) THEN RAISE EXCEPTION 'Stale anchor' USING ERRCODE='40001'; END IF;
 IF (SELECT count(*) FROM b05_stage.anchor712)>=256 THEN RAISE EXCEPTION 'Anchor capacity' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.anchor712 VALUES(h,expected+1,p->>'issuer',p->>'origin',spki,p->>'spkiHash',f,u,revoke); RETURN expected+1;
END $$;
CREATE FUNCTION b05_stage.snapshot712(h text,b text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE k b05_stage.anchor712%ROWTYPE;n bigint; existing b05_stage.batch712%ROWTYPE;
BEGIN
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO k FROM b05_stage.anchor712 WHERE dossier_hash=h ORDER BY revision DESC LIMIT 1;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF NOT FOUND OR k.revoked OR n<k.valid_from OR n>=k.valid_until THEN RAISE EXCEPTION 'Anchor unavailable' USING ERRCODE='40001'; END IF;
 SELECT * INTO existing FROM b05_stage.batch712 WHERE batch=b;
 IF FOUND AND existing.dossier_hash IS DISTINCT FROM h THEN RAISE EXCEPTION 'Scope conflict' USING ERRCODE='23514'; END IF;
 RETURN jsonb_build_object('now',n,'anchor',jsonb_build_object('dossierHash',k.dossier_hash,'revision',k.revision,'issuer',k.issuer,'spki',k.spki,'spkiHash',k.key_hash,'from',k.valid_from,'until',k.valid_until),'scopeHash',existing.scope_hash,'pages',(SELECT coalesce(jsonb_agg(jsonb_build_object('raw',encode(raw,'hex'),'envelope',envelope,'meta',meta,'receipt',receipt) ORDER BY idx),'[]'::jsonb) FROM b05_stage.page712 WHERE batch=b));
END $$;
-- Trusted Node verifier authenticates envelope; SQL independently fences current key and page append.
CREATE FUNCTION b05_stage.append712(s jsonb,sh text,rawhex text,env jsonb,v jsonb,expected int) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE b text:=s->>'batch';p jsonb:=v->'page';rec jsonb:=v->'receipt';k b05_stage.anchor712%ROWTYPE;old b05_stage.batch712%ROWTYPE;prev b05_stage.page712%ROWTYPE;existing b05_stage.page712%ROWTYPE;raw bytea;doc jsonb;body jsonb;i int;total int;n bigint;observed bigint;used int;item text;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(b,'') !~ '^fixture-[a-z0-9-]{1,60}$' OR coalesce(sh,'') !~ '^[0-9a-f]{64}$' OR s->>'format' NOT IN ('oa-after','dt-meta') OR coalesce(rawhex,'') !~ '^[0-9a-f]+$' OR length(rawhex)>262144 OR length(rawhex)%2<>0 OR expected IS NULL OR expected NOT BETWEEN 0 AND 31 OR jsonb_typeof(p) IS DISTINCT FROM 'object' OR jsonb_typeof(rec) IS DISTINCT FROM 'object' OR jsonb_typeof(env) IS DISTINCT FROM 'object' OR jsonb_typeof(p->'ids') IS DISTINCT FROM 'array' OR jsonb_typeof(p->'signals') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'ids')>100 OR jsonb_array_length(p->'signals')<>jsonb_array_length(p->'ids') OR coalesce(p->>'total','') !~ '^[0-9]{1,4}$' OR (p->>'total')::int>3200 OR (p->>'index')::int IS DISTINCT FROM expected+1 THEN RAISE EXCEPTION 'Invalid page receipt' USING ERRCODE='23514'; END IF;
 raw:=decode(rawhex,'hex');doc:=convert_from(raw,'UTF8')::jsonb;body:=(env->>'body')::jsonb;i:=expected+1;total:=(p->>'total')::int;
 IF p->>'pageHash' IS DISTINCT FROM encode(sha256(raw),'hex') OR (p->>'bytes')::int IS DISTINCT FROM octet_length(raw) OR doc->>'scopeHash' IS DISTINCT FROM sh OR doc->>'batch' IS DISTINCT FROM b OR (doc->>'index')::int IS DISTINCT FROM i OR doc->'previous' IS DISTINCT FROM p->'previous' OR doc->'request' IS DISTINCT FROM p->'request' OR body->>'payloadHash' IS DISTINCT FROM p->>'pageHash' OR body->>'kind' IS DISTINCT FROM 'internal-capture-attestation' OR body->>'scope' IS DISTINCT FROM 'fixture-page-v712' OR body->>'dossierHash' IS DISTINCT FROM s->>'dossierHash' OR body->>'origin' IS DISTINCT FROM s->>'origin' OR body->>'issuer' IS DISTINCT FROM rec->>'issuer' OR body->'observed' IS DISTINCT FROM rec->'observed' OR rec->>'kind' IS DISTINCT FROM 'internal-capture-attestation' OR rec->'providerSignature' IS DISTINCT FROM 'false'::jsonb OR rec->'photoRights' IS DISTINCT FROM 'false'::jsonb OR rec->'publication' IS DISTINCT FROM 'false'::jsonb OR rec->>'payloadHash' IS DISTINCT FROM p->>'pageHash' OR (rec->>'payloadBytes')::int IS DISTINCT FROM octet_length(raw) OR rec->>'dossierHash' IS DISTINCT FROM s->>'dossierHash' OR rec->>'origin' IS DISTINCT FROM s->>'origin' OR rec->>'scope' IS DISTINCT FROM 'fixture-page-v712' OR coalesce(rec->>'observed','') !~ '^[0-9]{1,16}$' THEN RAISE EXCEPTION 'Page digest or scope mismatch' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO k FROM b05_stage.anchor712 WHERE dossier_hash=s->>'dossierHash' ORDER BY revision DESC LIMIT 1;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;observed:=(rec->>'observed')::bigint;
 IF NOT FOUND OR k.revoked OR k.revision IS DISTINCT FROM (v->>'revision')::int OR k.key_hash IS DISTINCT FROM v->>'keyHash' OR k.issuer IS DISTINCT FROM rec->>'issuer' OR k.origin IS DISTINCT FROM s->>'origin' OR n<k.valid_from OR n>=k.valid_until OR observed<k.valid_from OR observed>n OR n-observed>60000 THEN RAISE EXCEPTION 'Anchor not current' USING ERRCODE='40001'; END IF;
 SELECT * INTO old FROM b05_stage.batch712 WHERE batch=b;
 IF FOUND THEN
  IF old.scope_hash IS DISTINCT FROM sh OR old.scope IS DISTINCT FROM s OR old.dossier_hash IS DISTINCT FROM k.dossier_hash OR old.policy_revision IS DISTINCT FROM k.revision THEN RAISE EXCEPTION 'Scope conflict' USING ERRCODE='23514'; END IF;
 ELSE
  IF expected<>0 OR (SELECT count(*) FROM b05_stage.batch712)>=32 THEN RAISE EXCEPTION 'Batch unavailable' USING ERRCODE='23514'; END IF;
  INSERT INTO b05_stage.batch712 VALUES(b,k.dossier_hash,k.revision,sh,s);
 END IF;
 SELECT * INTO existing FROM b05_stage.page712 WHERE batch=b AND idx=i;
 IF FOUND THEN
  IF existing.raw IS DISTINCT FROM raw OR existing.envelope IS DISTINCT FROM env OR existing.meta IS DISTINCT FROM p OR existing.receipt IS DISTINCT FROM rec THEN RAISE EXCEPTION 'Page conflict' USING ERRCODE='23514'; END IF;
  RETURN false;
 END IF;
 SELECT * INTO prev FROM b05_stage.page712 WHERE batch=b ORDER BY idx DESC LIMIT 1;
 IF coalesce(prev.idx,0)<>expected OR p->'previous' IS DISTINCT FROM coalesce(to_jsonb(prev.page_hash),'null'::jsonb) OR p->'request' IS DISTINCT FROM (CASE WHEN expected=0 THEN CASE WHEN s->>'format'='oa-after' THEN 'null'::jsonb ELSE '1'::jsonb END ELSE prev.meta->'next' END) OR (expected>0 AND (prev.meta->'next'='null'::jsonb OR prev.meta->'total' IS DISTINCT FROM p->'total')) THEN RAISE EXCEPTION 'Page chain conflict' USING ERRCODE='40001'; END IF;
 IF p->'next' IS NULL OR (p->'next'<>'null'::jsonb AND (p->'next'=p->'request' OR EXISTS(SELECT 1 FROM b05_stage.page712 WHERE batch=b AND meta->'next'=p->'next'))) THEN RAISE EXCEPTION 'Repeated cursor' USING ERRCODE='23514'; END IF;
 SELECT count(*) INTO used FROM b05_stage.identity712 WHERE batch=b;
 used:=used+jsonb_array_length(p->'ids');
 IF used>total OR (p->'next'='null'::jsonb AND used<>total) OR (p->'next'<>'null'::jsonb AND (used>=total OR jsonb_array_length(p->'ids')=0 OR total-used>(32-i)*(s->>'pageSize')::int)) THEN RAISE EXCEPTION 'Incomplete terminal' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.page712 VALUES(b,i,raw,p->>'pageHash',p,env,rec);
 FOR item IN SELECT jsonb_array_elements_text(p->'ids') LOOP
  IF (s->>'format'='oa-after' AND item !~ '^[1-9][0-9]{0,15}$') OR (s->>'format'='dt-meta' AND item !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$') THEN RAISE EXCEPTION 'Invalid identity' USING ERRCODE='23514'; END IF;
  INSERT INTO b05_stage.identity712 VALUES(b,i,item);
 END LOOP;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION b05_stage.register_anchor712(jsonb,int,boolean),b05_stage.snapshot712(text,text),b05_stage.append712(jsonb,text,text,jsonb,jsonb,int) FROM PUBLIC;
CREATE ROLE b05_anchor_admin712 NOLOGIN;
CREATE ROLE b05_page_worker712 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_anchor_admin712,b05_page_worker712;
GRANT EXECUTE ON FUNCTION b05_stage.register_anchor712(jsonb,int,boolean) TO b05_anchor_admin712;
GRANT EXECUTE ON FUNCTION b05_stage.snapshot712(text,text),b05_stage.append712(jsonb,text,text,jsonb,jsonb,int) TO b05_page_worker712;
COMMIT;
