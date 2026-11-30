create table if not exists ravemap_quality_private.transverse_state_v400(id integer primary key check(id=1),cursor jsonb,window_start timestamptz,window_end timestamptz,watermark timestamptz,lease uuid,lease_until timestamptz,last_http integer,last_total integer,last_received integer,last_error text,last_success timestamptz);
insert into ravemap_quality_private.transverse_state_v400(id) values(1) on conflict do nothing;
create table if not exists ravemap_quality_private.transverse_quota_v400(day date primary key,reserved integer not null check(reserved between 0 and 90000));
create table if not exists ravemap_quality_private.transverse_raw_v400(uid text primary key,source_updated timestamptz not null,payload jsonb not null,observed_at timestamptz not null default now());
alter table ravemap_quality_private.transverse_state_v400 enable row level security;
alter table ravemap_quality_private.transverse_quota_v400 enable row level security;
alter table ravemap_quality_private.transverse_raw_v400 enable row level security;
revoke all on ravemap_quality_private.transverse_state_v400,ravemap_quality_private.transverse_quota_v400,ravemap_quality_private.transverse_raw_v400 from public,anon,authenticated;
create or replace function public.ravemap_transverse_claim_v400() returns jsonb language plpgsql security invoker set search_path='' as $$
declare s ravemap_quality_private.transverse_state_v400%rowtype; d date:=(now() at time zone 'Europe/Paris')::date; t uuid:=gen_random_uuid();
begin
select * into s from ravemap_quality_private.transverse_state_v400 where id=1 for update;
if s.lease_until>now() then return jsonb_build_object('status','busy');end if;
insert into ravemap_quality_private.transverse_quota_v400 values(d,0) on conflict do nothing;
update ravemap_quality_private.transverse_quota_v400 set reserved=reserved+100 where day=d and reserved<=89900;
if not found then return jsonb_build_object('status','quota');end if;
update ravemap_quality_private.transverse_state_v400 set lease=t,lease_until=now()+interval '3 minutes',window_end=coalesce(window_end,now()),window_start=coalesce(window_start,watermark) where id=1 returning * into s;
return jsonb_build_object('status','claimed','token',t,'cursor',s.cursor,'window_start',s.window_start,'window_end',s.window_end);
end $$;
create or replace function public.ravemap_transverse_finish_v400(p_token uuid,p_http integer,p_total integer,p_events jsonb,p_after jsonb,p_error text default null) returns jsonb language plpgsql security invoker set search_path='' as $$
declare s ravemap_quality_private.transverse_state_v400%rowtype;n integer:=0;
begin
select * into s from ravemap_quality_private.transverse_state_v400 where id=1 and lease=p_token for update;
if not found then return jsonb_build_object('status','invalid_lease');end if;
if p_http=200 and p_error is null and jsonb_typeof(p_events)='array' and jsonb_array_length(p_events)<=100 and (p_after is null or (jsonb_typeof(p_after)='array' and p_after<>s.cursor and jsonb_array_length(p_after)>0) or (jsonb_typeof(p_after)='array' and s.cursor is null and jsonb_array_length(p_after)>0)) then
insert into ravemap_quality_private.transverse_raw_v400(uid,source_updated,payload)
select distinct on (e->>'uid') e->>'uid',ravemap_quality_private.safe_timestamp_v369(e->>'updatedAt'),e from jsonb_array_elements(p_events) e
where e->>'uid' ~ '^[0-9]{1,20}$' and ravemap_quality_private.safe_timestamp_v369(e->>'updatedAt') is not null and coalesce(e#>>'{rights,license,id}',e#>>'{rights,license}')='etalab-2.0'
order by e->>'uid',ravemap_quality_private.safe_timestamp_v369(e->>'updatedAt') desc
on conflict(uid) do update set source_updated=excluded.source_updated,payload=excluded.payload,observed_at=now() where excluded.source_updated>=transverse_raw_v400.source_updated;
get diagnostics n=row_count;
update ravemap_quality_private.transverse_state_v400 set cursor=p_after,watermark=case when p_after is null then window_end-interval '5 minutes' else watermark end,window_start=case when p_after is null then null else window_start end,window_end=case when p_after is null then null else window_end end,last_success=now(),last_http=p_http,last_total=p_total,last_received=jsonb_array_length(p_events),last_error=null,lease=null,lease_until=null where id=1;
return jsonb_build_object('status','success','saved',n,'received',jsonb_array_length(p_events));
end if;
update ravemap_quality_private.transverse_state_v400 set last_http=p_http,last_error=left(coalesce(p_error,'invalid_page'),200),lease=null,lease_until=null where id=1;
return jsonb_build_object('status','failed');
end $$;
grant usage on schema ravemap_quality_private to service_role;
grant select,insert,update on ravemap_quality_private.transverse_state_v400,ravemap_quality_private.transverse_quota_v400,ravemap_quality_private.transverse_raw_v400 to service_role;
revoke all on function public.ravemap_transverse_claim_v400(),public.ravemap_transverse_finish_v400(uuid,integer,integer,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.ravemap_transverse_claim_v400(),public.ravemap_transverse_finish_v400(uuid,integer,integer,jsonb,jsonb,text) to service_role;