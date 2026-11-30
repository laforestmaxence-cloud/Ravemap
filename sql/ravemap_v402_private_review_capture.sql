create table ravemap_quality_private.transverse_review_v402(uid text primary key,payload jsonb not null,observed_at timestamptz not null default now());
alter table ravemap_quality_private.transverse_review_v402 enable row level security;
revoke all on ravemap_quality_private.transverse_review_v402 from public,anon,authenticated;
grant select,insert,update on ravemap_quality_private.transverse_review_v402 to service_role;
create or replace function public.ravemap_transverse_capture_v402(p_token uuid,p_events jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare n int;
begin
if not exists(select 1 from ravemap_quality_private.transverse_state_v400 where id=1 and lease=p_token and lease_until>now()) then raise exception 'invalid lease';end if;
if jsonb_typeof(p_events)<>'array' or jsonb_array_length(p_events)>100 or octet_length(p_events::text)>10000000 then raise exception 'invalid page';end if;
insert into ravemap_quality_private.transverse_review_v402(uid,payload) select distinct on (e->>'uid') e->>'uid',e from jsonb_array_elements(p_events) e where e->>'uid'~'^[0-9]{1,20}$' order by e->>'uid',e->>'updatedAt' desc on conflict(uid) do update set payload=excluded.payload,observed_at=now();
get diagnostics n=row_count;return n;
end $$;
revoke all on function public.ravemap_transverse_capture_v402(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_transverse_capture_v402(uuid,jsonb) to service_role;