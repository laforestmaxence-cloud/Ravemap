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

    and provider = 'openagenda'
    and (not exists(select 1 from ravemap_quality_private.provider_recovery_v358 rr join public.source_sync_runs fr on fr.id::text=rr.incident_key where rr.provider='openagenda' and rr.status='running') or id in (select fr.agenda_id from ravemap_quality_private.provider_recovery_v358 rr join public.source_sync_runs fr on fr.id::text=rr.incident_key where rr.provider='openagenda' and rr.status='running'))

    and (

      next_sync_at is null

      or next_sync_at <= now() or id in (select fr.agenda_id from ravemap_quality_private.provider_recovery_v358 rr join public.source_sync_runs fr on fr.id::text=rr.incident_key where rr.provider='openagenda' and rr.status='running')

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
CREATE OR REPLACE FUNCTION public.release_sync_source(p_source_id uuid, p_lock_token uuid, p_status text, p_cursor jsonb DEFAULT NULL::jsonb, p_error text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$

declare

  v_count integer;

begin

  if p_status is null

    or p_status not in (

      'completed',

      'partial',

      'failed',

      'stopped'

    )

  then

    raise exception 'Statut invalide';

  end if;


  update public.source_agendas

  set

    sync_locked_until = null,

    sync_lock_token = null,

    last_sync_at = now(),

    last_sync_status = p_status,

    last_error = p_error,

    sync_cursor = case

      when p_status = 'completed'

      then null

      else coalesce(p_cursor,sync_cursor)

    end,

    consecutive_failures = case

      when p_status = 'failed'

      then consecutive_failures + 1

      else 0

    end,

    last_success_at = case

      when p_status = 'completed'

      then now()

      else last_success_at

    end,

    next_sync_at = case

      when p_status = 'completed'

      then now() +

        make_interval(

          hours => sync_interval_hours

        )

      when p_status = 'failed'

      then now() +

        make_interval(

          mins => least(

            360,

            15 * (

              least(consecutive_failures, 23) + 1

            )

          )

        )

      else now() + interval '15 minutes'

    end

  where id = p_source_id

    and sync_lock_token = p_lock_token;


  get diagnostics v_count = row_count;


  return v_count = 1;

end;

$function$;
CREATE OR REPLACE FUNCTION ravemap_quality_private.finish_dispatch_v361(p_request bigint, p_code integer, p_timeout boolean, p_body text, p_now timestamp with time zone DEFAULT now())
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare d ravemap_quality_private.recovery_dispatch_v361%rowtype; r ravemap_quality_private.provider_recovery_v358%rowtype; result text;
begin
 select * into d from ravemap_quality_private.recovery_dispatch_v361 where request_id=p_request for update;
 if not found then return null; end if;
 if d.finished_at is not null then return d.outcome; end if;
 select * into r from ravemap_quality_private.provider_recovery_v358 where provider=d.provider for update;
 if not found or r.incident_key<>d.incident_key or r.attempts<>d.attempt or r.status<>'running' or r.updated_at<>d.dispatched_at then result:='superseded';
 else
  result:=ravemap_quality_private.classify_dispatch_v361(d.provider,p_code,p_timeout,p_body);
  if d.provider='openagenda' and result='success' and not exists(select 1 from public.source_sync_runs failed join public.source_sync_runs recovered on recovered.agenda_id=failed.agenda_id where failed.id::text=d.incident_key and recovered.started_at>=d.dispatched_at and recovered.status in ('completed','partial') and recovered.errors=0 and recovered.finished_at is not null) then result:='deferred'; end if;
  if result='deferred' then
   update ravemap_quality_private.provider_recovery_v358 set attempts=attempts-1,status='waiting',next_attempt_at=p_now+interval '5 minutes',updated_at=p_now where provider=d.provider;
   insert into ravemap_quality_private.provider_recovery_log_v358(provider,incident_key,attempt,outcome,recorded_at) values(d.provider,d.incident_key,d.attempt,'deferred',p_now);
  else
   perform ravemap_quality_private.finish_recovery_v358(d.provider,d.attempt,result='success',p_now);
  end if;
 end if;
 update ravemap_quality_private.recovery_dispatch_v361 set outcome=result,finished_at=p_now,http_status=p_code where request_id=p_request;
 return result;
end $function$;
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
 union all
 (select 'openagenda',fr.id::text,p_now+interval '5 minutes','waiting',p_now from public.source_agendas a join lateral (select id from public.source_sync_runs where agenda_id=a.id and status='failed' order by started_at desc limit 1) fr on true where a.provider='openagenda' and a.enabled and a.automatic_sync and a.last_sync_status='failed' order by a.next_sync_at nulls first,a.id limit 1)
 on conflict(provider) do update set incident_key=excluded.incident_key,attempts=0,next_attempt_at=excluded.next_attempt_at,status='waiting',updated_at=p_now
 where provider_recovery_v358.status='recovered' and provider_recovery_v358.incident_key<>excluded.incident_key;
 update ravemap_quality_private.provider_recovery_v358 r set status='recovered',next_attempt_at=null,updated_at=p_now
 from ravemap_quality_private.provider_activity_v358 a where a.provider=r.provider and a.outcome='success' and a.run_at>=r.updated_at and r.status not in ('recovered','running') and r.provider='datatourisme';
 update ravemap_quality_private.provider_recovery_v358 r set status='recovered',next_attempt_at=null,updated_at=p_now where r.provider='openagenda' and r.status not in ('recovered','running') and exists(select 1 from public.source_sync_runs f join public.source_sync_runs s on s.agenda_id=f.agenda_id where f.id::text=r.incident_key and s.started_at>f.started_at and s.status in ('completed','partial') and s.errors=0 and s.finished_at is not null);
 update ravemap_quality_private.provider_recovery_v358 set status='ready',updated_at=p_now where status='waiting' and next_attempt_at<=p_now;
 select count(*) into n from ravemap_quality_private.provider_recovery_v358 where status='ready'; return n;
end $function$;
revoke all on function public.claim_sync_source(),public.release_sync_source(uuid,uuid,text,jsonb,text),ravemap_quality_private.finish_dispatch_v361(bigint,integer,boolean,text,timestamptz),ravemap_quality_private.refresh_recovery_v358(timestamptz) from public,anon,authenticated;
grant execute on function public.claim_sync_source(),public.release_sync_source(uuid,uuid,text,jsonb,text) to service_role;