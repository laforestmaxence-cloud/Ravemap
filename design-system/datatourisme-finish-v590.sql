-- Candidate for the disposable DATAtourisme integration database.
DO $install$
BEGIN
  IF current_database() <> 'ravemap_v588_datatourisme_test' THEN
    RAISE EXCEPTION 'This candidate requires the disposable DATAtourisme database';
  END IF;

  CREATE FUNCTION public.ravemap_datatourisme_finish_v590(
    p_token uuid, p_page integer, p_next integer, p_success boolean
  ) RETURNS boolean
  LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
  AS $$
  DECLARE
    deadline timestamptz;
  BEGIN
    IF current_user <> 'service_role' THEN
      RAISE EXCEPTION 'Service only' USING ERRCODE = '42501';
    END IF;
    IF p_page IS NULL OR p_page < 1 OR p_success IS NULL
      OR (p_success AND (p_next IS NULL OR p_next < 1)) THEN
      RETURN false;
    END IF;

    SELECT feed.worker_until INTO deadline
      FROM public.ravemap_v273_feeds AS feed
      WHERE feed.id = 'datatourisme-public'
        AND feed.worker_token = p_token AND feed.next_page = p_page
      FOR UPDATE;

    IF deadline IS NULL OR deadline <= pg_catalog.clock_timestamp() THEN
      RETURN false;
    END IF;

    RETURN public.ravemap_v281_finish(p_token, p_page, p_next, p_success);
  END $$;

  REVOKE ALL ON FUNCTION public.ravemap_datatourisme_finish_v590(uuid, integer, integer, boolean)
    FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.ravemap_datatourisme_finish_v590(uuid, integer, integer, boolean)
    TO service_role;
END $install$;
