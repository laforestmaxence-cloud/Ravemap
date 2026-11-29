create function public.ravemap_v290_search(search_query text,result_limit integer default 30) returns setof jsonb language sql stable security invoker set search_path='' as $$
select to_jsonb(r)||jsonb_build_object('ravemap_v283_presentation',public.ravemap_v283_presentation(e),'ravemap_v274_date_precision',coalesce((select jsonb_agg(jsonb_build_object('local_date',d.local_date)) from public.ravemap_v274_date_precision d where d.event_id=e.id and d.local_date=(e.start_at at time zone 'UTC')::date),'[]'::jsonb),'venues',jsonb_build_object('name',v.name,'city',v.city,'address',v.address,'latitude',v.latitude,'longitude',v.longitude))
from public.search_events(search_query,result_limit) r join public.events e on e.id=r.id left join public.venues v on v.id=e.venue_id
where e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now()
order by r.relevance desc,r.start_at,r.id
$$;
revoke execute on function public.ravemap_v290_search(text,integer) from public;
grant execute on function public.ravemap_v290_search(text,integer) to anon,authenticated;