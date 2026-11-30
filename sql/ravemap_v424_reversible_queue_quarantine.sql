alter table ravemap_quality_private.publish_queue_v420 add column stagnant_runs integer not null default 0,add column next_attempt_at timestamptz not null default now(),add column quarantined_at timestamptz;
create index publish_queue_active_v424 on ravemap_quality_private.publish_queue_v420(queued_at,uid) where quarantined_at is null;
create or replace function ravemap_quality_private.enqueue_publish_v420() returns trigger language plpgsql security invoker set search_path='' as $$
begin
if tg_op='UPDATE' then
if new.payload is distinct from old.payload then
insert into ravemap_quality_private.publish_queue_v420(uid) values(new.uid) on conflict(uid) do update set stagnant_runs=0,next_attempt_at=now(),quarantined_at=null;
else
insert into ravemap_quality_private.publish_queue_v420(uid) values(new.uid) on conflict(uid) do nothing;
end if;
else insert into ravemap_quality_private.publish_queue_v420(uid) values(new.uid) on conflict(uid) do nothing;end if;
return new;end $$;
revoke all on function ravemap_quality_private.enqueue_publish_v420() from public,anon,authenticated;
grant execute on function ravemap_quality_private.enqueue_publish_v420() to service_role;
CREATE OR REPLACE FUNCTION ravemap_quality_private.publish_transverse_occurrences_v404()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r record; v uuid; eid uuid; sid uuid; n integer:=0; job record; examined integer; allowance integer; before_n integer; cls jsonb; occurrence_key text;
begin
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
select id into strict sid from public.sources where name='openagenda.com' and enabled;
for job in select uid from ravemap_quality_private.publish_queue_v420 where quarantined_at is null and next_attempt_at<=now() order by queued_at,uid limit 10 for update skip locked loop
examined:=0; allowance:=10-n; before_n:=n;
for r in
select a.uid,a.source_updated,a.observed_at,a.payload j,trim(a.payload#>>'{title,fr}') title,trim(a.payload#>>'{location,city}') city,trim(a.payload#>>'{location,name}') venue,a.payload#>>'{location,address}' address,(a.payload#>>'{location,latitude}')::double precision lat,(a.payload#>>'{location,longitude}')::double precision lon,o.starts,o.ends,a.payload->>'canonicalUrl' url
from ravemap_quality_private.transverse_raw_v400 a cross join lateral (select distinct ravemap_quality_private.safe_timestamp_v369(t.value->>'begin') starts,ravemap_quality_private.safe_timestamp_v369(t.value->>'end') ends from jsonb_array_elements(case when jsonb_typeof(a.payload->'timings')='array' then a.payload->'timings' else '[]'::jsonb end) t(value)) o
where a.uid=job.uid and o.ends>now() and o.ends>o.starts and a.observed_at>now()-interval '2 days' and exists(select 1 from ravemap_quality_private.transverse_review_v402 q where q.uid=a.uid and q.payload=a.payload) and ravemap_quality_private.leisure_exclusion_v406(a.payload) is null and a.payload#>>'{rights,license,id}'='etalab-2.0' and nullif(trim(a.payload#>>'{rights,licensor,name}'),'') is not null and a.payload#>>'{rights,publisher,agendaUid}'=a.payload#>>'{originAgenda,uid}' and a.payload#>>'{originAgenda,private}'='0' and a.payload#>>'{originAgenda,indexed}'='1' and a.payload->>'status'='1' and a.payload->>'attendanceMode' in ('1','3') and a.payload#>>'{location,countryCode}'='FR' and a.payload#>>'{location,timezone}'='Europe/Paris' and ravemap_quality_private.location_allowed_v418(a.payload->'location') and jsonb_typeof(a.payload#>'{location,latitude}')='number' and jsonb_typeof(a.payload#>'{location,longitude}')='number' and a.payload->>'canonicalUrl' ~ ('^https://openagenda[.]com/[a-zA-Z0-9-]+/events/'||a.uid||'_[a-zA-Z0-9-]+$') and not exists(select 1 from public.event_sources es join public.events e on e.id=es.event_id where (es.source_url=a.payload->>'canonicalUrl' or (es.source_id=sid and es.external_id=a.uid)) and e.start_at=o.starts) and not exists(select 1 from public.events e join public.venues w on w.id=e.venue_id where e.start_at=o.starts and lower(trim(e.title))=lower(trim(a.payload#>>'{title,fr}')) and lower(trim(w.city))=lower(trim(a.payload#>>'{location,city}')) and e.end_at=o.ends and ravemap_quality_private.same_place_v412(w.latitude,w.longitude,(a.payload#>>'{location,latitude}')::double precision,(a.payload#>>'{location,longitude}')::double precision))
order by o.starts,a.uid,o.ends limit allowance
loop
examined:=examined+1;
if r.starts is null or r.ends is null or r.ends<=r.starts or r.ends<=now() or r.title is null or r.title='' or r.city is null or r.city='' or r.venue is null or r.venue='' or r.lat not between 41 and 52 or r.lon not between -6 and 10 then continue;end if;
occurrence_key:='oa-occurrence:'||r.uid||':'||to_char(r.starts at time zone 'UTC','YYYYMMDDHH24MISS.US');
if exists(select 1 from public.event_sources es join public.events e on e.id=es.event_id where (es.source_url=r.url and e.start_at=r.starts) or (es.source_id=sid and es.external_id=occurrence_key)) or exists(select 1 from public.events e join public.venues w on w.id=e.venue_id where e.start_at=r.starts and lower(trim(e.title))=lower(r.title) and lower(trim(w.city))=lower(r.city) and e.end_at=r.ends and ravemap_quality_private.same_place_v412(w.latitude,w.longitude,r.lat,r.lon)) then continue;end if;
select id into v from public.venues where name=r.venue and city=r.city and latitude=r.lat and longitude=r.lon and country_code='FR' limit 1;
if v is null then insert into public.venues(name,city,address,latitude,longitude,country_code,timezone) values(r.venue,r.city,r.address,r.lat,r.lon,'FR','Europe/Paris') returning id into v;end if;
insert into public.events(title,description,category_id,venue_id,start_at,end_at,publication_status,visibility,event_status,verification,checked_at,attribute_provenance) values(r.title,r.j#>>'{description,fr}','other',v,r.starts,r.ends,'review','private','scheduled','unverified',r.observed_at,jsonb_build_object('transverse_v402',jsonb_build_object('license','etalab-2.0','licensor',r.j#>>'{rights,licensor,name}','source_url',r.url,'source_updated_at',r.source_updated,'observed_at',r.observed_at,'uid',r.uid,'agenda_uid',r.j#>>'{originAgenda,uid}','occurrence_key',occurrence_key))) returning id into eid;
insert into public.event_sources(event_id,source_id,external_id,source_url,source_updated_at) values(eid,sid,occurrence_key,r.url,r.source_updated);
cls:=public.ravemap_classify_event(eid);
update public.events set publication_status='published',visibility='public',verification='official_source' where id=eid;
n:=n+1;
end loop;
if examined>=allowance then
update ravemap_quality_private.publish_queue_v420 set queued_at=clock_timestamp(), stagnant_runs=case when n>before_n then 0 else stagnant_runs+1 end,next_attempt_at=case when n>before_n then now() else now()+interval '10 minutes' end,quarantined_at=case when n=before_n and stagnant_runs>=2 then now() else null end where uid=job.uid;
else
delete from ravemap_quality_private.publish_queue_v420 where uid=job.uid;
end if;
if n>=10 then exit;end if;
end loop;
return n;
end $function$;

