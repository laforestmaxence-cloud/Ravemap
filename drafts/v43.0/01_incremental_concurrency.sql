-- DRAFT ONLY. Requires V42.8 and V42.9 drafts installed in isolated staging.
-- No activation, backfill, cron or large index build.
alter table ravemap_quality_private.economy_dirty_v429 add column served_at timestamptz not null default now();
create index economy_dirty_fair_v430 on ravemap_quality_private.economy_dirty_v429(served_at,uid);
create or replace function ravemap_quality_private.touch_dirty_v430(p_uid text) returns void language sql security invoker set search_path='' as $$
insert into ravemap_quality_private.economy_dirty_v429 as d(uid) select p_uid where nullif(p_uid,'') is not null
on conflict(uid) do update set revision=d.revision+1,cursor_id=null
$$;
revoke all on function ravemap_quality_private.touch_dirty_v430(text) from public,anon,authenticated;
create or replace function ravemap_quality_private.source_dirty_v430() returns trigger language plpgsql security invoker set search_path='' as $$
begin
if tg_op='DELETE' then perform ravemap_quality_private.touch_dirty_v430(old.uid);return old;end if;
if tg_op='UPDATE' then
 if new.uid is distinct from old.uid then perform ravemap_quality_private.touch_dirty_v430(old.uid);
 elsif new.payload is not distinct from old.payload then return new;end if;
end if;
perform ravemap_quality_private.touch_dirty_v430(new.uid);return new;
end $$;
revoke all on function ravemap_quality_private.source_dirty_v430() from public,anon,authenticated;
-- Trigger definitions are created disabled; explicit review required before enabling.
create trigger economy_raw_dirty_v430 after insert or update or delete on ravemap_quality_private.transverse_raw_v400 for each row execute function ravemap_quality_private.source_dirty_v430();
alter table ravemap_quality_private.transverse_raw_v400 disable trigger economy_raw_dirty_v430;
create trigger economy_review_dirty_v430 after insert or update or delete on ravemap_quality_private.transverse_review_v402 for each row execute function ravemap_quality_private.source_dirty_v430();
alter table ravemap_quality_private.transverse_review_v402 disable trigger economy_review_dirty_v430;
create or replace function ravemap_quality_private.event_dirty_v430() returns trigger language plpgsql security invoker set search_path='' as $$
declare u text;old_u text;
begin
u:=new.attribute_provenance#>>'{transverse_v402,uid}';
if tg_op='UPDATE' then
 old_u:=old.attribute_provenance#>>'{transverse_v402,uid}';
 if (new.title,new.description,new.verification,new.classification_locked,u) is not distinct from (old.title,old.description,old.verification,old.classification_locked,old_u) then return new;end if;
 if old_u is distinct from u then perform ravemap_quality_private.touch_dirty_v430(old_u);end if;
end if;
perform ravemap_quality_private.touch_dirty_v430(u);return new;
end $$;
revoke all on function ravemap_quality_private.event_dirty_v430() from public,anon,authenticated;
create trigger economy_event_dirty_v430 after insert or update on public.events for each row execute function ravemap_quality_private.event_dirty_v430();
alter table public.events disable trigger economy_event_dirty_v430;
-- Use NOWAIT row locks on source data before reading fingerprint; do not wait on importer.
create or replace function ravemap_quality_private.lock_source_v430(p_event uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare u text;
begin
select attribute_provenance#>>'{transverse_v402,uid}' into u from public.events where id=p_event for update nowait;
if u is null then return false;end if;
perform 1 from ravemap_quality_private.transverse_raw_v400 where uid=u for share nowait;
if not found then return false;end if;
perform 1 from ravemap_quality_private.transverse_review_v402 where uid=u for share nowait;
return found;
end $$;
revoke all on function ravemap_quality_private.lock_source_v430(uuid) from public,anon,authenticated;
