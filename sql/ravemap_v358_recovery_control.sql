create table ravemap_quality_private.provider_recovery_v358 (
 provider text primary key check(provider in ('openagenda','datatourisme')),
 incident_key text not null,
 attempts integer not null default 0 check(attempts between 0 and 3),
 next_attempt_at timestamptz,
 status text not null check(status in ('waiting','ready','running','exhausted','recovered')),
 updated_at timestamptz not null default now()
);
alter table ravemap_quality_private.provider_recovery_v358 enable row level security;
revoke all on ravemap_quality_private.provider_recovery_v358 from public,anon,authenticated;
create table ravemap_quality_private.provider_recovery_log_v358 (
 id bigint generated always as identity primary key, provider text not null, incident_key text not null, attempt integer not null, outcome text not null, recorded_at timestamptz not null default now()
);
alter table ravemap_quality_private.provider_recovery_log_v358 enable row level security;
revoke all on ravemap_quality_private.provider_recovery_log_v358 from public,anon,authenticated;
create view ravemap_quality_private.provider_activity_v358 with (security_invoker=true) as
with runs as (
 select 'openagenda'::text as provider,id::text as run_id,started_at as run_at,
 case when status='failed' then 'failed' when status in ('completed','partial') and coalesce(errors,0)=0 then 'success' else 'unknown' end as outcome,
 detected as detected from public.source_sync_runs where status<>'running'
 union all
 select 'datatourisme',id::text,created_at,
 case when diagnostic->>'error' is not null or (case when diagnostic->>'errors' ~ '^[0-9]+$' then (diagnostic->>'errors')::numeric else 0 end)>0 then 'failed'
 when diagnostic->>'errors'='0' and diagnostic->>'detected' ~ '^[0-9]+$' then 'success' else 'unknown' end,
 case when diagnostic->>'detected' ~ '^[0-9]{1,9}$' then (diagnostic->>'detected')::integer else null end
 from public.ravemap_v274_runs where feed_id='datatourisme-public'
), latest as (select distinct on(provider) * from runs order by provider,run_at desc,run_id desc)
select h.*,l.run_id,l.run_at,l.outcome,l.detected,
case when l.outcome='failed' then 'failed'
 when l.run_at is null or l.run_at<now()-interval '1 hour' then 'inactive_or_unlogged'
 when l.outcome='success' and h.observations=0 then 'capture_unconfirmed'
 when l.outcome='success' and h.latest_observation<l.run_at then 'active_no_new_observation'
 when l.outcome='success' then 'active' else 'unknown' end as activity
from ravemap_quality_private.provider_observation_health_v356 h left join latest l using(provider);
revoke all on ravemap_quality_private.provider_activity_v358 from public,anon,authenticated;
create function ravemap_quality_private.refresh_recovery_v358(p_now timestamptz default now()) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(358358);
 insert into ravemap_quality_private.provider_recovery_v358(provider,incident_key,next_attempt_at,status,updated_at)
 select provider,run_id,p_now+interval '5 minutes','waiting',p_now from ravemap_quality_private.provider_activity_v358 where outcome='failed'
 on conflict(provider) do update set incident_key=excluded.incident_key,attempts=0,next_attempt_at=excluded.next_attempt_at,status='waiting',updated_at=p_now
 where provider_recovery_v358.status='recovered' and provider_recovery_v358.incident_key<>excluded.incident_key;
 update ravemap_quality_private.provider_recovery_v358 r set status='recovered',next_attempt_at=null,updated_at=p_now
 from ravemap_quality_private.provider_activity_v358 a where a.provider=r.provider and a.outcome='success' and a.run_at>=r.updated_at and r.status<>'recovered';
 update ravemap_quality_private.provider_recovery_v358 set status='ready',updated_at=p_now where status='waiting' and next_attempt_at<=p_now;
 select count(*) into n from ravemap_quality_private.provider_recovery_v358 where status='ready'; return n;
end $$;
create function ravemap_quality_private.claim_recovery_v358(p_provider text,p_now timestamptz default now()) returns integer language plpgsql security invoker set search_path='' as $$
declare r ravemap_quality_private.provider_recovery_v358%rowtype;
begin
 select * into r from ravemap_quality_private.provider_recovery_v358 where provider=p_provider for update;
 if not found or r.status<>'ready' or r.attempts>=3 or r.next_attempt_at>p_now then return null; end if;
 update ravemap_quality_private.provider_recovery_v358 set attempts=attempts+1,status='running',updated_at=p_now where provider=p_provider;
 insert into ravemap_quality_private.provider_recovery_log_v358(provider,incident_key,attempt,outcome,recorded_at) values(p_provider,r.incident_key,r.attempts+1,'claimed',p_now);
 return r.attempts+1;
end $$;
create function ravemap_quality_private.finish_recovery_v358(p_provider text,p_attempt integer,p_success boolean,p_now timestamptz default now()) returns boolean language plpgsql security invoker set search_path='' as $$
declare r ravemap_quality_private.provider_recovery_v358%rowtype;
begin
 select * into r from ravemap_quality_private.provider_recovery_v358 where provider=p_provider for update;
 if not found or r.status<>'running' or r.attempts<>p_attempt or p_success is null then return false; end if;
 update ravemap_quality_private.provider_recovery_v358 set status=case when p_success then 'recovered' when p_attempt=3 then 'exhausted' else 'waiting' end,next_attempt_at=case when p_success or p_attempt=3 then null when p_attempt=1 then p_now+interval '15 minutes' else p_now+interval '60 minutes' end,updated_at=p_now where provider=p_provider;
 insert into ravemap_quality_private.provider_recovery_log_v358(provider,incident_key,attempt,outcome,recorded_at) values(p_provider,r.incident_key,p_attempt,case when p_success then 'success' else 'failed' end,p_now);
 return true;
end $$;
revoke all on function ravemap_quality_private.refresh_recovery_v358(timestamptz),ravemap_quality_private.claim_recovery_v358(text,timestamptz),ravemap_quality_private.finish_recovery_v358(text,integer,boolean,timestamptz) from public,anon,authenticated;
select cron.schedule('ravemap-v358-recovery-control','*/5 * * * *','select ravemap_quality_private.refresh_recovery_v358();');
select ravemap_quality_private.refresh_recovery_v358();