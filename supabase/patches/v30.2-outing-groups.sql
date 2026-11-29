create table public.ravemap_outing_groups(id uuid primary key default gen_random_uuid(),owner uuid not null references auth.users on delete cascade,event_id uuid not null references public.events on delete cascade,capacity integer not null check(capacity between 2 and 20),closed boolean not null default false,created_at timestamptz not null default now());
create table public.ravemap_group_members(group_id uuid references public.ravemap_outing_groups on delete cascade,user_id uuid references auth.users on delete cascade,status text not null check(status in ('pending','invited','accepted')),primary key(group_id,user_id));
alter table public.ravemap_outing_groups enable row level security;
alter table public.ravemap_group_members enable row level security;
revoke all on public.ravemap_outing_groups,public.ravemap_group_members from public,anon,authenticated;
create function ravemap_social_private.group_visible(g uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from public.ravemap_outing_groups x join public.events e on e.id=x.event_id join public.ravemap_community_profiles p on p.user_id=x.owner where x.id=g and not x.closed and p.enabled and ravemap_social_private.opted_in() and ravemap_social_private.visible_pair(x.owner) and e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now() and not exists(select 1 from public.ravemap_group_members m where m.group_id=x.id and m.status='accepted' and not ravemap_social_private.visible_pair(m.user_id)))$$;
revoke all on function ravemap_social_private.group_visible(uuid) from public,anon;
grant execute on function ravemap_social_private.group_visible(uuid) to authenticated;
create function ravemap_social_private.group_action(action text,g uuid default null,ev uuid default null,cap integer default 6,target uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); x public.ravemap_outing_groups%rowtype; s text; n integer;
begin
if u is null then raise exception 'Connexion requise'; end if;
if action='create' then
 if not ravemap_social_private.opted_in() or not exists(select 1 from public.events e where e.id=ev and e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now()) then raise exception 'Événement ou profil indisponible'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,302));
 if (select count(*) from public.ravemap_outing_groups where owner=u and not closed)>=20 then raise exception 'Limite de groupes atteinte';end if;
 insert into public.ravemap_outing_groups(owner,event_id,capacity) values(u,ev,cap) returning id into g;return g;
end if;
select * into x from public.ravemap_outing_groups where id=g for update;
if not found then raise exception 'Groupe indisponible';end if;
if action='close' and x.owner=u then update public.ravemap_outing_groups set closed=true where id=g;return g;end if;
if action='leave' then delete from public.ravemap_group_members where group_id=g and user_id=u;return g;end if;
if action='remove' and x.owner=u then delete from public.ravemap_group_members where group_id=g and user_id=target;return g;end if;
if not ravemap_social_private.group_visible(g) then raise exception 'Groupe indisponible';end if;
if action='request' and x.owner<>u then
 insert into public.ravemap_group_members values(g,u,'pending') on conflict do nothing;
elsif action='invite' and x.owner=u and target<>u and ravemap_social_private.visible_pair(target) and exists(select 1 from public.ravemap_community_profiles where user_id=target and enabled) then
 if exists(select 1 from public.ravemap_group_members where group_id=g and status='accepted' and user_id<>target and exists(select 1 from ravemap_social_private.blocks b where (b.owner=user_id and b.target=target) or (b.target=user_id and b.owner=target))) then raise exception 'Invitation indisponible';end if;
 insert into public.ravemap_group_members values(g,target,'invited') on conflict do nothing;
elsif action in ('approve','accept') then
 if action='accept' then target:=u;elsif x.owner<>u then raise exception 'Accès refusé';end if;
 select status into s from public.ravemap_group_members where group_id=g and user_id=target;
 if s is distinct from (case when action='accept' then 'invited' else 'pending' end) then raise exception 'Demande indisponible';end if;
 if not exists(select 1 from public.ravemap_community_profiles where user_id=target and enabled) or exists(select 1 from ravemap_social_private.blocks b where (b.owner=x.owner and b.target=target) or (b.target=x.owner and b.owner=target)) or exists(select 1 from public.ravemap_group_members m join ravemap_social_private.blocks b on (b.owner=m.user_id and b.target=target) or (b.target=m.user_id and b.owner=target) where m.group_id=g and m.status='accepted') then raise exception 'Participation indisponible';end if;
 select count(*) into n from public.ravemap_group_members where group_id=g and status='accepted';if n+1>=x.capacity then raise exception 'Groupe complet';end if;
 update public.ravemap_group_members set status='accepted' where group_id=g and user_id=target;
else raise exception 'Action non autorisée';end if;
return g;end$$;
revoke all on function ravemap_social_private.group_action(text,uuid,uuid,integer,uuid) from public,anon;
grant execute on function ravemap_social_private.group_action(text,uuid,uuid,integer,uuid) to authenticated;
create function public.ravemap_v302_action(action text,g uuid default null,ev uuid default null,cap integer default 6,target uuid default null) returns uuid language sql security invoker set search_path='' as $$select ravemap_social_private.group_action(action,g,ev,cap,target)$$;
revoke all on function public.ravemap_v302_action(text,uuid,uuid,integer,uuid) from public,anon;
grant execute on function public.ravemap_v302_action(text,uuid,uuid,integer,uuid) to authenticated;
create function ravemap_social_private.group_list(ev uuid default null) returns setof jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('id',g.id,'event_id',g.event_id,'title',e.title,'owner_alias',case when ravemap_social_private.group_visible(g.id) then p.alias else null end,'mine',g.owner=auth.uid(),'capacity',g.capacity,'closed',g.closed,'available',ravemap_social_private.group_visible(g.id),'status',(select m.status from public.ravemap_group_members m where m.group_id=g.id and m.user_id=auth.uid()),'count',1+(select count(*) from public.ravemap_group_members m where m.group_id=g.id and m.status='accepted'),'members',case when g.owner=auth.uid() and ravemap_social_private.group_visible(g.id) then coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'alias',cp.alias,'status',m.status)) from public.ravemap_group_members m join public.ravemap_community_profiles cp on cp.user_id=m.user_id where m.group_id=g.id and cp.enabled and ravemap_social_private.visible_pair(m.user_id)),'[]'::jsonb) else '[]'::jsonb end)
from public.ravemap_outing_groups g join public.events e on e.id=g.event_id join public.ravemap_community_profiles p on p.user_id=g.owner where auth.uid() is not null and (ev is null or g.event_id=ev) and (g.owner=auth.uid() or exists(select 1 from public.ravemap_group_members m where m.group_id=g.id and m.user_id=auth.uid()) or (ev is not null and ravemap_social_private.group_visible(g.id))) and (e.publication_status='published' and e.visibility='public') order by g.created_at desc limit 100$$;
revoke all on function ravemap_social_private.group_list(uuid) from public,anon;
grant execute on function ravemap_social_private.group_list(uuid) to authenticated;
create function public.ravemap_v302_groups(ev uuid default null) returns setof jsonb language sql stable security invoker set search_path='' as $$select * from ravemap_social_private.group_list(ev)$$;
revoke all on function public.ravemap_v302_groups(uuid) from public,anon;
grant execute on function public.ravemap_v302_groups(uuid) to authenticated;