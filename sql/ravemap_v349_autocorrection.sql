create table ravemap_quality_private.corrections_v349 (
 id bigint generated always as identity primary key, event_id uuid not null,
 field_name text not null, old_value text not null, new_value text not null,
 reason text not null, corrected_at timestamptz not null default now()
);
alter table ravemap_quality_private.corrections_v349 enable row level security;
revoke all on ravemap_quality_private.corrections_v349 from public,anon,authenticated;
create table ravemap_quality_private.duplicates_v349 (
 event_a uuid not null references public.events(id) on delete cascade,
 event_b uuid not null references public.events(id) on delete cascade,
 similarity real not null, detected_at timestamptz not null default now(),
 primary key(event_a,event_b), check(event_a<event_b)
);
alter table ravemap_quality_private.duplicates_v349 enable row level security;
revoke all on ravemap_quality_private.duplicates_v349 from public,anon,authenticated;
create function ravemap_quality_private.run_v349() returns void language plpgsql security invoker set search_path='' as $$
begin
 if not pg_catalog.pg_try_advisory_xact_lock(3490349) then return; end if;
 with changed as (
 update public.events set publication_status='archived'
 where publication_status='published' and event_status='scheduled' and end_at is not null and end_at<now()-interval '7 days'
 returning id
 )
 insert into ravemap_quality_private.corrections_v349(event_id,field_name,old_value,new_value,reason)
 select id,'publication_status','published','archived','Explicit end date older than seven days' from changed;
 delete from ravemap_quality_private.duplicates_v349;
 insert into ravemap_quality_private.duplicates_v349(event_a,event_b,similarity)
 select a.id,b.id,extensions.similarity(lower(a.title),lower(b.title))
 from public.events a join public.events b on a.id<b.id and a.venue_id=b.venue_id
 and b.start_at between a.start_at-interval '2 hours' and a.start_at+interval '2 hours'
 where a.publication_status='published' and b.publication_status='published'
 and extensions.similarity(lower(a.title),lower(b.title))>=0.75;
 perform ravemap_quality_private.refresh_v348();
end $$;
revoke all on function ravemap_quality_private.run_v349() from public,anon,authenticated;
select ravemap_quality_private.run_v349();
select cron.schedule('ravemap-v349-correction','12 4 * * *','select ravemap_quality_private.run_v349();');