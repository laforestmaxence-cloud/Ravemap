create table ravemap_quality_private.datatourisme_raw_v354 (
 id bigint generated always as identity primary key,
 poi_uri text not null,
 producer text not null,
 source_updated date not null,
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 fingerprint text not null,
 observed_at timestamptz not null default clock_timestamp(),
 license text not null default 'etalab-2.0' check(license='etalab-2.0'),
 unique(poi_uri,fingerprint)
);
alter table ravemap_quality_private.datatourisme_raw_v354 enable row level security;
revoke all on ravemap_quality_private.datatourisme_raw_v354 from public,anon,authenticated;
grant insert,select on ravemap_quality_private.datatourisme_raw_v354 to service_role;
grant usage on sequence ravemap_quality_private.datatourisme_raw_v354_id_seq to service_role;
create function public.ravemap_capture_datatourisme_v354(p_rows jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare x jsonb; u text; producer_name text; updated_text text; updated_date date; n integer:=0; inserted integer;
begin
 if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'Invalid observations'; end if;
 if jsonb_array_length(p_rows)>50 or octet_length(p_rows::text)>5000000 then raise exception 'Observation batch too large'; end if;
 if not exists(select 1 from public.ravemap_v273_feeds where id='datatourisme-public' and enabled and license='etalab-2.0' and endpoint='https://tabular-api.data.gouv.fr/api/resources/2c6023f2-ffce-4c1a-9728-bdc020e463b5/data/') then raise exception 'Feed disabled or unverified'; end if;
 for x in select value from jsonb_array_elements(p_rows) loop
 u:=x->>'URI_ID_du_POI'; producer_name:=btrim(x->>'Createur_de_la_donnee'); updated_text:=x->>'Date_de_mise_a_jour';
 if jsonb_typeof(x) is distinct from 'object' or u is null or u !~ '^https://data[.]datatourisme[.]fr/[0-9]+/[a-f0-9-]+$' or coalesce(producer_name,'')='' or updated_text is null or updated_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then continue; end if;
 begin updated_date:=updated_text::date; exception when datetime_field_overflow or invalid_datetime_format then continue; end;
 insert into ravemap_quality_private.datatourisme_raw_v354(poi_uri,producer,source_updated,payload,fingerprint) values(u,producer_name,updated_date,x,md5(x::text)) on conflict do nothing;
 get diagnostics inserted=row_count; n:=n+inserted;
 end loop;
 return n;
end $$;
revoke all on function public.ravemap_capture_datatourisme_v354(jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_capture_datatourisme_v354(jsonb) to service_role;