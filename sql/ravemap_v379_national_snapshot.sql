create table ravemap_quality_private.national_snapshot_v379(day date primary key, captured_at timestamptz not null default now(), metrics jsonb not null);
alter table ravemap_quality_private.national_snapshot_v379 enable row level security;
revoke all on ravemap_quality_private.national_snapshot_v379 from public,anon,authenticated;
create function ravemap_quality_private.snapshot_national_v379() returns jsonb language plpgsql security invoker set search_path='' as $$
declare m jsonb;
begin
select jsonb_build_object('departments',(select jsonb_agg(to_jsonb(d) order by code) from ravemap_quality_private.event_department_coverage_v378 d),'regions',(select jsonb_agg(to_jsonb(r) order by region) from ravemap_quality_private.event_region_coverage_v378 r),'agendas',(select count(*) from public.source_agendas where enabled and automatic_sync),'duplicates',(select count(*) from ravemap_quality_private.source_identifier_audit_v377),'active_events',(select count(*) from public.events where publication_status='published' and visibility='public' and event_status='scheduled' and coalesce(end_at,start_at)>=now())) into m;
insert into ravemap_quality_private.national_snapshot_v379(day,metrics) values ((now() at time zone 'Europe/Paris')::date,m) on conflict(day) do update set metrics=excluded.metrics,captured_at=now();
return m;
end $$;
revoke all on function ravemap_quality_private.snapshot_national_v379() from public,anon,authenticated;
select cron.schedule('ravemap-v379-national-snapshot','15 */6 * * *','select ravemap_quality_private.snapshot_national_v379();');
select ravemap_quality_private.snapshot_national_v379();