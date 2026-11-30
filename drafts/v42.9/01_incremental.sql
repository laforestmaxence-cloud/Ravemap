-- DRAFT ONLY; requires V42.8 01–04 in staging. No cron or backfill.
create table ravemap_quality_private.economy_done_v429(event_id uuid primary key references public.events(id) on delete cascade,fingerprint text not null,processed_at timestamptz not null default now());
create table ravemap_quality_private.economy_dirty_v429(uid text primary key,revision bigint not null default 1,cursor_id uuid);
create table ravemap_quality_private.economy_undo_v429(id bigint generated always as identity primary key,event_id uuid not null,before_fields jsonb not null,after_fields jsonb not null,created_at timestamptz not null default now(),reverted_at timestamptz);
alter table ravemap_quality_private.economy_done_v429 enable row level security;
alter table ravemap_quality_private.economy_dirty_v429 enable row level security;
alter table ravemap_quality_private.economy_undo_v429 enable row level security;
revoke all on ravemap_quality_private.economy_done_v429,ravemap_quality_private.economy_dirty_v429,ravemap_quality_private.economy_undo_v429 from public,anon,authenticated;
-- Required before activation: targeted expression index on events transverse UID + id,
-- validated with plain EXPLAIN; deliberately not constructed here.
create or replace function ravemap_quality_private.mark_dirty_v429() returns trigger language plpgsql security invoker set search_path='' as $$
begin
if tg_op='UPDATE' then
 if new.payload is not distinct from old.payload then return new; end if;
end if;
insert into ravemap_quality_private.economy_dirty_v429 as d(uid) values(new.uid)
on conflict(uid) do update set revision=d.revision+1,cursor_id=null;
return new;
end $$;
revoke all on function ravemap_quality_private.mark_dirty_v429() from public,anon,authenticated;
-- Trigger installation deliberately deferred to activation review. Both raw and review need it.
create or replace function ravemap_quality_private.fingerprint_v429(p_event uuid) returns text language sql stable security invoker set search_path='' as $$
select md5(jsonb_build_array('rules-v429',e.id,e.title,e.description,e.attribute_provenance#>>'{transverse_v402,uid}',r.source_updated,r.payload,q.payload)::text)
from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' join ravemap_quality_private.transverse_review_v402 q on q.uid=r.uid
where e.id=p_event and q.payload=r.payload and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload->>'status'='1' and r.payload#>>'{title,fr}'=e.title and r.payload->>'canonicalUrl'=e.attribute_provenance#>>'{transverse_v402,source_url}'
$$;
revoke all on function ravemap_quality_private.fingerprint_v429(uuid) from public,anon,authenticated;
create or replace function ravemap_quality_private.expand_dirty_v429() returns integer language plpgsql security invoker set search_path='' as $$
declare d record;e record;f text;n int:=0;seen int:=0;
begin
if not exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 0;end if;
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
select * into d from ravemap_quality_private.economy_dirty_v429 order by uid limit 1 for update skip locked;
if not found then return 0;end if;
for e in select id from public.events where attribute_provenance#>>'{transverse_v402,uid}'=d.uid and (d.cursor_id is null or id>d.cursor_id) order by id limit 5 loop
f:=ravemap_quality_private.fingerprint_v429(e.id);
if f is not null and not exists(select 1 from ravemap_quality_private.economy_done_v429 where event_id=e.id and fingerprint=f) then
perform ravemap_quality_private.enqueue_economy_v428(e.id,f);n:=n+1;
end if;
d.cursor_id:=e.id;seen:=seen+1;
end loop;
if seen<5 then delete from ravemap_quality_private.economy_dirty_v429 where uid=d.uid;
else update ravemap_quality_private.economy_dirty_v429 set cursor_id=d.cursor_id where uid=d.uid;end if;
return n;
end $$;
revoke all on function ravemap_quality_private.expand_dirty_v429() from public,anon,authenticated;
-- Revocations and missing review are handled by existing lifecycle jobs, not marked done here.
