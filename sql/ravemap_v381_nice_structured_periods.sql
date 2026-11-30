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
update ravemap_quality_private.nice_sync_v380 set phase='metadata',request_id=null,last_status='success',last_success_at=now() where id=1;return n;
exception when others then update ravemap_quality_private.nice_sync_v380 set phase='metadata',request_id=null,last_status='invalid_response' where id=1;return 0;end;
end if;
if s.last_success_at>now()-interval '24 hours' then return 0;end if;
select net.http_post('https://opendata.nicecotedazur.org/data/api/3/action/resource_show',body:=jsonb_build_object('id','4d57cbed-521f-44be-a2e4-da313cddd089'),headers:='{"Content-Type":"application/json"}'::jsonb,timeout_milliseconds:=15000) into req;
update ravemap_quality_private.nice_sync_v380 set phase='metadata',request_id=req,requested_at=now() where id=1;return 0;
end $function$;
revoke all on function ravemap_quality_private.sync_nice_v380() from public,anon,authenticated;
update ravemap_quality_private.nice_sync_v380 set phase='file',request_id=1377,requested_at=now() where id=1 and request_id is null and exists(select 1 from net._http_response where id=1377 and status_code=200);
select ravemap_quality_private.sync_nice_v380();