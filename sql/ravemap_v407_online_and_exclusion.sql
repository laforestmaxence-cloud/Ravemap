alter table public.events drop constraint events_check2, add constraint events_check2 check(publication_status<>'published' or (checked_at is not null and (venue_id is not null or (attribute_provenance#>>'{online_v407,mode}' is not distinct from 'online' and venue_id is null))));
create or replace function ravemap_quality_private.publish_online_v407() returns integer language plpgsql security invoker set search_path='' as $$
declare r record; eid uuid; sid uuid; k text; n int:=0;
begin
perform pg_advisory_xact_lock(726391);
select id into strict sid from public.sources where name='openagenda.com' and enabled;
for r in select a.*,o.starts,o.ends from ravemap_quality_private.transverse_raw_v400 a join ravemap_quality_private.transverse_occurrences_v403 o on o.uid=a.uid
where a.payload->>'attendanceMode'='2' and a.payload->>'status'='1' and a.payload#>>'{rights,license,id}'='etalab-2.0' and nullif(trim(a.payload#>>'{rights,licensor,name}'),'') is not null and a.payload#>>'{rights,publisher,agendaUid}'=a.payload#>>'{originAgenda,uid}' and a.payload#>>'{originAgenda,private}'='0' and a.payload#>>'{originAgenda,indexed}'='1' and a.payload->>'canonicalUrl' ~ ('^https://openagenda[.]com/[a-zA-Z0-9-]+/events/'||a.uid||'_[a-zA-Z0-9-]+$') and ravemap_quality_private.leisure_exclusion_v406(a.payload) is null
and lower(concat_ws(' ',a.payload#>>'{title,fr}',a.payload#>>'{keywords,fr}')) ~ '(yoga|m[ée]ditation|atelier (cr[ée]atif|cuisine|dessin|peinture)|cours (de |d.)(musique|danse|guitare|chant)|concert|spectacle|photographie scientifique|lives epistemic)'
and lower(coalesce(a.payload#>>'{title,fr}','')) !~ '(appel [àa] candidatures|collecte|cpf|recrutement)'
and not exists(select 1 from public.event_sources s join public.events e on e.id=s.event_id where s.source_url=a.payload->>'canonicalUrl' and e.start_at=o.starts)
order by o.starts,a.uid limit 50
loop
k:='oa-occurrence:'||r.uid||':'||to_char(r.starts at time zone 'UTC','YYYYMMDDHH24MISS.US');
if exists(select 1 from public.event_sources where source_id=sid and external_id=k) then continue;end if;
insert into public.events(title,description,category_id,start_at,end_at,ticket_url,publication_status,visibility,event_status,verification,checked_at,attribute_provenance) values(r.payload#>>'{title,fr}',r.payload#>>'{description,fr}','other',r.starts,r.ends,r.payload->>'canonicalUrl','review','private','scheduled','unverified',r.observed_at,jsonb_build_object('online_v407',jsonb_build_object('mode','online'),'transverse_v402',jsonb_build_object('uid',r.uid,'agenda_uid',r.payload#>>'{originAgenda,uid}','license','etalab-2.0','licensor',r.payload#>>'{rights,licensor,name}','source_url',r.payload->>'canonicalUrl','source_updated_at',r.source_updated,'occurrence_key',k))) returning id into eid;
insert into public.event_sources(event_id,source_id,external_id,source_url,source_updated_at) values(eid,sid,k,r.payload->>'canonicalUrl',r.source_updated);
perform public.ravemap_classify_event(eid);
update public.events set publication_status='published',visibility='public',verification='official_source' where id=eid;
n:=n+1;end loop;return n;end $$;
revoke all on function ravemap_quality_private.publish_online_v407() from public,anon,authenticated;
select cron.schedule('ravemap-v407-online','1-59/5 * * * *','select ravemap_quality_private.publish_online_v407()');
create or replace function ravemap_quality_private.hide_france_travail_v407() returns integer language plpgsql security invoker set search_path='' as $$ declare n int;begin
update public.events e set publication_status='review',visibility='private',attribute_provenance=e.attribute_provenance||jsonb_build_object('relevance_v406',jsonb_build_object('reason','france_travail','checked_at',now())) where e.visibility='public' and e.publication_status='published' and exists(select 1 from public.event_sources s where s.event_id=e.id and s.source_url ~* '^https?://([^/]+[.])?(francetravail[.]fr|france-travail[.]fr)(/|$)|^https?://openagenda[.]com/(francetravail|france-travail)(/|$)');get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.hide_france_travail_v407() from public,anon,authenticated;
select cron.schedule('ravemap-v407-france-travail','* * * * *','select ravemap_quality_private.hide_france_travail_v407()');