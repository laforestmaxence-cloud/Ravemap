-- DRAFT ONLY. Replaces draft runner, not production routines.
create or replace function ravemap_quality_private.run_economy_v428() returns integer language plpgsql security invoker set search_path='' as $$
declare j record;n int:=0;code text;outcome text;t timestamptz:=clock_timestamp();f text;
begin
if not exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 0;end if;
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
perform ravemap_quality_private.expand_dirty_v429();
for j in select event_id,source_fingerprint from ravemap_quality_private.economy_queue_v428 where not quarantined and next_attempt_at<=now() order by next_attempt_at,queued_at,event_id limit 5 for update skip locked loop
exit when clock_timestamp()-t>interval '2 seconds';
begin
outcome:=ravemap_quality_private.process_one_v429(j.event_id,j.source_fingerprint);
if outcome in ('done','already_done','missing') then
delete from ravemap_quality_private.economy_queue_v428 where event_id=j.event_id;
if outcome='done' then n:=n+1;end if;
elsif outcome='changed' then
f:=ravemap_quality_private.fingerprint_v429(j.event_id);
if f is not null then perform ravemap_quality_private.enqueue_economy_v428(j.event_id,f);end if;
elsif outcome in ('protected','unverified') then
update ravemap_quality_private.economy_queue_v428 set next_attempt_at=now()+interval '24 hours',last_error_code=outcome where event_id=j.event_id;
else exit;end if;
exception when others then
get stacked diagnostics code=returned_sqlstate;
update ravemap_quality_private.economy_queue_v428 set attempts=attempts+1,next_attempt_at=now()+interval '30 minutes',quarantined=(attempts>=2),last_error_code=code where event_id=j.event_id;
end;
end loop;
return n;
end $$;
revoke all on function ravemap_quality_private.run_economy_v428() from public,anon,authenticated;
-- No scheduling, triggers, initial backfill or activation here.
