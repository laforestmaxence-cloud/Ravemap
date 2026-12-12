-- V81.7: disposable PostgreSQL candidate ONLY. No production migration.
BEGIN;
DO $$ BEGIN IF current_database()<>'ravemap_v817_contract_test' THEN RAISE EXCEPTION 'V817 disposable database required'; END IF; END $$;
CREATE SCHEMA ravemap_content_v817;
REVOKE ALL ON SCHEMA ravemap_content_v817 FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA ravemap_content_v817 TO service_role;
CREATE FUNCTION ravemap_content_v817.digest(p jsonb) RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path='' AS $$
 SELECT pg_catalog.sha256(pg_catalog.convert_to(p::text,'UTF8'))
$$;
CREATE TABLE ravemap_content_v817.payloads (
 hash bytea PRIMARY KEY CHECK(octet_length(hash)=32),
 payload jsonb NOT NULL,
 CHECK(hash=ravemap_content_v817.digest(payload))
);
CREATE TABLE ravemap_content_v817.raw_links (
 uid text PRIMARY KEY, source_updated timestamptz NOT NULL,
 hash bytea NOT NULL REFERENCES ravemap_content_v817.payloads(hash),
 observed_at timestamptz NOT NULL
);
CREATE TABLE ravemap_content_v817.review_links (
 uid text PRIMARY KEY, hash bytea NOT NULL REFERENCES ravemap_content_v817.payloads(hash),
 observed_at timestamptz NOT NULL
);
-- Preserve the prior proof's UID and metadata when content/revision changes.
CREATE TABLE ravemap_content_v817.version_links (
 kind text NOT NULL CHECK(kind IN('raw','review')),uid text NOT NULL,
 source_updated timestamptz,hash bytea NOT NULL REFERENCES ravemap_content_v817.payloads(hash),
 observed_at timestamptz NOT NULL,
 CHECK((kind='raw')=(source_updated IS NOT NULL)),
 UNIQUE NULLS NOT DISTINCT(kind,uid,source_updated,hash,observed_at)
);
ALTER TABLE ravemap_content_v817.version_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_versions_read ON ravemap_content_v817.version_links FOR SELECT TO service_role USING(true);
CREATE POLICY service_versions_insert ON ravemap_content_v817.version_links FOR INSERT TO service_role WITH CHECK(true);
ALTER TABLE ravemap_content_v817.payloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE ravemap_content_v817.raw_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE ravemap_content_v817.review_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_read_payload ON ravemap_content_v817.payloads FOR SELECT TO service_role USING (true);
CREATE POLICY service_insert_payload ON ravemap_content_v817.payloads FOR INSERT TO service_role WITH CHECK (true);
CREATE POLICY service_raw ON ravemap_content_v817.raw_links FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY service_review ON ravemap_content_v817.review_links FOR ALL TO service_role USING (true) WITH CHECK (true);
REVOKE ALL ON ALL TABLES IN SCHEMA ravemap_content_v817 FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON ravemap_content_v817.payloads,ravemap_content_v817.version_links TO service_role;
GRANT SELECT,INSERT,UPDATE ON ravemap_content_v817.raw_links,ravemap_content_v817.review_links TO service_role;
CREATE FUNCTION ravemap_content_v817.immutable_payload() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN RAISE EXCEPTION 'immutable payload'; END $$;
CREATE TRIGGER immutable_payload BEFORE UPDATE OR DELETE ON ravemap_content_v817.payloads FOR EACH ROW EXECUTE FUNCTION ravemap_content_v817.immutable_payload();
CREATE TRIGGER immutable_version BEFORE UPDATE OR DELETE ON ravemap_content_v817.version_links FOR EACH ROW EXECUTE FUNCTION ravemap_content_v817.immutable_payload();
CREATE FUNCTION ravemap_content_v817.archive_prior() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF TG_TABLE_NAME='raw_links' THEN
  IF OLD.hash IS DISTINCT FROM NEW.hash OR OLD.source_updated IS DISTINCT FROM NEW.source_updated THEN
   INSERT INTO ravemap_content_v817.version_links(kind,uid,source_updated,hash,observed_at) VALUES('raw',OLD.uid,OLD.source_updated,OLD.hash,OLD.observed_at) ON CONFLICT DO NOTHING;
  END IF;
 ELSE
  IF OLD.hash IS DISTINCT FROM NEW.hash THEN
   INSERT INTO ravemap_content_v817.version_links(kind,uid,source_updated,hash,observed_at) VALUES('review',OLD.uid,NULL,OLD.hash,OLD.observed_at) ON CONFLICT DO NOTHING;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER archive_raw BEFORE UPDATE ON ravemap_content_v817.raw_links FOR EACH ROW EXECUTE FUNCTION ravemap_content_v817.archive_prior();
CREATE TRIGGER archive_review BEFORE UPDATE ON ravemap_content_v817.review_links FOR EACH ROW EXECUTE FUNCTION ravemap_content_v817.archive_prior();
-- Actual V424 live semantics, not older V420 queue semantics.
CREATE FUNCTION ravemap_content_v817.enqueue_v424(p_uid text,p_changed boolean) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF p_changed THEN
  INSERT INTO ravemap_quality_private.publish_queue_v420(uid) VALUES(p_uid) ON CONFLICT(uid) DO UPDATE SET stagnant_runs=0,next_attempt_at=now(),quarantined_at=NULL;
 ELSE
  INSERT INTO ravemap_quality_private.publish_queue_v420(uid) VALUES(p_uid) ON CONFLICT(uid) DO NOTHING;
 END IF;
END $$;
CREATE FUNCTION ravemap_content_v817.intern(p jsonb) RETURNS bytea LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE h bytea; stored jsonb;
BEGIN
 IF p IS NULL THEN RAISE EXCEPTION 'null content'; END IF;
 h:=ravemap_content_v817.digest(p);
 INSERT INTO ravemap_content_v817.payloads(hash,payload) VALUES(h,p) ON CONFLICT(hash) DO NOTHING;
 SELECT payload INTO STRICT stored FROM ravemap_content_v817.payloads WHERE hash=h;
 -- Do not silently collapse numeric representation, even when JSONB equality would allow it.
 IF stored::text IS DISTINCT FROM p::text THEN RAISE EXCEPTION 'content digest collision'; END IF;
 RETURN h;
END $$;
CREATE VIEW ravemap_content_v817.transverse_raw_v400 WITH(security_invoker=true) AS
 SELECT l.uid,l.source_updated,p.payload,l.observed_at FROM ravemap_content_v817.raw_links l JOIN ravemap_content_v817.payloads p USING(hash);
CREATE VIEW ravemap_content_v817.transverse_review_v402 WITH(security_invoker=true) AS
 SELECT l.uid,p.payload,l.observed_at FROM ravemap_content_v817.review_links l JOIN ravemap_content_v817.payloads p USING(hash);
GRANT SELECT ON ravemap_content_v817.transverse_raw_v400,ravemap_content_v817.transverse_review_v402 TO service_role;
-- Both historical write paths use the same per-UID transaction lock; no lost older proof.
CREATE FUNCTION ravemap_content_v817.put_raw(p_uid text,p_updated timestamptz,p_payload jsonb,p_observed timestamptz,p_enqueue boolean DEFAULT true) RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE prior timestamptz; prior_hash bytea; h bytea; n integer; changed boolean;
BEGIN
 IF p_uid IS NULL OR p_updated IS NULL OR p_observed IS NULL OR p_payload IS NULL OR p_enqueue IS NULL THEN RAISE EXCEPTION 'missing raw metadata'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_uid,817));
 SELECT source_updated,hash INTO prior,prior_hash FROM ravemap_content_v817.raw_links WHERE uid=p_uid FOR UPDATE;
 IF FOUND AND prior>p_updated THEN RETURN false; END IF;
 changed:=prior_hash IS NOT NULL AND (SELECT payload FROM ravemap_content_v817.payloads WHERE hash=prior_hash) IS DISTINCT FROM p_payload;
 h:=ravemap_content_v817.intern(p_payload);
 INSERT INTO ravemap_content_v817.raw_links VALUES(p_uid,p_updated,h,p_observed)
 ON CONFLICT(uid) DO UPDATE SET source_updated=excluded.source_updated,hash=excluded.hash,observed_at=excluded.observed_at WHERE excluded.source_updated>=raw_links.source_updated;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n=1 AND p_enqueue THEN PERFORM ravemap_content_v817.enqueue_v424(p_uid,changed); END IF;
 RETURN n=1;
END $$;
CREATE FUNCTION ravemap_content_v817.put_review(p_uid text,p_payload jsonb,p_observed timestamptz,p_enqueue boolean DEFAULT true) RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE h bytea; prior_hash bytea; changed boolean;
BEGIN
 IF p_uid IS NULL OR p_observed IS NULL OR p_payload IS NULL OR p_enqueue IS NULL THEN RAISE EXCEPTION 'missing review metadata'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_uid,817));
 SELECT hash INTO prior_hash FROM ravemap_content_v817.review_links WHERE uid=p_uid FOR UPDATE;
 changed:=prior_hash IS NOT NULL AND (SELECT payload FROM ravemap_content_v817.payloads WHERE hash=prior_hash) IS DISTINCT FROM p_payload;
 h:=ravemap_content_v817.intern(p_payload);
 INSERT INTO ravemap_content_v817.review_links VALUES(p_uid,h,p_observed)
 ON CONFLICT(uid) DO UPDATE SET hash=excluded.hash,observed_at=excluded.observed_at;
 IF p_enqueue AND p_payload#>>'{rights,license,id}'='etalab-2.0' THEN PERFORM ravemap_content_v817.enqueue_v424(p_uid,changed); END IF;
 RETURN true;
END $$;
-- One consistent snapshot. Never discard an independent or different review. No queue replay.
CREATE FUNCTION ravemap_content_v817.backfill() RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE x record;
BEGIN
 IF current_database()<>'ravemap_v817_contract_test' THEN RAISE EXCEPTION 'offline only'; END IF;
 LOCK TABLE ravemap_quality_private.transverse_raw_v400,ravemap_quality_private.transverse_review_v402 IN SHARE MODE;
 LOCK TABLE ravemap_content_v817.payloads,ravemap_content_v817.raw_links,ravemap_content_v817.review_links,ravemap_content_v817.version_links IN EXCLUSIVE MODE;
 IF EXISTS(SELECT 1 FROM ravemap_content_v817.payloads) OR EXISTS(SELECT 1 FROM ravemap_content_v817.raw_links) OR EXISTS(SELECT 1 FROM ravemap_content_v817.review_links) OR EXISTS(SELECT 1 FROM ravemap_content_v817.version_links) THEN RAISE EXCEPTION 'nonempty destination'; END IF;
 FOR x IN SELECT * FROM ravemap_quality_private.transverse_raw_v400 ORDER BY uid LOOP
  PERFORM ravemap_content_v817.put_raw(x.uid,x.source_updated,x.payload,x.observed_at,false);
 END LOOP;
 FOR x IN SELECT * FROM ravemap_quality_private.transverse_review_v402 ORDER BY uid LOOP
  PERFORM ravemap_content_v817.put_review(x.uid,x.payload,x.observed_at,false);
 END LOOP;
 IF EXISTS(SELECT uid,source_updated,payload::text,observed_at FROM ravemap_quality_private.transverse_raw_v400 EXCEPT ALL SELECT uid,source_updated,payload::text,observed_at FROM ravemap_content_v817.transverse_raw_v400)
 OR EXISTS(SELECT uid,source_updated,payload::text,observed_at FROM ravemap_content_v817.transverse_raw_v400 EXCEPT ALL SELECT uid,source_updated,payload::text,observed_at FROM ravemap_quality_private.transverse_raw_v400)
 OR EXISTS(SELECT uid,payload::text,observed_at FROM ravemap_quality_private.transverse_review_v402 EXCEPT ALL SELECT uid,payload::text,observed_at FROM ravemap_content_v817.transverse_review_v402)
 OR EXISTS(SELECT uid,payload::text,observed_at FROM ravemap_content_v817.transverse_review_v402 EXCEPT ALL SELECT uid,payload::text,observed_at FROM ravemap_quality_private.transverse_review_v402) THEN RAISE EXCEPTION 'backfill parity failure'; END IF;
 RETURN jsonb_build_object('raw',(SELECT count(*) FROM ravemap_content_v817.raw_links),'review',(SELECT count(*) FROM ravemap_content_v817.review_links),'contents',(SELECT count(*) FROM ravemap_content_v817.payloads));
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA ravemap_content_v817 FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION ravemap_content_v817.digest(jsonb),ravemap_content_v817.intern(jsonb),ravemap_content_v817.put_raw(text,timestamptz,jsonb,timestamptz,boolean),ravemap_content_v817.put_review(text,jsonb,timestamptz,boolean),ravemap_content_v817.enqueue_v424(text,boolean) TO service_role;
COMMIT;
