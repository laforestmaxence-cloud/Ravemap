-- Offline privileged evidence read. Never grant this role to public audit or writer.
BEGIN;
CREATE FUNCTION b05_stage.history714(h text,b text,sh text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE a jsonb; k b05_stage.anchor712%ROWTYPE; s jsonb;
BEGIN
 a:=b05_stage.audit713(h,b,sh);
 IF a IS NULL THEN RETURN NULL;END IF;
 SELECT * INTO STRICT k FROM b05_stage.anchor712 WHERE dossier_hash=h AND revision=(a->>'revision')::int;
 IF k.revoked THEN RAISE EXCEPTION 'Invalid historical anchor';END IF;
 SELECT scope INTO STRICT s FROM b05_stage.batch712 WHERE batch=b AND dossier_hash=h AND scope_hash=sh;
 RETURN jsonb_build_object('audit',a,'scope',s,'anchor',jsonb_build_object('dossierHash',k.dossier_hash,'revision',k.revision,'issuer',k.issuer,'spki',k.spki,'spkiHash',k.key_hash,'from',k.valid_from,'until',k.valid_until),'pages',(SELECT coalesce(jsonb_agg(jsonb_build_object('raw',encode(raw,'hex'),'envelope',envelope,'meta',meta,'receipt',receipt) ORDER BY idx),'[]'::jsonb) FROM b05_stage.page712 WHERE batch=b));
END $$;
CREATE ROLE b05_history_verifier714 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_history_verifier714;
REVOKE ALL ON FUNCTION b05_stage.history714(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION b05_stage.history714(text,text,text) TO b05_history_verifier714;
COMMIT;
