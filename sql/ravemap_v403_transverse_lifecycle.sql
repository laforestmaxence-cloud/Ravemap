create or replace function ravemap_quality_private.reconcile_transverse_v403() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
perform pg_advisory_xact_lock(726391);
update public.events e set publication_status='review',visibility='private',attribute_provenance=e.attribute_provenance||jsonb_build_object('transverse_review_v403',jsonb_build_object('reason','new_source_observation_requires_review','observed_at',r.observed_at,'source_status',r.payload->>'status'))
from ravemap_quality_private.transverse_review_v402 r
where e.attribute_provenance#>>'{transverse_v402,uid}'=r.uid and e.publication_status='published' and e.visibility='public' and e.verification='official_source' and not e.classification_locked
and r.observed_at>e.checked_at
and ravemap_quality_private.safe_timestamp_v369(r.payload->>'updatedAt')>=ravemap_quality_private.safe_timestamp_v369(e.attribute_provenance#>>'{transverse_v402,source_updated_at}')
and (select count(*) from public.event_sources s where s.event_id=e.id)=1
and (r.payload->>'status' is distinct from '1' or r.payload#>>'{rights,license,id}' is distinct from 'etalab-2.0' or r.payload#>>'{title,fr}' is distinct from e.title or r.payload->>'canonicalUrl' is distinct from e.attribute_provenance#>>'{transverse_v402,source_url}' or ravemap_quality_private.safe_timestamp_v369(r.payload#>>'{nextTiming,begin}') is distinct from e.start_at or ravemap_quality_private.safe_timestamp_v369(r.payload#>>'{nextTiming,end}') is distinct from e.end_at);
get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.reconcile_transverse_v403() from public,anon,authenticated;
select cron.schedule('ravemap-v403-transverse-reconcile','2-59/5 * * * *','select ravemap_quality_private.reconcile_transverse_v403()');
create view ravemap_quality_private.transverse_occurrences_v403 with(security_invoker=true) as select r.uid,r.source_updated,r.observed_at,ravemap_quality_private.safe_timestamp_v369(t->>'begin') starts,ravemap_quality_private.safe_timestamp_v369(t->>'end') ends from ravemap_quality_private.transverse_raw_v400 r cross join lateral jsonb_array_elements(case when jsonb_typeof(r.payload->'timings')='array' then r.payload->'timings' else '[]'::jsonb end) t where r.payload->>'status'='1' and r.payload#>>'{rights,license,id}'='etalab-2.0' and ravemap_quality_private.safe_timestamp_v369(t->>'end')>now() and ravemap_quality_private.safe_timestamp_v369(t->>'end')>ravemap_quality_private.safe_timestamp_v369(t->>'begin');
revoke all on ravemap_quality_private.transverse_occurrences_v403 from public,anon,authenticated;