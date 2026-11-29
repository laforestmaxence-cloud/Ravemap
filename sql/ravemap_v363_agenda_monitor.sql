create table ravemap_quality_private.agenda_incidents_v363(
 agenda_id uuid not null references public.source_agendas(id) on delete cascade,initial_run uuid not null references public.source_sync_runs(id) on delete cascade,opened_at timestamptz not null,last_checked_at timestamptz not null,attempts integer not null default 0 check(attempts>=0),status text not null check(status in ('waiting','running','recovered','exhausted')),resolved_at timestamptz,primary key(agenda_id,initial_run));
create unique index agenda_incidents_v363_one_open on ravemap_quality_private.agenda_incidents_v363(agenda_id) where resolved_at is null;
alter table ravemap_quality_private.agenda_incidents_v363 enable row level security;
revoke all on ravemap_quality_private.agenda_incidents_v363 from public,anon,authenticated;
create function ravemap_quality_private.watch_agendas_v363(p_now timestamptz default now()) returns integer language plpgsql security invoker set search_path='' as $$
declare expired_row record; n integer:=0;
begin
 if not pg_catalog.pg_try_advisory_xact_lock(363363) then return 0; end if;
 for expired_row in select id from public.source_agendas where provider='openagenda' and last_sync_status='running' and (sync_locked_until is null or sync_locked_until<=p_now) for update skip locked loop
  update public.source_sync_runs set status='failed',finished_at=p_now,errors=greatest(coalesce(errors,0),1),error_message='worker lease expired' where agenda_id=expired_row.id and status='running' and started_at<=p_now-interval '15 minutes';
  update public.source_agendas set last_sync_status='failed',last_error='worker lease expired',last_sync_at=p_now,next_sync_at=p_now+interval '15 minutes',sync_locked_until=null,sync_lock_token=null,consecutive_failures=coalesce(consecutive_failures,0)+1 where id=expired_row.id and exists(select 1 from public.source_sync_runs where agenda_id=expired_row.id and status='failed' and finished_at=p_now);
  n:=n+1;
 end loop;
 insert into ravemap_quality_private.agenda_incidents_v363(agenda_id,initial_run,opened_at,last_checked_at,status)
 select a.id,f.id,f.started_at,p_now,'waiting' from public.source_agendas a join lateral(select id,started_at from public.source_sync_runs where agenda_id=a.id and status='failed' order by started_at desc,id desc limit 1) f on true where a.provider='openagenda' and a.enabled and a.automatic_sync and a.last_sync_status='failed' and not exists(select 1 from ravemap_quality_private.agenda_incidents_v363 i where i.agenda_id=a.id and i.resolved_at is null) on conflict do nothing;
 update ravemap_quality_private.agenda_incidents_v363 i set attempts=(select count(*) from public.source_sync_runs s where s.agenda_id=i.agenda_id and s.started_at>i.opened_at and s.status='failed'),last_checked_at=p_now where i.resolved_at is null;
 update ravemap_quality_private.agenda_incidents_v363 i set status='recovered',resolved_at=p_now,last_checked_at=p_now where i.resolved_at is null and exists(select 1 from public.source_sync_runs s where s.agenda_id=i.agenda_id and s.started_at>i.opened_at and s.status in ('completed','partial') and s.errors=0 and s.finished_at is not null);
 update ravemap_quality_private.agenda_incidents_v363 i set status=case when i.attempts>=3 then 'exhausted' when a.last_sync_status='running' and a.sync_locked_until>p_now then 'running' else 'waiting' end from public.source_agendas a where a.id=i.agenda_id and i.resolved_at is null;
 return n;
end $$;
create view ravemap_quality_private.agenda_health_v363 with (security_invoker=true) as
select a.id,a.title,a.external_id,a.enabled,a.automatic_sync,a.last_sync_at,a.next_sync_at,a.last_sync_status,a.last_detected,a.last_imported,a.last_errors,
case when not a.enabled or not a.automatic_sync then 'disabled' when a.last_sync_status='running' and (a.sync_locked_until is null or a.sync_locked_until<=now()) then 'interrupted' when a.last_sync_status='failed' then 'failed' when a.next_sync_at<now()-interval '2 hours' then 'overdue' when a.last_sync_at is null then 'never_synced' else 'normal' end as health from public.source_agendas a where a.provider='openagenda';
revoke all on ravemap_quality_private.agenda_health_v363 from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.claim_sync_source()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$

declare

  v_source public.source_agendas%rowtype;

  v_settings public.sync_settings%rowtype;

  v_token uuid;

begin

  select *

  into v_settings

  from public.sync_settings

  where id = 1

  for update;


  if not found or not v_settings.enabled then

    return jsonb_build_object(

      'status', 'disabled'

    );

  end if;


  if (

    select count(*)

    from public.source_agendas

    where sync_locked_until > now()

  ) >= v_settings.max_sources_per_run then

    return jsonb_build_object(

      'status', 'busy'

    );

  end if;


  select *

  into v_source

  from public.source_agendas

  where enabled = true

    and automatic_sync = true
    and not exists(select 1 from ravemap_quality_private.agenda_incidents_v363 i where i.agenda_id=source_agendas.id and i.status='exhausted')

    and provider = 'openagenda'

    and (

      next_sync_at is null

      or next_sync_at <= now()

    )

    and (

      sync_locked_until is null

      or sync_locked_until <= now()

    )

  order by (last_sync_status='failed') desc nulls last,

    (next_sync_at is not null and next_sync_at < now()-interval '2 hours') desc,
 coalesce(last_sync_at,'-infinity'::timestamptz) asc,
 priority desc,
 next_sync_at asc nulls first,

    id

  limit 1

  for update skip locked;


  if not found then

    return jsonb_build_object(

      'status', 'empty'

    );

  end if;


  v_token := gen_random_uuid();


  update public.source_agendas

  set

    sync_lock_token = v_token,

    sync_locked_until = now() +

      make_interval(

        mins => v_settings.lock_minutes

      ),

    last_sync_status = 'running'

  where id = v_source.id

  returning * into v_source;


  update public.sync_settings

  set last_run_at = now()

  where id = 1;


  return jsonb_build_object(

    'status', 'claimed',

    'source', to_jsonb(v_source),

    'lock_token', v_token,

    'max_events',

    v_settings.max_events_per_run

  );

end;

$function$;
CREATE OR REPLACE FUNCTION ravemap_quality_private.refresh_recovery_v358(p_now timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(358358);
 insert into ravemap_quality_private.provider_recovery_v358(provider,incident_key,next_attempt_at,status,updated_at)
 select 'datatourisme',run_id,p_now+interval '5 minutes','waiting',p_now from ravemap_quality_private.provider_activity_v358 where provider='datatourisme' and outcome='failed'

 on conflict(provider) do update set incident_key=excluded.incident_key,attempts=0,next_attempt_at=excluded.next_attempt_at,status='waiting',updated_at=p_now
 where provider_recovery_v358.status='recovered' and provider_recovery_v358.incident_key<>excluded.incident_key;
 update ravemap_quality_private.provider_recovery_v358 r set status='recovered',next_attempt_at=null,updated_at=p_now
 from ravemap_quality_private.provider_activity_v358 a where a.provider=r.provider and a.outcome='success' and a.run_at>=r.updated_at and r.status not in ('recovered','running') and r.provider='datatourisme';
 update ravemap_quality_private.provider_recovery_v358 r set status='recovered',next_attempt_at=null,updated_at=p_now where r.provider='openagenda' and r.status not in ('recovered','running') and exists(select 1 from public.source_sync_runs f join public.source_sync_runs s on s.agenda_id=f.agenda_id where f.id::text=r.incident_key and s.started_at>f.started_at and s.status in ('completed','partial') and s.errors=0 and s.finished_at is not null);
 update ravemap_quality_private.provider_recovery_v358 set status='ready',updated_at=p_now where status='waiting' and next_attempt_at<=p_now;
 select count(*) into n from ravemap_quality_private.provider_recovery_v358 where status='ready'; return n;
end $function$;
revoke all on function ravemap_quality_private.watch_agendas_v363(timestamptz) from public,anon,authenticated;
select ravemap_quality_private.watch_agendas_v363();
select cron.schedule('ravemap-v363-agenda-watch','*/5 * * * *','select ravemap_quality_private.watch_agendas_v363();');