-- DRAFT: staging only; no production. Requires V42.8 and V42.9 files 01–03.
begin;
set local statement_timeout='5s';
do $$ declare e uuid;f text;j bigint;begin
if ravemap_quality_private.run_economy_v428()<>0 then raise exception 'disabled worker ran';end if;
if ravemap_quality_private.process_one_v429(gen_random_uuid(),'fixture')<>'disabled' then raise exception 'direct disabled guard';end if;
if ravemap_quality_private.undo_one_v429(-1) then raise exception 'missing journal accepted';end if;
if ravemap_quality_private.manual_guard_v429(gen_random_uuid()) then raise exception 'missing event accepted';end if;
select id into e from public.events order by id limit 1;
if e is null then raise exception 'staging fixture required';end if;
perform ravemap_quality_private.enqueue_economy_v428(e,'fixture-a');
update ravemap_quality_private.economy_queue_v428 set attempts=3,quarantined=true where event_id=e;
perform ravemap_quality_private.enqueue_economy_v428(e,'fixture-a');
if not exists(select 1 from ravemap_quality_private.economy_queue_v428 where event_id=e and quarantined and attempts=3) then raise exception 'same fingerprint reset quarantine';end if;
perform ravemap_quality_private.enqueue_economy_v428(e,'fixture-b');
if not exists(select 1 from ravemap_quality_private.economy_queue_v428 where event_id=e and not quarantined and attempts=0 and source_fingerprint='fixture-b') then raise exception 'changed fingerprint did not reset';end if;
update public.events set classification_locked=true where id=e;
if ravemap_quality_private.manual_guard_v429(e) then raise exception 'manual lock ignored';end if;
end $$;
rollback;
-- Required fixture matrix before release: valid licensed source + five events; identical raw/review
-- refresh; changed title/date/license; missing review; concurrent raw update; manual associations;
-- organizer-confirmed event; manual price; absent vs explicit unknown price; changed keyword list;
-- real worker journal with unchanged snapshot (undo succeeds), changed snapshot (undo rejected),
-- second undo (rejected), failure midway (no partial event write), repeated completion (no rewrite).
-- Multi-session tests needed for source/row locking and enqueue races; not executed here.
