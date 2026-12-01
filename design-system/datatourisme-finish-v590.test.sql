\set ON_ERROR_STOP on
BEGIN;
ALTER TABLE public.ravemap_v273_feeds
  ADD COLUMN next_page integer DEFAULT 1,
  ADD COLUMN checked_at timestamptz;
CREATE TABLE public.sync_settings(id integer PRIMARY KEY, enabled boolean);
INSERT INTO public.sync_settings VALUES (1, true);

\i /tmp/v28.1-batched-import.sql
\i /tmp/datatourisme-finish-v590.sql

GRANT SELECT, UPDATE ON public.ravemap_v273_feeds TO service_role;
GRANT SELECT ON public.sync_settings TO service_role;

SET LOCAL ROLE service_role;
DO $$
DECLARE
  expired constant uuid := 'aa000000-0000-0000-0000-000000000001';
  replacement constant uuid := 'aa000000-0000-0000-0000-000000000002';
  retry constant uuid := 'aa000000-0000-0000-0000-000000000003';
BEGIN
  UPDATE public.ravemap_v273_feeds
    SET worker_token = expired, worker_until = now() - interval '1 minute';
  IF public.ravemap_v281_finish(expired, 1, 2, true) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Expected historical finish to accept the expired lease';
  END IF;
  IF (SELECT next_page FROM public.ravemap_v273_feeds WHERE id = 'datatourisme-public') <> 2 THEN
    RAISE EXCEPTION 'Expected historical finish to advance the cursor';
  END IF;

  UPDATE public.ravemap_v273_feeds
    SET next_page = 1, worker_token = expired, worker_until = now() - interval '1 minute';
  IF public.ravemap_datatourisme_finish_v590(expired, 1, 2, true) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Candidate accepted expired lease';
  END IF;
  IF public.ravemap_v281_claim(replacement) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'Expired lease was not recoverable at the original cursor';
  END IF;
  IF public.ravemap_datatourisme_finish_v590(expired, 1, 2, true) IS DISTINCT FROM false
    OR public.ravemap_datatourisme_finish_v590(replacement, 1, NULL, true) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Candidate accepted replaced lease or invalid next page';
  END IF;
  IF public.ravemap_datatourisme_finish_v590(replacement, 1, NULL, false) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Live worker could not release after failure';
  END IF;
  IF public.ravemap_v281_claim(retry) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'Failure advanced the cursor';
  END IF;
  IF public.ravemap_datatourisme_finish_v590(retry, 1, 2, true) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Live retry failed to save the next page';
  END IF;
  IF public.ravemap_datatourisme_finish_v590(retry, 1, 2, true) IS DISTINCT FROM false
    OR (SELECT next_page FROM public.ravemap_v273_feeds WHERE id = 'datatourisme-public') <> 2 THEN
    RAISE EXCEPTION 'Finalization was repeated or lost';
  END IF;
END $$;

RESET ROLE;
DO $$
BEGIN
  IF has_function_privilege('anon', 'public.ravemap_datatourisme_finish_v590(uuid,integer,integer,boolean)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.ravemap_datatourisme_finish_v590(uuid,integer,integer,boolean)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Unexpected client permission to finalize';
  END IF;
  RAISE NOTICE 'PASS B02 DATAtourisme finalization rejects expired and replaced leases, safely releases and resumes';
END $$;
ROLLBACK;
