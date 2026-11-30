create or replace function ravemap_quality_private.same_place_v412(a double precision,b double precision,c double precision,d double precision) returns boolean language sql immutable strict security invoker set search_path='' as $$ select round(a::numeric,5)=round(c::numeric,5) and round(b::numeric,5)=round(d::numeric,5) $$;
revoke all on function ravemap_quality_private.same_place_v412(double precision,double precision,double precision,double precision) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION ravemap_quality_private.publish_transverse_occurrences_v404()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r record; v uuid; eid uuid; sid uuid; n integer:=0; cls jsonb; occurrence_key text;
begin
perform pg_advisory_xact_lock(726391);
select id into strict sid from public.sources where name='openagenda.com' and enabled;
for r in
select a.uid,a.source_updated,a.observed_at,a.payload j,trim(a.payload#>>'{title,fr}') title,trim(a.payload#>>'{location,city}') city,trim(a.payload#>>'{location,name}') venue,a.payload#>>'{location,address}' address,(a.payload#>>'{location,latitude}')::double precision lat,(a.payload#>>'{location,longitude}')::double precision lon,o.starts,o.ends,a.payload->>'canonicalUrl' url
from ravemap_quality_private.transverse_raw_v400 a join (select distinct uid,starts,ends from ravemap_quality_private.transverse_occurrences_v403) o on o.uid=a.uid
where a.observed_at>now()-interval '2 days' and exists(select 1 from ravemap_quality_private.transverse_review_v402 q where q.uid=a.uid and q.payload=a.payload) and ravemap_quality_private.leisure_exclusion_v406(a.payload) is null and a.payload#>>'{rights,license,id}'='etalab-2.0' and nullif(trim(a.payload#>>'{rights,licensor,name}'),'') is not null and a.payload#>>'{rights,publisher,agendaUid}'=a.payload#>>'{originAgenda,uid}' and a.payload#>>'{originAgenda,private}'='0' and a.payload#>>'{originAgenda,indexed}'='1' and a.payload->>'status'='1' and a.payload->>'attendanceMode' in ('1','3') and a.payload#>>'{location,countryCode}'='FR' and a.payload#>>'{location,timezone}'='Europe/Paris' and a.payload#>>'{location,deleted}'='false' and jsonb_typeof(a.payload#>'{location,latitude}')='number' and jsonb_typeof(a.payload#>'{location,longitude}')='number' and a.payload->>'canonicalUrl' ~ ('^https://openagenda[.]com/[a-zA-Z0-9-]+/events/'||a.uid||'_[a-zA-Z0-9-]+$') and not exists(select 1 from public.event_sources es join public.events e on e.id=es.event_id where (es.source_url=a.payload->>'canonicalUrl' or (es.source_id=sid and es.external_id=a.uid)) and e.start_at=o.starts) and not exists(select 1 from public.events e join public.venues w on w.id=e.venue_id where e.start_at=o.starts and lower(trim(e.title))=lower(trim(a.payload#>>'{title,fr}')) and lower(trim(w.city))=lower(trim(a.payload#>>'{location,city}')) and e.end_at=o.ends and ravemap_quality_private.same_place_v412(w.latitude,w.longitude,(a.payload#>>'{location,latitude}')::double precision,(a.payload#>>'{location,longitude}')::double precision))
order by o.starts,a.uid,o.ends limit 100
loop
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
return n;
end $function$
;
create or replace function ravemap_quality_private.refresh_prices_v412() returns integer language plpgsql security invoker set search_path='' as $$
declare n int;begin
perform pg_advisory_xact_lock(726391);
with c as (select e.id,r.uid,r.source_updated,r.payload#>>'{conditions,fr}' evidence,r.payload->>'canonicalUrl' url,ravemap_quality_private.parse_price_v411(r.payload#>>'{conditions,fr}') parsed from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' join ravemap_quality_private.transverse_review_v402 q on q.uid=r.uid and q.payload=r.payload where e.publication_status='published' and e.visibility='public' and not e.classification_locked and e.attribute_provenance#>>'{price_v411,method}'='exact_conditions_fr' and e.price_min is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,min}')::numeric and e.price_max is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,max}')::numeric and e.currency_code='EUR' and r.source_updated>ravemap_quality_private.safe_timestamp_v369(e.attribute_provenance#>>'{price_v411,source_updated_at}') and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload->>'status'='1' and r.payload->>'canonicalUrl'=e.attribute_provenance#>>'{transverse_v402,source_url}' and r.payload#>>'{title,fr}'=e.title)
update public.events e set price_min=(c.parsed->>'min')::numeric,price_max=(c.parsed->>'max')::numeric,attribute_provenance=e.attribute_provenance||jsonb_build_object('price_v411',jsonb_build_object('method','exact_conditions_fr','source_uid',c.uid,'source_updated_at',c.source_updated,'source_url',c.url,'license','etalab-2.0','evidence',c.evidence,'parsed',c.parsed,'state',case when c.parsed is null then 'unknown' else 'verified' end)) from c where e.id=c.id and e.price_min is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,min}')::numeric and e.price_max is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,max}')::numeric;
get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.refresh_prices_v412() from public,anon,authenticated;
select cron.schedule('ravemap-v412-price-refresh','5-59/10 * * * *','select ravemap_quality_private.refresh_prices_v412()');