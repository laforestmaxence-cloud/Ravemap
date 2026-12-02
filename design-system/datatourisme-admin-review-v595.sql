-- Read-only administrator RPC candidate for the disposable integration database.
DO $install$
BEGIN
  IF current_database() <> 'ravemap_v588_datatourisme_test' THEN
    RAISE EXCEPTION 'This candidate requires the disposable DATAtourisme database';
  END IF;

  CREATE SCHEMA ravemap_datatourisme_review;
  REVOKE ALL ON SCHEMA ravemap_datatourisme_review FROM PUBLIC, anon, authenticated;
  GRANT USAGE ON SCHEMA ravemap_datatourisme_review TO authenticated;

  CREATE FUNCTION ravemap_datatourisme_review.periods(p_uri text)
  RETURNS TABLE(
    source_uri text, period_start date, period_end date, publication_status text,
    last_seen date, observation_id text, source_updated date, producer text, reason text
  )
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
  AS $review$
  BEGIN
    IF auth.uid() IS NULL OR auth.role() IS DISTINCT FROM 'authenticated'
      OR public.is_ravemap_admin() IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
      SELECT r.source_uri, r.period_start, r.period_end, r.publication_status,
        r.last_seen, r.observation_id::text, r.source_updated, r.producer, r.reason
      FROM ravemap_quality_private.datatourisme_period_review_v593(p_uri) AS r
      ORDER BY r.period_start, r.period_end;
  END $review$;

  REVOKE ALL ON FUNCTION ravemap_datatourisme_review.periods(text) FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION ravemap_datatourisme_review.periods(text) TO authenticated;

  CREATE FUNCTION public.ravemap_datatourisme_admin_review_v595(p_uri text)
  RETURNS TABLE(
    source_uri text, period_start date, period_end date, publication_status text,
    last_seen date, observation_id text, source_updated date, producer text, reason text
  )
  LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
  AS $api$
    SELECT * FROM ravemap_datatourisme_review.periods(p_uri)
    ORDER BY period_start, period_end;
  $api$;

  REVOKE ALL ON FUNCTION public.ravemap_datatourisme_admin_review_v595(text) FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.ravemap_datatourisme_admin_review_v595(text) TO authenticated;
  -- The original RPC remains available to existing callers. This envelope is a single
  -- JSON value, so PostgREST row limits cannot silently truncate a page of evidence.
  CREATE FUNCTION public.ravemap_datatourisme_review_page_v628(
    p_uri text, p_offset integer DEFAULT 0, p_revision text DEFAULT NULL,
    p_limit integer DEFAULT 25
  ) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = ''
  AS $page$
  DECLARE
    evidence jsonb;
    revision text;
    window_rows jsonb;
    total integer;
  BEGIN
    IF p_offset IS NULL OR p_offset < 0 OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 100
      OR (p_offset > 0 AND p_revision IS NULL) THEN
      RAISE EXCEPTION 'Invalid review cursor' USING ERRCODE='22023';
    END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.period_start,r.period_end),'[]'::jsonb)
      INTO evidence FROM public.ravemap_datatourisme_admin_review_v595(p_uri) AS r;
    revision := encode(sha256(convert_to(jsonb_build_array(p_uri,evidence)::text,'UTF8')),'hex');
    IF p_revision IS NOT NULL AND p_revision IS DISTINCT FROM revision THEN
      RAISE EXCEPTION 'Review changed; restart from first page' USING ERRCODE='PT409';
    END IF;
    total := jsonb_array_length(evidence);
    IF p_offset > total THEN RAISE EXCEPTION 'Invalid review cursor' USING ERRCODE='22023'; END IF;
    SELECT coalesce(jsonb_agg(evidence -> i ORDER BY i),'[]'::jsonb) INTO window_rows
      FROM generate_series(p_offset, p_offset + least(p_limit,total-p_offset) - 1) AS i;
    RETURN jsonb_build_object('rows', window_rows, 'revision', revision,
      'next', CASE WHEN total-p_offset > p_limit THEN p_offset+p_limit END);
  END $page$;
  REVOKE ALL ON FUNCTION public.ravemap_datatourisme_review_page_v628(text,integer,text,integer) FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.ravemap_datatourisme_review_page_v628(text,integer,text,integer) TO authenticated;
END $install$;
