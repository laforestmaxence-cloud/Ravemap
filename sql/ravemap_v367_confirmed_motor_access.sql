create function ravemap_quality_private.enrich_motor_v367() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer; cleared integer;
begin
 if not pg_catalog.pg_try_advisory_xact_lock(367367) then return 0;end if;
 update public.events e set wheelchair_accessible=null,attribute_provenance=e.attribute_provenance-'wheelchair_accessible'
 where e.verification is distinct from 'organizer_confirmed' and e.wheelchair_accessible is true and e.attribute_provenance#>>'{wheelchair_accessible,method}'='nantes_v367'
 and not exists(select 1 from ravemap_quality_private.nantes_matches_v366 m where m.event_id=e.id and m.payload->>'h_moteur'='oui');
 get diagnostics cleared=row_count;
 update public.events e set wheelchair_accessible=true,attribute_provenance=coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('wheelchair_accessible',jsonb_build_object('method','nantes_v367','provider','Nantes Métropole','license','etalab-2.0','occurrence_id',m.occurrence_id,'observed_at',m.observed_at,'source_url',m.payload->>'lien_agenda','field','h_moteur','value','oui'))
 from ravemap_quality_private.nantes_matches_v366 m where e.id=m.event_id and m.payload->>'h_moteur'='oui' and e.verification is distinct from 'organizer_confirmed' and e.wheelchair_accessible is null and not coalesce(e.attribute_provenance,'{}'::jsonb)?'wheelchair_accessible';
 get diagnostics n=row_count;return n+cleared;
end $$;
revoke all on function ravemap_quality_private.enrich_motor_v367() from public,anon,authenticated;
select cron.schedule('ravemap-v367-motor-enrich','3-59/5 * * * *','select ravemap_quality_private.enrich_motor_v367();');
select ravemap_quality_private.enrich_motor_v367();