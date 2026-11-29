create table ravemap_quality_private.provider_alerts_v357 (
 provider text not null, alert_code text not null, subject text not null default '', severity text not null check(severity in ('warning','error')), details jsonb not null default '{}'::jsonb, first_seen timestamptz not null default now(), last_seen timestamptz not null default now(), resolved_at timestamptz, primary key(provider,alert_code,subject)
);
alter table ravemap_quality_private.provider_alerts_v357 enable row level security;
revoke all on ravemap_quality_private.provider_alerts_v357 from public,anon,authenticated;
create function ravemap_quality_private.refresh_provider_alerts_v357(p_now timestamptz default now()) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(357357);
 with candidates as (
 select provider,'no_observations'::text as code,''::text as subject,'warning'::text as severity,jsonb_build_object('observations',observations) as details
 from ravemap_quality_private.provider_observation_health_v356 where observations=0 and p_now>=timestamptz '2026-11-29 19:00:00+00'+interval '1 hour'
 union all
 select provider,'stale_observations','','warning',jsonb_build_object('latest_observation',latest_observation)
 from ravemap_quality_private.provider_observation_health_v356 where latest_observation<p_now-interval '24 hours'
 union all
 select 'openagenda','import_failed',id::text,'error',jsonb_build_object('started_at',started_at,'errors',errors)
 from public.source_sync_runs where status='failed' and started_at between p_now-interval '24 hours' and p_now
 union all
 select provider,'important_change',collection_id||':'||external_id||':'||observation_id::text,'warning',jsonb_build_object('observation_id',observation_id,'detected_at',detected_at,'fields',changed_fields)
 from ravemap_quality_private.provider_changes_v356 where detected_at between p_now-interval '24 hours' and p_now and changed_fields ?| array['status','state','nextTiming','timings','location','price','pricing','conditions','registration','Periodes_regroupees','Latitude','Longitude','Adresse_postale','Nom_du_POI']
 ), upserted as (
 insert into ravemap_quality_private.provider_alerts_v357(provider,alert_code,subject,severity,details,first_seen,last_seen,resolved_at)
 select provider,code,subject,severity,details,p_now,p_now,null from candidates
 on conflict(provider,alert_code,subject) do update set severity=excluded.severity,details=excluded.details,last_seen=excluded.last_seen,resolved_at=null
 returning provider,alert_code,subject
 )
 update ravemap_quality_private.provider_alerts_v357 a set resolved_at=p_now where resolved_at is null and not exists(select 1 from upserted u where (u.provider,u.alert_code,u.subject)=(a.provider,a.alert_code,a.subject));
 select count(*) into n from ravemap_quality_private.provider_alerts_v357 where resolved_at is null;
 return n;
end $$;
revoke all on function ravemap_quality_private.refresh_provider_alerts_v357(timestamptz) from public,anon,authenticated;
select cron.schedule('ravemap-v357-provider-alerts','*/15 * * * *','select ravemap_quality_private.refresh_provider_alerts_v357();');
select ravemap_quality_private.refresh_provider_alerts_v357();