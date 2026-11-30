-- DRAFT ONLY: no scheduled purge. Policy proposal: 90 days after reversal,
-- 180 days for unreverted entries, only after explicit operator approval.
create table ravemap_quality_private.economy_retention_v430(id boolean primary key default true check(id),enabled boolean not null default false);
insert into ravemap_quality_private.economy_retention_v430(id) values(true);
alter table ravemap_quality_private.economy_retention_v430 enable row level security;
revoke all on ravemap_quality_private.economy_retention_v430 from public,anon,authenticated;
create index economy_undo_created_v430 on ravemap_quality_private.economy_undo_v429(created_at,id);
create or replace function ravemap_quality_private.prune_journal_v430() returns integer language plpgsql security invoker set search_path='' as $$
declare n int;
begin
if not exists(select 1 from ravemap_quality_private.economy_retention_v430 where id and enabled) then return 0;end if;
if exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 0;end if;
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
with due as (select id from ravemap_quality_private.economy_undo_v429 where created_at<now()-interval '90 days' and ((reverted_at is not null and reverted_at<now()-interval '90 days') or (reverted_at is null and created_at<now()-interval '180 days')) order by created_at,id limit 25 for update skip locked)
delete from ravemap_quality_private.economy_undo_v429 j using due where j.id=due.id;
get diagnostics n=row_count;return n;
end $$;
revoke all on function ravemap_quality_private.prune_journal_v430() from public,anon,authenticated;
-- Expired journal entries cannot be undone. No catalog event is deleted.
