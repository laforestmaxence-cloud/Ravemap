create table public.ravemap_v282_source_log(uid text primary key,activated_at timestamptz not null default now(),evidence jsonb not null);
alter table public.ravemap_v282_source_log enable row level security;
create policy source_log_admin on public.ravemap_v282_source_log for select to authenticated using(public.is_ravemap_admin());
revoke all on public.ravemap_v282_source_log from public,anon,authenticated;
grant select on public.ravemap_v282_source_log to authenticated;
grant select,insert on public.ravemap_v282_source_log to service_role;
create function public.ravemap_v282_activate(p_uid text) returns boolean language plpgsql security invoker set search_path='' as $$
declare c public.ravemap_source_candidates%rowtype; d jsonb;begin
if current_user<>'service_role' then raise exception 'Service only' using errcode='42501';end if;
if not exists(select 1 from public.sync_settings where id=1 and enabled) then return false;end if;
perform pg_advisory_xact_lock(282001);
if (select count(*) from public.ravemap_v282_source_log where activated_at>=now()-interval '24 hours')>=2 then return false;end if;
select * into c from public.ravemap_source_candidates where uid=p_uid and status='pending' for update;
if not found or c.checked_at<now()-interval '1 hour' or c.sampled<3 or c.eligible<>c.sampled or coalesce(c.total,0)<3 or c.title ~* '(catalogue|annuaire|hébergement|hebergement|test|brouillon)' then return false;end if;
select diagnostic into d from public.ravemap_discovery_checks where uid=p_uid order by checked_at desc limit 1;
if d is null or d->>'official' is distinct from 'true' or d->>'quality_model' is distinct from '28.2' or (d->>'checked_at')::timestamptz is distinct from c.checked_at or jsonb_array_length(coalesce(c.organizers,'[]'))=0 then return false;end if;
if exists(select 1 from public.source_agendas where provider='openagenda' and external_id=p_uid) then return false;end if;
insert into public.source_agendas(provider,external_id,title,country,enabled,automatic_sync,priority,sync_interval_hours,max_pages_per_run,page_size,next_sync_at) values('openagenda',p_uid,c.title,'FR',true,true,10,24,3,50,now());
update public.ravemap_source_candidates set status='approved' where uid=p_uid and status='pending';
insert into public.ravemap_v282_source_log(uid,evidence) values(p_uid,d);
return true;end $$;
revoke execute on function public.ravemap_v282_activate(text) from public,anon,authenticated;
grant execute on function public.ravemap_v282_activate(text) to service_role;
create function public.ravemap_v282_health() returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
return jsonb_build_object('active_sources',(select count(*) from public.source_agendas where enabled and automatic_sync),'failing_sources',(select coalesce(jsonb_agg(jsonb_build_object('title',title,'failures',consecutive_failures,'status',last_sync_status)), '[]'::jsonb) from public.source_agendas where enabled and automatic_sync and (consecutive_failures>0 or last_sync_status='error')),'pending',(select count(*) from public.ravemap_source_candidates where status='pending'),'auto_activated',(select count(*) from public.ravemap_v282_source_log),'dt_last_run',(select created_at from public.ravemap_v274_runs where feed_id='datatourisme-public' order by created_at desc limit 1),'dt_last_diagnostic',(select diagnostic from public.ravemap_v274_runs where feed_id='datatourisme-public' order by created_at desc limit 1));end $$;
revoke execute on function public.ravemap_v282_health() from public,anon;
grant execute on function public.ravemap_v282_health() to authenticated;
create index if not exists ravemap_v282_review_date_idx on public.events(start_at,id) where publication_status='review' and visibility='private';
create index if not exists ravemap_v282_feed_run_idx on public.ravemap_v274_runs(feed_id,created_at desc);