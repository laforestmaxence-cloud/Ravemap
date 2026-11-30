create table ravemap_quality_private.nice_complete_cycle_v383(captured_at timestamptz primary key,resource_count integer not null check(resource_count>0));
alter table ravemap_quality_private.nice_complete_cycle_v383 enable row level security;
revoke all on ravemap_quality_private.nice_complete_cycle_v383 from public,anon,authenticated;
create function ravemap_quality_private.nice_complete_v383(j jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare n integer;
begin
if jsonb_typeof(j->'objetsTouristiques') is distinct from 'array' then return false;end if;
n:=jsonb_array_length(j->'objetsTouristiques');
if n=0 or n>5000 or coalesce(j->>'numFound','') !~ '^[0-9]+$' then return false;end if;
return (j->>'numFound')::integer=n and (select count(distinct a->>'id')=n and coalesce(bool_and(coalesce(a->>'id','') ~ '^[0-9]+$'),false) from jsonb_array_elements(j->'objetsTouristiques') a);
exception when others then return false;end $$;
revoke all on function ravemap_quality_private.nice_complete_v383(jsonb) from public,anon,authenticated;
create function ravemap_quality_private.reconcile_nice_v383() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
perform pg_catalog.pg_advisory_xact_lock(726391::bigint);
with latest as (select * from ravemap_quality_private.nice_complete_cycle_v383 order by captured_at desc limit 1)
update public.events e set publication_status='review',visibility='private',attribute_provenance=e.attribute_provenance||jsonb_build_object('nice_review_v383',jsonb_build_object('reason','source_missing_or_changed','observed_at',l.captured_at))
from latest l where e.attribute_provenance#>>'{nice_details,method}'='nice_v382' and e.verification='official_source' and not e.classification_locked and e.publication_status='published' and e.start_at>now() and l.captured_at>e.checked_at and not exists(select 1 from ravemap_quality_private.nice_candidates_v382 c where c.external_id=e.attribute_provenance#>>'{nice_details,external_id}' and c.period->>'id'=e.attribute_provenance#>>'{nice_details,period_id}' and c.observed_at>=l.captured_at and c.payload->>'title'=e.title and (c.timing->>'start_at')::timestamptz=e.start_at and (c.timing->>'end_at')::timestamptz is not distinct from e.end_at);
get diagnostics n=row_count;return n;
end $$;
revoke all on function ravemap_quality_private.reconcile_nice_v383() from public,anon,authenticated;
create function ravemap_quality_private.run_nice_v383() returns jsonb language plpgsql security invoker set search_path='' as $$declare n integer;m integer;begin n:=ravemap_quality_private.reconcile_nice_v383();m:=ravemap_quality_private.publish_nice_v382();return jsonb_build_object('review',n,'published',m);end $$;
revoke all on function ravemap_quality_private.run_nice_v383() from public,anon,authenticated;
CREATE OR REPLACE FUNCTION ravemap_quality_private.sync_nice_v380()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare s record; h record; j jsonb; u text; n integer:=0; req bigint;
begin
select * into s from ravemap_quality_private.nice_sync_v380 where id=1 for update skip locked;
if not found then return 0;end if;
if s.request_id is not null then
select status_code,content,timed_out into h from net._http_response where id=s.request_id;
if not found and s.requested_at>now()-interval '10 minutes' then return 0;end if;
if not found or h.status_code is distinct from 200 or h.timed_out is true or length(h.content)>10000000 then update ravemap_quality_private.nice_sync_v380 set request_id=null,phase='metadata',last_status='http_error' where id=1;return 0;end if;
begin
j:=h.content::jsonb;
if s.phase='metadata' then
u:=replace(j#>>'{result,url}','http://','https://');
if j->>'success' is distinct from 'true' or j#>>'{result,id}' is distinct from '4d57cbed-521f-44be-a2e4-da313cddd089' or u is null or u !~ '^https://opendata[.]nicecotedazur[.]org/data/storage/f/[0-9TZ:.-]+/events-public[.]json$' then raise exception 'invalid metadata';end if;
select net.http_get(u,timeout_milliseconds:=30000) into req;
update ravemap_quality_private.nice_sync_v380 set phase='file',request_id=req,requested_at=now() where id=1;return 0;
end if;
if jsonb_typeof(j->'objetsTouristiques') is distinct from 'array' or jsonb_array_length(j->'objetsTouristiques')>5000 then raise exception 'invalid file';end if;
insert into ravemap_quality_private.territory_rows_v368(source_id,external_id,payload,observed_at)
select distinct on (x->>'id') 'nice',x->>'id',jsonb_build_object('title',x#>'{nom,libelleFr}','state',x->'state','producer',x#>'{gestion,membreProprietaire,nom}','updated',x#>'{gestion,dateModification}','city',x#>'{localisation,adresse,commune,nom}','commune_code',x#>'{localisation,adresse,commune,code}','coordinates',x#>'{localisation,geolocalisation,geoJson,coordinates}','address',x#>'{localisation,adresse,adresse1}','venue',x#>'{localisation,adresse,nomDuLieu}','schedule',x#>'{ouverture,periodeEnClair,libelleFr}','periods',(select coalesce(jsonb_agg(jsonb_build_object('id',q->'identifiant','first_date',q->'dateDebut','last_date',q->'dateFin','start',q->'horaireOuverture','end',q->'horaireFermeture','type',q->'type','annual',q->'tousLesAns')),'[]'::jsonb) from jsonb_array_elements(case when jsonb_typeof(x#>'{ouverture,periodesOuvertures}')='array' then x#>'{ouverture,periodesOuvertures}' else '[]'::jsonb end) q)),now()
from jsonb_array_elements(j->'objetsTouristiques') x where x->>'type'='FETE_ET_MANIFESTATION' and x->>'state'='PUBLISHED' and x->>'id' ~ '^[0-9]{1,20}$' order by x->>'id'
on conflict(source_id,external_id) do update set payload=excluded.payload,observed_at=excluded.observed_at;
get diagnostics n=row_count;
if ravemap_quality_private.nice_complete_v383(j) then insert into ravemap_quality_private.nice_complete_cycle_v383 values(now(),jsonb_array_length(j->'objetsTouristiques')) on conflict do nothing;end if;
update ravemap_quality_private.nice_sync_v380 set phase='metadata',request_id=null,last_status='success',last_success_at=now() where id=1;return n;
exception when others then update ravemap_quality_private.nice_sync_v380 set phase='metadata',request_id=null,last_status='invalid_response' where id=1;return 0;end;
end if;
if s.last_success_at>now()-interval '24 hours' then return 0;end if;
select net.http_post('https://opendata.nicecotedazur.org/data/api/3/action/resource_show',body:=jsonb_build_object('id','4d57cbed-521f-44be-a2e4-da313cddd089'),headers:='{"Content-Type":"application/json"}'::jsonb,timeout_milliseconds:=15000) into req;
update ravemap_quality_private.nice_sync_v380 set phase='metadata',request_id=req,requested_at=now() where id=1;return 0;
end $function$;
revoke all on function ravemap_quality_private.sync_nice_v380() from public,anon,authenticated;
select cron.schedule('ravemap-v383-nice-publish','6-59/10 * * * *','select ravemap_quality_private.run_nice_v383();');