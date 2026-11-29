create table public.ravemap_v272_geo(venue_id uuid primary key references public.venues(id) on delete cascade,latitude double precision not null,longitude double precision not null,commune_code text,department_code text,region_code text,checked_at timestamptz not null default now(),result text not null check(result in ('matched','unresolved')),check(result<>'matched' or (commune_code is not null and department_code is not null and region_code is not null)));
create table public.ravemap_v272_territories(code text not null,kind text not null check(kind in ('department','region')),name text not null,primary key(kind,code));
alter table public.ravemap_v272_geo enable row level security;
alter table public.ravemap_v272_territories enable row level security;
create policy geo_admin_read on public.ravemap_v272_geo for select to authenticated using(public.is_ravemap_admin());
create policy territories_admin_read on public.ravemap_v272_territories for select to authenticated using(public.is_ravemap_admin());
grant select on public.ravemap_v272_geo,public.ravemap_v272_territories to authenticated;
grant select,insert,update on public.ravemap_v272_geo,public.ravemap_v272_territories to service_role;
create function public.ravemap_v272_due() returns table(id uuid,latitude double precision,longitude double precision) language sql stable set search_path='' as $$
select v.id,v.latitude,v.longitude from public.venues v left join public.ravemap_v272_geo g on g.venue_id=v.id where v.latitude between -90 and 90 and v.longitude between -180 and 180 and (g.venue_id is null or g.latitude is distinct from v.latitude or g.longitude is distinct from v.longitude or (g.result='unresolved' and g.checked_at<now()-interval '7 days')) order by g.checked_at nulls first,v.id limit 80 $$;
revoke execute on function public.ravemap_v272_due() from public,anon,authenticated;
grant execute on function public.ravemap_v272_due() to service_role;
create function public.ravemap_v272_coverage() returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare out jsonb;begin if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
with ev as (select e.id,g.department_code,g.region_code from public.events e left join public.venues v on v.id=e.venue_id left join public.ravemap_v272_geo g on g.venue_id=v.id and g.latitude=v.latitude and g.longitude=v.longitude and g.result='matched' where e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now()), counts as (select t.kind,t.code,t.name,count(e.id) n from public.ravemap_v272_territories t left join ev e on case when t.kind='department' then e.department_code=t.code else e.region_code=t.code end group by 1,2,3)
select jsonb_build_object('total',(select count(*) from ev),'matched',(select count(*) from ev where department_code is not null),'territories',coalesce((select jsonb_agg(to_jsonb(c) order by kind,n,code) from counts c),'[]')) into out;return out;end $$;
revoke execute on function public.ravemap_v272_coverage() from public,anon;
grant execute on function public.ravemap_v272_coverage() to authenticated;