create or replace function ravemap_social_private.hq_snapshot() returns jsonb language plpgsql security definer set search_path='' as $b$
begin
 if auth.uid() is null or not public.is_ravemap_admin() then raise exception 'Accès refusé' using errcode='42501';end if;
 return jsonb_build_object('measured_at',now(),
 'public_upcoming',(select count(*) from public.events where publication_status='published' and visibility='public' and event_status='scheduled' and coalesce(end_at,start_at)>=now()),
 'registered_accounts',(select count(*) from auth.users),
 'community_enabled',(select count(*) from public.ravemap_community_profiles where enabled),
 'open_groups',(select count(*) from public.ravemap_outing_groups where not closed),
 'pending_reports',(select count(*) from public.ravemap_community_reports where review_status='pending')+(select count(*) from public.ravemap_v325_content_reports where status='pending'),
 'active_suspensions',(select count(*) from public.ravemap_v325_suspensions where until_at>now()),
 'pending_proposals',(select count(*) from public.ravemap_event_proposals where status='pending'));
end$b$;
revoke all on function ravemap_social_private.hq_snapshot() from public,anon;
grant execute on function ravemap_social_private.hq_snapshot() to authenticated;
create or replace function public.ravemap_hq_snapshot() returns jsonb language sql security invoker set search_path='' as $b$select ravemap_social_private.hq_snapshot()$b$;
revoke all on function public.ravemap_hq_snapshot() from public,anon;
grant execute on function public.ravemap_hq_snapshot() to authenticated;