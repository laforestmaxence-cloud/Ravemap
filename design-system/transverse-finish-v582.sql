-- B02 V58.2: additive candidate for a disposable database ONLY.
-- Requires historical V400/V402 tables/functions; no changes to legacy RPCs.
-- Apply and rollback in an explicit transaction. Do not copy to production.
DO $$ BEGIN IF current_database()<>'ravemap_v582_contract_test' THEN RAISE EXCEPTION 'V582 disposable database required'; END IF; END $$;
CREATE FUNCTION public.ravemap_transverse_finish_v582(p_token uuid,p_http int,p_total int,p_events jsonb,p_after jsonb,p_error text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE result jsonb; valid_lease boolean;
BEGIN
 IF current_database()<>'ravemap_v582_contract_test' THEN RAISE EXCEPTION 'offline only'; END IF;
 SELECT lease_until>clock_timestamp() INTO valid_lease FROM ravemap_quality_private.transverse_state_v400 WHERE id=1 AND lease=p_token FOR UPDATE;
 IF valid_lease IS DISTINCT FROM true THEN RETURN jsonb_build_object('status','invalid_lease'); END IF;
 IF p_after='null'::jsonb THEN p_after:=NULL; END IF;
 IF p_http IS DISTINCT FROM 200 AND p_error IS NULL THEN p_error:='provider_http'; END IF;
 IF p_error IS NULL THEN
  IF jsonb_typeof(p_events) IS DISTINCT FROM 'array' THEN p_error:='invalid_page';
  ELSIF jsonb_array_length(p_events)>100 OR octet_length(p_events::text)>10000000 THEN p_error:='invalid_page';
  ELSIF EXISTS(SELECT 1 FROM jsonb_array_elements(p_events) AS e(value) WHERE jsonb_typeof(e.value)<>'object') THEN p_error:='invalid_page'; END IF;
  IF p_total<0 THEN p_error:='invalid_total'; END IF;
  IF p_after IS NOT NULL THEN
   IF jsonb_typeof(p_after) IS DISTINCT FROM 'array' THEN p_error:='invalid_cursor';
   ELSIF jsonb_array_length(p_after) NOT BETWEEN 1 AND 10 THEN p_error:='invalid_cursor';
   ELSIF EXISTS(SELECT 1 FROM jsonb_array_elements(p_after) AS c(value) WHERE jsonb_typeof(c.value) NOT IN ('string','number') OR (jsonb_typeof(c.value)='string' AND length(c.value#>>'{}') NOT BETWEEN 1 AND 1024)) THEN p_error:='invalid_cursor'; END IF;
  END IF;
 END IF;
 IF p_error IS NOT NULL THEN
  -- Never send malformed JSON to the legacy function; keep only a bounded, known error code.
  p_error:=CASE WHEN p_error IN ('provider_http','network_or_invalid_response','invalid_page','invalid_cursor','invalid_total','response_too_large') THEN p_error ELSE 'import_error' END;
  p_events:='[]'::jsonb; p_after:=NULL; p_total:=NULL;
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
REVOKE ALL ON FUNCTION public.ravemap_transverse_finish_v582(uuid,int,int,jsonb,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ravemap_transverse_finish_v582(uuid,int,int,jsonb,jsonb,text) TO service_role;
