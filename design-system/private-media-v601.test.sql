\set ON_ERROR_STOP on
BEGIN;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;

-- Minimal Storage catalog, with broad policies on an existing fixture bucket.
CREATE SCHEMA storage;
CREATE TABLE storage.buckets (
  id text PRIMARY KEY, name text NOT NULL, public boolean NOT NULL,
  file_size_limit bigint, allowed_mime_types text[]
);
CREATE TABLE storage.objects (
  bucket_id text NOT NULL REFERENCES storage.buckets(id), name text NOT NULL,
  owner_id text, PRIMARY KEY (bucket_id, name)
);
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA storage TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO anon, authenticated;
CREATE POLICY legacy_access ON storage.objects FOR ALL TO anon, authenticated
USING (true) WITH CHECK (true);
INSERT INTO storage.buckets VALUES ('legacy', 'legacy', false, NULL, NULL);
INSERT INTO storage.objects VALUES ('legacy', 'existing', NULL);

\ir private-media-v601.sql

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM storage.buckets WHERE id = 'ravemap-private-media'
    AND NOT public AND file_size_limit = 5242880
    AND allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']) THEN
    RAISE EXCEPTION 'Private bucket configuration missing';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
INSERT INTO storage.objects VALUES (
  'ravemap-private-media', auth.uid()::text || '/10000000-0000-0000-0000-000000000001.jpg', auth.uid()::text
);
DO $$
BEGIN
  IF (SELECT count(*) FROM storage.objects) <> 2 THEN
    RAISE EXCEPTION 'Owner or legacy object became inaccessible';
  END IF;
  UPDATE storage.objects SET name = auth.uid()::text || '/10000000-0000-0000-0000-000000000002.jpg'
    WHERE bucket_id = 'ravemap-private-media';
  IF FOUND THEN RAISE EXCEPTION 'Private object overwritten'; END IF;
  BEGIN
    UPDATE storage.objects SET bucket_id = 'ravemap-private-media',
      name = auth.uid()::text || '/10000000-0000-0000-0000-000000000002.jpg', owner_id = auth.uid()::text
      WHERE bucket_id = 'legacy';
    RAISE EXCEPTION 'Object moved into private bucket';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
DO $$
DECLARE
  other constant text := '00000000-0000-0000-0000-000000000001';
  own text := auth.uid()::text;
  leaf constant text := '/10000000-0000-0000-0000-000000000002.jpg';
  invalid record;
BEGIN
  IF EXISTS (SELECT FROM storage.objects WHERE bucket_id = 'ravemap-private-media') THEN
    RAISE EXCEPTION 'Cross-account read';
  END IF;
  DELETE FROM storage.objects WHERE bucket_id = 'ravemap-private-media';
  IF FOUND THEN RAISE EXCEPTION 'Cross-account delete'; END IF;

  FOR invalid IN SELECT * FROM (VALUES
    (other || leaf, own), (own || leaf, other), (own || leaf, NULL),
    (own || '/nested' || leaf, own), (own || replace(leaf, '.jpg', '.svg'), own)
  ) AS attempts(name, owner_id)
  LOOP
    BEGIN
      INSERT INTO storage.objects VALUES ('ravemap-private-media', invalid.name, invalid.owner_id);
      RAISE EXCEPTION 'Invalid media path or ownership accepted';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
END $$;

-- JWT-free guests cannot see private objects even with inherited broad policies.
SET LOCAL ROLE anon;
DO $$
BEGIN
  IF (SELECT count(*) FROM storage.objects) <> 1
    OR NOT EXISTS (SELECT FROM storage.objects WHERE bucket_id = 'legacy') THEN
    RAISE EXCEPTION 'Private object leaked or unrelated bucket changed';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"is_anonymous":true}', true);
DO $$
BEGIN
  IF EXISTS (SELECT FROM storage.objects WHERE bucket_id = 'ravemap-private-media') THEN
    RAISE EXCEPTION 'Anonymous session received authenticated media access';
  END IF;
  BEGIN
    INSERT INTO storage.objects VALUES ('ravemap-private-media',
      auth.uid()::text || '/10000000-0000-0000-0000-000000000003.png', auth.uid()::text);
    RAISE EXCEPTION 'Anonymous session uploaded private media';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
SELECT set_config('request.jwt.claims', '{}', true);
DELETE FROM storage.objects WHERE bucket_id = 'ravemap-private-media';
RESET ROLE;
DO $$
BEGIN
  IF EXISTS (SELECT FROM storage.objects WHERE bucket_id = 'ravemap-private-media') THEN
    RAISE EXCEPTION 'Owner delete failed';
  END IF;
  RAISE NOTICE 'PASS A07 private Storage ACL blocks cross-account access and permits owner deletion';
END $$;
ROLLBACK;
