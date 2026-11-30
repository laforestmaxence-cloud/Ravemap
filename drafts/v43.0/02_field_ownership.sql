-- DRAFT ONLY. Unknown ownership fails closed, including manually cleared prices.
create table ravemap_quality_private.economy_field_owner_v430(event_id uuid not null references public.events(id) on delete cascade,field text not null check(field in ('classification','price','tags')),owner text not null check(owner in ('manual','automatic','unknown')),revision bigint not null default 1,primary key(event_id,field));
alter table ravemap_quality_private.economy_field_owner_v430 enable row level security;
revoke all on ravemap_quality_private.economy_field_owner_v430 from public,anon,authenticated;
create or replace function ravemap_quality_private.field_allowed_v430(p_event uuid,p_field text) returns boolean language sql stable security invoker set search_path='' as $$
select ravemap_quality_private.manual_guard_v429(p_event) and exists(select 1 from ravemap_quality_private.economy_field_owner_v430 where event_id=p_event and field=p_field and owner='automatic')
$$;
revoke all on function ravemap_quality_private.field_allowed_v430(uuid,text) from public,anon,authenticated;
-- Called by trusted editor transaction BEFORE changing a field, while holding event row lock.
-- No automatic inference from absent provenance.
create or replace function ravemap_quality_private.set_field_owner_v430(p_event uuid,p_field text,p_owner text) returns void language plpgsql security invoker set search_path='' as $$
declare u text;
begin
select attribute_provenance#>>'{transverse_v402,uid}' into u from public.events where id=p_event for update nowait;
if not found then raise exception 'event missing';end if;
insert into ravemap_quality_private.economy_field_owner_v430 as o(event_id,field,owner) values(p_event,p_field,p_owner)
on conflict(event_id,field) do update set owner=excluded.owner,revision=o.revision+1 where o.owner is distinct from excluded.owner;
if found then perform ravemap_quality_private.touch_dirty_v430(u);end if;
end $$;
revoke all on function ravemap_quality_private.set_field_owner_v430(uuid,text,text) from public,anon,authenticated;
-- No editor integration or automatic ownership seed in this draft; required before activation.
