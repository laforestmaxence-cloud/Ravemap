create or replace function public.ravemap_v272_due() returns table(id uuid,latitude double precision,longitude double precision) language sql stable security invoker set search_path='' as $$
select v.id,v.latitude,v.longitude from public.venues v left join public.ravemap_v272_geo g on g.venue_id=v.id
left join lateral (select count(*) n from public.events e where e.venue_id=v.id and e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>now()) a on true
where v.latitude between -90 and 90 and v.longitude between -180 and 180 and (g.venue_id is null or g.latitude is distinct from v.latitude or g.longitude is distinct from v.longitude or (g.result='unresolved' and g.checked_at<now()-interval '7 days'))
order by (a.n>0) desc,g.checked_at nulls first,a.n desc,v.id limit 80 $$;
revoke all on function public.ravemap_v272_due() from public,anon,authenticated;
grant execute on function public.ravemap_v272_due() to service_role;
do $$ declare j bigint;begin select jobid into strict j from cron.job where jobname='ravemap-geo-enrich' and username=current_user and database=current_database() and active;perform cron.alter_job(j,schedule:='7,17,27,37,47,57 * * * *');end $$;