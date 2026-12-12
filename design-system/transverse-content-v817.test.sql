\set ON_ERROR_STOP on
BEGIN;
-- Seed through actual historical RPCs: matched payload, raw only, independent review, differing versions.
DO $$ DECLARE t uuid; r jsonb; e jsonb:='[{"uid":"101","updatedAt":"2026-01-02T00:00:00Z","rights":{"license":{"id":"etalab-2.0"}},"title":{"fr":"Alpha"}},{"uid":"102","updatedAt":"2026-01-02T00:00:00Z","rights":{"license":{"id":"etalab-2.0"}}},{"uid":"103","updatedAt":"2026-01-02T00:00:00Z","rights":{"license":{"id":"etalab-2.0"}}}]'; BEGIN
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 PERFORM public.ravemap_transverse_capture_v402(t,jsonb_build_array(e->0,jsonb_build_object('uid','104','independent',true),jsonb_set(e->2,'{title}','"different"')));
 r:=public.ravemap_transverse_finish_v400(t,200,3,e,NULL);
 IF r->>'status' IS DISTINCT FROM 'success' OR r->>'saved' IS DISTINCT FROM '3' THEN RAISE EXCEPTION 'legacy setup failed'; END IF;
END $$;
CREATE TEMP TABLE saved_queue AS SELECT * FROM ravemap_quality_private.publish_queue_v420;
CREATE TEMP TABLE original_functions AS SELECT oid,pg_get_functiondef(oid) body FROM pg_proc WHERE oid IN ('public.ravemap_transverse_claim_v400()'::regprocedure,'public.ravemap_transverse_finish_v400(uuid,integer,integer,jsonb,jsonb,text)'::regprocedure,'public.ravemap_transverse_capture_v402(uuid,jsonb)'::regprocedure);
DO $$ DECLARE n jsonb; BEGIN
 n:=ravemap_content_v817.backfill();
 IF n IS DISTINCT FROM '{"raw":3,"review":3,"contents":5}'::jsonb THEN RAISE EXCEPTION 'wrong sharing counts: %',n; END IF;
 IF EXISTS(SELECT * FROM saved_queue EXCEPT ALL SELECT * FROM ravemap_quality_private.publish_queue_v420) OR EXISTS(SELECT * FROM ravemap_quality_private.publish_queue_v420 EXCEPT ALL SELECT * FROM saved_queue) THEN RAISE EXCEPTION 'backfill requeued'; END IF;
 IF NOT EXISTS(SELECT 1 FROM ravemap_content_v817.transverse_review_v402 WHERE uid='104' AND payload->>'independent'='true') THEN RAISE EXCEPTION 'lost independent review'; END IF;
 IF NOT EXISTS(SELECT 1 FROM ravemap_content_v817.transverse_raw_v400 a JOIN ravemap_content_v817.transverse_review_v402 b USING(uid) WHERE a.uid='103' AND a.payload<>b.payload) THEN RAISE EXCEPTION 'lost differing review'; END IF;
 IF has_schema_privilege('anon','ravemap_content_v817','USAGE') OR has_schema_privilege('authenticated','ravemap_content_v817','USAGE') OR has_table_privilege('service_role','ravemap_content_v817.payloads','DELETE') OR has_table_privilege('service_role','ravemap_content_v817.payloads','UPDATE') THEN RAISE EXCEPTION 'privilege leak'; END IF;
 BEGIN
  PERFORM ravemap_content_v817.backfill();
  RAISE EXCEPTION 'second backfill accepted' USING ERRCODE='XX001';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 RAISE NOTICE 'V817 backfill exact parity, one shared payload, independent/different review, no requeue PASS';
END $$;
-- Same timestamp transaction; replay equivalent old and candidate operations then compare both projections.
UPDATE ravemap_quality_private.publish_queue_v420 SET stagnant_runs=3,quarantined_at=now(),next_attempt_at=now()+interval '10 minutes' WHERE uid='101';
DO $$ DECLARE x record; BEGIN
 SELECT * INTO STRICT x FROM ravemap_content_v817.transverse_raw_v400 WHERE uid='101';
 PERFORM ravemap_content_v817.put_raw(x.uid,x.source_updated,x.payload,now());
 IF NOT EXISTS(SELECT 1 FROM ravemap_quality_private.publish_queue_v420 WHERE uid='101' AND quarantined_at IS NOT NULL AND stagnant_runs=3) THEN RAISE EXCEPTION 'unchanged raw cleared quarantine'; END IF;
 PERFORM ravemap_content_v817.put_review(x.uid,x.payload,now());
 IF NOT EXISTS(SELECT 1 FROM ravemap_quality_private.publish_queue_v420 WHERE uid='101' AND quarantined_at IS NOT NULL AND stagnant_runs=3) THEN RAISE EXCEPTION 'unchanged review cleared quarantine'; END IF;
 IF EXISTS(SELECT 1 FROM ravemap_content_v817.version_links) THEN RAISE EXCEPTION 'unchanged replay inflated history'; END IF;
END $$;
DO $$ DECLARE t uuid; r jsonb; e jsonb:='[{"uid":"101","updatedAt":"2026-01-03T00:00:00Z","rights":{"license":{"id":"etalab-2.0"}},"title":{"fr":"Revised"}}]'; oldhash bytea; BEGIN
 SELECT hash INTO oldhash FROM ravemap_content_v817.raw_links WHERE uid='101';
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 r:=ravemap_content_v817.finish_v400(t,200,1,e,NULL);
 IF r->>'status' IS DISTINCT FROM 'success' OR r->>'saved' IS DISTINCT FROM '1' THEN RAISE EXCEPTION 'candidate finish failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM ravemap_quality_private.publish_queue_v420 WHERE uid='101' AND quarantined_at IS NULL AND stagnant_runs=0 AND next_attempt_at=now()) THEN RAISE EXCEPTION 'changed candidate did not release quarantine'; END IF;
 IF NOT EXISTS(SELECT 1 FROM ravemap_content_v817.review_links WHERE uid='101' AND hash=oldhash) THEN RAISE EXCEPTION 'old review mutated'; END IF;
 IF NOT EXISTS(SELECT 1 FROM ravemap_content_v817.payloads WHERE hash=oldhash) THEN RAISE EXCEPTION 'old payload gone'; END IF;
 IF ravemap_content_v817.put_raw('101','2026-01-01',e->0,now()) THEN RAISE EXCEPTION 'stale raw overwrote'; END IF;
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 PERFORM public.ravemap_transverse_finish_v400(t,200,1,e,NULL);
 IF EXISTS(SELECT uid,source_updated,payload::text,observed_at FROM ravemap_content_v817.transverse_raw_v400 EXCEPT ALL SELECT uid,source_updated,payload::text,observed_at FROM ravemap_quality_private.transverse_raw_v400) THEN RAISE EXCEPTION 'raw RPC projection mismatch'; END IF;
 t:=(public.ravemap_transverse_claim_v400()->>'token')::uuid;
 IF ravemap_content_v817.capture_v402(t,e)<>1 OR public.ravemap_transverse_capture_v402(t,e)<>1 THEN RAISE EXCEPTION 'capture mismatch'; END IF;
 PERFORM public.ravemap_transverse_finish_v400(t,200,1,e,NULL);
 IF EXISTS(SELECT uid,payload::text,observed_at FROM ravemap_content_v817.transverse_review_v402 EXCEPT ALL SELECT uid,payload::text,observed_at FROM ravemap_quality_private.transverse_review_v402) OR EXISTS(SELECT uid,payload::text,observed_at FROM ravemap_quality_private.transverse_review_v402 EXCEPT ALL SELECT uid,payload::text,observed_at FROM ravemap_content_v817.transverse_review_v402) THEN RAISE EXCEPTION 'review RPC projection mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM original_functions WHERE pg_get_functiondef(oid) IS DISTINCT FROM body) THEN RAISE EXCEPTION 'legacy RPC changed'; END IF;
 IF (SELECT count(*) FROM ravemap_content_v817.version_links WHERE uid='101' AND hash=oldhash AND (kind='raw' AND source_updated='2026-01-02T00:00:00Z'::timestamptz OR kind='review' AND source_updated IS NULL))<>2 THEN RAISE EXCEPTION 'lost old proof identity/metadata'; END IF;
 PERFORM ravemap_content_v817.put_raw('101','2026-01-03T00:00:00Z',e->0,now());
 PERFORM ravemap_content_v817.put_review('101',e->0,now());
 IF (SELECT count(*) FROM ravemap_content_v817.version_links)<>2 THEN RAISE EXCEPTION 'unchanged revision inflated history'; END IF;
 RAISE NOTICE 'V818 V424 quarantine parity, raw/review historical proof links PASS';
 BEGIN
  UPDATE ravemap_content_v817.payloads SET payload=payload WHERE hash=oldhash;
  RAISE EXCEPTION 'mutation accepted' USING ERRCODE='XX001';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 BEGIN
  DELETE FROM ravemap_content_v817.payloads WHERE hash=oldhash;
  RAISE EXCEPTION 'deletion accepted' USING ERRCODE='XX001';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 RAISE NOTICE 'V817 legacy RPC parity, independent revision, queue, stale rejection, immutability PASS';
END $$;
COMMIT;
