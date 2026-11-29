create table public.ravemap_exploration_log(user_id uuid not null default auth.uid() references auth.users on delete cascade,event_id uuid not null references public.events on delete cascade,created_at timestamptz not null default now(),primary key(user_id,event_id));
alter table public.ravemap_exploration_log enable row level security;
revoke all on public.ravemap_exploration_log from public,anon,authenticated;
grant select,delete on public.ravemap_exploration_log to authenticated;
grant insert(event_id) on public.ravemap_exploration_log to authenticated;
create policy exploration_read on public.ravemap_exploration_log for select to authenticated using(user_id=(select auth.uid()));
create policy exploration_delete on public.ravemap_exploration_log for delete to authenticated using(user_id=(select auth.uid()));
create policy exploration_insert on public.ravemap_exploration_log for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.events e where e.id=event_id and e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and e.start_at<=now()));
create function public.ravemap_v311_progress() returns jsonb language sql stable security invoker set search_path='' as $$
with logs as (select l.event_id,l.created_at,e.category_id,e.title from public.ravemap_exploration_log l join public.events e on e.id=l.event_id where l.user_id=auth.uid()), stats as (select count(*) n,count(distinct category_id) cats,count(*) filter(where category_id='nature') nature,count(*) filter(where category_id in ('art','workshop')) creative,count(*) filter(where category_id in ('music','festival','party')) music,count(*) filter(where category_id in ('culture','heritage')) culture from logs)
select jsonb_build_object('visits',n,'categories',cats,'nature',nature,'creative',creative,'music',music,'culture',culture,'favorites',(select count(*) from public.ravemap_user_favorites where user_id=auth.uid()),'portrait',coalesce((select outing_style is not null from public.ravemap_profiles where user_id=auth.uid()),false),'proposals',(select count(*) from public.ravemap_event_proposals where owner=auth.uid() and status='approved'),'entries',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from logs order by created_at desc limit 100) z),'[]'::jsonb)) from stats
$$;
revoke all on function public.ravemap_v311_progress() from public,anon;
grant execute on function public.ravemap_v311_progress() to authenticated;