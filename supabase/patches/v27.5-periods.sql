create table public.ravemap_v275_periods(source_uri text not null,period_start date not null,period_end date not null,source_updated date not null,title text not null,producer text not null,city text not null,latitude double precision not null,longitude double precision not null,event_id uuid references public.events(id) on delete set null,checked_at timestamptz not null default now(),primary key(source_uri,period_start,period_end),check(period_end>=period_start));
alter table public.ravemap_v275_periods enable row level security;
create policy periods_admin_read on public.ravemap_v275_periods for select to authenticated using(public.is_ravemap_admin());
revoke all on public.ravemap_v275_periods from public,anon,authenticated;
grant select on public.ravemap_v275_periods to authenticated;
grant select,insert,update on public.ravemap_v275_periods to service_role;
create function public.ravemap_v275_store(p_event jsonb,p_start date,p_end date,p_updated date,p_producer text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare r jsonb; u text:=p_event->>'source_url'; old public.ravemap_v275_periods%rowtype;begin
if current_user<>'service_role' then raise exception 'Service only' using errcode='42501';end if;
if not exists(select 1 from public.ravemap_v273_feeds where id='datatourisme-public' and enabled and license='etalab-2.0') then raise exception 'Feed disabled';end if;
if u is null or u !~ '^https://data\.datatourisme\.fr/[0-9]+/[a-f0-9-]+$' or p_start is null or p_end is null or p_end<p_start or p_updated is null or coalesce(trim(p_producer),'')='' then raise exception 'Invalid provenance or dates';end if;
perform pg_advisory_xact_lock(hashtextextended(u,0));
select * into old from public.ravemap_v275_periods where source_uri=u and period_start=p_start and period_end=p_end;
if found and old.source_updated>p_updated then return jsonb_build_object('status','duplicate');end if;
if p_start=p_end then
r:=public.ravemap_v274_import_day(p_event||jsonb_build_object('external_id',u||':'||p_start::text,'start_at',p_start::text||'T00:00:00Z','end_at',p_end::text||'T23:59:59Z'),p_start);
else r:=jsonb_build_object('status','period_saved');end if;
insert into public.ravemap_v275_periods(source_uri,period_start,period_end,source_updated,title,producer,city,latitude,longitude,event_id) values(u,p_start,p_end,p_updated,p_event->>'title',p_producer,p_event->>'city',(p_event->>'latitude')::double precision,(p_event->>'longitude')::double precision,(r->>'event_id')::uuid) on conflict(source_uri,period_start,period_end) do update set source_updated=excluded.source_updated,checked_at=now(),event_id=coalesce(public.ravemap_v275_periods.event_id,excluded.event_id);
return r;end $$;
revoke execute on function public.ravemap_v275_store(jsonb,date,date,date,text) from public,anon,authenticated;
grant execute on function public.ravemap_v275_store(jsonb,date,date,date,text) to service_role;