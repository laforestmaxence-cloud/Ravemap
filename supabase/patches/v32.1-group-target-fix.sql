create or replace function ravemap_social_private.group_action(action text,g uuid default null,ev uuid default null,cap integer default 6,target uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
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
if action='remove' and x.owner=u then delete from public.ravemap_group_members where group_id=g and user_id=group_action.target;return g;end if;
if not ravemap_social_private.group_visible(g) then raise exception 'Groupe indisponible';end if;
if action='request' and x.owner<>u then
 insert into public.ravemap_group_members values(g,u,'pending') on conflict do nothing;
elsif action='invite' and x.owner=u and group_action.target<>u and ravemap_social_private.visible_pair(group_action.target) and exists(select 1 from public.ravemap_community_profiles where user_id=group_action.target and enabled) then
 if exists(select 1 from public.ravemap_group_members where group_id=g and status='accepted' and user_id<>group_action.target and exists(select 1 from ravemap_social_private.blocks b where (b.owner=user_id and b.target=group_action.target) or (b.target=user_id and b.owner=group_action.target))) then raise exception 'Invitation indisponible';end if;
 insert into public.ravemap_group_members values(g,group_action.target,'invited') on conflict do nothing;
elsif action in ('approve','accept') then
 if action='accept' then group_action.target:=u;elsif x.owner<>u then raise exception 'Accès refusé';end if;
 select status into s from public.ravemap_group_members where group_id=g and user_id=group_action.target;
 if s is distinct from (case when action='accept' then 'invited' else 'pending' end) then raise exception 'Demande indisponible';end if;
 if not exists(select 1 from public.ravemap_community_profiles where user_id=group_action.target and enabled) or exists(select 1 from ravemap_social_private.blocks b where (b.owner=x.owner and b.target=group_action.target) or (b.target=x.owner and b.owner=group_action.target)) or exists(select 1 from public.ravemap_group_members m join ravemap_social_private.blocks b on (b.owner=m.user_id and b.target=group_action.target) or (b.target=m.user_id and b.owner=group_action.target) where m.group_id=g and m.status='accepted') then raise exception 'Participation indisponible';end if;
 select count(*) into n from public.ravemap_group_members where group_id=g and status='accepted';if n+1>=x.capacity then raise exception 'Groupe complet';end if;
 update public.ravemap_group_members set status='accepted' where group_id=g and user_id=group_action.target;
else raise exception 'Action non autorisée';end if;
return g;end$$;