-- Disposable integration with private-quota.sql. No objects in public.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'ravemap_private_quota_test' THEN
    RAISE EXCEPTION 'Disposable private quota database required';
  END IF;
END $$;
CREATE SCHEMA ravemap_private_write;
REVOKE ALL ON SCHEMA ravemap_private_write FROM PUBLIC;
CREATE TABLE ravemap_private_write.images (
  account_id uuid NOT NULL,
  object_id uuid NOT NULL,
  jpeg bytea NOT NULL CHECK (octet_length(jpeg) BETWEEN 1 AND 614400),
  PRIMARY KEY (account_id, object_id),
  FOREIGN KEY (account_id, object_id) REFERENCES ravemap_private_quota.receipts
);

-- Only the isolated trusted normalizer receives EXECUTE. Its account argument
-- is a synthetic identity in this candidate, never a public client parameter.
CREATE FUNCTION ravemap_private_write.put(a uuid, k uuid, content bytea)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE result text;
BEGIN
  IF content IS NULL OR octet_length(content) NOT BETWEEN 1 AND 614400 THEN
    RAISE EXCEPTION 'Invalid encoded length';
  END IF;
  result := ravemap_private_quota.reserve(a,k,octet_length(content));
  IF result = 'already_reserved' THEN
    SELECT CASE WHEN jpeg = content THEN 'already_stored' ELSE 'content_conflict' END INTO STRICT result
      FROM ravemap_private_write.images WHERE account_id=a AND object_id=k;
  ELSIF result = 'reserved' THEN
    INSERT INTO ravemap_private_write.images VALUES (a,k,content);
    result := 'stored';
  END IF;
  RETURN result;
END $$;
CREATE FUNCTION ravemap_private_write.erase(a uuid, k uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE result text;
BEGIN
  result := ravemap_private_quota.release(a,k);
  IF result = 'released' THEN
    DELETE FROM ravemap_private_write.images WHERE account_id=a AND object_id=k;
    IF NOT FOUND THEN RAISE EXCEPTION 'Missing image for active receipt'; END IF;
    RETURN 'deleted';
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA ravemap_private_write FROM PUBLIC;
CREATE ROLE ravemap_private_write_bridge LOGIN;
GRANT USAGE ON SCHEMA ravemap_private_write TO ravemap_private_write_bridge;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA ravemap_private_write TO ravemap_private_write_bridge;
COMMIT;
