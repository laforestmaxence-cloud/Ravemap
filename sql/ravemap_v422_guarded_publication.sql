create table ravemap_quality_private.publish_metrics_v422(id bigint generated always as identity primary key,started_at timestamptz not null default clock_timestamp(),elapsed_ms numeric not null,published int not null,status text not null);
alter table ravemap_quality_private.publish_metrics_v422 enable row level security;
revoke all on ravemap_quality_private.publish_metrics_v422 from public,anon,authenticated;
create or replace function ravemap_quality_private.publish_guarded_v422() returns integer language plpgsql security invoker set search_path='' as $$
declare t timestamptz:=clock_timestamp();n integer;begin
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
if exists(select 1 from ravemap_quality_private.publish_metrics_v422 where started_at>now()-interval '3 minutes' and elapsed_ms>5000) then return 0;end if;
n:=ravemap_quality_private.publish_transverse_occurrences_v404();
insert into ravemap_quality_private.publish_metrics_v422(started_at,elapsed_ms,published,status) values(t,extract(epoch from clock_timestamp()-t)*1000,n,'completed');
return n;end $$;
revoke all on function ravemap_quality_private.publish_guarded_v422() from public,anon,authenticated;
select cron.schedule('ravemap-v402-transverse-publish','3-59/2 * * * *','select ravemap_quality_private.publish_guarded_v422()');