-- Isolated candidate for immutable object names. Serialize name reuse with deletion.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'ravemap_private_media_test' THEN
    RAISE EXCEPTION 'Disposable media database required';
  END IF;
END $$;
CREATE SCHEMA ravemap_private_names;
REVOKE ALL ON SCHEMA ravemap_private_names FROM PUBLIC;
CREATE TABLE ravemap_private_names.names (
  name text PRIMARY KEY,
  retired boolean NOT NULL
);
CREATE FUNCTION ravemap_private_names.claim_name()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE is_retired boolean;
BEGIN
  INSERT INTO ravemap_private_names.names AS n VALUES (NEW.name,false)
    ON CONFLICT(name) DO UPDATE SET retired=n.retired
    RETURNING retired INTO is_retired;
  IF is_retired THEN
    RAISE EXCEPTION 'Private media name retired' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
CREATE FUNCTION ravemap_private_names.retire_name()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  INSERT INTO ravemap_private_names.names VALUES (OLD.name,true)
    ON CONFLICT(name) DO UPDATE SET retired=true;
  RETURN OLD;
END $$;
CREATE FUNCTION ravemap_private_names.reject_rename()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  RAISE EXCEPTION 'Private media names are immutable' USING ERRCODE='42501';
END $$;
CREATE TRIGGER ravemap_immutable_private_name BEFORE UPDATE OF bucket_id,name ON storage.objects
  FOR EACH ROW WHEN ((OLD.bucket_id='ravemap-private-media' OR NEW.bucket_id='ravemap-private-media')
    AND (OLD.bucket_id IS DISTINCT FROM NEW.bucket_id OR OLD.name IS DISTINCT FROM NEW.name))
  EXECUTE FUNCTION ravemap_private_names.reject_rename();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA ravemap_private_names FROM PUBLIC;
CREATE TRIGGER ravemap_claim_private_name BEFORE INSERT ON storage.objects
  FOR EACH ROW WHEN (NEW.bucket_id='ravemap-private-media')
  EXECUTE FUNCTION ravemap_private_names.claim_name();
CREATE TRIGGER ravemap_retire_private_name AFTER DELETE ON storage.objects
  FOR EACH ROW WHEN (OLD.bucket_id='ravemap-private-media')
  EXECUTE FUNCTION ravemap_private_names.retire_name();
COMMIT;
