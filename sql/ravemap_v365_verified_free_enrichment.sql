create view ravemap_quality_private.free_evidence_v365 with (security_invoker=true) as
with latest as (select distinct on (agenda_uid,event_uid) id,agenda_uid,event_uid,payload,observed_at from ravemap_quality_private.openagenda_raw_v351 order by agenda_uid,event_uid,id desc),
matches as (select e.id as event_id,l.id as observation_id,l.event_uid,l.agenda_uid,l.observed_at,es.source_url,l.payload->'nm-gratuit' as declared_free
from public.events e join public.event_sources es on es.event_id=e.id join public.sources s on s.id=es.source_id join latest l on l.event_uid=es.external_id
where s.name='openagenda.com' and l.agenda_uid=82470621 and e.verification is distinct from 'organizer_confirmed' and e.publication_status='published' and e.event_status='scheduled' and e.start_at>=now()
and not exists(select 1 from public.event_sources other where other.event_id=e.id and other.source_id<>es.source_id))
select distinct on(event_id) * from matches order by event_id,observation_id desc;
revoke all on ravemap_quality_private.free_evidence_v365 from public,anon,authenticated;
create function ravemap_quality_private.enrich_free_v365() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer; removed integer;
begin
 if not pg_catalog.pg_try_advisory_xact_lock(365365) then return 0; end if;
 update public.events e set price_min=null,price_max=null,attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)-'price'
 where e.price_min=0 and e.price_max=0 and e.attribute_provenance#>>'{price,method}'='nm_gratuit_v365' and e.verification is distinct from 'organizer_confirmed'
 and exists(select 1 from ravemap_quality_private.free_evidence_v365 f where f.event_id=e.id and f.declared_free is distinct from 'true'::jsonb);
 get diagnostics removed=row_count;
 update public.events e set price_min=0,price_max=0,attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('price',jsonb_build_object('method','nm_gratuit_v365','provider','openagenda','agenda_uid',f.agenda_uid,'event_uid',f.event_uid,'observation_id',f.observation_id,'observed_at',f.observed_at,'license','etalab-2.0','source_url',f.source_url))
 from ravemap_quality_private.free_evidence_v365 f where f.event_id=e.id and f.declared_free='true'::jsonb and e.price_min is null and e.price_max is null and not coalesce(e.attribute_provenance,'{}'::jsonb)?'price';
 get diagnostics n=row_count; return n+removed;
end $$;
revoke all on function ravemap_quality_private.enrich_free_v365() from public,anon,authenticated;
select ravemap_quality_private.enrich_free_v365();
select cron.schedule('ravemap-v365-free-enrichment','8,38 * * * *','select ravemap_quality_private.enrich_free_v365();');