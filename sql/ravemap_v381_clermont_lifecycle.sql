create function ravemap_quality_private.reconcile_clermont_v381() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
perform pg_catalog.pg_advisory_xact_lock(726391::bigint);
update public.events e set publication_status='review',visibility='private',attribute_provenance=e.attribute_provenance||jsonb_build_object('clermont_review_v381',jsonb_build_object('reason','source_changed_or_no_longer_valid','observed_at',r.observed_at))
from ravemap_quality_private.territory_rows_v368 r
where r.source_id='clermont' and r.external_id=e.attribute_provenance#>>'{clermont_details,external_id}' and e.attribute_provenance#>>'{clermont_details,method}'='clermont_v380' and e.verification='official_source' and not e.classification_locked and e.publication_status='published' and r.observed_at>e.checked_at and coalesce(e.end_at,e.start_at)>now()
and (ravemap_quality_private.clermont_time_v380(r.payload) is null or (ravemap_quality_private.clermont_time_v380(r.payload)->>'start_at')::timestamptz is distinct from e.start_at or (ravemap_quality_private.clermont_time_v380(r.payload)->>'end_at')::timestamptz is distinct from e.end_at or r.payload->>'title' is distinct from e.title or r.payload->>'schedule' is distinct from e.description);
get diagnostics n=row_count;
return n;
end $$;
revoke all on function ravemap_quality_private.reconcile_clermont_v381() from public,anon,authenticated;
create function ravemap_quality_private.run_clermont_v381() returns jsonb language plpgsql security invoker set search_path='' as $$
declare n integer; m integer;
begin
n:=ravemap_quality_private.reconcile_clermont_v381();
m:=ravemap_quality_private.publish_clermont_v380();
return jsonb_build_object('review',n,'published',m);
end $$;
revoke all on function ravemap_quality_private.run_clermont_v381() from public,anon,authenticated;
select cron.schedule('ravemap-v381-clermont-publish','3-59/10 * * * *','select ravemap_quality_private.run_clermont_v381();');
select ravemap_quality_private.run_clermont_v381();