create or replace function public.ravemap_v263_relevance(t text,d text) returns jsonb language sql stable set search_path='' as $$
with terms(k,w) as (values ('free party',45),('sound system',35),('psytrance',35),('hardtek',35),('dub',30),('reggae',30),('techno',25),('rave',35),('festival alternatif',40),('musique electronique',20),('artisanat',15),('poterie',15),('ceramique',15),('meditation',15),('yoga',15),('bien etre',10)), hits as (select k,w,public.ravemap_v241_matches(t,d,k) matched,public.ravemap_v241_matches(t,'',k) in_title from terms) select jsonb_build_object('score',least(100,coalesce(sum(w+case when in_title then 10 else 0 end) filter(where matched),0)),'evidence',coalesce(jsonb_agg(k order by w desc,k) filter(where matched),'[]'::jsonb)) from hits $$;
create table public.ravemap_v263_observations(id bigint generated always as identity primary key,event_id uuid not null references public.events(id) on delete cascade,external_id text not null,observed_at timestamptz not null default now(),provider_status text not null check(provider_status in ('scheduled','cancelled','postponed','unknown')),proposed_start timestamptz,proposed_end timestamptz,source_url text not null,decision text not null default 'pending' check(decision in ('pending','approved','rejected')),unique(event_id,external_id,provider_status,proposed_start,proposed_end));
alter table public.ravemap_v263_observations enable row level security;
create policy obs_admin_read on public.ravemap_v263_observations for select to authenticated using(public.is_ravemap_admin());
grant select on public.ravemap_v263_observations to authenticated;
grant select,insert on public.ravemap_v263_observations to service_role;
create table public.ravemap_v263_festival_watch(uid text primary key,title text not null,source_url text,checked_at timestamptz,next_check_at timestamptz not null default now(),available integer,notes text);
alter table public.ravemap_v263_festival_watch enable row level security;
create policy watch_admin_read on public.ravemap_v263_festival_watch for select to authenticated using(public.is_ravemap_admin());
grant select on public.ravemap_v263_festival_watch to authenticated;
grant select,insert,update on public.ravemap_v263_festival_watch to service_role;
insert into public.ravemap_v263_festival_watch(uid,title,source_url) select uid,title,'https://openagenda.com/agendas/'||uid from public.ravemap_source_candidates where public.ravemap_normalize(title) like '%festival%' on conflict do nothing;
create or replace function public.ravemap_v263_ranked(p_limit integer default 50) returns jsonb language plpgsql stable set search_path='' as $$
declare v jsonb;begin if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
select coalesce(jsonb_agg(to_jsonb(x)),'[]') into v from (select e.id,e.title,e.category_id,e.start_at,e.event_status,public.ravemap_v263_relevance(e.title,e.description) relevance from public.events e where coalesce(e.end_at,e.start_at)>=now() order by (public.ravemap_v263_relevance(e.title,e.description)->>'score')::int desc,e.start_at,e.id limit greatest(1,least(coalesce(p_limit,50),100))) x;return v;end $$;
revoke execute on function public.ravemap_v263_ranked(integer) from public,anon;
grant execute on function public.ravemap_v263_ranked(integer) to authenticated;
