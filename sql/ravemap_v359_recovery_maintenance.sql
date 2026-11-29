create function ravemap_quality_private.reap_recovery_v359(p_now timestamptz default now()) returns integer language plpgsql security invoker set search_path='' as $$
declare r record; n integer:=0;
begin
 perform pg_catalog.pg_advisory_xact_lock(359359);
 for r in select provider,attempts,incident_key from ravemap_quality_private.provider_recovery_v358 where status='running' and updated_at<=p_now-interval '10 minutes' for update skip locked loop
 if ravemap_quality_private.finish_recovery_v358(r.provider,r.attempts,false,p_now) then
 insert into ravemap_quality_private.provider_recovery_log_v358(provider,incident_key,attempt,outcome,recorded_at) values(r.provider,r.incident_key,r.attempts,'lease_expired',p_now);
 n:=n+1;
 end if;
 end loop;
 return n;
end $$;
create table ravemap_quality_private.recovery_alerts_v359(
 provider text not null,incident_key text not null, first_seen timestamptz not null default now(),last_seen timestamptz not null default now(),resolved_at timestamptz,primary key(provider,incident_key)
);
alter table ravemap_quality_private.recovery_alerts_v359 enable row level security;
revoke all on ravemap_quality_private.recovery_alerts_v359 from public,anon,authenticated;
create function ravemap_quality_private.refresh_recovery_alerts_v359(p_now timestamptz default now()) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(359360);
 insert into ravemap_quality_private.recovery_alerts_v359(provider,incident_key,first_seen,last_seen)
 select provider,incident_key,p_now,p_now from ravemap_quality_private.provider_recovery_v358 where status='exhausted' and attempts=3
 on conflict(provider,incident_key) do update set last_seen=excluded.last_seen,resolved_at=null;
 update ravemap_quality_private.recovery_alerts_v359 a set resolved_at=p_now where resolved_at is null and not exists(select 1 from ravemap_quality_private.provider_recovery_v358 r where r.provider=a.provider and r.incident_key=a.incident_key and r.status='exhausted');
 select count(*) into n from ravemap_quality_private.recovery_alerts_v359 where resolved_at is null;return n;
end $$;
create function ravemap_quality_private.maintain_recovery_v359() returns void language plpgsql security invoker set search_path='' as $$
begin
 perform ravemap_quality_private.reap_recovery_v359();
 perform ravemap_quality_private.refresh_recovery_alerts_v359();
end $$;
revoke all on function ravemap_quality_private.reap_recovery_v359(timestamptz),ravemap_quality_private.refresh_recovery_alerts_v359(timestamptz),ravemap_quality_private.maintain_recovery_v359() from public,anon,authenticated;
select cron.schedule('ravemap-v359-recovery-maintenance','*/5 * * * *','select ravemap_quality_private.maintain_recovery_v359();');
select ravemap_quality_private.maintain_recovery_v359();