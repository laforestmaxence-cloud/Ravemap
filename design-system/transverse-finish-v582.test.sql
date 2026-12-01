\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
 IF current_database()<>'ravemap_v582_contract_test' THEN RAISE EXCEPTION 'wrong test database'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $$;
CREATE SCHEMA ravemap_quality_private;
-- Timestamp helper is the only stub. No provider, cron or Supabase.
CREATE FUNCTION ravemap_quality_private.safe_timestamp_v369(t text) RETURNS timestamptz LANGUAGE plpgsql AS $$ BEGIN RETURN t::timestamptz; EXCEPTION WHEN others THEN RETURN NULL; END $$;
\ir ravemap_v400_transverse_state.sql
\ir ravemap_v402_private_review_capture.sql

CREATE TEMP TABLE legacy_definitions AS SELECT oid,pg_get_functiondef(oid) AS body FROM pg_proc WHERE oid IN ('public.ravemap_transverse_claim_v400()'::regprocedure,'public.ravemap_transverse_finish_v400(uuid,int,int,jsonb,jsonb,text)'::regprocedure,'public.ravemap_transverse_capture_v402(uuid,jsonb)'::regprocedure);
\ir transverse-finish-v582.sql
DO $$ DECLARE t uuid; r jsonb; e jsonb:='[{"uid":"582","updatedAt":"2026-01-02T00:00:00Z","rights":{"license":{"id":"etalab-2.0"}}}]'; BEGIN
 IF has_function_privilege('anon','public.ravemap_transverse_finish_v582(uuid,int,int,jsonb,jsonb,text)','EXECUTE') OR has_function_privilege('authenticated','public.ravemap_transverse_finish_v582(uuid,int,int,jsonb,jsonb,text)','EXECUTE') OR NOT has_function_privilege('service_role','public.ravemap_transverse_finish_v582(uuid,int,int,jsonb,jsonb,text)','EXECUTE') THEN RAISE EXCEPTION 'candidate privileges'; END IF;
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 r:=public.ravemap_transverse_finish_v582(t,200,1,e,'["page1"]');
 IF r->>'status' IS DISTINCT FROM 'success' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 a JOIN ravemap_quality_private.transverse_review_v402 b USING(uid) WHERE a.uid='582' AND a.payload=b.payload) THEN RAISE EXCEPTION 'atomic RPC failed'; END IF;
 RAISE NOTICE 'PASS B02 V582 additive RPC, capture and client privilege denial';
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 r:=public.ravemap_transverse_finish_v582(t,200,1,e,'[{}]');
 IF r->>'status' IS DISTINCT FROM 'failed' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='["page1"]' AND lease IS NULL AND last_error='invalid_cursor') THEN RAISE EXCEPTION 'invalid cursor accepted'; END IF;
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 r:=public.ravemap_transverse_finish_v582(t,200,1,'{}',NULL);
 IF r->>'status' IS DISTINCT FROM 'failed' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='["page1"]' AND last_error='invalid_page') THEN RAISE EXCEPTION 'invalid page accepted'; END IF;
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 r:=public.ravemap_transverse_finish_v582(t,503,NULL,'{}','{}','unexpected secret-like error text');
 IF r->>'status' IS DISTINCT FROM 'failed' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='["page1"]' AND last_error='import_error') THEN RAISE EXCEPTION 'error sanitizer failed'; END IF;
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 r:=public.ravemap_transverse_finish_v582(t,200,1,e,'null'::jsonb);
 IF r->>'status' IS DISTINCT FROM 'success' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor IS NULL AND watermark IS NOT NULL AND lease IS NULL) THEN RAISE EXCEPTION 'final page failed'; END IF;
 RAISE NOTICE 'PASS B02 V582 malformed page/cursor rejected, retry and JSON null final page';
END $$;
CREATE TEMP TABLE keep_raw AS SELECT * FROM ravemap_quality_private.transverse_raw_v400;
CREATE TEMP TABLE keep_review AS SELECT * FROM ravemap_quality_private.transverse_review_v402;
CREATE TEMP TABLE keep_state AS SELECT * FROM ravemap_quality_private.transverse_state_v400;
CREATE TEMP TABLE keep_quota AS SELECT * FROM ravemap_quality_private.transverse_quota_v400;
\ir transverse-finish-v582.rollback.sql
DO $$ BEGIN
 IF to_regprocedure('public.ravemap_transverse_finish_v582(uuid,int,int,jsonb,jsonb,text)') IS NOT NULL THEN RAISE EXCEPTION 'RPC still exists'; END IF;
 IF EXISTS(SELECT 1 FROM legacy_definitions d WHERE pg_get_functiondef(d.oid) IS DISTINCT FROM d.body) THEN RAISE EXCEPTION 'legacy changed'; END IF;
 IF EXISTS(SELECT * FROM keep_raw EXCEPT SELECT * FROM ravemap_quality_private.transverse_raw_v400) OR EXISTS(SELECT * FROM ravemap_quality_private.transverse_raw_v400 EXCEPT SELECT * FROM keep_raw)
 OR EXISTS(SELECT * FROM keep_review EXCEPT SELECT * FROM ravemap_quality_private.transverse_review_v402) OR EXISTS(SELECT * FROM ravemap_quality_private.transverse_review_v402 EXCEPT SELECT * FROM keep_review)
 OR EXISTS(SELECT * FROM keep_state EXCEPT SELECT * FROM ravemap_quality_private.transverse_state_v400) OR EXISTS(SELECT * FROM ravemap_quality_private.transverse_state_v400 EXCEPT SELECT * FROM keep_state)
 OR EXISTS(SELECT * FROM keep_quota EXCEPT SELECT * FROM ravemap_quality_private.transverse_quota_v400) OR EXISTS(SELECT * FROM ravemap_quality_private.transverse_quota_v400 EXCEPT SELECT * FROM keep_quota) THEN RAISE EXCEPTION 'rollback changed data'; END IF;
 RAISE NOTICE 'PASS B02 V582 rollback preserves raw, review, state, quota and legacy RPCs';
END $$;
ROLLBACK;
