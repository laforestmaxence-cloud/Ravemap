\set ON_ERROR_STOP on
DO $$ BEGIN
 IF current_database()<>'ravemap_v817_contract_test' THEN RAISE EXCEPTION 'wrong database'; END IF;
 CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
END $$;
CREATE SCHEMA ravemap_quality_private;
CREATE FUNCTION ravemap_quality_private.safe_timestamp_v369(t text) RETURNS timestamptz LANGUAGE plpgsql AS $$ BEGIN RETURN t::timestamptz; EXCEPTION WHEN others THEN RETURN NULL; END $$;
\ir ../sql/ravemap_v400_transverse_state.sql
\ir ../sql/ravemap_v402_private_review_capture.sql
