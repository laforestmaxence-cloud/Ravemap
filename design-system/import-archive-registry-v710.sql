-- Disposable synthetic metadata archive registry. No production migration.
BEGIN;
CREATE TABLE b05_stage.archive_manifest710(
 archive_id text NOT NULL CHECK(archive_id ~ '^fixture-[a-z0-9-]{1,60}$'), revision integer NOT NULL CHECK(revision BETWEEN 1 AND 1024),
 manifest text NOT NULL CHECK(octet_length(manifest)<=2048), manifest_hash text NOT NULL CHECK(manifest_hash ~ '^[a-f0-9]{64}$'),
 previous_hash text CHECK(previous_hash ~ '^[a-f0-9]{64}$'), recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(archive_id,revision), UNIQUE(manifest_hash));
REVOKE ALL ON b05_stage.archive_manifest710 FROM PUBLIC;
CREATE FUNCTION b05_stage.register_archive710(raw text,h text,expected integer) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE m jsonb; c jsonb; a text; r integer; p text; latest b05_stage.archive_manifest710%ROWTYPE; canonical text; k text; mx integer;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR raw IS NULL OR octet_length(raw)>2048 OR coalesce(h,'') !~ '^[a-f0-9]{64}$' OR encode(sha256(convert_to(raw,'UTF8')),'hex') IS DISTINCT FROM h OR expected IS NULL OR expected NOT BETWEEN 0 AND 1023 THEN RAISE EXCEPTION 'Invalid archive manifest' USING ERRCODE='23514'; END IF;
 m:=raw::jsonb; c:=m->'counts'; a:=m->>'archive'; p:=m->>'previous';
 IF jsonb_typeof(m) IS DISTINCT FROM 'object' OR NOT (m ?& ARRAY['schema','archive','revision','previous','payloadHash','payloadBytes','counts']) OR (SELECT count(*) FROM jsonb_object_keys(m))<>7 OR m->>'schema' IS DISTINCT FROM 'b05-archive-manifest-v710' OR coalesce(a,'') !~ '^fixture-[a-z0-9-]{1,60}$' OR coalesce(m->>'revision','') !~ '^[1-9][0-9]{0,3}$' OR coalesce(m->>'payloadHash','') !~ '^[a-f0-9]{64}$' OR coalesce(m->>'payloadBytes','') !~ '^[1-9][0-9]{0,6}$' OR jsonb_typeof(c) IS DISTINCT FROM 'object' OR NOT (c ?& ARRAY['sessions','pairs','tickets','attempts','actions']) OR (SELECT count(*) FROM jsonb_object_keys(c))<>5 THEN RAISE EXCEPTION 'Invalid archive manifest' USING ERRCODE='23514'; END IF;
 r:=(m->>'revision')::integer;
 IF r NOT BETWEEN 1 AND 1024 OR r<>expected+1 OR (m->>'payloadBytes')::integer>4194304 OR (r=1 AND p IS NOT NULL) OR (r>1 AND coalesce(p,'') !~ '^[a-f0-9]{64}$') THEN RAISE EXCEPTION 'Invalid archive revision' USING ERRCODE='23514'; END IF;
 FOR k,mx IN SELECT * FROM (VALUES ('sessions',128),('pairs',64),('tickets',32),('attempts',3200),('actions',4096)) v LOOP
  IF coalesce(c->>k,'') !~ '^(0|[1-9][0-9]{0,3})$' OR (c->>k)::integer>mx THEN RAISE EXCEPTION 'Invalid archive counts' USING ERRCODE='23514'; END IF;
 END LOOP;
 canonical:=format('{"schema":"b05-archive-manifest-v710","archive":"%s","revision":%s,"previous":%s,"payloadHash":"%s","payloadBytes":%s,"counts":{"sessions":%s,"pairs":%s,"tickets":%s,"attempts":%s,"actions":%s}}',a,r,CASE WHEN p IS NULL THEN 'null' ELSE '"'||p||'"' END,m->>'payloadHash',m->>'payloadBytes',c->>'sessions',c->>'pairs',c->>'tickets',c->>'attempts',c->>'actions');
 IF raw IS DISTINCT FROM canonical THEN RAISE EXCEPTION 'Noncanonical archive manifest' USING ERRCODE='23514'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO latest FROM b05_stage.archive_manifest710 WHERE archive_id=a ORDER BY revision DESC LIMIT 1;
 IF latest.revision=r AND latest.manifest_hash=h AND latest.manifest=raw THEN RETURN false; END IF;
 IF coalesce(latest.revision,0)<>expected OR latest.manifest_hash IS DISTINCT FROM p THEN RAISE EXCEPTION 'Stale archive revision' USING ERRCODE='40001'; END IF;
 IF (SELECT count(*) FROM b05_stage.archive_manifest710)>=256 THEN RAISE EXCEPTION 'Archive registry capacity' USING ERRCODE='23514'; END IF;
 INSERT INTO b05_stage.archive_manifest710(archive_id,revision,manifest,manifest_hash,previous_hash) VALUES(a,r,raw,h,p);
 RETURN true;
END $$;
CREATE FUNCTION b05_stage.expected_archive710(a text,r integer) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('manifest',manifest,'sha256',manifest_hash) FROM b05_stage.archive_manifest710 WHERE archive_id=a AND revision=r
$$;
REVOKE ALL ON FUNCTION b05_stage.register_archive710(text,text,integer),b05_stage.expected_archive710(text,integer) FROM PUBLIC;
CREATE ROLE b05_manifest_admin710 NOLOGIN;
CREATE ROLE b05_manifest_reader710 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_manifest_admin710,b05_manifest_reader710;
GRANT EXECUTE ON FUNCTION b05_stage.register_archive710(text,text,integer) TO b05_manifest_admin710;
GRANT EXECUTE ON FUNCTION b05_stage.expected_archive710(text,integer) TO b05_manifest_reader710;
COMMIT;
