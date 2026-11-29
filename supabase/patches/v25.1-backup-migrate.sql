create table public.ravemap_v251_backup(event_id uuid primary key, saved_at timestamptz not null default clock_timestamp(), before_state jsonb not null, after_state jsonb, restored_at timestamptz);
alter table public.ravemap_v251_backup enable row level security;
create policy admin_backup_read on public.ravemap_v251_backup for select to authenticated using(public.is_ravemap_admin());
revoke all on public.ravemap_v251_backup from public,anon,authenticated;
grant select on public.ravemap_v251_backup to authenticated;
create or replace function public.ravemap_v251_state(p_id uuid) returns jsonb language sql stable set search_path='' as $$
select jsonb_build_object('event',to_jsonb(e),'genres',coalesce((select jsonb_agg(to_jsonb(x) order by x.genre_id) from public.event_genres x where x.event_id=e.id),'[]'::jsonb),'subcategories',coalesce((select jsonb_agg(to_jsonb(x) order by x.subcategory_id) from public.event_subcategories x where x.event_id=e.id),'[]'::jsonb),'interests',coalesce((select jsonb_agg(to_jsonb(x) order by x.interest_id) from public.event_interests x where x.event_id=e.id),'[]'::jsonb)) from public.events e where e.id=p_id $$;
create or replace function public.ravemap_v251_migrate(p_limit integer default 50) returns integer language plpgsql set search_path='' as $$
declare e record;n int:=0;r jsonb;
begin
if current_user<>'postgres' then raise exception 'Maintenance SQL only' using errcode='42501';end if;
if p_limit is null or p_limit not between 1 and 100 then raise exception 'Invalid limit';end if;
for e in select id from public.events where classification_version<25 and not public.ravemap_v241_protected(id) and not exists(select 1 from public.ravemap_v251_backup b where b.event_id=events.id and b.after_state is not null) order by id limit p_limit for update skip locked loop
if public.ravemap_v241_protected(e.id) then continue;end if;
insert into public.ravemap_v251_backup(event_id,before_state) values(e.id,public.ravemap_v251_state(e.id)) on conflict(event_id) do nothing;
if (select before_state from public.ravemap_v251_backup where event_id=e.id) is distinct from public.ravemap_v251_state(e.id) then raise exception 'Backup stale %',e.id;end if;
r:=public.ravemap_classify_event(e.id);
if r->>'status'<>'classified' then raise exception 'Classification failed %',e.id;end if;
update public.ravemap_v251_backup set after_state=public.ravemap_v251_state(e.id) where event_id=e.id;
n:=n+1;
end loop;return n;end $$;
create or replace function public.ravemap_v251_restore(p_id uuid) returns boolean language plpgsql set search_path='' as $$
declare b public.ravemap_v251_backup%rowtype; e public.events%rowtype;
begin
if current_user<>'postgres' then raise exception 'Maintenance SQL only' using errcode='42501';end if;
perform 1 from public.events where id=p_id for update;
select * into b from public.ravemap_v251_backup where event_id=p_id for update;
if not found or b.after_state is null or b.restored_at is not null or public.ravemap_v241_protected(p_id) or public.ravemap_v251_state(p_id) is distinct from b.after_state then raise exception 'Restore refused: changed or protected';end if;
e:=jsonb_populate_record(null::public.events,b.before_state->'event');
update public.events set category_id=e.category_id,classification_original_category=e.classification_original_category,classification_version=e.classification_version,classified_at=e.classified_at,classification_review_required=e.classification_review_required,classification_details=e.classification_details,classification_locked=e.classification_locked where id=p_id;
delete from public.event_genres where event_id=p_id and assignment_method='automatic';
insert into public.event_genres select * from jsonb_populate_recordset(null::public.event_genres,b.before_state->'genres');
delete from public.event_subcategories where event_id=p_id and assignment_method='automatic';
insert into public.event_subcategories select * from jsonb_populate_recordset(null::public.event_subcategories,b.before_state->'subcategories');
delete from public.event_interests where event_id=p_id and assignment_method='automatic';
insert into public.event_interests select * from jsonb_populate_recordset(null::public.event_interests,b.before_state->'interests');
update public.ravemap_v251_backup set restored_at=clock_timestamp() where event_id=p_id;return true;end $$;
revoke execute on function public.ravemap_v251_state(uuid),public.ravemap_v251_migrate(integer),public.ravemap_v251_restore(uuid) from public,anon,authenticated,service_role;
