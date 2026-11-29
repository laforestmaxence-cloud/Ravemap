create table public.ravemap_v263_source_checks(source_link uuid primary key references public.event_sources(id) on delete cascade,checked_at timestamptz not null default now(),result text not null);
alter table public.ravemap_v263_source_checks enable row level security;
grant select,insert,update on public.ravemap_v263_source_checks to service_role;
alter table public.ravemap_v263_observations add column baseline_updated_at timestamptz;
create or replace function public.ravemap_v263_due() returns table(link_id uuid,event_id uuid,external_id text,source_url text,start_at timestamptz,end_at timestamptz,event_status text,updated_at timestamptz) language sql stable set search_path='' as $$
select s.id,e.id,s.external_id,s.source_url,e.start_at,e.end_at,e.event_status,e.updated_at from public.event_sources s join public.events e on e.id=s.event_id left join public.ravemap_v263_source_checks c on c.source_link=s.id where s.source_url ~ '^https://(www\.)?openagenda\.com/' and coalesce(e.end_at,e.start_at)>now()-interval '7 days' and (c.checked_at is null or c.checked_at<now()-interval '1 day') order by c.checked_at nulls first,s.id limit 30 $$;
revoke execute on function public.ravemap_v263_due() from public,anon,authenticated;
grant execute on function public.ravemap_v263_due() to service_role;
create or replace function public.ravemap_v263_observe(p_link uuid,p_status text,p_start timestamptz,p_end timestamptz) returns boolean language plpgsql set search_path='' as $$
declare s public.event_sources%rowtype;e public.events%rowtype;
begin
if current_user not in ('service_role','postgres') then raise exception 'Service only' using errcode='42501';end if;
select * into s from public.event_sources where id=p_link and source_url ~ '^https://(www\.)?openagenda\.com/';
if not found then raise exception 'Unknown source';end if;
select * into e from public.events where id=s.event_id;
if p_status not in ('scheduled','cancelled','postponed','unknown') then raise exception 'Invalid status';end if;
if p_status='unknown' then return false;end if;
if p_status=e.event_status and (p_status<>'scheduled' or (p_start is not distinct from e.start_at and p_end is not distinct from e.end_at)) then return false;end if;
if exists(select 1 from public.ravemap_v263_observations o where o.event_id=e.id and o.external_id=coalesce(s.external_id,s.source_url) and o.provider_status=p_status and o.proposed_start is not distinct from p_start and o.proposed_end is not distinct from p_end and o.baseline_updated_at=e.updated_at) then return false;end if;
insert into public.ravemap_v263_observations(event_id,external_id,provider_status,proposed_start,proposed_end,source_url,baseline_updated_at) values(e.id,coalesce(s.external_id,s.source_url),p_status,p_start,p_end,s.source_url,e.updated_at) on conflict do nothing;return found;
end $$;
revoke execute on function public.ravemap_v263_observe(uuid,text,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.ravemap_v263_observe(uuid,text,timestamptz,timestamptz) to service_role;
create policy obs_admin_update on public.ravemap_v263_observations for update to authenticated using(public.is_ravemap_admin()) with check(public.is_ravemap_admin());
grant update(decision) on public.ravemap_v263_observations to authenticated;
create or replace function public.ravemap_v263_decide(p_id bigint,p_approve boolean) returns boolean language plpgsql set search_path='' as $$
declare o public.ravemap_v263_observations%rowtype;e public.events%rowtype;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
select * into o from public.ravemap_v263_observations where id=p_id for update;
if not found or o.decision<>'pending' then raise exception 'Observation unavailable';end if;
if p_approve then
select * into e from public.events where id=o.event_id for update;
if public.ravemap_v241_protected(e.id) or e.updated_at is distinct from o.baseline_updated_at or o.observed_at<now()-interval '2 days' then raise exception 'Protected or stale event';end if;
if o.provider_status='unknown' then raise exception 'Unknown status';end if;
if o.provider_status='scheduled' and (o.proposed_start is null or o.proposed_end is null or o.proposed_end<o.proposed_start) then raise exception 'Invalid dates';end if;
update public.events set event_status=o.provider_status,start_at=case when o.provider_status='scheduled' then o.proposed_start else start_at end,end_at=case when o.provider_status='scheduled' then o.proposed_end else end_at end where id=e.id;
end if;
update public.ravemap_v263_observations set decision=case when p_approve then 'approved' else 'rejected' end where id=p_id;return true;end $$;
revoke execute on function public.ravemap_v263_decide(bigint,boolean) from public,anon;
grant execute on function public.ravemap_v263_decide(bigint,boolean) to authenticated;
