-- Disposable fixture only, after group-rpc-v645.sql.
BEGIN;
DO $$ BEGIN IF current_database() <> 'ravemap_group_v642_test' THEN RAISE EXCEPTION 'Disposable database required'; END IF; END $$;
CREATE SCHEMA today_group_crypto_v646;
CREATE EXTENSION pgcrypto WITH SCHEMA today_group_crypto_v646;
REVOKE ALL ON SCHEMA today_group_crypto_v646 FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA today_group_crypto_v646 TO today_group_writer_v645;
CREATE FUNCTION today_group_v642.mutate_token_v646(p_group uuid,p_op text,p_revision bigint,p_recipient uuid DEFAULT NULL,p_token text DEFAULT NULL,p_event text DEFAULT NULL,p_ttl integer DEFAULT 3600)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE raw_token bytea; result jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
 IF p_op='issue' THEN
  IF p_token IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
  raw_token:=today_group_crypto_v646.gen_random_bytes(32);
 ELSIF p_op IN ('accept','revoke') THEN
  IF p_token IS NULL OR length(p_token)<>64 OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN jsonb_build_object('ok',false,'status',403); END IF;
  raw_token:=decode(p_token,'hex');
 ELSIF p_token IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'status',403);
 END IF;
 result:=today_group_v642.mutate_v645(p_group,p_op,p_revision,p_recipient,sha256(raw_token),p_event,p_ttl);
 IF p_op='issue' AND result->>'ok'='true' THEN result:=result||jsonb_build_object('token',encode(raw_token,'hex')); END IF;
 RETURN result;
END $$;
GRANT CREATE ON SCHEMA today_group_v642 TO today_group_writer_v645;
ALTER FUNCTION today_group_v642.mutate_token_v646(uuid,text,bigint,uuid,text,text,integer) OWNER TO today_group_writer_v645;
REVOKE CREATE ON SCHEMA today_group_v642 FROM today_group_writer_v645;
REVOKE ALL ON FUNCTION today_group_v642.mutate_v645(uuid,text,bigint,uuid,bytea,text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION today_group_v642.mutate_token_v646(uuid,text,bigint,uuid,text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION today_group_v642.mutate_token_v646(uuid,text,bigint,uuid,text,text,integer) TO authenticated;
COMMIT;
