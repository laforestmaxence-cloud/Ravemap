-- DRAFT ONLY. Install after review; no cron, no backfill, disabled by default.
create table ravemap_quality_private.economy_control_v428(id boolean primary key default true check(id),enabled boolean not null default false);
insert into ravemap_quality_private.economy_control_v428(id) values(true);
create table ravemap_quality_private.economy_queue_v428(event_id uuid primary key references public.events(id) on delete cascade,source_fingerprint text not null,queued_at timestamptz not null default now(),attempts integer not null default 0,next_attempt_at timestamptz not null default now(),quarantined boolean not null default false,last_error_code text);
create index economy_queue_due_v428 on ravemap_quality_private.economy_queue_v428(next_attempt_at,queued_at,event_id) where not quarantined;
alter table ravemap_quality_private.economy_control_v428 enable row level security;
alter table ravemap_quality_private.economy_queue_v428 enable row level security;
revoke all on ravemap_quality_private.economy_control_v428,ravemap_quality_private.economy_queue_v428 from public,anon,authenticated;
-- Explicit enqueue only. Integrate with bounded source-to-event expansion later.
create or replace function ravemap_quality_private.enqueue_economy_v428(p_event uuid,p_fingerprint text) returns void language sql security invoker set search_path='' as $$
insert into ravemap_quality_private.economy_queue_v428 as q(event_id,source_fingerprint) values(p_event,p_fingerprint)
on conflict(event_id) do update set source_fingerprint=excluded.source_fingerprint,attempts=0,next_attempt_at=now(),queued_at=now(),quarantined=false,last_error_code=null where q.source_fingerprint is distinct from excluded.source_fingerprint
$$;
revoke all on function ravemap_quality_private.enqueue_economy_v428(uuid,text) from public,anon,authenticated;
create or replace function ravemap_quality_private.run_economy_v428() returns integer language plpgsql security invoker set search_path='' as $$
declare j record;n int:=0;code text;t timestamptz:=clock_timestamp();
begin
if not exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 0;end if;
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
for j in select event_id from ravemap_quality_private.economy_queue_v428 where not quarantined and next_attempt_at<=now() order by next_attempt_at,queued_at,event_id limit 5 for update skip locked loop
exit when clock_timestamp()-t>interval '2 seconds';
begin
perform 1 from public.events where id=j.event_id for update nowait;
perform ravemap_quality_private.classify_one_v428(j.event_id);
perform ravemap_quality_private.price_one_v428(j.event_id);
perform ravemap_quality_private.tags_one_v428(j.event_id);
delete from ravemap_quality_private.economy_queue_v428 where event_id=j.event_id;
n:=n+1;
exception when others then
get stacked diagnostics code=returned_sqlstate;
update ravemap_quality_private.economy_queue_v428 set attempts=attempts+1,next_attempt_at=now()+interval '30 minutes',quarantined=(attempts>=2),last_error_code=code where event_id=j.event_id;
end;
end loop;
return n;
end $$;
revoke all on function ravemap_quality_private.run_economy_v428() from public,anon,authenticated;
-- 2-second check is cooperative, not a hard statement timeout. Caller must set statement_timeout.
