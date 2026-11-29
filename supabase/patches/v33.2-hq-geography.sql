CREATE OR REPLACE FUNCTION ravemap_social_private.hq_snapshot()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if auth.uid() is null or not public.is_ravemap_admin() then raise exception 'Accès refusé' using errcode='42501';end if;
 return jsonb_build_object('measured_at',now(), 'geo_venues_total',(select count(*) from public.venues), 'geo_country_known',(select count(country_code) from public.venues), 'geo_timezone_known',(select count(timezone) from public.venues), 'geo_country_pending',(select count(*) from public.venues where country_code is null), 'geo_countries',(select count(distinct country_code) from public.venues),
 'public_upcoming',(select count(*) from public.events where publication_status='published' and visibility='public' and event_status='scheduled' and coalesce(end_at,start_at)>=now()),
 'registered_accounts',(select count(*) from auth.users),
 'community_enabled',(select count(*) from public.ravemap_community_profiles where enabled),
 'open_groups',(select count(*) from public.ravemap_outing_groups where not closed),
 'pending_reports',(select count(*) from public.ravemap_community_reports where review_status='pending')+(select count(*) from public.ravemap_v325_content_reports where status='pending'),
 'active_suspensions',(select count(*) from public.ravemap_v325_suspensions where until_at>now()),
 'pending_proposals',(select count(*) from public.ravemap_event_proposals where status='pending'));
end$function$
