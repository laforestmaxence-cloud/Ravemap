-- Disposable fixture ledger: immutable receipts and privileged historical evidence.
BEGIN;
CREATE FUNCTION b05_stage.confirm716(h text,i text,r int,ph text,ah text) RETURNS text LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE a jsonb; e jsonb;
BEGIN
 IF r IS NULL OR r NOT BETWEEN 1 AND 256 OR coalesce(ph,'') !~ '^[0-9a-f]{64}$' OR coalesce(ah,'') !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid confirmation';END IF;
 a:=b05_stage.audit715(h,i);e:=a->(r-1);
 IF e IS NULL THEN RETURN 'unknown';END IF;
 IF e->>'payloadHash'=ph AND e->>'attestationHash'=ah THEN RETURN 'confirmed';END IF;
 RETURN 'conflict';
END $$;
CREATE FUNCTION b05_stage.history716(h text,i text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE a jsonb;
BEGIN
 a:=b05_stage.audit715(h,i);
 RETURN jsonb_build_object('receipts',a,'rows',(SELECT coalesce(jsonb_agg(jsonb_build_object('raw',encode(o.raw,'hex'),'envelope',o.envelope,'proof',o.proof,'anchor',jsonb_build_object('dossierHash',k.dossier_hash,'revision',k.revision,'issuer',k.issuer,'spki',k.spki,'spkiHash',k.key_hash,'from',k.valid_from,'until',k.valid_until)) ORDER BY o.revision),'[]'::jsonb) FROM b05_stage.occurrence715 o JOIN b05_stage.anchor712 k ON k.dossier_hash=o.dossier_hash AND k.revision=o.anchor_revision WHERE o.dossier_hash=h AND o.identity=i AND NOT k.revoked));
END $$;
REVOKE ALL ON FUNCTION b05_stage.confirm716(text,text,int,text,text),b05_stage.history716(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION b05_stage.confirm716(text,text,int,text,text) TO b05_audit_reader713;
GRANT EXECUTE ON FUNCTION b05_stage.history716(text,text) TO b05_history_verifier714;
COMMIT;
