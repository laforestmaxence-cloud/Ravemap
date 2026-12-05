-- Synthetic staging only. No deletes or changes to existing history.
BEGIN;
CREATE FUNCTION b05_stage.capacity709(rh text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 PERFORM b05_stage.require_pair708(rh);
 RETURN b05_stage.status707() || jsonb_build_object('sessions',(SELECT count(*) FROM b05_stage.session708),'journal',(SELECT count(*) FROM b05_stage.action708));
END $$;
CREATE FUNCTION b05_stage.archive709() RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Invalid isolation'; END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 -- Deliberately omit credentials, raw bundles, keys, photographs and event contents.
 RETURN jsonb_build_object(
 'sessions',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',session_id,'operator',operator_id,'scope',scope,'issued',floor(extract(epoch FROM issued_at)*1000)::bigint,'expires',floor(extract(epoch FROM expires_at)*1000)::bigint,'revoked',floor(extract(epoch FROM revoked_at)*1000)::bigint) ORDER BY session_id),'[]'::jsonb) FROM b05_stage.session708),
 'pairs',(SELECT coalesce(jsonb_agg(jsonb_build_object('read',read_id,'action',action_id) ORDER BY read_id),'[]'::jsonb) FROM b05_stage.pair708),
 'tickets',(SELECT coalesce(jsonb_agg(ticket ORDER BY ticket),'[]'::jsonb) FROM b05_stage.queue706),
 'attempts',(SELECT coalesce(jsonb_agg(jsonb_build_object('ticket',ticket,'revision',revision,'trustRevision',trust_revision,'state',state,'reason',reason) ORDER BY ticket,revision),'[]'::jsonb) FROM b05_stage.attempt706),
 'actions',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'session',session_id,'ticket',ticket,'revision',attempt,'state',outcome) ORDER BY id),'[]'::jsonb) FROM b05_stage.action708));
END $$;
REVOKE ALL ON FUNCTION b05_stage.capacity709(text),b05_stage.archive709() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION b05_stage.capacity709(text) TO b05_pair_gateway708;
CREATE ROLE b05_archive_reader709 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_archive_reader709;
GRANT EXECUTE ON FUNCTION b05_stage.archive709() TO b05_archive_reader709;
COMMIT;
