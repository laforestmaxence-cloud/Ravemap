-- Disposable review diagnostics; no raw payload, key material or event fields exposed.
BEGIN;
CREATE FUNCTION b05_stage.status707() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('rows',coalesce(jsonb_agg(jsonb_build_object('ticket',q.ticket,'state',coalesce(a.state,'pending'),'attempts',coalesce(a.revision,0),'reason',a.reason) ORDER BY q.ticket),'[]'::jsonb),'bytes',coalesce(sum(octet_length(q.raw)),0))
 FROM b05_stage.queue706 q LEFT JOIN LATERAL(SELECT state,revision,reason FROM b05_stage.attempt706 WHERE ticket=q.ticket ORDER BY revision DESC LIMIT 1)a ON true
$$;
REVOKE ALL ON FUNCTION b05_stage.status707() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION b05_stage.status707() TO b05_queue_reader706;
COMMIT;
