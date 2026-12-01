-- Candidate for the disposable Storage policy fixture.
DO $$
BEGIN
  IF current_database() <> 'ravemap_private_media_test' THEN
    RAISE EXCEPTION 'This candidate requires the disposable private media database';
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('ravemap-private-media', 'ravemap-private-media', false, 5242880,
        ARRAY['image/jpeg', 'image/png', 'image/webp']);

-- Restrict this bucket even when an existing permissive policy matches.
CREATE POLICY ravemap_private_media_scope ON storage.objects AS RESTRICTIVE
FOR ALL TO anon, authenticated
USING (
  bucket_id <> 'ravemap-private-media'
  OR (
    current_user = 'authenticated'
    AND ((SELECT auth.jwt())->>'is_anonymous') IS DISTINCT FROM 'true'
    AND owner_id = (SELECT auth.uid()::text)
    AND name ~ ('^' || (SELECT auth.uid()::text) || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](jpg|png|webp)$')
  )
);

-- Publish a replacement at a new path and delete the old object via Storage API.
CREATE POLICY ravemap_private_media_immutable ON storage.objects AS RESTRICTIVE
FOR UPDATE TO anon, authenticated
USING (bucket_id <> 'ravemap-private-media')
WITH CHECK (bucket_id <> 'ravemap-private-media');

CREATE POLICY ravemap_private_media_read ON storage.objects
FOR SELECT TO authenticated USING (bucket_id = 'ravemap-private-media');
CREATE POLICY ravemap_private_media_upload ON storage.objects
FOR INSERT TO authenticated WITH CHECK (bucket_id = 'ravemap-private-media');
CREATE POLICY ravemap_private_media_remove ON storage.objects
FOR DELETE TO authenticated USING (bucket_id = 'ravemap-private-media');
