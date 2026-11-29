create or replace function ravemap_social_private.delete_verified_user(p_user uuid) returns boolean language plpgsql security definer set search_path='' as $body$
begin
 if coalesce(auth.role(),'') <> 'service_role' then raise exception 'Service only' using errcode='42501'; end if;
 if p_user is null then raise exception 'Invalid user';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,325));
 if not exists(select 1 from auth.users where id=p_user) then return false;end if;
 if exists(select 1 from public.admins where user_id=p_user) or exists(select 1 from public.ravemap_v245_history where actor=p_user) or exists(select 1 from public.rule_change_history where actor=p_user) then raise exception 'Manual review required';end if;
 if exists(select 1 from storage.objects where owner_id=p_user::text) then raise exception 'Manual storage review required';end if;
 delete from auth.sessions where user_id=p_user;
 delete from public.events e where exists(select 1 from public.ravemap_event_proposals p where p.owner=p_user and p.event_id=e.id and p.status='approved');
 delete from auth.users where id=p_user;
 return found;
end $body$;
revoke all on function ravemap_social_private.delete_verified_user(uuid) from public,anon,authenticated;
grant execute on function ravemap_social_private.delete_verified_user(uuid) to service_role;
create or replace function public.ravemap_v325_delete_verified_user(p_user uuid) returns boolean language sql security invoker set search_path='' as $body$select ravemap_social_private.delete_verified_user(p_user)$body$;
revoke all on function public.ravemap_v325_delete_verified_user(uuid) from public,anon,authenticated;
grant execute on function public.ravemap_v325_delete_verified_user(uuid) to service_role;