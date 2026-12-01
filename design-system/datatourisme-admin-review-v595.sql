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
END $install$;
