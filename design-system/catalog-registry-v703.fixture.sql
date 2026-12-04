-- Only for disposable B05 fixture. Proofs synthetic, not verified provider evidence.
INSERT INTO b05_stage.sources VALUES ('v703a','https://v703a.invalid/'),('v703b','https://v703b.invalid/');
INSERT INTO b05_stage.proofs VALUES
('v703a','v703a','a','2026-01-01','2026-01-02','scheduled','V703 Test','2031-02-01 10:00Z','2031-02-01 12:00Z','v703venue','59','https://v703a.invalid/a'),
('v703b','v703b','b','2026-01-01','2026-01-02','scheduled','V703 Test','2031-02-01 10:00Z','2031-02-01 12:00Z','v703venue','59','https://v703b.invalid/b');
SELECT b05_stage.observe(proof_id) FROM b05_stage.proofs WHERE proof_id IN ('v703a','v703b');
