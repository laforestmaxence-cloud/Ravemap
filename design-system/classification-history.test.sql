\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'ravemap_classification_history_test' THEN
    RAISE EXCEPTION 'Disposable classification history database required';
  END IF;
END $$;
CREATE SCHEMA ravemap_quality_private;
CREATE TABLE public.events (
  id integer PRIMARY KEY, title text, description text, category_id text,
  publication_status text DEFAULT 'published', visibility text DEFAULT 'public',
  classification_review_required boolean DEFAULT true, classification_locked boolean DEFAULT false,
  classification_version integer DEFAULT 23, classified_at timestamptz,
  classification_details jsonb DEFAULT '{}'
);
\i /tmp/v34.0-explore-attributes.sql
\i /tmp/v34.2-attribute-provenance.sql
CREATE TABLE public.event_genres(event_id integer, assignment_method text);
CREATE TABLE public.event_interests(LIKE public.event_genres);
CREATE TABLE public.event_subcategories(LIKE public.event_genres);
CREATE TABLE public.subcategories(id text, category_id text, enabled boolean);
CREATE TABLE public.classification_rules(target_id text, target_type text, keyword text, enabled boolean);
CREATE TABLE ravemap_quality_private.transverse_raw_v400(
  uid text, payload jsonb, source_updated timestamptz, observed_at timestamptz
);
-- Fixtures for missing V23 scoring dependencies. No lexical rules are fabricated.
-- The four documented V23 outcomes are inputs, rather than a replay of the V23 engine.
CREATE FUNCTION public.ravemap_normalize(text) RETURNS text LANGUAGE sql IMMUTABLE
AS $$ SELECT lower($1) $$;
CREATE FUNCTION public.ravemap_rule_scores(text,text)
RETURNS TABLE(target_type text,target_id text,score integer) LANGUAGE sql STABLE
AS $$ SELECT NULL::text,NULL::text,NULL::integer WHERE false $$;
CREATE FUNCTION public.ravemap_v241_matches(text,text,text) RETURNS boolean LANGUAGE sql STABLE
AS $$ SELECT false $$;
\i /tmp/context.sql
\i /tmp/transverse.sql
INSERT INTO public.events(id,title,description,category_id,attribute_provenance) VALUES
  (1,'Atelier yoga','','other','{"transverse_v402":{"uid":"fixture-yoga"}}'),
  (2,'Atelier yoga','','other','{"transverse_v402":{"uid":"fixture-manual"}}'),
  (3,'Atelier yoga','','other','{"transverse_v402":{"uid":"fixture-unlicensed"}}'),
  (4,'Concert reggae','','music','{}'),
  (5,'Festival psytrance','','festival','{}'),
  (6,'xyzzy','','other','{}');
INSERT INTO public.event_genres VALUES(2,'manual');
INSERT INTO ravemap_quality_private.transverse_raw_v400 VALUES
  ('fixture-yoga','{"title":{"fr":"Atelier yoga"},"rights":{"license":{"id":"etalab-2.0"}}}',now(),now()),
  ('fixture-manual','{"title":{"fr":"Atelier yoga"},"rights":{"license":{"id":"etalab-2.0"}}}',now(),now()),
  ('fixture-unlicensed','{"title":{"fr":"Atelier yoga"}}',now(),now());
DO $$
DECLARE
  contextual jsonb;
BEGIN
  contextual := public.ravemap_v250_context('Atelier yoga','',
    '{"category":null,"review_required":true,"reason":"ambiguous_category"}');
  IF contextual->>'category' IS DISTINCT FROM 'wellness' OR
     contextual->>'context_reason' IS DISTINCT FROM 'wellness_workshop' THEN
    RAISE EXCEPTION 'Expected contextual V25 workshop wellness interpretation';
  END IF;
  IF ravemap_quality_private.classify_transverse_v405() <> 1 THEN
    RAISE EXCEPTION 'Only the licensed unresolved event may change';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.events WHERE id=1 AND category_id='workshop'
       AND attribute_provenance#>>'{classification_v405,previous_category}'='other'
       AND attribute_provenance#>>'{classification_v405,source_uid}'='fixture-yoga') THEN
    RAISE EXCEPTION 'Expected V405 workshop classification with source evidence';
  END IF;
  IF EXISTS (SELECT 1 FROM public.events WHERE (id IN (2,3,6) AND category_id <> 'other')
    OR (id=4 AND category_id <> 'music') OR (id=5 AND category_id <> 'festival')
    OR pets_allowed IS NOT NULL OR wheelchair_accessible IS NOT NULL OR setting IS NOT NULL) THEN
    RAISE EXCEPTION 'Unrelated classification or unknown V34 attribute changed';
  END IF;
  IF ravemap_quality_private.classify_transverse_v405() <> 0 THEN
    RAISE EXCEPTION 'Second pass changed a settled category';
  END IF;
  RAISE NOTICE 'PASS B04: V23 documented workshop ambiguity, V25 wellness, V405 workshop; V34 unknowns preserved; manual, unlicensed and settled rows unchanged';
END $$;
ROLLBACK;
