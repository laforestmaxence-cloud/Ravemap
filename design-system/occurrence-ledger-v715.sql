-- Fixture-only append ledger, installed solely in disposable B05.
BEGIN;
CREATE TABLE b05_stage.occurrence715(
 dossier_hash text NOT NULL,identity text NOT NULL CHECK(identity ~ '^fixture-[a-z0-9-]{1,60}$'),revision int NOT NULL CHECK(revision BETWEEN 1 AND 256),anchor_revision int NOT NULL,
 raw bytea NOT NULL CHECK(octet_length(raw) BETWEEN 1 AND 16384),envelope jsonb NOT NULL,proof jsonb NOT NULL,
 payload_hash text NOT NULL CHECK(payload_hash=encode(sha256(raw),'hex')),
 PRIMARY KEY(dossier_hash,identity,revision),UNIQUE(dossier_hash,payload_hash),FOREIGN KEY(dossier_hash,anchor_revision) REFERENCES b05_stage.anchor712);
REVOKE ALL ON b05_stage.occurrence715 FROM PUBLIC;
CREATE FUNCTION b05_stage.head715(h text,i text) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('identity',identity,'dossierHash',dossier_hash,'revision',revision,'kind',proof->'kind','current',proof->'current','observed',proof->'observed','payloadHash',payload_hash,'attestationHash',proof->'attestationHash','publication',false,'photoRights',false,'providerSignature',false,'delete',false) FROM b05_stage.occurrence715 WHERE dossier_hash=h AND identity=i ORDER BY revision DESC LIMIT 1
$$;
CREATE FUNCTION b05_stage.snapshot715(h text,i text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE k b05_stage.anchor712%ROWTYPE;n bigint;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(h,'') !~ '^[0-9a-f]{64}$' OR coalesce(i,'') !~ '^fixture-[a-z0-9-]{1,60}$' THEN RAISE EXCEPTION 'Invalid lookup';END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO k FROM b05_stage.anchor712 WHERE dossier_hash=h ORDER BY revision DESC LIMIT 1;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF k.revision IS NULL OR k.revoked OR n<k.valid_from OR n>=k.valid_until THEN RAISE EXCEPTION 'Anchor unavailable';END IF;
 RETURN jsonb_build_object('now',n,'anchor',jsonb_build_object('dossierHash',k.dossier_hash,'revision',k.revision,'issuer',k.issuer,'spki',k.spki,'spkiHash',k.key_hash,'from',k.valid_from,'until',k.valid_until),'head',b05_stage.head715(h,i));
END $$;
CREATE FUNCTION b05_stage.append715(v jsonb,rawhex text,env jsonb,expected text) RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
DECLARE k b05_stage.anchor712%ROWTYPE;h text:=v->>'dossierHash';i text:=v->>'identity';r int;raw bytea;p jsonb;body jsonb;old jsonb;n bigint;o bigint;ph text;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(h,'') !~ '^[0-9a-f]{64}$' OR coalesce(i,'') !~ '^fixture-[a-z0-9-]{1,60}$' OR coalesce(rawhex,'') !~ '^[0-9a-f]+$' OR length(rawhex)>32768 OR length(rawhex)%2<>0 OR coalesce(v->>'revision','') !~ '^[1-9][0-9]{0,2}$' OR coalesce(v->>'observed','') !~ '^[0-9]{1,16}$' OR (expected IS NOT NULL AND expected !~ '^[0-9a-f]{64}$') THEN RAISE EXCEPTION 'Invalid transition';END IF;
 r:=(v->>'revision')::int;o:=(v->>'observed')::bigint;raw:=decode(rawhex,'hex');ph:=encode(sha256(raw),'hex');p:=convert_from(raw,'UTF8')::jsonb;body:=(env->>'body')::jsonb;
 IF ph IS DISTINCT FROM v->>'payloadHash' OR p->>'identity' IS DISTINCT FROM i OR p->'revision' IS DISTINCT FROM v->'revision' OR p->'kind' IS DISTINCT FROM v->'kind' OR p->'previous' IS DISTINCT FROM v->'previous' OR p->'current' IS DISTINCT FROM v->'current' OR p->'prior' IS DISTINCT FROM v->'prior' OR p->'prior' IS DISTINCT FROM coalesce(to_jsonb(expected),'null'::jsonb) OR body->>'payloadHash' IS DISTINCT FROM ph OR body->'payloadBytes' IS DISTINCT FROM to_jsonb(octet_length(raw)) OR body->'observed' IS DISTINCT FROM v->'observed' OR body->>'dossierHash' IS DISTINCT FROM h OR body->>'scope' IS DISTINCT FROM 'fixture-occurrence-v715' OR body->>'kind' IS DISTINCT FROM 'internal-capture-attestation' OR body->'schema' IS DISTINCT FROM '1'::jsonb OR coalesce(env->>'signature','') !~ '^[A-Za-z0-9_-]{85}[AQgw]$' OR v->>'attestationHash' IS DISTINCT FROM encode(sha256(convert_to(format('{"body":%s,"signature":"%s"}',to_json(env->>'body')::text,env->>'signature'),'UTF8')),'hex') OR v->'publication' IS DISTINCT FROM 'false'::jsonb OR v->'photoRights' IS DISTINCT FROM 'false'::jsonb OR v->'providerSignature' IS DISTINCT FROM 'false'::jsonb OR v->'delete' IS DISTINCT FROM 'false'::jsonb THEN RAISE EXCEPTION 'Transition proof mismatch';END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 SELECT * INTO k FROM b05_stage.anchor712 WHERE dossier_hash=h ORDER BY revision DESC LIMIT 1;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF k.revision IS NULL OR k.revoked OR k.revision IS DISTINCT FROM (v->>'anchorRevision')::int OR k.key_hash IS DISTINCT FROM v->>'keyHash' OR k.issuer IS DISTINCT FROM body->>'issuer' OR k.origin IS DISTINCT FROM body->>'origin' OR n<k.valid_from OR n>=k.valid_until OR o<k.valid_from OR o>n OR n-o>60000 THEN RAISE EXCEPTION 'Anchor unavailable';END IF;
 old:=b05_stage.head715(h,i);
 IF old->>'payloadHash' IS DISTINCT FROM expected OR r<>coalesce((old->>'revision')::int,0)+1 THEN RETURN false;END IF;
 IF old IS NULL THEN
  IF p->>'kind' IS DISTINCT FROM 'observed' OR p->'previous' IS DISTINCT FROM 'null'::jsonb OR jsonb_typeof(p->'current') IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Initial state required';END IF;
 ELSE
  IF old->>'kind' NOT IN ('observed','rescheduled') OR coalesce(p->>'kind','') NOT IN ('rescheduled','cancelled','withdrawn') OR old->'current' IS DISTINCT FROM p->'previous' OR o<(old->>'observed')::bigint OR (p->>'kind'='rescheduled' AND (jsonb_typeof(p->'current') IS DISTINCT FROM 'object' OR p->'current'=p->'previous')) OR (p->>'kind'<>'rescheduled' AND p->'current' IS DISTINCT FROM 'null'::jsonb) THEN RAISE EXCEPTION 'Contradictory transition';END IF;
 END IF;
 IF (SELECT count(*) FROM b05_stage.occurrence715)>=4096 THEN RAISE EXCEPTION 'Fixture capacity';END IF;
 INSERT INTO b05_stage.occurrence715 VALUES(h,i,r,k.revision,raw,env,v,ph);RETURN true;
END $$;
-- Public audit role only sees a bounded, redacted receipt chain, including after revocation.
CREATE FUNCTION b05_stage.audit715(h text,i text) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR coalesce(h,'') !~ '^[0-9a-f]{64}$' OR coalesce(i,'') !~ '^fixture-[a-z0-9-]{1,60}$' THEN RAISE EXCEPTION 'Invalid lookup';END IF;
 PERFORM pg_advisory_xact_lock(7020501);
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('revision',revision,'kind',proof->'kind','payloadHash',payload_hash,'attestationHash',proof->'attestationHash','anchorRevision',anchor_revision,'publication',false,'photoRights',false,'providerSignature',false,'delete',false) ORDER BY revision),'[]'::jsonb) FROM b05_stage.occurrence715 WHERE dossier_hash=h AND identity=i);
END $$;
CREATE ROLE b05_occurrence_worker715 NOLOGIN;
GRANT USAGE ON SCHEMA b05_stage TO b05_occurrence_worker715;
REVOKE ALL ON FUNCTION b05_stage.head715(text,text),b05_stage.snapshot715(text,text),b05_stage.append715(jsonb,text,jsonb,text),b05_stage.audit715(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION b05_stage.snapshot715(text,text),b05_stage.append715(jsonb,text,jsonb,text) TO b05_occurrence_worker715;
GRANT EXECUTE ON FUNCTION b05_stage.audit715(text,text) TO b05_audit_reader713;
COMMIT;
