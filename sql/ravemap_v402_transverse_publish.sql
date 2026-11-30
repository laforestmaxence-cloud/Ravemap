create or replace function ravemap_quality_private.publish_transverse_v402() returns integer language plpgsql security invoker set search_path='' as $$
declare r record; v uuid; eid uuid; sid uuid; n integer:=0; cls jsonb;
begin
perform pg_advisory_xact_lock(726391);
select id into strict sid from public.sources where name='openagenda.com' and enabled;
for r in
select a.uid,a.source_updated,a.observed_at,a.payload j,trim(a.payload#>>'{title,fr}') title,trim(a.payload#>>'{location,city}') city,trim(a.payload#>>'{location,name}') venue,a.payload#>>'{location,address}' address,(a.payload#>>'{location,latitude}')::double precision lat,(a.payload#>>'{location,longitude}')::double precision lon,ravemap_quality_private.safe_timestamp_v369(a.payload#>>'{nextTiming,begin}') starts,ravemap_quality_private.safe_timestamp_v369(a.payload#>>'{nextTiming,end}') ends,a.payload->>'canonicalUrl' url
from ravemap_quality_private.transverse_raw_v400 a
where a.observed_at>now()-interval '2 days' and a.payload#>>'{rights,license,id}'='etalab-2.0' and nullif(trim(a.payload#>>'{rights,licensor,name}'),'') is not null and a.payload#>>'{rights,publisher,agendaUid}'=a.payload#>>'{originAgenda,uid}' and a.payload#>>'{originAgenda,private}'='0' and a.payload#>>'{originAgenda,indexed}'='1' and a.payload->>'status'='1' and a.payload->>'attendanceMode' in ('1','3') and a.payload#>>'{location,countryCode}'='FR' and a.payload#>>'{location,timezone}'='Europe/Paris' and a.payload#>>'{location,deleted}'='false' and jsonb_typeof(a.payload#>'{location,latitude}')='number' and jsonb_typeof(a.payload#>'{location,longitude}')='number' and a.payload->>'canonicalUrl' ~ ('^https://openagenda[.]com/[a-zA-Z0-9-]+/events/'||a.uid||'_[a-zA-Z0-9-]+$') and not exists(select 1 from public.event_sources es where es.source_id=sid and es.external_id=a.uid)
order by a.observed_at,a.uid limit 200
loop
if r.starts is null or r.ends is null or r.ends<=r.starts or r.ends<=now() or r.title is null or r.title='' or r.city is null or r.city='' or r.venue is null or r.venue='' or r.lat not between 41 and 52 or r.lon not between -6 and 10 then continue;end if;
if exists(select 1 from public.event_sources es where es.source_url=r.url) or exists(select 1 from public.events e join public.venues w on w.id=e.venue_id where e.start_at=r.starts and lower(trim(e.title))=lower(r.title) and lower(trim(w.city))=lower(r.city)) then continue;end if;
select id into v from public.venues where name=r.venue and city=r.city and latitude=r.lat and longitude=r.lon and country_code='FR' limit 1;
if v is null then insert into public.venues(name,city,address,latitude,longitude,country_code,timezone) values(r.venue,r.city,r.address,r.lat,r.lon,'FR','Europe/Paris') returning id into v;end if;
insert into public.events(title,description,category_id,venue_id,start_at,end_at,publication_status,visibility,event_status,verification,checked_at,attribute_provenance) values(r.title,r.j#>>'{description,fr}','other',v,r.starts,r.ends,'review','private','scheduled','unverified',r.observed_at,jsonb_build_object('transverse_v402',jsonb_build_object('license','etalab-2.0','licensor',r.j#>>'{rights,licensor,name}','source_url',r.url,'source_updated_at',r.source_updated,'observed_at',r.observed_at,'uid',r.uid,'agenda_uid',r.j#>>'{originAgenda,uid}'))) returning id into eid;
insert into public.event_sources(event_id,source_id,external_id,source_url,source_updated_at) values(eid,sid,r.uid,r.url,r.source_updated);
cls:=public.ravemap_classify_event(eid);
update public.events set publication_status='published',visibility='public',verification='official_source' where id=eid;
n:=n+1;
end loop;
return n;
end $$;
revoke all on function ravemap_quality_private.publish_transverse_v402() from public,anon,authenticated;
select cron.schedule('ravemap-v402-transverse-publish','3-59/5 * * * *','select ravemap_quality_private.publish_transverse_v402()');