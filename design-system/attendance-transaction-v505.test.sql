\set ON_ERROR_STOP on
BEGIN;
\i /tmp/attendance-transaction-v505.sql
DO $$ BEGIN
 IF NOT pg_temp.redeem_v505('alice','event1','nonce-00000000001',clock_timestamp()+interval '5 minutes') THEN RAISE EXCEPTION 'valid receipt failed'; END IF;
 IF pg_temp.redeem_v505('alice','event1','nonce-00000000001',clock_timestamp()+interval '5 minutes') THEN RAISE EXCEPTION 'replay accepted'; END IF;
 IF pg_temp.redeem_v505('alice','event1','nonce-00000000002',clock_timestamp()+interval '5 minutes') THEN RAISE EXCEPTION 'duplicate event accepted'; END IF;
 IF pg_temp.redeem_v505('bob','event2','nonce-00000000001',clock_timestamp()+interval '5 minutes') THEN RAISE EXCEPTION 'nonce reuse accepted'; END IF;
 IF pg_temp.redeem_v505('bob','event2','nonce-00000000003',clock_timestamp()-interval '1 second') THEN RAISE EXCEPTION 'expired accepted'; END IF;
 IF (SELECT count(*) FROM pg_temp.attendance_receipts_v505)<>1 THEN RAISE EXCEPTION 'unexpected receipts'; END IF;
 RAISE NOTICE 'PASS attendance transaction constraints';
END $$;
ROLLBACK;
