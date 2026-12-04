-- Candidate only. Install exclusively in a disposable database.
BEGIN;
CREATE SCHEMA b05_stage;
REVOKE ALL ON SCHEMA b05_stage FROM PUBLIC;
CREATE TABLE b05_stage.sources(source text PRIMARY KEY CHECK(source ~ '^[A-Za-z0-9._:-]{1,160}$'), origin text NOT NULL CHECK(origin ~ '^https://[a-z0-9.-]+/$'));
-- Proof rows must be supplied by a trusted verification adapter, not by an import client.
CREATE TABLE b05_stage.proofs(
 proof_id text PRIMARY KEY CHECK(proof_id ~ '^[A-Za-z0-9._:-]{1,160}$'),
 source text NOT NULL REFERENCES b05_stage.sources,
 occurrence text NOT NULL CHECK(occurrence ~ '^[A-Za-z0-9._:-]{1,160}$'),
 updated timestamptz NOT NULL, observed timestamptz NOT NULL CHECK(observed>=updated),
 status text NOT NULL CHECK(status IN ('scheduled','cancelled','postponed')),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 250),
 starts timestamptz NOT NULL, ends timestamptz NOT NULL CHECK(ends>starts),
 venue text NOT NULL CHECK(venue ~ '^[A-Za-z0-9._:-]{1,160}$'),
 department text NOT NULL CHECK(department ~ '^(2[AB]|[0-9]{2,3})$'),
 url text NOT NULL CHECK(length(url)<=2048 AND url ~ '^https://[a-z0-9.-]+/[^[:space:]]*$'),
 CHECK(isfinite(updated) AND isfinite(observed) AND isfinite(starts) AND isfinite(ends))
);
CREATE TABLE b05_stage.observations(proof_id text PRIMARY KEY REFERENCES b05_stage.proofs);
CREATE FUNCTION b05_stage.check_observation() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM b05_stage.proofs p JOIN b05_stage.sources s USING(source)
 WHERE p.proof_id=NEW.proof_id AND p.observed<=statement_timestamp() AND left(p.url,length(s.origin))=s.origin) THEN
  RAISE EXCEPTION 'Invalid proof' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION b05_stage.check_observation() FROM PUBLIC;
CREATE TRIGGER validate_observation BEFORE INSERT ON b05_stage.observations FOR EACH ROW EXECUTE FUNCTION b05_stage.check_observation();
-- Trusted staging writer. A proof can be replayed, never edited or deleted by this function.
CREATE FUNCTION b05_stage.observe(p_id text) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE n integer;
BEGIN
 INSERT INTO b05_stage.observations(proof_id)
 SELECT p.proof_id FROM b05_stage.proofs p JOIN b05_stage.sources s USING(source)
 WHERE p.proof_id=p_id AND p.observed<=statement_timestamp() AND left(p.url,length(s.origin))=s.origin
 ON CONFLICT DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN n=1;
END $$;
REVOKE ALL ON FUNCTION b05_stage.observe(text) FROM PUBLIC;
CREATE VIEW b05_stage.history WITH(security_invoker=true) AS SELECT p.* FROM b05_stage.observations o JOIN b05_stage.proofs p USING(proof_id);
CREATE VIEW b05_stage.current WITH(security_invoker=true) AS
WITH latest AS (SELECT h.*,max(updated) OVER(PARTITION BY source,occurrence) AS last_updated FROM b05_stage.history h),
 versions AS (SELECT * FROM latest WHERE updated=last_updated),
 states AS (SELECT source,occurrence,max(observed) AS last_observed,count(DISTINCT ROW(status,title,starts,ends,venue,department,url))>1 AS conflict FROM versions GROUP BY source,occurrence),
 picked AS (SELECT DISTINCT ON(source,occurrence) * FROM versions ORDER BY source,occurrence,observed DESC,proof_id)
SELECT p.source,p.occurrence,p.updated,s.last_observed,CASE WHEN s.conflict THEN 'review' ELSE p.status END AS state,
 CASE WHEN s.conflict THEN NULL ELSE p.proof_id END AS current_proof,
 CASE WHEN s.conflict THEN NULL ELSE p.starts END AS starts,CASE WHEN s.conflict THEN NULL ELSE p.ends END AS ends
FROM picked p JOIN states s USING(source,occurrence);
REVOKE ALL ON ALL TABLES IN SCHEMA b05_stage FROM PUBLIC;
COMMIT;
