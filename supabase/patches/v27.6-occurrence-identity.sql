create table public.ravemap_v276_occurrences(source_uri text not null,local_date date not null,event_id uuid not null references public.events(id) on delete cascade,primary key(source_uri,local_date));
alter table public.ravemap_v276_occurrences enable row level security;
create policy occurrence_admin_read on public.ravemap_v276_occurrences for select to authenticated using(public.is_ravemap_admin());
grant select on public.ravemap_v276_occurrences to authenticated;
grant select,insert,update on public.ravemap_v276_occurrences to service_role;
insert into public.ravemap_v276_occurrences select distinct on(d.source_uri,d.local_date) d.source_uri,d.local_date,d.event_id from public.ravemap_v274_date_precision d join public.events e on e.id=d.event_id where (e.start_at at time zone 'UTC')::date=d.local_date order by d.source_uri,d.local_date,d.event_id on conflict do nothing;
create function public.ravemap_v276_store(p_event jsonb,p_start date,p_end date,p_updated date,p_producer text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare r jsonb; u text:=p_event->>'source_url'; eid uuid;begin
if current_user<>'service_role' then raise exception 'Service only' using errcode='42501';end if;
if not exists(select 1 from public.ravemap_v273_feeds where id='datatourisme-public' and enabled and license='etalab-2.0') then raise exception 'Feed disabled';end if;
if u is null or u !~ '^https://data\.datatourisme\.fr/[0-9]+/[a-f0-9-]+$' or p_start is null or p_end is null or p_end<p_start or p_updated is null or coalesce(trim(p_producer),'')='' then raise exception 'Invalid provenance or dates';end if;
perform pg_advisory_xact_lock(hashtextextended(u,0));
if p_start=p_end then
select o.event_id into eid from public.ravemap_v276_occurrences o join public.events e on e.id=o.event_id where o.source_uri=u and o.local_date=p_start and (e.start_at at time zone 'UTC')::date=p_start;
if eid is null then
r:=public.ravemap_v273_import('datatourisme-public',p_event||jsonb_build_object('source_url',u||'#date='||p_start::text,'ticket_url',u,'external_id','occurrence-v276:'||u||':'||p_start::text,'start_at',p_start::text||'T00:00:00Z','end_at',p_end::text||'T23:59:59Z'));
eid:=(r->>'event_id')::uuid;
if not exists(select 1 from public.events where id=eid and (start_at at time zone 'UTC')::date=p_start) then raise exception 'Occurrence date mismatch';end if;
insert into public.ravemap_v276_occurrences values(u,p_start,eid) on conflict(source_uri,local_date) do update set event_id=excluded.event_id;
else r:=jsonb_build_object('status','duplicate','event_id',eid);end if;
insert into public.ravemap_v274_date_precision values(eid,u,p_start,'day') on conflict do nothing;
else r:=jsonb_build_object('status','period_saved');end if;
insert into public.ravemap_v275_periods(source_uri,period_start,period_end,source_updated,title,producer,city,latitude,longitude,event_id) values(u,p_start,p_end,p_updated,p_event->>'title',p_producer,p_event->>'city',(p_event->>'latitude')::double precision,(p_event->>'longitude')::double precision,eid) on conflict(source_uri,period_start,period_end) do update set source_updated=greatest(public.ravemap_v275_periods.source_updated,excluded.source_updated),checked_at=now(),event_id=coalesce(excluded.event_id,public.ravemap_v275_periods.event_id);
return r;end $$;
revoke execute on function public.ravemap_v276_store(jsonb,date,date,date,text) from public,anon,authenticated;
grant execute on function public.ravemap_v276_store(jsonb,date,date,date,text) to service_role;
create policy precision_public_read on public.ravemap_v274_date_precision for select to anon,authenticated using(exists(select 1 from public.events e where e.id=event_id and e.publication_status='published' and e.visibility='public' and (e.start_at at time zone 'UTC')::date=local_date));
grant select on public.ravemap_v274_date_precision to anon;
