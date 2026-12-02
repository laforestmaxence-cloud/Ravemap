BEGIN;
DO $$ BEGIN
  IF current_database() <> 'ravemap_private_quota_test' THEN RAISE EXCEPTION 'Fixture only'; END IF;
END $$;
CREATE SCHEMA ravemap_bridge;
REVOKE ALL ON SCHEMA ravemap_bridge FROM PUBLIC;
CREATE TABLE ravemap_bridge.uploads (
  account_id uuid, object_id uuid, digest text NOT NULL CHECK(digest ~ '^[0-9a-f]{64}$'),
  confirmed boolean NOT NULL DEFAULT false, PRIMARY KEY(account_id,object_id),
  FOREIGN KEY(account_id,object_id) REFERENCES ravemap_private_quota.receipts
);
CREATE FUNCTION ravemap_bridge.prepare(a uuid, k uuid, n integer, hash text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE result text; existing ravemap_bridge.uploads%ROWTYPE;
BEGIN
  result := ravemap_private_quota.reserve(a,k,n);
  IF result='reserved' THEN
    INSERT INTO ravemap_bridge.uploads VALUES(a,k,hash,false);
    RETURN 'ready';
  ELSIF result='already_reserved' THEN
    SELECT * INTO existing FROM ravemap_bridge.uploads WHERE account_id=a AND object_id=k;
    IF NOT FOUND THEN RETURN 'review'; END IF;
    RETURN CASE WHEN existing.digest=hash THEN 'ready' ELSE 'content_conflict' END;
  END IF;
  RETURN result;
END $$;
CREATE FUNCTION ravemap_bridge.confirm(a uuid, k uuid, hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  -- Use the same lock order as reserve and release before confirming any observation.
  PERFORM 1 FROM ravemap_private_quota.accounts WHERE account_id=a FOR UPDATE;
  IF NOT EXISTS (SELECT 1 FROM ravemap_private_quota.receipts
                 WHERE account_id=a AND object_id=k AND NOT released) THEN
    RETURN false;
  END IF;
  UPDATE ravemap_bridge.uploads SET confirmed=true
  WHERE account_id=a AND object_id=k AND digest=hash;
  RETURN FOUND;
END
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA ravemap_bridge FROM PUBLIC;
CREATE ROLE ravemap_bridge_worker LOGIN;
GRANT USAGE ON SCHEMA ravemap_bridge TO ravemap_bridge_worker;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA ravemap_bridge TO ravemap_bridge_worker;
COMMIT;
