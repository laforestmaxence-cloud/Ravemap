create or replace function ravemap_quality_private.run_recovery_worker_v361() returns integer language plpgsql security invoker set search_path='' as $$
declare dispatch_row record; recovery_row record; c text; req bigint; a integer; n integer:=0; t timestamptz:=clock_timestamp();
begin
 if not pg_catalog.pg_try_advisory_xact_lock(361361) then return 0; end if;
 for dispatch_row in select q.request_id,h.status_code,h.timed_out,h.content from ravemap_quality_private.recovery_dispatch_v361 q join net._http_response h on h.id=q.request_id where q.finished_at is null loop
  perform ravemap_quality_private.finish_dispatch_v361(dispatch_row.request_id,dispatch_row.status_code,dispatch_row.timed_out,dispatch_row.content,t);
 end loop;
 update ravemap_quality_private.recovery_dispatch_v361 q set outcome='superseded',finished_at=t where q.finished_at is null and not exists(select 1 from ravemap_quality_private.provider_recovery_v358 rr where rr.provider=q.provider and rr.incident_key=q.incident_key and rr.attempts=q.attempt and rr.status='running' and rr.updated_at=q.dispatched_at);
 perform ravemap_quality_private.refresh_recovery_v358(t);
 for recovery_row in select provider,incident_key from ravemap_quality_private.provider_recovery_v358 where status='ready' and next_attempt_at<=t order by provider for update skip locked loop
  select command into c from cron.job where jobname=case recovery_row.provider when 'openagenda' then 'ravemap-auto-sync' when 'datatourisme' then 'ravemap-datatourisme' end and active and username=current_user and database=current_database() and command ~* '^\s*select\s+net\.http_post\s*\(';
  if c is null then continue; end if;
  a:=ravemap_quality_private.claim_recovery_v358(recovery_row.provider,t);
  if a is null then continue; end if;
  begin
   execute c into strict req;
   if req is null then raise exception 'No request id'; end if;
   insert into ravemap_quality_private.recovery_dispatch_v361(request_id,provider,incident_key,attempt,dispatched_at) values(req,recovery_row.provider,recovery_row.incident_key,a,t);
   n:=n+1;
  exception when others then
   perform ravemap_quality_private.finish_recovery_v358(recovery_row.provider,a,false,t);
  end;
 end loop;
 perform ravemap_quality_private.refresh_recovery_alerts_v359(t);
 return n;
end $$;
revoke all on function ravemap_quality_private.run_recovery_worker_v361() from public,anon,authenticated;