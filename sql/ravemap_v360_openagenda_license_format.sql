create or replace function public.ravemap_capture_openagenda_v351(p_agenda bigint,p_events jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare e jsonb; u text; f text; last_f text; n integer:=0; license_id text;
begin
 if p_agenda is null or p_agenda<=0 or jsonb_typeof(p_events) is distinct from 'array' then raise exception 'Invalid observation batch'; end if;
 if jsonb_array_length(p_events)>100 or octet_length(p_events::text)>5000000 then raise exception 'Observation batch too large'; end if;
 for e in select value from jsonb_array_elements(p_events) order by value->>'uid' loop
 u:=e->>'uid';
 license_id:=case jsonb_typeof(e#>'{rights,license}') when 'string' then lower(btrim(e#>>'{rights,license}')) when 'object' then lower(btrim(e#>>'{rights,license,id}')) else null end;
 if jsonb_typeof(e) is distinct from 'object' or u is null or length(u) not between 1 and 100 or license_id is distinct from 'etalab-2.0' then continue; end if;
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