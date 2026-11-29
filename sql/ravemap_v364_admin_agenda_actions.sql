alter table ravemap_quality_private.agenda_incidents_v363 drop constraint agenda_incidents_v363_status_check;
alter table ravemap_quality_private.agenda_incidents_v363 add constraint agenda_incidents_v363_status_check check(status in ('waiting','running','recovered','exhausted','reset'));
create table ravemap_quality_private.admin_robot_actions_v364(
 id bigint generated always as identity primary key, actor uuid not null, agenda_id uuid not null, action text not null check(action in ('retry','reactivate')), requested_at timestamptz not null default now()
);
alter table ravemap_quality_private.admin_robot_actions_v364 enable row level security;
revoke all on ravemap_quality_private.admin_robot_actions_v364 from public,anon,authenticated;
create function ravemap_quality_private.admin_agenda_action_v364(p_agenda uuid,p_action text) returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.source_agendas%rowtype; t timestamptz:=clock_timestamp();
begin
 if auth.uid() is null or not exists(select 1 from public.admins where user_id=auth.uid()) then raise exception 'Administrator required' using errcode='42501'; end if;
 if p_action is null or p_action not in ('retry','reactivate') then raise exception 'Invalid action' using errcode='22023'; end if;
 select * into a from public.source_agendas where id=p_agenda and provider='openagenda' for update;
 if not found then raise exception 'Unknown agenda' using errcode='22023'; end if;
 if a.sync_locked_until>t or a.last_sync_status='running' then return jsonb_build_object('status','busy'); end if;
 if exists(select 1 from ravemap_quality_private.admin_robot_actions_v364 where agenda_id=p_agenda and requested_at>t-interval '1 minute') then return jsonb_build_object('status','cooldown'); end if;
 if p_action='retry' and (not a.enabled or not a.automatic_sync or exists(select 1 from ravemap_quality_private.agenda_incidents_v363 where agenda_id=p_agenda and status='exhausted' and resolved_at is null)) then return jsonb_build_object('status','reactivation_required'); end if;
 if p_action='reactivate' then
 update ravemap_quality_private.agenda_incidents_v363 set status='reset',resolved_at=t,last_checked_at=t where agenda_id=p_agenda and resolved_at is null and status='exhausted';
 end if;
 update public.source_agendas set enabled=case when p_action='reactivate' then true else enabled end,automatic_sync=case when p_action='reactivate' then true else automatic_sync end,next_sync_at=t,consecutive_failures=case when p_action='reactivate' then 0 else consecutive_failures end where id=p_agenda;
 insert into ravemap_quality_private.admin_robot_actions_v364(actor,agenda_id,action,requested_at) values(auth.uid(),p_agenda,p_action,t);
 return jsonb_build_object('status','queued','next_sync_at',t);
end $$;
revoke all on function ravemap_quality_private.admin_agenda_action_v364(uuid,text) from public,anon,authenticated;
grant execute on function ravemap_quality_private.admin_agenda_action_v364(uuid,text) to authenticated;
create function public.ravemap_admin_agenda_action_v364(p_agenda uuid,p_action text) returns jsonb language sql security invoker set search_path='' as $$ select ravemap_quality_private.admin_agenda_action_v364(p_agenda,p_action) $$;
revoke all on function public.ravemap_admin_agenda_action_v364(uuid,text) from public,anon,authenticated;
grant execute on function public.ravemap_admin_agenda_action_v364(uuid,text) to authenticated;