create schema if not exists ravemap_quality_private;
revoke all on schema ravemap_quality_private from public,anon,authenticated;
create table ravemap_quality_private.issues_v348 (
 event_id uuid not null references public.events(id) on delete cascade,
 issue_code text not null, severity text not null check(severity in ('error','review','info')),
 detected_at timestamptz not null default now(), primary key(event_id,issue_code)
);
alter table ravemap_quality_private.issues_v348 enable row level security;
revoke all on ravemap_quality_private.issues_v348 from public,anon,authenticated;
create function ravemap_quality_private.refresh_v348() returns void language plpgsql security invoker set search_path='' as $$
begin
delete from ravemap_quality_private.issues_v348;
insert into ravemap_quality_private.issues_v348(event_id,issue_code,severity)
select e.id,q.code,q.severity from public.events e left join public.venues v on v.id=e.venue_id
cross join lateral (values
 ('empty_title','error',coalesce(btrim(e.title),'')=''),
 ('reversed_dates','error',e.end_at<e.start_at),
 ('missing_start','error',e.start_at is null),
 ('invalid_coordinates','error',v.latitude is null or v.longitude is null or not (v.latitude between -90 and 90 and v.longitude between -180 and 180)),
 ('null_island','review',v.latitude=0 and v.longitude=0),
 ('expired_scheduled','review',e.event_status='scheduled' and coalesce(e.end_at,e.start_at)<now()),
 ('invalid_price','error',e.price_min<0 or e.price_max<0 or e.price_max<e.price_min),
 ('missing_geography','review',v.country_code is null or v.timezone is null),
 ('missing_source','review',not exists(select 1 from public.event_sources s where s.event_id=e.id)),
 ('suspect_source_link','review',coalesce(e.ticket_url,'')<>'' and e.ticket_url !~* '^https?://')
) q(code,severity,flag) where q.flag;
insert into ravemap_quality_private.issues_v348(event_id,issue_code,severity)
select id,'possible_duplicate','review' from (
 select id,count(*) over(partition by lower(regexp_replace(btrim(title),'[[:space:]]+',' ','g')),venue_id,start_at) n
 from public.events where venue_id is not null and start_at is not null and nullif(btrim(title),'') is not null
) d where n>1;
insert into ravemap_quality_private.issues_v348(event_id,issue_code,severity)
select distinct s.event_id,'source_identity_conflict','review' from public.event_sources s join (
 select source_id,external_id from public.event_sources where external_id is not null and external_id<>'' group by source_id,external_id having count(distinct event_id)>1
) d using(source_id,external_id) where s.event_id is not null;
end $$;
revoke all on function ravemap_quality_private.refresh_v348() from public,anon,authenticated;
select ravemap_quality_private.refresh_v348();
select cron.schedule('ravemap-v348-quality','37 * * * *','select ravemap_quality_private.refresh_v348();');