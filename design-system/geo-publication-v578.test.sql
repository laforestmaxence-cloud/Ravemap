\set ON_ERROR_STOP on
-- Run only against fresh disposable PostgreSQL; no provider/network or Supabase.
BEGIN;
SET LOCAL ravemap.offline_test='yes';
DO $$ BEGIN IF current_database()<>'ravemap_v578_test' THEN RAISE EXCEPTION 'wrong test database'; END IF; END $$;
DO $$ BEGIN
 IF NOT EXISTS(select 1 from pg_roles where rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
 IF NOT EXISTS(select 1 from pg_roles where rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
 IF NOT EXISTS(select 1 from pg_roles where rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $$;
CREATE SCHEMA ravemap_quality_private;
CREATE TABLE ravemap_quality_private.transverse_raw_v400(uid text primary key,source_updated timestamptz not null,payload jsonb not null,observed_at timestamptz not null default now());
CREATE TABLE ravemap_quality_private.transverse_review_v402(uid text primary key,payload jsonb not null,observed_at timestamptz not null default now());
CREATE TABLE ravemap_quality_private.publish_queue_v420(uid text primary key,queued_at timestamptz not null default now());
CREATE TABLE public.sources(id uuid primary key default gen_random_uuid(),name text,enabled boolean);
CREATE TABLE public.venues(id uuid primary key default gen_random_uuid(),name text,city text,address text,latitude double precision,longitude double precision,country_code text,timezone text);
CREATE TABLE public.events(id uuid primary key default gen_random_uuid(),title text,description text,category_id text,venue_id uuid references public.venues,start_at timestamptz,end_at timestamptz,publication_status text,visibility text,event_status text,verification text,checked_at timestamptz,attribute_provenance jsonb);
CREATE TABLE public.event_sources(event_id uuid references public.events,source_id uuid references public.sources,external_id text,source_url text,source_updated_at timestamptz,unique(source_id,external_id));
-- Only unrelated dependencies are stubs; publisher, guard, queue trigger and wrapper are actual repository SQL.
CREATE FUNCTION ravemap_quality_private.safe_timestamp_v369(t text) RETURNS timestamptz LANGUAGE plpgsql AS $$ BEGIN RETURN t::timestamptz; EXCEPTION WHEN others THEN RETURN NULL; END $$;
CREATE FUNCTION ravemap_quality_private.leisure_exclusion_v406(p jsonb) RETURNS text LANGUAGE sql AS $$ SELECT null::text $$;
CREATE FUNCTION ravemap_quality_private.same_place_v412(a double precision,b double precision,c double precision,d double precision) RETURNS boolean LANGUAGE sql IMMUTABLE STRICT AS $$ SELECT round(a::numeric,5)=round(c::numeric,5) AND round(b::numeric,5)=round(d::numeric,5) $$;
CREATE FUNCTION public.ravemap_classify_event(uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE SCHEMA cron;
CREATE FUNCTION cron.schedule(text,text,text) RETURNS bigint LANGUAGE sql AS $$ SELECT 1::bigint $$;
\ir ravemap_v418_verified_location_without_deleted.sql
\ir ravemap_v424_reversible_queue_quarantine.sql
CREATE TRIGGER raw_enqueue AFTER INSERT OR UPDATE ON ravemap_quality_private.transverse_raw_v400 FOR EACH ROW EXECUTE FUNCTION ravemap_quality_private.enqueue_publish_v420();
CREATE TRIGGER review_enqueue AFTER INSERT OR UPDATE ON ravemap_quality_private.transverse_review_v402 FOR EACH ROW WHEN (new.payload#>>'{rights,license,id}'='etalab-2.0') EXECUTE FUNCTION ravemap_quality_private.enqueue_publish_v420();
\ir ravemap_v422_guarded_publication.sql
CREATE FUNCTION pg_temp.location() RETURNS jsonb LANGUAGE sql AS $$ SELECT '{"uid":123,"name":"Lieu test","city":"Seclin","address":"160 rue des Martyrs 59113 Seclin","latitude":50.554448,"longitude":3.019335,"countryCode":"FR","timezone":"Europe/Paris","deleted":false}'::jsonb $$;
DO $$ BEGIN
 IF ravemap_quality_private.location_allowed_v418(pg_temp.location()-'city') IS DISTINCT FROM true THEN RAISE EXCEPTION 'historical bypass not reproduced'; END IF;
 RAISE NOTICE 'PASS V578 historical bypass reproduced';
END $$;
\ir geo-publication-v578.sql
CREATE FUNCTION pg_temp.event(p_uid text,p_loc jsonb) RETURNS jsonb LANGUAGE sql AS $$
 SELECT jsonb_build_object('uid',p_uid,'title',jsonb_build_object('fr','Fixture '||p_uid),'description',jsonb_build_object('fr','Synthetic'),
 'canonicalUrl','https://openagenda.com/test/events/'||p_uid||'_fixture','status',1,'attendanceMode',1,
 'rights','{"license":{"id":"etalab-2.0"},"licensor":{"name":"Fixture"},"publisher":{"agendaUid":123}}'::jsonb,
 'originAgenda','{"uid":123,"private":0,"indexed":1}'::jsonb,
 'location',p_loc,'timings',jsonb_build_array(jsonb_build_object('begin',now()+interval '1 day','end',now()+interval '1 day 2 hours')))
$$;
INSERT INTO public.sources(name,enabled) VALUES('openagenda.com',true);
CREATE TEMP TABLE fixture_cases(uid text primary key,label text,loc jsonb,allowed boolean);
INSERT INTO fixture_cases VALUES
('1','valid',pg_temp.location(),true),
('2','deleted false missing city',pg_temp.location()-'city',false),
('3','Lille vs Seclin',pg_temp.location()||'{"city":"Lille"}',false),
('4','non numeric GPS',pg_temp.location()||'{"latitude":"bad"}',false),
('5','missing location',null,false),
('6','wrong country',pg_temp.location()||'{"countryCode":"BE"}',false),
('7','wrong timezone',pg_temp.location()||'{"timezone":"UTC"}',false),
('8','outside France',pg_temp.location()||'{"latitude":0}',false),
('9','deleted true',pg_temp.location()||'{"deleted":true}',false),
('10','valid without deleted',pg_temp.location()-'deleted',true),
('11','missing address',pg_temp.location()-'address',false),
('12','unresolved address',pg_temp.location()||'{"address":"Rue test"}',false),
('13','accent and CEDEX',pg_temp.location()||'{"city":"Évry","address":"91000 Evry CEDEX 01"}',true),
('14','deleted null',pg_temp.location()||'{"deleted":null}',false),
('15','object city',pg_temp.location()||'{"city":{"bad":1}}',false),
('16','extreme numeric GPS',pg_temp.location()||'{"latitude":1e400}',false);
DO $$ DECLARE r record; BEGIN
 FOR r IN SELECT * FROM fixture_cases LOOP
 IF ravemap_quality_private.location_allowed_v418(r.loc) IS DISTINCT FROM r.allowed THEN RAISE EXCEPTION 'guard %',r.label; END IF;
 END LOOP;
 RAISE NOTICE 'PASS V578 guard 16 fixture cases';
END $$;
INSERT INTO ravemap_quality_private.transverse_raw_v400(uid,source_updated,payload)
 SELECT uid,now(),CASE WHEN loc IS NULL THEN pg_temp.event(uid,loc)-'location' ELSE pg_temp.event(uid,loc) END FROM fixture_cases;
INSERT INTO ravemap_quality_private.transverse_review_v402(uid,payload) SELECT uid,payload FROM ravemap_quality_private.transverse_raw_v400;
CREATE TEMP TABLE before_payload AS SELECT * FROM ravemap_quality_private.transverse_raw_v400;
CREATE TEMP TABLE before_review AS SELECT * FROM ravemap_quality_private.transverse_review_v402;
DO $$ DECLARE n int; BEGIN
 -- Real V422 wrapper calls patched V424 publisher; two batches cover the 16 jobs.
 n:=ravemap_quality_private.publish_guarded_v422()+ravemap_quality_private.publish_guarded_v422();
 IF n<>3 OR (SELECT count(*) FROM public.events WHERE publication_status='published' AND visibility='public')<>3 OR (SELECT count(*) FROM public.event_sources)<>3 OR (SELECT count(*) FROM public.venues)<>2 THEN RAISE EXCEPTION 'unexpected publications %',n; END IF;
 IF EXISTS(SELECT 1 FROM public.events e JOIN public.event_sources s ON s.event_id=e.id JOIN fixture_cases f ON s.source_url='https://openagenda.com/test/events/'||f.uid||'_fixture' WHERE NOT f.allowed) THEN RAISE EXCEPTION 'unsafe event published'; END IF;
 RAISE NOTICE 'PASS V578 actual publisher valid only, safe casts and provenance';
 IF (SELECT count(*) FROM ravemap_quality_private.publish_queue_v420 WHERE quarantined_at IS NOT NULL)<>13 OR EXISTS(SELECT 1 FROM fixture_cases f LEFT JOIN ravemap_quality_private.publish_queue_v420 q ON q.uid=f.uid WHERE NOT f.allowed AND q.quarantined_at IS NULL) THEN RAISE EXCEPTION 'quarantine lost'; END IF;
 IF EXISTS(SELECT * FROM before_payload EXCEPT SELECT * FROM ravemap_quality_private.transverse_raw_v400) OR EXISTS(SELECT * FROM ravemap_quality_private.transverse_raw_v400 EXCEPT SELECT * FROM before_payload) OR EXISTS(SELECT * FROM before_review EXCEPT SELECT * FROM ravemap_quality_private.transverse_review_v402) OR EXISTS(SELECT * FROM ravemap_quality_private.transverse_review_v402 EXCEPT SELECT * FROM before_review) THEN RAISE EXCEPTION 'raw/review changed'; END IF;
 RAISE NOTICE 'PASS V578 quarantine preserves all raw and review payloads';
 IF ravemap_quality_private.publish_guarded_v422()<>0 THEN RAISE EXCEPTION 'repeat published'; END IF;
 RAISE NOTICE 'PASS V578 repeat is idempotent';
END $$;
-- Same payload must not reopen quarantine; changed raw must reopen but cannot publish until review matches.
UPDATE ravemap_quality_private.transverse_raw_v400 SET observed_at=now() WHERE uid='3';
DO $$ BEGIN IF (SELECT quarantined_at FROM ravemap_quality_private.publish_queue_v420 WHERE uid='3') IS NULL THEN RAISE EXCEPTION 'unchanged payload reopened'; END IF; RAISE NOTICE 'PASS V578 unchanged payload remains quarantined'; END $$;
UPDATE ravemap_quality_private.transverse_raw_v400 SET payload=jsonb_set(payload,'{location,city}','"Seclin"') WHERE uid='3';
DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM ravemap_quality_private.publish_queue_v420 WHERE uid='3' AND quarantined_at IS NULL) THEN RAISE EXCEPTION 'correction not reopened'; END IF;
 IF ravemap_quality_private.publish_guarded_v422()<>0 THEN RAISE EXCEPTION 'unreviewed correction published'; END IF;
 RAISE NOTICE 'PASS V578 correction requires matching review';
END $$;
UPDATE ravemap_quality_private.transverse_review_v402 q SET payload=a.payload FROM ravemap_quality_private.transverse_raw_v400 a WHERE q.uid='3' AND a.uid=q.uid;
-- Same location/time but title differs, so valid source is not a duplicate.
DO $$ DECLARE n int; event_count int; quarantine_count int; BEGIN
 n:=ravemap_quality_private.publish_guarded_v422();
 SELECT count(*) INTO event_count FROM public.events;
 SELECT count(*) INTO quarantine_count FROM ravemap_quality_private.publish_queue_v420 WHERE quarantined_at IS NOT NULL;
 IF n<>1 OR event_count<>4 OR quarantine_count<>12 THEN RAISE EXCEPTION 'recovery failed: published %, event count %, quarantined %',n,event_count,quarantine_count; END IF;
 IF ravemap_quality_private.publish_guarded_v422()<>0 THEN RAISE EXCEPTION 'duplicate recovery'; END IF;
 RAISE NOTICE 'PASS V578 corrected review published once, other quarantine retained';
 IF has_function_privilege('anon','ravemap_quality_private.publish_transverse_occurrences_v404()','EXECUTE') OR has_function_privilege('authenticated','ravemap_quality_private.location_allowed_v418(jsonb)','EXECUTE') THEN RAISE EXCEPTION 'client function exposed'; END IF;
 RAISE NOTICE 'PASS V578 no client publisher/guard execute';
END $$;
ROLLBACK;
