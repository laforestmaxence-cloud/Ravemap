create table ravemap_quality_private.recovery_dispatch_v361(
 request_id bigint primary key,provider text not null,incident_key text not null,attempt integer not null check(attempt between 1 and 3),dispatched_at timestamptz not null,finished_at timestamptz,outcome text check(outcome in ('success','failed','deferred','superseded')),http_status integer
);
alter table ravemap_quality_private.recovery_dispatch_v361 enable row level security;
revoke all on ravemap_quality_private.recovery_dispatch_v361 from public,anon,authenticated;
create function ravemap_quality_private.classify_dispatch_v361(p_provider text,p_code integer,p_timeout boolean,p_body text) returns text language plpgsql immutable security invoker set search_path='' as $$
declare j jsonb;
begin
 if p_timeout is true or p_code is null or p_code not between 200 and 299 then return 'failed'; end if;
 begin j:=p_body::jsonb; exception when others then return 'failed'; end;
 if p_provider='openagenda' then
  if j->>'success'='true' and j->>'status' in ('idle','paused','busy','disabled','locked','no_source') then return 'deferred'; end if;
  if j->>'success'='true' and j->>'status' in ('completed','partial') and j#>>'{stats,errors}'='0' then return 'success'; end if;
 elsif p_provider='datatourisme' then
  if j->>'paused'='true' or j->>'paused_or_busy'='true' then return 'deferred'; end if;
  if j->>'cursor_saved'='true' and j->>'errors'='0' then return 'success'; end if;
 end if;
 return 'failed';
end $$;
create or replace function ravemap_quality_private.refresh_recovery_v358(p_now timestamptz default now()) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(358358);
 insert into ravemap_quality_private.provider_recovery_v358(provider,incident_key,next_attempt_at,status,updated_at)
 select provider,run_id,p_now+interval '5 minutes','waiting',p_now from ravemap_quality_private.provider_activity_v358 where outcome='failed'
 on conflict(provider) do update set incident_key=excluded.incident_key,attempts=0,next_attempt_at=excluded.next_attempt_at,status='waiting',updated_at=p_now
 where provider_recovery_v358.status='recovered' and provider_recovery_v358.incident_key<>excluded.incident_key;
 update ravemap_quality_private.provider_recovery_v358 r set status='recovered',next_attempt_at=null,updated_at=p_now
 from ravemap_quality_private.provider_activity_v358 a where a.provider=r.provider and a.outcome='success' and a.run_at>=r.updated_at and r.status not in ('recovered','running');
 update ravemap_quality_private.provider_recovery_v358 set status='ready',updated_at=p_now where status='waiting' and next_attempt_at<=p_now;
 select count(*) into n from ravemap_quality_private.provider_recovery_v358 where status='ready'; return n;
end $$;
create function ravemap_quality_private.finish_dispatch_v361(p_request bigint,p_code integer,p_timeout boolean,p_body text,p_now timestamptz default now()) returns text language plpgsql security invoker set search_path='' as $$
declare d ravemap_quality_private.recovery_dispatch_v361%rowtype; r ravemap_quality_private.provider_recovery_v358%rowtype; result text;
begin
 select * into d from ravemap_quality_private.recovery_dispatch_v361 where request_id=p_request for update;
 if not found then return null; end if;
 if d.finished_at is not null then return d.outcome; end if;
 select * into r from ravemap_quality_private.provider_recovery_v358 where provider=d.provider for update;
 if not found or r.incident_key<>d.incident_key or r.attempts<>d.attempt or r.status<>'running' or r.updated_at<>d.dispatched_at then result:='superseded';
 else
  result:=ravemap_quality_private.classify_dispatch_v361(d.provider,p_code,p_timeout,p_body);
  if result='deferred' then
   update ravemap_quality_private.provider_recovery_v358 set attempts=attempts-1,status='waiting',next_attempt_at=p_now+interval '5 minutes',updated_at=p_now where provider=d.provider;
   insert into ravemap_quality_private.provider_recovery_log_v358(provider,incident_key,attempt,outcome,recorded_at) values(d.provider,d.incident_key,d.attempt,'deferred',p_now);
  else
   perform ravemap_quality_private.finish_recovery_v358(d.provider,d.attempt,result='success',p_now);
  end if;
 end if;
 update ravemap_quality_private.recovery_dispatch_v361 set outcome=result,finished_at=p_now,http_status=p_code where request_id=p_request;
 return result;
end $$;
create function ravemap_quality_private.run_recovery_worker_v361() returns integer language plpgsql security invoker set search_path='' as $$
declare d record; r record; c text; req bigint; a integer; n integer:=0; t timestamptz:=clock_timestamp();
begin
 if not pg_catalog.pg_try_advisory_xact_lock(361361) then return 0; end if;
 for d in select q.request_id,h.status_code,h.timed_out,h.content from ravemap_quality_private.recovery_dispatch_v361 q join net._http_response h on h.id=q.request_id where q.finished_at is null loop
  perform ravemap_quality_private.finish_dispatch_v361(d.request_id,d.status_code,d.timed_out,d.content,t);
 end loop;
 update ravemap_quality_private.recovery_dispatch_v361 q set outcome='superseded',finished_at=t where q.finished_at is null and not exists(select 1 from ravemap_quality_private.provider_recovery_v358 r where r.provider=q.provider and r.incident_key=q.incident_key and r.attempts=q.attempt and r.status='running' and r.updated_at=q.dispatched_at);
 perform ravemap_quality_private.refresh_recovery_v358(t);
 for r in select provider,incident_key from ravemap_quality_private.provider_recovery_v358 where status='ready' and next_attempt_at<=t order by provider for update skip locked loop
  select command into c from cron.job where jobname=case r.provider when 'openagenda' then 'ravemap-auto-sync' when 'datatourisme' then 'ravemap-datatourisme' end and active and username=current_user and database=current_database() and command ~* '^\s*select\s+net\.http_post\s*\(';
  if c is null then continue; end if;
  a:=ravemap_quality_private.claim_recovery_v358(r.provider,t);
  if a is null then continue; end if;
  begin
   execute c into strict req;
   if req is null then raise exception 'No request id'; end if;
   insert into ravemap_quality_private.recovery_dispatch_v361(request_id,provider,incident_key,attempt,dispatched_at) values(req,r.provider,r.incident_key,a,t);
   n:=n+1;
  exception when others then
   perform ravemap_quality_private.finish_recovery_v358(r.provider,a,false,t);
  end;
 end loop;
 perform ravemap_quality_private.refresh_recovery_alerts_v359(t);
 return n;
end $$;
revoke all on function ravemap_quality_private.classify_dispatch_v361(text,integer,boolean,text),ravemap_quality_private.finish_dispatch_v361(bigint,integer,boolean,text,timestamptz),ravemap_quality_private.run_recovery_worker_v361(),ravemap_quality_private.refresh_recovery_v358(timestamptz) from public,anon,authenticated;
select cron.schedule('ravemap-v361-recovery-worker','1-59/5 * * * *','select ravemap_quality_private.run_recovery_worker_v361();');