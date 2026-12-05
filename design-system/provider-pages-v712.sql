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
-- Reconstruct the canonical fixture scope independently of the Node worker.
CREATE FUNCTION b05_stage.scope_hash712(s jsonb) RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path='' AS $
DECLARE w jsonb:=s->'window';ps int;f bigint;u bigint;canonical text;
BEGIN
 IF jsonb_typeof(s) IS DISTINCT FROM 'object' OR NOT (s ?& ARRAY['batch','dossierHash','format','origin','pageSize','window']) OR (SELECT count(*) FROM jsonb_object_keys(s))<>6 OR coalesce(s->>'batch','') !~ '^fixture-[a-z0-9-]{1,60}
CREATE FUNCTION b05_stage.append712(s jsonb,sh text,rawhex text,env jsonb,v jsonb,expected int) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE b text:=s->>'batch';p jsonb:=v->'page';rec jsonb:=v->'receipt';k b05_stage.anchor712%ROWTYPE;old b05_stage.batch712%ROWTYPE;prev b05_stage.page712%ROWTYPE;existing b05_stage.page712%ROWTYPE;raw bytea;doc jsonb;body jsonb;i int;total int;n bigint;observed bigint;used int;item text;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(b,'') !~ '^fixture-[a-z0-9-]{1,60}$' OR coalesce(sh,'') !~ '^[0-9a-f]{64}$' OR s->>'format' NOT IN ('oa-after','dt-meta') OR coalesce(rawhex,'') !~ '^[0-9a-f]+$' OR length(rawhex)>262144 OR length(rawhex)%2<>0 OR expected IS NULL OR expected NOT BETWEEN 0 AND 31 OR jsonb_typeof(p) IS DISTINCT FROM 'object' OR jsonb_typeof(rec) IS DISTINCT FROM 'object' OR jsonb_typeof(env) IS DISTINCT FROM 'object' OR jsonb_typeof(p->'ids') IS DISTINCT FROM 'array' OR jsonb_typeof(p->'signals') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'ids')>100 OR jsonb_array_length(p->'signals')<>jsonb_array_length(p->'ids') OR coalesce(p->>'total','') !~ '^[0-9]{1,4}$' OR (p->>'total')::int>3200 OR (p->>'index')::int IS DISTINCT FROM expected+1 THEN RAISE EXCEPTION 'Invalid page receipt' USING ERRCODE='23514'; END IF;
 raw:=decode(rawhex,'hex');doc:=convert_from(raw,'UTF8')::jsonb;body:=(env->>'body')::jsonb;i:=expected+1;total:=(p->>'total')::int;
 IF b05_stage.scope_hash712(s) IS DISTINCT FROM sh OR b05_stage.projection712(s,sh,doc,p) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Scope or projection mismatch' USING ERRCODE='23514'; END IF;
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
 OR coalesce(s->>'dossierHash','') !~ '^[0-9a-f]{64}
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
 OR coalesce(s->>'format','') NOT IN ('oa-after','dt-meta') OR coalesce(s->>'origin','') !~ '^https://fixture-[a-z0-9-]+[.]invalid/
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
 OR jsonb_typeof(s->'pageSize') IS DISTINCT FROM 'number' OR coalesce(s->>'pageSize','') !~ '^[1-9][0-9]{0,2}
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
 OR jsonb_typeof(w) IS DISTINCT FROM 'object' OR NOT (w ?& ARRAY['from','until']) OR (SELECT count(*) FROM jsonb_object_keys(w))<>2 OR jsonb_typeof(w->'from') IS DISTINCT FROM 'number' OR jsonb_typeof(w->'until') IS DISTINCT FROM 'number' OR coalesce(w->>'from','') !~ '^[0-9]{1,16}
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
 OR coalesce(w->>'until','') !~ '^[0-9]{1,16}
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
 THEN RAISE EXCEPTION 'Invalid capture scope' USING ERRCODE='23514'; END IF;
 ps:=(s->>'pageSize')::int;f:=(w->>'from')::bigint;u:=(w->>'until')::bigint;
 IF ps>100 OR u<=f OR u>9007199254740991 THEN RAISE EXCEPTION 'Invalid capture scope' USING ERRCODE='23514'; END IF;
 canonical:=format('{"batch":"%s","dossierHash":"%s","format":"%s","origin":"%s","pageSize":%s,"window":{"from":%s,"until":%s}}',s->>'batch',s->>'dossierHash',s->>'format',s->>'origin',ps,f,u);
 RETURN encode(sha256(convert_to(canonical,'UTF8')),'hex');
END $;
CREATE FUNCTION b05_stage.projection712(s jsonb,sh text,doc jsonb,p jsonb) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path='' AS $
DECLARE r jsonb:=doc->'response';m jsonb:=r->'meta';ids jsonb;signals jsonb;i int:=(p->>'index')::int;ps int:=(s->>'pageSize')::int;total int:=(p->>'total')::int;pages int;nexturl text;prevurl text;expected_next jsonb;rowdata jsonb;
BEGIN
 IF jsonb_typeof(doc) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(doc))<>6 OR NOT(doc ?& ARRAY['batch','index','previous','request','response','scopeHash']) OR jsonb_typeof(r) IS DISTINCT FROM 'object' THEN RETURN false;END IF;
 IF s->>'format'='oa-after' THEN
  IF (SELECT count(*) FROM jsonb_object_keys(r))<>3 OR NOT(r ?& ARRAY['after','events','total']) OR jsonb_typeof(r->'events') IS DISTINCT FROM 'array' OR r->'total' IS DISTINCT FROM p->'total' OR r->'after' IS DISTINCT FROM p->'next' THEN RETURN false;END IF;
  FOR rowdata IN SELECT value FROM jsonb_array_elements(r->'events') LOOP
   IF jsonb_typeof(rowdata) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(rowdata))<>2 OR NOT(rowdata ?& ARRAY['uid','kind']) OR jsonb_typeof(rowdata->'uid') IS DISTINCT FROM 'string' OR coalesce(rowdata->>'kind','') NOT IN ('event','removed-record','cancelled-event') THEN RETURN false;END IF;
  END LOOP;
  SELECT coalesce(jsonb_agg(x->'uid' ORDER BY ord),'[]'::jsonb),coalesce(jsonb_agg(CASE x->>'kind' WHEN 'removed-record' THEN 'withdrawal-review' WHEN 'cancelled-event' THEN 'event-status-review' ELSE 'event-review' END ORDER BY ord),'[]'::jsonb) INTO ids,signals FROM jsonb_array_elements(r->'events') WITH ORDINALITY AS z(x,ord);
 ELSE
  IF (SELECT count(*) FROM jsonb_object_keys(r))<>2 OR NOT(r ?& ARRAY['meta','objects']) OR jsonb_typeof(r->'objects') IS DISTINCT FROM 'array' OR jsonb_typeof(m) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(m))<>6 OR NOT(m ?& ARRAY['next','page','page_size','previous','total','total_pages']) THEN RETURN false;END IF;
  pages:=greatest(1,(total+ps-1)/ps);
  nexturl:=CASE WHEN i=pages THEN NULL ELSE (s->>'origin')||'objects?page='||(i+1)||'&page_size='||ps||'&scope='||sh END;
  prevurl:=CASE WHEN i=1 THEN NULL ELSE (s->>'origin')||'objects?page='||(i-1)||'&page_size='||ps||'&scope='||sh END;
  expected_next:=CASE WHEN i=pages THEN 'null'::jsonb ELSE to_jsonb(i+1) END;
  IF i>pages OR pages>32 OR p->'request' IS DISTINCT FROM to_jsonb(i) OR p->'next' IS DISTINCT FROM expected_next OR m->'page' IS DISTINCT FROM to_jsonb(i) OR m->'page_size' IS DISTINCT FROM to_jsonb(ps) OR m->'total' IS DISTINCT FROM to_jsonb(total) OR m->'total_pages' IS DISTINCT FROM to_jsonb(pages) OR m->'next' IS DISTINCT FROM coalesce(to_jsonb(nexturl),'null'::jsonb) OR m->'previous' IS DISTINCT FROM coalesce(to_jsonb(prevurl),'null'::jsonb) OR jsonb_array_length(r->'objects')<>least(ps,greatest(0,total-(i-1)*ps)) THEN RETURN false;END IF;
  FOR rowdata IN SELECT value FROM jsonb_array_elements(r->'objects') LOOP
   IF jsonb_typeof(rowdata) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(rowdata))<>1 OR jsonb_typeof(rowdata->'uuid') IS DISTINCT FROM 'string' THEN RETURN false;END IF;
  END LOOP;
  SELECT coalesce(jsonb_agg(x->'uuid' ORDER BY ord),'[]'::jsonb),coalesce(jsonb_agg('poi-review'::text ORDER BY ord),'[]'::jsonb) INTO ids,signals FROM jsonb_array_elements(r->'objects') WITH ORDINALITY AS z(x,ord);
 END IF;
 RETURN ids=p->'ids' AND signals=p->'signals' AND jsonb_array_length(ids)<=ps;
END $;
REVOKE ALL ON FUNCTION b05_stage.scope_hash712(jsonb),b05_stage.projection712(jsonb,text,jsonb,jsonb) FROM PUBLIC;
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
