BEGIN;
DO $$ BEGIN
  IF current_database() <> 'ravemap_private_media_test' THEN RAISE EXCEPTION 'Fixture only'; END IF;
END $$;
CREATE POLICY normalized_bridge_insert ON storage.objects AS RESTRICTIVE FOR INSERT TO anon,authenticated
  WITH CHECK(bucket_id <> 'ravemap-private-media' OR
    ((SELECT auth.jwt())->>'ravemap_upload_key' = name
      AND (SELECT auth.jwt())->>'aud' = 'ravemap-storage-bridge'));
-- Erasure and release require a separately reconciled deletion. Regular clients cannot delete.
CREATE POLICY normalized_bridge_delete ON storage.objects AS RESTRICTIVE FOR DELETE TO anon,authenticated
  USING(bucket_id <> 'ravemap-private-media');
COMMIT;
