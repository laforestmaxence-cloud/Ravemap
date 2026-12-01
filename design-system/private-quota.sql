-- Isolated candidate for a trusted private-media writer. Bytes must be measured by that writer.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'ravemap_private_quota_test' THEN
    RAISE EXCEPTION 'Disposable private quota database required';
  END IF;
END $$;
CREATE SCHEMA ravemap_private_quota;
REVOKE ALL ON SCHEMA ravemap_private_quota FROM PUBLIC;
CREATE TABLE ravemap_private_quota.accounts (
  account_id uuid PRIMARY KEY,
  byte_limit bigint NOT NULL CHECK (byte_limit >= 0),
  used_bytes bigint NOT NULL DEFAULT 0 CHECK (used_bytes BETWEEN 0 AND byte_limit)
);
CREATE TABLE ravemap_private_quota.receipts (
  account_id uuid REFERENCES ravemap_private_quota.accounts NOT NULL,
  object_id uuid NOT NULL,
  bytes bigint NOT NULL CHECK (bytes > 0),
  released boolean NOT NULL DEFAULT false,
  PRIMARY KEY (account_id, object_id)
);

CREATE FUNCTION ravemap_private_quota.reserve(p_account uuid, p_object uuid, p_bytes bigint)
RETURNS text LANGUAGE plpgsql SET search_path = pg_catalog, ravemap_private_quota, pg_temp AS $$
DECLARE
  account accounts%ROWTYPE;
  receipt receipts%ROWTYPE;
BEGIN
  IF p_object IS NULL OR p_bytes IS NULL OR p_bytes <= 0 THEN
    RAISE EXCEPTION 'Invalid media reservation' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO account FROM accounts WHERE account_id = p_account FOR UPDATE;
  IF NOT FOUND THEN RETURN 'account_missing'; END IF;
  SELECT * INTO receipt FROM receipts WHERE account_id = p_account AND object_id = p_object;
  IF FOUND THEN
    IF receipt.released THEN RETURN 'released'; END IF;
    IF receipt.bytes <> p_bytes THEN RETURN 'size_conflict'; END IF;
    RETURN 'already_reserved';
  END IF;
  IF p_bytes > account.byte_limit - account.used_bytes THEN RETURN 'quota_exceeded'; END IF;
  INSERT INTO receipts(account_id, object_id, bytes) VALUES(p_account, p_object, p_bytes);
  UPDATE accounts SET used_bytes = used_bytes + p_bytes WHERE account_id = p_account;
  RETURN 'reserved';
END $$;

-- The trusted writer calls release after confirmed backend deletion or confirmed failed upload.
-- Preserve the receipt to fence stale retries that arrive after deletion.
CREATE FUNCTION ravemap_private_quota.release(p_account uuid, p_object uuid)
RETURNS text LANGUAGE plpgsql SET search_path = pg_catalog, ravemap_private_quota, pg_temp AS $$
DECLARE
  released_bytes bigint;
BEGIN
  PERFORM 1 FROM accounts WHERE account_id = p_account FOR UPDATE;
  IF NOT FOUND THEN RETURN 'account_missing'; END IF;
  UPDATE receipts SET released = true
    WHERE account_id = p_account AND object_id = p_object AND NOT released
    RETURNING bytes INTO released_bytes;
  IF NOT FOUND THEN RETURN 'no_active_receipt'; END IF;
  UPDATE accounts SET used_bytes = used_bytes - released_bytes WHERE account_id = p_account;
  RETURN 'released';
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA ravemap_private_quota FROM PUBLIC;
COMMIT;
