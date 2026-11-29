create table ravemap_quality_private.datatourisme_changes_v355 (
 observation_id bigint primary key references ravemap_quality_private.datatourisme_raw_v354(id) on delete cascade,
 previous_id bigint not null references ravemap_quality_private.datatourisme_raw_v354(id) on delete cascade,
 changed_fields jsonb not null,
 detected_at timestamptz not null default clock_timestamp()
);
alter table ravemap_quality_private.datatourisme_changes_v355 enable row level security;
revoke all on ravemap_quality_private.datatourisme_changes_v355 from public,anon,authenticated;
grant insert,select on ravemap_quality_private.datatourisme_changes_v355 to service_role;
create index datatourisme_raw_v355_history_idx on ravemap_quality_private.datatourisme_raw_v354(poi_uri,id desc);
create function ravemap_quality_private.record_datatourisme_change_v355() returns trigger language plpgsql security invoker set search_path='' as $$
declare prev ravemap_quality_private.datatourisme_raw_v354%rowtype; changes jsonb;
begin
 select * into prev from ravemap_quality_private.datatourisme_raw_v354 where poi_uri=new.poi_uri and id<new.id order by id desc limit 1;
 if not found then return new; end if;
 select coalesce(jsonb_object_agg(k,jsonb_build_object('before',prev.payload->k,'after',new.payload->k)),'{}'::jsonb) into changes
 from (select jsonb_object_keys(prev.payload) as k union select jsonb_object_keys(new.payload)) keys
 where prev.payload->k is distinct from new.payload->k;
 if changes<>'{}'::jsonb then
 insert into ravemap_quality_private.datatourisme_changes_v355(observation_id,previous_id,changed_fields) values(new.id,prev.id,changes) on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function ravemap_quality_private.record_datatourisme_change_v355() from public,anon,authenticated;
grant execute on function ravemap_quality_private.record_datatourisme_change_v355() to service_role;
create trigger ravemap_datatourisme_changes_v355 after insert on ravemap_quality_private.datatourisme_raw_v354 for each row execute function ravemap_quality_private.record_datatourisme_change_v355();
alter table ravemap_quality_private.datatourisme_raw_v354 drop constraint datatourisme_raw_v354_poi_uri_fingerprint_key;
create or replace function public.ravemap_capture_datatourisme_v354(p_rows jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare x jsonb; u text; producer_name text; updated_text text; updated_date date; n integer:=0; f text; last_f text;
begin
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid observations'; end if;
 if jsonb_array_length(p_rows)>50 or octet_length(p_rows::text)>5000000 then raise exception 'Observation batch too large'; end if;
 if not exists(select 1 from public.ravemap_v273_feeds where id='datatourisme-public' and enabled and license='etalab-2.0' and endpoint='https://tabular-api.data.gouv.fr/api/resources/2c6023f2-ffce-4c1a-9728-bdc020e463b5/data/') then raise exception 'Feed disabled or unverified'; end if;
 for x in select value from jsonb_array_elements(p_rows) order by value->>'URI_ID_du_POI' loop
 u:=x->>'URI_ID_du_POI'; producer_name:=btrim(x->>'Createur_de_la_donnee'); updated_text:=x->>'Date_de_mise_a_jour';
 if jsonb_typeof(x) is distinct from 'object' or u is null or u !~ '^https://data[.]datatourisme[.]fr/[0-9]+/[a-f0-9-]+$' or coalesce(producer_name,'')='' or updated_text is null or updated_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then continue; end if;
 begin updated_date:=updated_text::date; exception when datetime_field_overflow or invalid_datetime_format then continue; end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('datatourisme:'||u,0));
 f:=md5(x::text);
 select fingerprint into last_f from ravemap_quality_private.datatourisme_raw_v354 where poi_uri=u order by id desc limit 1;
 if last_f is distinct from f then
 insert into ravemap_quality_private.datatourisme_raw_v354(poi_uri,producer,source_updated,payload,fingerprint) values(u,producer_name,updated_date,x,f);
 n:=n+1;
 end if;
 end loop;
 return n;
end $$;
revoke all on function public.ravemap_capture_datatourisme_v354(jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_capture_datatourisme_v354(jsonb) to service_role;