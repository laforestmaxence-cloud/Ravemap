\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'ravemap_private_account_test' THEN
    RAISE EXCEPTION 'This suite requires the disposable private account database';
  END IF;
END $$;

-- Minimal companion schema. PostgreSQL enforces the real grants and policies below;
-- the session identifier simulates the claim already verified by the API boundary.
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
GRANT USAGE ON SCHEMA auth TO authenticated;

CREATE TABLE public.events(
  id uuid PRIMARY KEY, title text, category_id text, start_at timestamptz,
  publication_status text, visibility text, event_status text
);
CREATE TABLE public.ravemap_event_proposals(owner uuid, status text);
GRANT SELECT ON public.events, public.ravemap_event_proposals TO authenticated;

\i /tmp/v29.4-private-profiles.sql
\i /tmp/v30.0-outing-style.sql
\i /tmp/v31.1-private-exploration.sql

INSERT INTO auth.users VALUES
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');
INSERT INTO public.events VALUES
  ('10000000-0000-0000-0000-000000000001', 'Fixture A', 'music', now() - interval '1 day', 'published', 'public', 'scheduled'),
  ('10000000-0000-0000-0000-000000000002', 'Fixture B', 'nature', now() - interval '1 day', 'published', 'public', 'scheduled'),
  ('10000000-0000-0000-0000-000000000003', 'Fixture future', 'music', now() + interval '1 day', 'published', 'public', 'scheduled'),
  ('10000000-0000-0000-0000-000000000004', 'Fixture privée', 'music', now() - interval '1 day', 'review', 'private', 'scheduled'),
  ('10000000-0000-0000-0000-000000000005', 'Fixture annulée', 'music', now() - interval '1 day', 'published', 'public', 'cancelled');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
INSERT INTO public.ravemap_profiles(user_id, pseudo) VALUES (auth.uid(), 'A');
INSERT INTO public.ravemap_user_favorites(user_id, event_key) VALUES (auth.uid(), 'a');
INSERT INTO public.ravemap_exploration_log(event_id) VALUES ('10000000-0000-0000-0000-000000000001');

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
DO $$
DECLARE
  other constant uuid := '00000000-0000-0000-0000-000000000001';
  candidate uuid;
  progress jsonb;
BEGIN
  IF EXISTS (SELECT FROM public.ravemap_profiles)
    OR EXISTS (SELECT FROM public.ravemap_user_favorites)
    OR EXISTS (SELECT FROM public.ravemap_exploration_log) THEN
    RAISE EXCEPTION 'cross-account private read';
  END IF;
  progress := public.ravemap_v311_progress();
  IF progress->'entries' IS DISTINCT FROM '[]'::jsonb
    OR progress->'favorites' IS DISTINCT FROM '0'::jsonb
    OR progress->'visits' IS DISTINCT FROM '0'::jsonb THEN
    RAISE EXCEPTION 'cross-account aggregate read';
  END IF;

  UPDATE public.ravemap_profiles SET pseudo = 'updated' WHERE user_id = other;
  IF FOUND THEN RAISE EXCEPTION 'cross-account profile update'; END IF;
  DELETE FROM public.ravemap_user_favorites WHERE user_id = other;
  IF FOUND THEN RAISE EXCEPTION 'cross-account favorites delete'; END IF;
  DELETE FROM public.ravemap_exploration_log WHERE user_id = other;
  IF FOUND THEN RAISE EXCEPTION 'cross-account exploration delete'; END IF;

  INSERT INTO public.ravemap_profiles(user_id, pseudo) VALUES (auth.uid(), 'B');
  INSERT INTO public.ravemap_exploration_log(event_id) VALUES ('10000000-0000-0000-0000-000000000002');
  BEGIN
    UPDATE public.ravemap_profiles SET user_id = other WHERE user_id = auth.uid();
    RAISE EXCEPTION 'profile owner reassignment accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.ravemap_user_favorites(user_id, event_key) VALUES (other, 'forged');
    RAISE EXCEPTION 'cross-account favorite insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.ravemap_exploration_log(user_id,event_id)
    VALUES (other, '10000000-0000-0000-0000-000000000002');
    RAISE EXCEPTION 'explicit exploration owner accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  FOR candidate IN SELECT id FROM public.events WHERE title NOT IN ('Fixture A','Fixture B') LOOP
    BEGIN
      INSERT INTO public.ravemap_exploration_log(event_id) VALUES (candidate);
      RAISE EXCEPTION 'ineligible exploration event accepted: %', candidate;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
  progress := public.ravemap_v311_progress();
  IF progress->'visits' IS DISTINCT FROM '1'::jsonb
    OR progress #>> '{entries,0,title}' IS DISTINCT FROM 'Fixture B' THEN
    RAISE EXCEPTION 'unexpected exploration for account B';
  END IF;
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
DO $$
DECLARE
  progress jsonb := public.ravemap_v311_progress();
BEGIN
  IF progress #>> '{entries,0,title}' IS DISTINCT FROM 'Fixture A'
    OR progress->'favorites' IS DISTINCT FROM '1'::jsonb
    OR (SELECT pseudo FROM public.ravemap_profiles) IS DISTINCT FROM 'A' THEN
    RAISE EXCEPTION 'original owner data changed';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  IF EXISTS (SELECT FROM public.ravemap_profiles)
    OR EXISTS (SELECT FROM public.ravemap_user_favorites)
    OR EXISTS (SELECT FROM public.ravemap_exploration_log) THEN
    RAISE EXCEPTION 'authenticated role without an identity can see private rows';
  END IF;
END $$;

SET LOCAL ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM public.ravemap_v311_progress();
    RAISE EXCEPTION 'guest can execute exploration RPC';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  IF has_table_privilege('anon', 'public.ravemap_profiles', 'SELECT')
    OR has_table_privilege('anon', 'public.ravemap_user_favorites', 'SELECT')
    OR has_table_privilege('anon', 'public.ravemap_exploration_log', 'SELECT') THEN
    RAISE EXCEPTION 'guest can select private account tables';
  END IF;
  RAISE NOTICE 'PASS A06 actual private profile, favorites and exploration policies enforce account and guest separation';
END $$;
RESET ROLE;
ROLLBACK;
