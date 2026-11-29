alter table public.ravemap_source_candidates add column rejection_reasons jsonb not null default '{}',add column organizers jsonb not null default '[]',add column next_check_at timestamptz not null default now(),add column discovery_term text;
create table public.ravemap_discovery_checks(id bigint generated always as identity primary key,uid text not null,checked_at timestamptz not null default now(),diagnostic jsonb not null);
alter table public.ravemap_discovery_checks enable row level security;
create policy discovery_admin_read on public.ravemap_discovery_checks for select to authenticated using(public.is_ravemap_admin());
grant select on public.ravemap_discovery_checks to authenticated;
grant select,insert on public.ravemap_discovery_checks to service_role;
create table public.ravemap_discovery_pages(term text primary key,next_page integer not null default 0 check(next_page>=0));
alter table public.ravemap_discovery_pages enable row level security;
grant select,insert,update on public.ravemap_discovery_pages to service_role;
create or replace function public.ravemap_v262_stats() returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare v jsonb;
begin
if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
with e as (select id,(' '||public.ravemap_normalize(title||' '||split_part(coalesce(description,''),chr(10)||'Source :',1))||' ') ~ ' (reggae|dub|psytrance|techno|hardtek|sound system|free party|rave|artisanat|ceramique|poterie|meditation|yoga|bien etre|festival alternatif|musique electronique) ' as relevant from public.events)
select jsonb_build_object('total',count(*),'relevant',count(*) filter(where relevant),'percent',round(100.0*count(*) filter(where relevant)/nullif(count(*),0),1)) into v from e;
return v;end $$;
revoke execute on function public.ravemap_v262_stats() from public,anon;
grant execute on function public.ravemap_v262_stats() to authenticated;