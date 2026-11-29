create view ravemap_quality_private.toulouse_candidates_v370 with (security_invoker=true) as
select distinct e.id event_id,r.external_id,r.payload,r.observed_at
from ravemap_quality_private.territory_rows_v368 r join public.events e on lower(regexp_replace(e.title,'[^[:alnum:]]','','g'))=lower(regexp_replace(r.payload->>'title','[^[:alnum:]]','','g'))
join public.venues v on v.id=e.venue_id
where r.source_id='toulouse' and e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and e.verification is distinct from 'organizer_confirmed' and e.start_at>=now() and r.observed_at>now()-interval '2 days'
and lower(trim(v.city))=lower(trim(r.payload->>'city')) and lower(regexp_replace(v.name,'[^[:alnum:]]','','g'))=lower(regexp_replace(r.payload->>'venue','[^[:alnum:]]','','g'))
and to_char(e.start_at at time zone 'Europe/Paris','YYYY-MM-DD')=r.payload->>'first_date' and to_char(e.end_at at time zone 'Europe/Paris','YYYY-MM-DD')=r.payload->>'last_date';
create view ravemap_quality_private.toulouse_matches_v370 with (security_invoker=true) as select * from ravemap_quality_private.toulouse_candidates_v370 c where (select count(*) from ravemap_quality_private.toulouse_candidates_v370 d where d.event_id=c.event_id)=1 and (select count(*) from ravemap_quality_private.toulouse_candidates_v370 d where d.external_id=c.external_id)=1;
revoke all on ravemap_quality_private.toulouse_candidates_v370,ravemap_quality_private.toulouse_matches_v370 from public,anon,authenticated;
create function ravemap_quality_private.enrich_toulouse_v370() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;removed integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(370370) then return 0;end if;
update public.events e set attribute_provenance=e.attribute_provenance-'toulouse_details' where e.attribute_provenance#>>'{toulouse_details,method}'='toulouse_v370' and e.verification is distinct from 'organizer_confirmed' and not exists(select 1 from ravemap_quality_private.toulouse_matches_v370 m where m.event_id=e.id);
get diagnostics removed=row_count;
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('toulouse_details',jsonb_build_object('method','toulouse_v370','provider','Toulouse Métropole','license','etalab-2.0','dataset','https://data.toulouse-metropole.fr/explore/dataset/agenda-des-manifestations-culturelles-so-toulouse/','external_id',m.external_id,'observed_at',m.observed_at,'values',jsonb_strip_nulls(jsonb_build_object('normal_price',m.payload->'normal_price','child_price',m.payload->'child_price','child_age',m.payload->'child_age','free',m.payload->'free','themes',m.payload->'themes','category',m.payload->'category'))))
from ravemap_quality_private.toulouse_matches_v370 m where e.id=m.event_id and (not coalesce(e.attribute_provenance,'{}'::jsonb)?'toulouse_details' or (e.attribute_provenance#>>'{toulouse_details,method}'='toulouse_v370' and e.attribute_provenance#>>'{toulouse_details,observed_at}' is distinct from to_jsonb(m.observed_at)#>>'{}'));
get diagnostics n=row_count;return n+removed;
end $$;
revoke all on function ravemap_quality_private.enrich_toulouse_v370() from public,anon,authenticated;
select cron.schedule('ravemap-v370-toulouse-enrich','4-59/5 * * * *','select ravemap_quality_private.enrich_toulouse_v370();');
select ravemap_quality_private.enrich_toulouse_v370();