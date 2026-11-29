create function ravemap_quality_private.secondary_evidence_v373(p jsonb) returns jsonb language sql immutable security invoker set search_path='' as $$
with tags as (
 select x.key, x.method, t.val#>>'{}' as tag, p->x.key as evidence
 from (values ('openagenda_details','openagenda_v371','keywords'),('nantes_details','nantes_v366','themes'),('nantes_details','nantes_v366','types'),('bordeaux_details','bordeaux_v369','keywords'),('toulouse_details','toulouse_v370','themes'),('toulouse_details','toulouse_v370','category')) x(key,method,field)
 cross join lateral jsonb_array_elements(case jsonb_typeof(p->x.key->'values'->x.field) when 'array' then p->x.key->'values'->x.field when 'string' then jsonb_build_array(p->x.key->'values'->x.field) else '[]'::jsonb end) t(val)
 where p->x.key->>'method'=x.method and jsonb_typeof(t.val)='string'
), rules as (
 select * from (values ('festival','festival'),('party','techno|trance|house|dj|rave|soirée'),('music','musique|concert|jazz|rock|reggae|rap|soul|funk|hip hop|électro|electro'),('culture','culture|théâtre|cinéma|lecture'),('art','art|arts|exposition|peinture|sculpture'),('market','marché|brocante'),('nature','nature|randonnée|balade'),('associative','association|bénévolat'),('workshop','atelier|ateliers|initiation'),('wellness','yoga|méditation'),('food','gastronomie|cuisine'),('sport','sport|sports'),('family','famille|enfants'),('heritage','patrimoine|visite guidée')) r(category,pattern)
), hits as (
 select distinct r.category, jsonb_build_object('tag',t.tag,'source',t.key,'provider',t.evidence->>'provider','license',t.evidence->>'license','observation_id',t.evidence->'observation_id','occurrence_id',t.evidence->'occurrence_id','external_id',t.evidence->'external_id','observed_at',t.evidence->'observed_at','source_url',coalesce(t.evidence->>'source_url',t.evidence->>'dataset')) as evidence
 from tags t join rules r on lower(t.tag) ~ ('(^|[^[:alnum:]])('||r.pattern||')([^[:alnum:]]|$)')
 where nullif(t.evidence->>'license','') is not null
), grouped as (select category,jsonb_agg(evidence order by evidence::text) as evidence from hits group by category)
select coalesce(jsonb_object_agg(category,evidence),'{}'::jsonb) from grouped
$$;
revoke all on function ravemap_quality_private.secondary_evidence_v373(jsonb) from public,anon,authenticated;
create function ravemap_quality_private.refresh_secondary_v373() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 if not pg_catalog.pg_try_advisory_xact_lock(373373) then return 0; end if;
 with candidate as (select e.id,ravemap_quality_private.secondary_evidence_v373(e.attribute_provenance)-coalesce(e.category_id::text,'') as evidence from public.events e where e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now() and (e.attribute_provenance ?| array['openagenda_details','nantes_details','bordeaux_details','toulouse_details','secondary_themes_v373'])),
 desired as (select id,case when evidence='{}'::jsonb then null else jsonb_build_object('method','verified_tags_v373','themes',evidence) end as value from candidate)
 update public.events e set attribute_provenance=case when d.value is null then coalesce(e.attribute_provenance,'{}'::jsonb)-'secondary_themes_v373' else coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('secondary_themes_v373',d.value) end from desired d where e.id=d.id and e.attribute_provenance->'secondary_themes_v373' is distinct from d.value;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function ravemap_quality_private.refresh_secondary_v373() from public,anon,authenticated;
select cron.schedule('ravemap-v373-secondary','9,39 * * * *','select ravemap_quality_private.refresh_secondary_v373();');
select ravemap_quality_private.refresh_secondary_v373();