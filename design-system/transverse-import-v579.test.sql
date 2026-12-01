\set ON_ERROR_STOP on
-- B02 offline prototype. Actual historical V400/V402 SQL, disposable DB only.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'ravemap_v579_test' THEN RAISE EXCEPTION 'wrong test database'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $$;
CREATE SCHEMA ravemap_quality_private;
-- Timestamp helper is the only stub. No provider, cron or Supabase.
CREATE FUNCTION ravemap_quality_private.safe_timestamp_v369(t text) RETURNS timestamptz LANGUAGE plpgsql AS $$ BEGIN RETURN t::timestamptz; EXCEPTION WHEN others THEN RETURN NULL; END $$;
\ir ravemap_v400_transverse_state.sql
\ir ravemap_v402_private_review_capture.sql
CREATE FUNCTION pg_temp.fixture(u text,t text) RETURNS jsonb LANGUAGE sql AS $$
 SELECT jsonb_build_object('uid',u,'updatedAt',t,'rights',jsonb_build_object('license',jsonb_build_object('id','etalab-2.0')))
$$;
-- Reproduce the separate-capture failure with actual historical RPCs.
DO $$ DECLARE token uuid; newer jsonb:=pg_temp.fixture('1','2026-01-02T00:00:00Z'); older jsonb:=pg_temp.fixture('1','2026-01-01T00:00:00Z'); result jsonb; BEGIN
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 result:=public.ravemap_transverse_finish_v400(token,200,1,jsonb_build_array(newer),'["page1"]',NULL);
 IF result->>'status' IS DISTINCT FROM 'success' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 WHERE uid='1' AND payload=newer) OR EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_review_v402) THEN RAISE EXCEPTION 'missing capture reproduction failed'; END IF;
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 PERFORM public.ravemap_transverse_capture_v402(token,jsonb_build_array(older));
 result:=public.ravemap_transverse_finish_v400(token,200,1,jsonb_build_array(older),'["page2"]',NULL);
 IF result->>'status' IS DISTINCT FROM 'success' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 WHERE uid='1' AND payload=newer) OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_review_v402 WHERE uid='1' AND payload=older) THEN RAISE EXCEPTION 'stale capture reproduction failed'; END IF;
 RAISE NOTICE 'PASS B02 historical missing capture and stale review divergence reproduced';
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 UPDATE ravemap_quality_private.transverse_state_v400 SET lease_until=now()-interval '1 second' WHERE id=1;
 result:=public.ravemap_transverse_finish_v400(token,200,0,'[]','["page3"]',NULL);
 IF result->>'status' IS DISTINCT FROM 'success' THEN RAISE EXCEPTION 'expired historical finish reproduction failed'; END IF;
 RAISE NOTICE 'PASS B02 historical finish accepts expired lease';
END $$;
-- Candidate: transaction-scoped lease lock; only accepted raw payloads are captured.
-- pg_temp intentionally prevents this candidate from being a production RPC.
CREATE FUNCTION pg_temp.finish_atomic(p_token uuid,p_http int,p_total int,p_events jsonb,p_after jsonb,p_error text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE result jsonb; valid_lease boolean;
BEGIN
 SELECT lease_until>clock_timestamp() INTO valid_lease FROM ravemap_quality_private.transverse_state_v400 WHERE id=1 AND lease=p_token FOR UPDATE;
 IF valid_lease IS DISTINCT FROM true THEN RETURN jsonb_build_object('status','invalid_lease'); END IF;
 IF p_http=200 AND p_error IS NULL THEN
  IF jsonb_typeof(p_events) IS DISTINCT FROM 'array' THEN p_error:='invalid_page';
  ELSIF jsonb_array_length(p_events)>100 OR octet_length(p_events::text)>10000000 THEN p_error:='invalid_page'; END IF;
  IF p_after IS NOT NULL AND jsonb_typeof(p_after) IS DISTINCT FROM 'array' THEN p_error:='invalid_cursor'; END IF;
 END IF;
 result:=public.ravemap_transverse_finish_v400(p_token,p_http,p_total,p_events,p_after,p_error);
 IF result->>'status'='success' THEN
  INSERT INTO ravemap_quality_private.transverse_review_v402(uid,payload)
  SELECT r.uid,r.payload FROM ravemap_quality_private.transverse_raw_v400 r
  WHERE EXISTS(SELECT 1 FROM jsonb_array_elements(p_events) e WHERE e->>'uid'=r.uid AND e=r.payload)
  ON CONFLICT(uid) DO UPDATE SET payload=excluded.payload,observed_at=now();
 END IF;
 RETURN result;
END $$;
DO $$ DECLARE token uuid; stale uuid; result jsonb; newer jsonb:=pg_temp.fixture('1','2026-01-02T00:00:00Z'); older jsonb:=pg_temp.fixture('1','2026-01-01T00:00:00Z'); fresh jsonb:=pg_temp.fixture('2','2026-01-03T00:00:00Z'); BEGIN
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 result:=pg_temp.finish_atomic(token,200,1,jsonb_build_array(newer),'["page4"]');
 IF result->>'status' IS DISTINCT FROM 'success' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 r JOIN ravemap_quality_private.transverse_review_v402 q USING(uid) WHERE r.uid='1' AND r.payload=newer AND q.payload=r.payload) THEN RAISE EXCEPTION 'atomic capture failed'; END IF;
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 result:=pg_temp.finish_atomic(token,200,1,jsonb_build_array(older),'["page5"]');
 IF result->>'status' IS DISTINCT FROM 'success' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_review_v402 WHERE uid='1' AND payload=newer) THEN RAISE EXCEPTION 'older page replaced review'; END IF;
 RAISE NOTICE 'PASS B02 atomic capture follows accepted raw and rejects stale overwrite';
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 result:=pg_temp.finish_atomic(token,200,1,jsonb_build_array(fresh),'["page5"]');
 IF result->>'status' IS DISTINCT FROM 'failed' OR EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_review_v402 WHERE uid='2') OR EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 WHERE uid='2') OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='["page5"]' AND lease IS NULL) THEN RAISE EXCEPTION 'repeated cursor modified state'; END IF;
 RAISE NOTICE 'PASS B02 repeated cursor refused without capture or advance';
 stale:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 UPDATE ravemap_quality_private.transverse_state_v400 SET lease_until=now()-interval '1 second' WHERE id=1;
 result:=pg_temp.finish_atomic(stale,200,1,jsonb_build_array(fresh),'["page6"]');
 IF result->>'status' IS DISTINCT FROM 'invalid_lease' THEN RAISE EXCEPTION 'expired lease accepted'; END IF;
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 result:=pg_temp.finish_atomic(stale,200,1,jsonb_build_array(fresh),'["page6"]');
 IF result->>'status' IS DISTINCT FROM 'invalid_lease' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE lease=token AND cursor='["page5"]') THEN RAISE EXCEPTION 'stale lease affected replacement'; END IF;
 result:=pg_temp.finish_atomic(token,200,1,jsonb_build_array(fresh),'["page6"]','capture_failed');
 IF result->>'status' IS DISTINCT FROM 'failed' OR EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 WHERE uid='2') OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='["page5"]' AND lease IS NULL) THEN RAISE EXCEPTION 'failed page advanced'; END IF;
 RAISE NOTICE 'PASS B02 lease expiry, replacement and error preserve cursor';
END $$;
-- A failure during review insertion must roll back raw, state and cursor together.
CREATE FUNCTION pg_temp.inject_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.uid='2' AND current_setting('ravemap.inject_capture_failure',true)='yes' THEN RAISE check_violation USING MESSAGE='injected capture failure'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER test_capture_failure BEFORE INSERT OR UPDATE ON ravemap_quality_private.transverse_review_v402 FOR EACH ROW EXECUTE FUNCTION pg_temp.inject_failure();
DO $$ DECLARE token uuid; result jsonb; fresh jsonb:=pg_temp.fixture('2','2026-01-03T00:00:00Z'); BEGIN
 token:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 PERFORM set_config('ravemap.inject_capture_failure','yes',true);
 BEGIN
  PERFORM pg_temp.finish_atomic(token,200,1,jsonb_build_array(fresh),'["page6"]');
  RAISE EXCEPTION 'injected failure did not propagate';
 EXCEPTION WHEN check_violation THEN
  IF SQLERRM<>'injected capture failure' THEN RAISE; END IF;
 END;
 IF EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 WHERE uid='2') OR EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_review_v402 WHERE uid='2') OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='["page5"]' AND lease=token) THEN RAISE EXCEPTION 'partial commit after failed capture'; END IF;
 PERFORM set_config('ravemap.inject_capture_failure','no',true);
 result:=pg_temp.finish_atomic(token,200,1,jsonb_build_array(fresh),'["page6"]');
 IF result->>'status' IS DISTINCT FROM 'success' OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_raw_v400 r JOIN ravemap_quality_private.transverse_review_v402 q USING(uid) WHERE r.uid='2' AND r.payload=q.payload) OR NOT EXISTS(SELECT 1 FROM ravemap_quality_private.transverse_state_v400 WHERE cursor='["page6"]' AND lease IS NULL) THEN RAISE EXCEPTION 'atomic retry failed'; END IF;
 RAISE NOTICE 'PASS B02 injected capture failure rolls back raw and cursor; retry succeeds';
END $$;
ROLLBACK;
