\set ON_ERROR_STOP on
CREATE ROLE b05_review_reader702 NOLOGIN;
CREATE ROLE b05_reviewer702 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_review_reader702,b05_reviewer702;
GRANT SELECT ON b05_stage.sources,b05_stage.proofs,b05_stage.observations,b05_stage.history,b05_stage.current,b05_stage.export702,b05_stage.review702 TO b05_review_reader702,b05_reviewer702;
GRANT EXECUTE ON FUNCTION b05_stage.iso702(timestamptz),b05_stage.version702() TO b05_review_reader702,b05_reviewer702;
GRANT INSERT(snapshot,left_proof,right_proof,expected_revision,decision) ON b05_stage.review702 TO b05_reviewer702;
INSERT INTO b05_stage.sources VALUES ('v702a','https://v702a.invalid/'),('v702b','https://v702b.invalid/');
INSERT INTO b05_stage.proofs VALUES
('v702a','v702a','a','2026-12-01 10:00Z','2026-12-04 10:00Z','scheduled','Concert','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/a'),
('v702b','v702b','b','2026-12-01 10:00Z','2026-12-04 10:00Z','scheduled','Concert','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702b.invalid/b'),
('v702c','v702a','c','2026-12-01 10:00Z','2026-12-01 11:00Z','cancelled','Atelier','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/c'),
('v702d','v702a','d','2026-12-01 10:00Z','2026-12-04 10:00Z','postponed','Balade','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/d'),
('v702e','v702a','e','2026-12-01 10:00Z','2026-12-02 10:00Z','scheduled','Expo','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/e'),
('v702f','v702a','e','2026-12-01 10:00Z','2026-12-03 10:00Z','cancelled','Expo','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/e'),
('v702g','v702a','c','2026-11-30 10:00Z','2026-12-04 11:00Z','scheduled','Atelier','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/c'),
('v702h','v702a','a','2026-12-01 10:00Z','2026-12-04 10:00Z','scheduled','Concert','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/a'),
('v702new','v702a','a','2026-12-04 11:00Z','2026-12-04 11:00Z','cancelled','Concert','2031-01-01 10:00Z','2031-01-01 12:00Z','v','59','https://v702a.invalid/a');
SELECT b05_stage.observe(proof_id) FROM b05_stage.proofs WHERE proof_id LIKE 'v702%' AND proof_id<>'v702new';
-- Confirm normalized timestamp representation rejects silent submillisecond truncation.
DO $$ BEGIN BEGIN PERFORM b05_stage.iso702('2026-12-01 10:00:00.000001Z'); RAISE EXCEPTION 'precision accepted' USING ERRCODE='XX000'; EXCEPTION WHEN raise_exception THEN NULL; END; END $$;
SET ROLE b05_review_reader702;
DO $$ BEGIN BEGIN INSERT INTO b05_stage.review702(snapshot,left_proof,right_proof,expected_revision,decision) VALUES (b05_stage.version702(),'v702a','v702b',0,'separate'); RAISE EXCEPTION 'reader wrote'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;
RESET ROLE;
