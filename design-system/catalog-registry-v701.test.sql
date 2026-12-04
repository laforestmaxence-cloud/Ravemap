\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE b05_fixture_reader NOLOGIN;
CREATE ROLE b05_fixture_writer NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_fixture_reader,b05_fixture_writer;
GRANT SELECT ON ALL TABLES IN SCHEMA b05_stage TO b05_fixture_reader,b05_fixture_writer;
GRANT INSERT ON b05_stage.observations TO b05_fixture_writer;
GRANT EXECUTE ON FUNCTION b05_stage.observe(text) TO b05_fixture_writer;
INSERT INTO b05_stage.sources VALUES ('oa','https://source.invalid/'),('dt','https://other.invalid/');
INSERT INTO b05_stage.proofs VALUES
('first','oa','a','2026-01-01','2026-01-02','scheduled','Concert','2027-01-01','2027-01-02','venue','59','https://source.invalid/a'),
('cancel','oa','a','2026-01-03','2026-01-04','cancelled','Concert','2027-01-01','2027-01-02','venue','59','https://source.invalid/a'),
('old','oa','a','2026-01-01','2026-01-05','scheduled','Concert','2027-01-01','2027-01-02','venue','59','https://source.invalid/a'),
('neighbor','dt','b','2026-01-01','2026-01-02','scheduled','Concert','2027-01-01','2027-01-02','venue','59','https://other.invalid/b'),
('report','oa','c','2026-01-03','2026-01-04','postponed','Atelier','2027-01-01','2027-01-02','venue','59','https://source.invalid/c'),
('conflict','oa','a','2026-01-03','2026-01-06','scheduled','Concert','2027-01-01','2027-01-02','venue','59','https://source.invalid/a'),
('new','oa','a','2026-01-07','2026-01-08','postponed','Concert','2027-02-01','2027-02-02','venue','59','https://source.invalid/a'),
('wrong','oa','d','2026-01-01','2026-01-02','scheduled','Faux','2027-01-01','2027-01-02','venue','59','https://source.invalid.evil/d');
SET ROLE b05_fixture_writer;
DO $$ BEGIN
 IF NOT b05_stage.observe('first') THEN RAISE EXCEPTION 'initial import'; END IF;
 IF b05_stage.observe('first') THEN RAISE EXCEPTION 'replay'; END IF;
 IF b05_stage.observe('missing') OR b05_stage.observe('wrong') THEN RAISE EXCEPTION 'proof'; END IF;
 BEGIN INSERT INTO b05_stage.observations VALUES ('wrong'); RAISE EXCEPTION 'direct invalid proof accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 IF NOT b05_stage.observe('cancel') OR NOT b05_stage.observe('old') OR NOT b05_stage.observe('neighbor') OR NOT b05_stage.observe('report') THEN RAISE EXCEPTION 'ingest'; END IF;
 IF (SELECT state FROM b05_stage.current WHERE source='oa' AND occurrence='a')  IS DISTINCT FROM 'cancelled' OR (SELECT last_observed FROM b05_stage.current WHERE source='oa' AND occurrence='a')  IS DISTINCT FROM '2026-01-04'::timestamptz THEN RAISE EXCEPTION 'late revision'; END IF;
 IF (SELECT count(*) FROM b05_stage.current)<>3 OR (SELECT state FROM b05_stage.current WHERE source='dt') IS DISTINCT FROM 'scheduled' THEN RAISE EXCEPTION 'absence'; END IF;
 IF NOT b05_stage.observe('conflict') THEN RAISE EXCEPTION 'conflict ingest'; END IF;
 IF (SELECT state FROM b05_stage.current WHERE occurrence='a') IS DISTINCT FROM 'review' OR (SELECT current_proof FROM b05_stage.current WHERE occurrence='a') IS NOT NULL THEN RAISE EXCEPTION 'conflict state: %',(SELECT row_to_json(c) FROM b05_stage.current c WHERE occurrence='a'); END IF;
 IF NOT b05_stage.observe('new') THEN RAISE EXCEPTION 'resolution ingest'; END IF;
 IF (SELECT state FROM b05_stage.current WHERE occurrence='a') IS DISTINCT FROM 'postponed' OR (SELECT count(*) FROM b05_stage.history WHERE occurrence='a')<>5 THEN RAISE EXCEPTION 'resolution state: %',(SELECT row_to_json(c) FROM b05_stage.current c WHERE occurrence='a'); END IF;
 BEGIN UPDATE b05_stage.proofs SET title='tamper'; RAISE EXCEPTION 'writer edited proof'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET ROLE b05_fixture_reader;
DO $$ BEGIN
 BEGIN PERFORM b05_stage.observe('first'); RAISE EXCEPTION 'reader wrote'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 IF (SELECT count(*) FROM b05_stage.history)<>7 THEN RAISE EXCEPTION 'history count'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
SELECT 'B05 V701 registry: proof, replay, history, late status, conflict, absence, grants PASS' AS result;
