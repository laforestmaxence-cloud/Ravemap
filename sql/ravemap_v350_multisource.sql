create table ravemap_quality_private.observations_v350 (
 id bigint generated always as identity primary key, event_id uuid not null, source_id uuid not null, external_id text not null, origin text not null check(origin in ('catalog_snapshot','provider_payload')), payload jsonb not null check(jsonb_typeof(payload)='object'), observed_at timestamptz not null default now(), fingerprint text not null,
 unique(event_id,source_id,external_id,origin,fingerprint)
);
alter table ravemap_quality_private.observations_v350 enable row level security;
revoke all on ravemap_quality_private.observations_v350 from public,anon,authenticated;
create table ravemap_quality_private.matches_v350 (
 event_a uuid not null references public.events(id) on delete cascade, event_b uuid not null references public.events(id) on delete cascade, similarity real not null, provider_count integer not null, assessment text not null, preferred_event uuid, differences jsonb not null, checked_at timestamptz not null default now(), primary key(event_a,event_b)
);
alter table ravemap_quality_private.matches_v350 enable row level security;
revoke all on ravemap_quality_private.matches_v350 from public,anon,authenticated;
create function ravemap_quality_private.rank_v350(v text) returns integer language sql immutable security invoker set search_path='' as $$select case v when 'organizer_confirmed' then 3 when 'official_source' then 2 else 1 end$$;
create function ravemap_quality_private.refresh_v350() returns void language plpgsql security invoker set search_path='' as $$
begin
if not pg_catalog.pg_try_advisory_xact_lock(3500350) then return; end if;
insert into ravemap_quality_private.observations_v350(event_id,source_id,external_id,origin,payload,fingerprint)
select e.id,s.source_id,coalesce(s.external_id,''),'catalog_snapshot',j.payload,md5(j.payload::text)
from public.event_sources s join public.events e on e.id=s.event_id
cross join lateral (select jsonb_build_object('title',e.title,'start_at',e.start_at,'end_at',e.end_at,'venue_id',e.venue_id,'price_min',e.price_min,'price_max',e.price_max,'verification',e.verification,'source_url',s.source_url,'source_updated_at',s.source_updated_at) payload) j
where s.source_id is not null on conflict do nothing;
delete from ravemap_quality_private.matches_v350;
insert into ravemap_quality_private.matches_v350(event_a,event_b,similarity,provider_count,assessment,preferred_event,differences)
select a.id,b.id,d.similarity,p.n,
case when a.start_at=b.start_at and p.n>1 then 'cross_provider_review' when a.start_at=b.start_at then 'same_time_review' else 'distinct_slot_or_time_conflict' end,
case when a.start_at=b.start_at and ravemap_quality_private.rank_v350(a.verification)>ravemap_quality_private.rank_v350(b.verification) then a.id when a.start_at=b.start_at and ravemap_quality_private.rank_v350(b.verification)>ravemap_quality_private.rank_v350(a.verification) then b.id else null end,
jsonb_build_object('title',a.title is distinct from b.title,'start_at',a.start_at is distinct from b.start_at,'end_at',a.end_at is distinct from b.end_at,'price_min',a.price_min is distinct from b.price_min,'price_max',a.price_max is distinct from b.price_max,'venue',a.venue_id is distinct from b.venue_id)
from ravemap_quality_private.duplicates_v349 d join public.events a on a.id=d.event_a join public.events b on b.id=d.event_b
cross join lateral (select count(distinct source_id)::integer n from public.event_sources where event_id in(a.id,b.id)) p;
end $$;
revoke all on function ravemap_quality_private.rank_v350(text),ravemap_quality_private.refresh_v350() from public,anon,authenticated;
select ravemap_quality_private.refresh_v350();
select cron.schedule('ravemap-v350-reconcile','32 4 * * *','select ravemap_quality_private.refresh_v350();');