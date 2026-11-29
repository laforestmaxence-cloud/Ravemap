create table ravemap_quality_private.openagenda_changes_v352 (
 observation_id bigint primary key references ravemap_quality_private.openagenda_raw_v351(id) on delete cascade,
 previous_id bigint not null references ravemap_quality_private.openagenda_raw_v351(id) on delete cascade,
 changed_fields jsonb not null, detected_at timestamptz not null default clock_timestamp()
);
alter table ravemap_quality_private.openagenda_changes_v352 enable row level security;
revoke all on ravemap_quality_private.openagenda_changes_v352 from public,anon,authenticated;
grant insert,select on ravemap_quality_private.openagenda_changes_v352 to service_role;
create index openagenda_raw_v352_history_idx on ravemap_quality_private.openagenda_raw_v351(agenda_uid,event_uid,id desc);
create function ravemap_quality_private.record_change_v352() returns trigger language plpgsql security invoker set search_path='' as $$
declare prev ravemap_quality_private.openagenda_raw_v351%rowtype; changes jsonb;
begin
 select * into prev from ravemap_quality_private.openagenda_raw_v351 where agenda_uid=new.agenda_uid and event_uid=new.event_uid and id<new.id order by id desc limit 1;
 if not found then return new; end if;
 select coalesce(jsonb_object_agg(k,jsonb_build_object('before',prev.payload->k,'after',new.payload->k)),'{}'::jsonb) into changes
 from unnest(array['title','description','longDescription','timings','nextTiming','location','status','state','conditions','registration','pricing','price','accessibility','attendanceMode','canonicalUrl']) k
 where prev.payload->k is distinct from new.payload->k;
 if changes<>'{}'::jsonb then
 insert into ravemap_quality_private.openagenda_changes_v352(observation_id,previous_id,changed_fields) values(new.id,prev.id,changes) on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function ravemap_quality_private.record_change_v352() from public,anon,authenticated;
grant execute on function ravemap_quality_private.record_change_v352() to service_role;
create trigger ravemap_openagenda_changes_v352 after insert on ravemap_quality_private.openagenda_raw_v351 for each row execute function ravemap_quality_private.record_change_v352();
-- Preserve the sequence of changes including a return to a former payload.
alter table ravemap_quality_private.openagenda_raw_v351 drop constraint openagenda_raw_v351_agenda_uid_event_uid_fingerprint_key;
create or replace function public.ravemap_capture_openagenda_v351(p_agenda bigint,p_events jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare e jsonb; u text; f text; last_f text; n integer:=0;
begin
 if p_agenda is null or p_agenda<=0 or jsonb_typeof(p_events) is distinct from 'array' then raise exception 'Invalid observation batch'; end if;
 if jsonb_array_length(p_events)>100 or octet_length(p_events::text)>5000000 then raise exception 'Observation batch too large'; end if;
 for e in select value from jsonb_array_elements(p_events) order by value->>'uid' loop
 u:=e->>'uid';
 if jsonb_typeof(e) is distinct from 'object' or u is null or length(u) not between 1 and 100 or e#>>'{rights,license,id}' is distinct from 'etalab-2.0' then continue; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('openagenda:'||p_agenda::text||':'||u,0));
 f:=md5(e::text);
 select fingerprint into last_f from ravemap_quality_private.openagenda_raw_v351 where agenda_uid=p_agenda and event_uid=u order by id desc limit 1;
 if last_f is distinct from f then
 insert into ravemap_quality_private.openagenda_raw_v351(agenda_uid,event_uid,payload,fingerprint) values(p_agenda,u,e,f);
 n:=n+1;
 end if;
 end loop;
 return n;
end $$;
revoke all on function public.ravemap_capture_openagenda_v351(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_capture_openagenda_v351(bigint,jsonb) to service_role;