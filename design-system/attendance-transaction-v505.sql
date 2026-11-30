-- Disposable PostgreSQL prototype only; never deploy as-is.
CREATE TEMP TABLE attendance_receipts_v505 (
 account_id text NOT NULL, event_id text NOT NULL, nonce text NOT NULL UNIQUE,
 confirmed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(account_id,event_id)
);
CREATE FUNCTION pg_temp.redeem_v505(p_account text,p_event text,p_nonce text,p_exp timestamptz)
RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE n integer;
BEGIN
 -- Caller must be trusted backend after verifying signature, identity and organizer.
 IF p_account IS NULL OR p_event IS NULL OR p_nonce IS NULL OR p_exp IS NULL
 OR length(p_account) NOT BETWEEN 1 AND 128 OR length(p_event) NOT BETWEEN 1 AND 128
 OR length(p_nonce) NOT BETWEEN 16 AND 128 OR p_exp <= clock_timestamp()
 THEN RETURN false; END IF;
 INSERT INTO pg_temp.attendance_receipts_v505(account_id,event_id,nonce)
 VALUES(p_account,p_event,p_nonce) ON CONFLICT DO NOTHING;
 GET DIAGNOSTICS n = ROW_COUNT;
 RETURN n = 1;
END $$;
