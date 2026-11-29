alter table public.source_sync_runs add column if not exists rejection_reasons jsonb, add column if not exists total_available integer, add column if not exists cursor_saved boolean;
CREATE OR REPLACE FUNCTION public.record_auto_sync(p_source_id uuid, p_lock_token uuid, p_run_id uuid, p_stats jsonb, p_status text, p_cursor jsonb DEFAULT NULL::jsonb, p_error text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$

declare

  v_imported integer;

  v_detected integer;

  v_duplicates integer;

  v_rejected integer;

  v_errors integer;

  v_pages integer;

  v_released boolean;

begin

  if p_status is null

  or p_status not in (

    'completed',

    'partial',

    'failed',

    'stopped'

  ) then

    raise exception 'Statut invalide';

  end if;


  perform 1

  from public.source_agendas

  where id = p_source_id

    and sync_lock_token = p_lock_token

    and sync_locked_until > now()

  for update;


  if not found then

    return false;

  end if;


  perform 1

  from public.source_sync_runs

  where id = p_run_id

    and agenda_id = p_source_id

    and status = 'running'

  for update;


  if not found then

    raise exception 'Historique invalide';

  end if;


  v_imported := greatest(

    0,

    coalesce((p_stats->>'imported')::integer, 0)

  );


  v_detected := greatest(

    0,

    coalesce((p_stats->>'detected')::integer, 0)

  );


  v_duplicates := greatest(

    0,

    coalesce((p_stats->>'duplicates')::integer, 0)

  );


  v_rejected := greatest(

    0,

    coalesce((p_stats->>'rejected')::integer, 0)

  );


  v_errors := greatest(

    0,

    coalesce((p_stats->>'errors')::integer, 0)

  );


  v_pages := greatest(

    0,

    coalesce((p_stats->>'pages')::integer, 0)

  );


  update public.source_sync_runs

  set

    finished_at = now(),

    status = p_status,

    detected = v_detected,

    imported = v_imported,

    duplicates = v_duplicates,

    rejected = v_rejected,

    errors = v_errors,

    pages = v_pages,

    error_message = left(p_error, 2000),
    rejection_reasons = case when jsonb_typeof(p_stats->'rejection_reasons')='object' then p_stats->'rejection_reasons' else null end,
    total_available = case when jsonb_typeof(p_stats->'total_available')='number' then greatest(0,(p_stats->>'total_available')::integer) else null end,
    cursor_saved = case when jsonb_typeof(p_stats->'cursor_saved')='boolean' then (p_stats->>'cursor_saved')::boolean else null end

  where id = p_run_id;


  update public.source_agendas

  set

    last_detected = v_detected,

    last_imported = v_imported,

    last_duplicates = v_duplicates,

    last_rejected = v_rejected,

    last_errors = v_errors,

    total_imported = total_imported + v_imported

  where id = p_source_id;


  select public.release_sync_source(

    p_source_id,

    p_lock_token,

    p_status,

    p_cursor,

    left(p_error, 2000)

  )

  into v_released;


  if not v_released then

    raise exception 'Liberation impossible';

  end if;


  return true;

end;

$function$
;
