#!/usr/bin/env bash
# B02 V588: isolated historical DATAtourisme observation contracts, no provider.
set -euo pipefail
c="$1"
[[ "$c" == ravemap-geo-test ]] || exit 2
db=ravemap_v588_datatourisme_test
docker exec "$c" createdb -U postgres "$db"
q(){ docker exec "$c" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" -Atq -c "$1"; }
docker exec -i "$c" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" -f - <<'SQL'
DO $$ BEGIN IF current_database()<>'ravemap_v588_datatourisme_test' THEN RAISE EXCEPTION 'wrong database'; END IF; END $$;
CREATE SCHEMA ravemap_quality_private;
CREATE TABLE public.ravemap_v273_feeds(id text primary key,enabled boolean,license text,endpoint text);
INSERT INTO public.ravemap_v273_feeds VALUES('datatourisme-public',true,'etalab-2.0','https://tabular-api.data.gouv.fr/api/resources/2c6023f2-ffce-4c1a-9728-bdc020e463b5/data/');
\i /tmp/ravemap_v354_datatourisme_raw.sql
\i /tmp/ravemap_v355_datatourisme_changes.sql
CREATE FUNCTION public.fixture_v588(d text,t text) RETURNS jsonb LANGUAGE sql AS $$ SELECT jsonb_build_array(jsonb_build_object('URI_ID_du_POI','https://data.datatourisme.fr/1/abcd-1234','Createur_de_la_donnee','Fixture producer','Date_de_mise_a_jour',d,'Nom_du_POI',t,'Code_postal_et_commune','#Fixture','Latitude',48,'Longitude',2)) $$;
DO $$ DECLARE n int; BEGIN
 n:=public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-03','new'));
 IF n<>1 THEN RAISE EXCEPTION 'initial capture'; END IF;
 n:=public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-03','new'));
 IF n<>0 THEN RAISE EXCEPTION 'identical replay'; END IF;
 n:=public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-02','old'));
 IF n<>1 OR (SELECT count(*) FROM ravemap_quality_private.datatourisme_raw_v354)<>2 THEN RAISE EXCEPTION 'old observation history missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM ravemap_quality_private.datatourisme_changes_v355 WHERE changed_fields#>>'{Nom_du_POI,before}'='new' AND changed_fields#>>'{Nom_du_POI,after}'='old') THEN RAISE EXCEPTION 'change history missing'; END IF;
 IF (SELECT payload->>'Nom_du_POI' FROM ravemap_quality_private.datatourisme_raw_v354 ORDER BY id DESC LIMIT 1)<>'old' THEN RAISE EXCEPTION 'historical ordering reproduction'; END IF;
 RAISE NOTICE 'PASS B02 DATAtourisme preserves older observation; arrival order differs from source date (known risk)';
 IF (SELECT payload->>'Nom_du_POI' FROM ravemap_quality_private.datatourisme_raw_v354 ORDER BY source_updated DESC,id DESC LIMIT 1)<>'new' THEN RAISE EXCEPTION 'source date ordering'; END IF;
 n:=public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-02-31','invalid'));
 IF n<>0 THEN RAISE EXCEPTION 'invalid date accepted'; END IF;
 IF has_function_privilege('anon','public.ravemap_capture_datatourisme_v354(jsonb)','EXECUTE') OR has_function_privilege('authenticated','public.ravemap_capture_datatourisme_v354(jsonb)','EXECUTE') THEN RAISE EXCEPTION 'client capture privilege'; END IF;
 RAISE NOTICE 'PASS B02 DATAtourisme source ordering, invalid date and client privilege denial';
END $$;
SQL
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
call="SELECT public.ravemap_capture_datatourisme_v354(public.fixture_v588('2026-01-04','concurrent'))"
mkfifo "$tmp/writer"
exec {writer}<>"$tmp/writer"
docker exec -i -e PGAPPNAME=dt588_first "$c" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" -Atq <"$tmp/writer" >"$tmp/a" &
a=$!
printf '%s\n' "SET idle_in_transaction_session_timeout='90s';" 'BEGIN;' "$call;" 'SELECT 588 AS writer_ready;' >&"$writer"
wait_for(){ for i in $(seq 1 60); do [[ "$(q "SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND application_name='$1' AND $2)")" == t ]] && return 0; sleep 0.05; done; return 1; }
wait_for dt588_first "state='idle in transaction' AND query='SELECT 588 AS writer_ready;'"
docker exec -e PGAPPNAME=dt588_second "$c" psql -X -v ON_ERROR_STOP=1 -U postgres -d "$db" -Atq -c "$call" >"$tmp/b" &
b=$!
wait_for dt588_second "wait_event_type='Lock'"
[[ "$(q 'SELECT count(*) FROM ravemap_quality_private.datatourisme_raw_v354')" == 2 ]]
printf '%s\n' 'COMMIT;' '\q' >&"$writer"
exec {writer}>&-
wait "$a";wait "$b"
grep -Fxq 1 "$tmp/a";grep -Fxq 0 "$tmp/b"
[[ "$(q 'SELECT count(*) FROM ravemap_quality_private.datatourisme_raw_v354')" == 3 ]]
[[ "$(q 'SELECT count(*) FROM ravemap_quality_private.datatourisme_changes_v355')" == 2 ]]
echo 'PASS B02 DATAtourisme concurrent duplicate blocked, one observation and one history entry'
