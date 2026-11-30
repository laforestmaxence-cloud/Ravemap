create or replace function ravemap_quality_private.leisure_exclusion_v406(p jsonb) returns text language sql immutable security invoker set search_path='' as $$ select case when p#>>'{originAgenda,uid}'='38495884' or lower(concat_ws(' ',p#>>'{originAgenda,title}',p#>>'{rights,licensor,name}',p#>>'{rights,publisher,name}')) ~ 'france[[:space:]-]+travail' then 'france_travail' when lower(coalesce(p#>>'{title,fr}','')) ~ '(^|[^[:alpha:]])(job[ -]?dating|forum (de |du )?recrutement|session de recrutement|information collective recrutement|formation professionnelle obligatoire|salon (exclusivement |r[ée]serv[ée] aux )?professionnel[s]?|salon (de |du )?recrutement|permis de former|afest)([^[:alpha:]]|$)' then 'professional_recruitment_or_training' when lower(coalesce(p#>>'{title,fr}','')) ~ '^emplacement[[:space:]]' and lower(coalesce(p#>>'{description,fr}','')) ~ '(parking|foire fouille)' then 'commercial_location' else null end $$;
create or replace function ravemap_quality_private.relevance_cleanup_v409() returns integer language plpgsql security invoker set search_path='' as $$ declare n int;begin
perform pg_advisory_xact_lock(726391);
update public.events e set publication_status='review',visibility='private',attribute_provenance=e.attribute_provenance||jsonb_build_object('relevance_v409',jsonb_build_object('reason',ravemap_quality_private.leisure_exclusion_v406(r.payload),'checked_at',now())) from ravemap_quality_private.transverse_raw_v400 r where r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' and e.publication_status='published' and e.visibility='public' and e.verification='official_source' and not e.classification_locked and ravemap_quality_private.leisure_exclusion_v406(r.payload) is not null;get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.relevance_cleanup_v409() from public,anon,authenticated;
create or replace function ravemap_quality_private.transverse_tags_v409() returns integer language plpgsql security invoker set search_path='' as $$ declare n int;begin
with c as (select e.id,jsonb_build_object('method','transverse_v409','provider',r.payload#>>'{rights,licensor,name}','license','etalab-2.0','external_id',r.uid,'observed_at',r.observed_at,'source_url',r.payload->>'canonicalUrl','values',jsonb_build_object('keywords',r.payload#>'{keywords,fr}')) v from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' where e.publication_status='published' and e.visibility='public' and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload#>>'{rights,licensor,name}'=e.attribute_provenance#>>'{transverse_v402,licensor}' and r.payload->>'canonicalUrl'=e.attribute_provenance#>>'{transverse_v402,source_url}' and jsonb_typeof(r.payload#>'{keywords,fr}')='array' and r.payload#>>'{title,fr}'=e.title)
update public.events e set attribute_provenance=e.attribute_provenance||jsonb_build_object('transverse_tags_v409',c.v) from c where e.id=c.id and e.attribute_provenance->'transverse_tags_v409' is distinct from c.v;get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.transverse_tags_v409() from public,anon,authenticated;
CREATE OR REPLACE FUNCTION ravemap_quality_private.subgenre_evidence_v374(p jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with tags as (
select x.key,t.val#>>'{}' tag,p->x.key evidence
from (values ('openagenda_details','openagenda_v371','keywords'),('transverse_tags_v409','transverse_v409','keywords'),('nantes_details','nantes_v366','themes'),('nantes_details','nantes_v366','types'),('bordeaux_details','bordeaux_v369','keywords'),('toulouse_details','toulouse_v370','themes'),('toulouse_details','toulouse_v370','category')) x(key,method,field)
cross join lateral jsonb_array_elements(case jsonb_typeof(p->x.key->'values'->x.field) when 'array' then p->x.key->'values'->x.field when 'string' then jsonb_build_array(p->x.key->'values'->x.field) else '[]'::jsonb end) t(val)
where p->x.key->>'method'=x.method and jsonb_typeof(t.val)='string' and nullif(p->x.key->>'license','') is not null
), hits as (
select distinct r.slug,r.parent,r.label,jsonb_build_object('tag',t.tag,'source',t.key,'provider',t.evidence->>'provider','license',t.evidence->>'license','observation_id',t.evidence->'observation_id','occurrence_id',t.evidence->'occurrence_id','external_id',t.evidence->'external_id','observed_at',t.evidence->'observed_at','source_url',coalesce(t.evidence->>'source_url',t.evidence->>'dataset')) evidence
from tags t join ravemap_quality_private.subgenre_rules_v374 r on lower(t.tag) ~ ('(^|[^[:alnum:]])('||r.pattern||')([^[:alnum:]]|$)')
), grouped as (select slug,parent,label,jsonb_agg(evidence order by evidence::text) evidence from hits group by slug,parent,label)
select coalesce(jsonb_object_agg(slug,jsonb_build_object('parent',parent,'label',label,'evidence',evidence)),'{}'::jsonb) from grouped
$function$
;
CREATE OR REPLACE FUNCTION ravemap_quality_private.refresh_subgenres_v374()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(374374) then return 0;end if;
with candidate as (select e.id,case when e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now() then ravemap_quality_private.subgenre_evidence_v374(e.attribute_provenance) else '{}'::jsonb end evidence from public.events e where e.attribute_provenance ?| array['transverse_tags_v409','openagenda_details','nantes_details','bordeaux_details','toulouse_details','subgenres_v374']),
desired as (select id,case when evidence='{}'::jsonb then null else jsonb_build_object('method','verified_subgenres_v374','genres',evidence) end value from candidate)
update public.events e set attribute_provenance=case when d.value is null then coalesce(e.attribute_provenance,'{}'::jsonb)-'subgenres_v374' else coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('subgenres_v374',d.value) end from desired d where e.id=d.id and e.attribute_provenance->'subgenres_v374' is distinct from d.value;
get diagnostics n=row_count;return n;
end $function$
;
select cron.schedule('ravemap-v409-relevance','2-59/5 * * * *','select ravemap_quality_private.relevance_cleanup_v409()');
select cron.schedule('ravemap-v409-tags','4-59/5 * * * *','select ravemap_quality_private.transverse_tags_v409()');