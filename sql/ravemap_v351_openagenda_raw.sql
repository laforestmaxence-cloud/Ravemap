create table ravemap_quality_private.openagenda_raw_v351 (
 id bigint generated always as identity primary key,
 agenda_uid bigint not null check(agenda_uid>0),
 event_uid text not null check(length(event_uid) between 1 and 100),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 fingerprint text not null,
 observed_at timestamptz not null default clock_timestamp(),
 unique(agenda_uid,event_uid,fingerprint)
);
alter table ravemap_quality_private.openagenda_raw_v351 enable row level security;
revoke all on ravemap_quality_private.openagenda_raw_v351 from public,anon,authenticated;
grant usage on schema ravemap_quality_private to service_role;
grant insert,select on ravemap_quality_private.openagenda_raw_v351 to service_role;
grant usage on sequence ravemap_quality_private.openagenda_raw_v351_id_seq to service_role;
create function public.ravemap_capture_openagenda_v351(p_agenda bigint,p_events jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 if p_agenda is null or p_agenda<=0 or jsonb_typeof(p_events) is distinct from 'array' then raise exception 'Invalid observation batch'; end if;
 if jsonb_array_length(p_events)>100 or octet_length(p_events::text)>5000000 then raise exception 'Observation batch too large'; end if;
 insert into ravemap_quality_private.openagenda_raw_v351(agenda_uid,event_uid,payload,fingerprint)
 select p_agenda,e->>'uid',e,md5(e::text) from jsonb_array_elements(p_events) e
 where jsonb_typeof(e)='object' and length(e->>'uid') between 1 and 100 and e#>>'{rights,license,id}'='etalab-2.0'
 on conflict do nothing;
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function public.ravemap_capture_openagenda_v351(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_capture_openagenda_v351(bigint,jsonb) to service_role;