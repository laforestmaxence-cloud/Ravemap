create or replace function ravemap_quality_private.publish_clermont_v380() returns integer language plpgsql security invoker set search_path='' as $$
declare r record; sid uuid; vid uuid; eid uuid; n integer:=0; st timestamptz; en timestamptz; lat double precision; lon double precision; ext text; url text; cat text;
begin
perform pg_catalog.pg_advisory_xact_lock(726391::bigint);
if not exists(select 1 from ravemap_quality_private.territory_sources_v368 where id='clermont' and enabled and license='Licence Ouverte 2.0' and last_success_at>now()-interval '2 days') then return 0;end if;
select id into sid from public.sources where name='opendata.clermontmetropole.eu' order by id limit 1;
if sid is null then insert into public.sources(name,kind,website,enabled) values('opendata.clermontmetropole.eu','api','https://opendata.clermontmetropole.eu',true) returning id into sid;end if;
if not exists(select 1 from public.sources where id=sid and enabled) then return 0;end if;
for r in select * from ravemap_quality_private.clermont_candidates_v380 order by external_id loop
st:=(r.timing->>'start_at')::timestamptz;en:=(r.timing->>'end_at')::timestamptz;lat:=(r.payload#>>'{coordinates,lat}')::double precision;lon:=(r.payload#>>'{coordinates,lon}')::double precision;
if st is null or st<=now() or (en is not null and en<=st) or lat not between 45 and 47 or lon not between 1 and 5 or r.observed_at is null then continue;end if;
ext:='clermont:'||r.external_id||':'||to_char(st at time zone 'Europe/Paris','YYYY-MM-DD');
url:='https://opendata.clermontmetropole.eu/explore/dataset/agenda-vcf/';
if exists(select 1 from public.event_sources where source_id=sid and external_id=ext) then continue;end if;
if exists(select 1 from public.events e join public.venues v on v.id=e.venue_id where public.ravemap_normalize(e.title)=public.ravemap_normalize(r.payload->>'title') and public.ravemap_normalize(v.city)=public.ravemap_normalize(r.payload->>'city') and (e.start_at at time zone 'Europe/Paris')::date=(st at time zone 'Europe/Paris')::date) then continue;end if;
select id into vid from public.venues where city=r.payload->>'city' and name=coalesce(nullif(r.payload->>'venue',''),r.payload->>'city') and coalesce(address,'')=coalesce(r.payload->>'address','') and abs(latitude-lat)<0.0005 and abs(longitude-lon)<0.0005 order by id limit 1;
if vid is null then insert into public.venues(name,city,address,latitude,longitude,country_code,timezone) values(coalesce(nullif(r.payload->>'venue',''),r.payload->>'city'),r.payload->>'city',r.payload->>'address',lat,lon,'FR','Europe/Paris') returning id into vid;end if;
cat:=case when r.payload->>'category'='Marché régulier' then 'market' when r.payload->>'category'='Spectacle' then 'culture' when r.payload->>'category'='Concert' then 'music' when r.payload->>'category'='Exposition' then 'art' else 'other' end;
insert into public.events(title,description,category_id,venue_id,start_at,end_at,publication_status,visibility,event_status,verification,checked_at,attribute_provenance) values(r.payload->>'title',r.payload->>'schedule',cat,vid,st,en,'published','public','scheduled','official_source',r.observed_at,jsonb_build_object('clermont_details',jsonb_build_object('method','clermont_v380','license','Licence Ouverte 2.0','provider',r.payload->>'producer','external_id',r.external_id,'dataset',url,'observed_at',r.observed_at,'schedule',r.payload->>'schedule','values',jsonb_build_object('category',r.payload->'category','themes',r.payload->'themes','tariff',r.payload->'tariff')))) returning id into eid;
insert into public.event_sources(event_id,source_id,external_id,source_url) values(eid,sid,ext,url||'?refine.id='||r.external_id);
n:=n+1;
end loop;return n;
end $$;
revoke all on function ravemap_quality_private.publish_clermont_v380() from public,anon,authenticated;
select ravemap_quality_private.publish_clermont_v380();