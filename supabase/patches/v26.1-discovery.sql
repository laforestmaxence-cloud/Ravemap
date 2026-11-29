create table public.ravemap_source_candidates(uid text primary key check(uid~'^[0-9]+$'),title text not null,slug text,score integer not null check(score between 0 and 100),sampled integer not null,eligible integer not null, relevant integer not null,total integer,checked_at timestamptz not null default now(),status text not null default 'pending' check(status in ('pending','approved','rejected')),check(eligible between 0 and sampled and relevant between 0 and eligible));
alter table public.ravemap_source_candidates enable row level security;
create policy candidate_admin_read on public.ravemap_source_candidates for select to authenticated using(public.is_ravemap_admin());
grant select on public.ravemap_source_candidates to authenticated;
grant select,insert,update on public.ravemap_source_candidates to service_role;
create or replace function public.ravemap_v261_decide(p_uid text,p_approve boolean) returns boolean language plpgsql security invoker set search_path='' as $$
declare c public.ravemap_source_candidates%rowtype;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
select * into c from public.ravemap_source_candidates where uid=p_uid for update;
if not found or c.status<>'pending' then raise exception 'Candidate unavailable';end if;
if p_approve then
if c.checked_at<now()-interval '7 days' or c.eligible<1 or c.relevant<1 or c.score<40 then raise exception 'Insufficient evidence';end if;
insert into public.source_agendas(provider,external_id,title,country,enabled,automatic_sync,priority,sync_interval_hours,max_pages_per_run,page_size,next_sync_at) values('openagenda',c.uid,c.title,'FR',true,true,case when c.score>=70 then 10 else 8 end,24,2,50,now()) on conflict(provider,external_id) do nothing;
end if;
update public.ravemap_source_candidates set status=case when p_approve then 'approved' else 'rejected' end where uid=p_uid;return true;end $$;
create policy candidate_admin_update on public.ravemap_source_candidates for update to authenticated using(public.is_ravemap_admin()) with check(public.is_ravemap_admin());
grant update(status) on public.ravemap_source_candidates to authenticated;
revoke execute on function public.ravemap_v261_decide(text,boolean) from public,anon;
grant execute on function public.ravemap_v261_decide(text,boolean) to authenticated;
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

    and (

      next_sync_at is null

      or next_sync_at <= now()

    )

    and (

      sync_locked_until is null

      or sync_locked_until <= now()

    )

  order by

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

$function$
;