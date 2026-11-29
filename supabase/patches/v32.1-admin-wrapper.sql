create or replace function ravemap_social_private.is_admin() returns boolean language sql stable security definer set search_path='' as $$select coalesce(auth.role()='service_role',false) or exists(select 1 from public.admins where user_id=auth.uid())$$;
revoke all on function ravemap_social_private.is_admin() from public;
grant usage on schema ravemap_social_private to anon,service_role;
grant execute on function ravemap_social_private.is_admin() to anon,authenticated,service_role;
create or replace function public.is_ravemap_admin() returns boolean language sql stable security invoker set search_path='' as $$select ravemap_social_private.is_admin()$$;
revoke all on function public.is_ravemap_admin() from public;
grant execute on function public.is_ravemap_admin() to anon,authenticated,service_role;