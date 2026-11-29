create view ravemap_quality_private.nantes_matches_v366 with (security_invoker=true) as
with latest as (select distinct on(event_uid) event_uid,payload from ravemap_quality_private.openagenda_raw_v351 where agenda_uid=82470621 order by event_uid,id desc),
candidates as (select distinct e.id event_id,n.occurrence_id,n.payload,n.observed_at
from public.events e join public.event_sources es on es.event_id=e.id join public.sources s on s.id=es.source_id and s.name='openagenda.com' join latest l on l.event_uid=es.external_id join ravemap_quality_private.nantes_rows_v366 n on n.payload->>'lien_agenda'='https://openagenda.com/fr/nantesmetropole/events/'||(l.payload->>'slug')
and n.payload->>'nom'=l.payload#>>'{title,fr}' and n.payload->>'date'=to_char(e.start_at at time zone 'Europe/Paris','YYYY-MM-DD') and n.payload->>'heure_debut'=to_char(e.start_at at time zone 'Europe/Paris','HH24:MI')
where e.publication_status='published' and e.event_status='scheduled' and e.start_at>=now() and e.verification is distinct from 'organizer_confirmed' and n.payload->>'annule'='non' and n.payload->>'reporte'='non' and n.observed_at>now()-interval '2 days')
select * from candidates c where (select count(*) from candidates d where d.event_id=c.event_id)=1;
revoke all on ravemap_quality_private.nantes_matches_v366 from public,anon,authenticated;
create function ravemap_quality_private.enrich_nantes_v366() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(366366) then return 0;end if;
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)-'nantes_details',wheelchair_accessible=case when e.attribute_provenance#>>'{wheelchair_accessible,method}'='nantes_v366' and e.wheelchair_accessible is true then null else e.wheelchair_accessible end
where e.attribute_provenance?'nantes_details' and e.verification is distinct from 'organizer_confirmed' and not exists(select 1 from ravemap_quality_private.nantes_matches_v366 m where m.event_id=e.id);
update public.events e set attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('nantes_details',jsonb_build_object('method','nantes_v366','provider','Nantes Métropole','license','etalab-2.0','dataset','https://data.nantesmetropole.fr/explore/dataset/244400404_agenda-evenements-nantes-metropole_v3/','occurrence_id',m.occurrence_id,'observed_at',m.observed_at,'source_url',m.payload->>'lien_agenda','values',jsonb_strip_nulls(jsonb_build_object('accessibility',jsonb_strip_nulls(jsonb_build_object('motor',case when m.payload->>'h_moteur'='oui' then true end,'visual',case when m.payload->>'h_visuel'='oui' then true end,'hearing',case when m.payload->>'h_auditif'='oui' then true end,'lsf',case when m.payload->>'h_lsf'='oui' then true end,'hyperacusis',case when m.payload->>'h_hyperacousie'='oui' then true end,'psychological',case when m.payload->>'h_psychique'='oui' then true end,'intellectual',case when m.payload->>'h_intellectuel'='oui' then true end)),'tariff_text',m.payload->'precisions_tarifs_evt','audience',m.payload->'precisions_public','themes',m.payload->'themes_libelles','types',m.payload->'types_libelles'))))
from ravemap_quality_private.nantes_matches_v366 m where e.id=m.event_id and (e.attribute_provenance#>>'{nantes_details,observed_at}' is distinct from to_jsonb(m.observed_at)#>>'{}');
get diagnostics n=row_count;
return n;
end $$;
revoke all on function ravemap_quality_private.enrich_nantes_v366() from public,anon,authenticated;
select cron.schedule('ravemap-v366-nantes-enrich','2-59/5 * * * *','select ravemap_quality_private.enrich_nantes_v366();');
select ravemap_quality_private.enrich_nantes_v366();