create function ravemap_quality_private.nice_time_v382(q jsonb) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare st timestamptz; en timestamptz; d date;
begin
if q->>'type' is distinct from 'OUVERTURE_TOUS_LES_JOURS' or q->>'annual' is distinct from 'false' or q->>'first_date' is distinct from q->>'last_date' or coalesce(q->>'first_date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or coalesce(q->>'start','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$' then return null;end if;
d:=(q->>'first_date')::date;st:=(d+(q->>'start')::time) at time zone 'Europe/Paris';
if q->>'end' is not null then
if q->>'end' !~ '^([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$' then return null;end if;
en:=(d+(q->>'end')::time) at time zone 'Europe/Paris';if en<st then return null;elsif en=st then en:=null;end if;end if;
if st<=now() then return null;end if;
return jsonb_build_object('start_at',st,'end_at',en);
exception when others then return null;end $$;
revoke all on function ravemap_quality_private.nice_time_v382(jsonb) from public,anon,authenticated;
create view ravemap_quality_private.nice_candidates_v382 with (security_invoker=true) as
select r.external_id,r.payload,r.observed_at,q as period,ravemap_quality_private.nice_time_v382(q) as timing
from ravemap_quality_private.territory_rows_v368 r cross join lateral jsonb_array_elements(case when jsonb_typeof(r.payload->'periods')='array' then r.payload->'periods' else '[]'::jsonb end) q
where r.source_id='nice' and r.observed_at>now()-interval '2 days' and r.payload->>'state'='PUBLISHED' and nullif(trim(r.payload->>'title'),'') is not null and nullif(trim(r.payload->>'city'),'') is not null and coalesce(r.payload->>'schedule','') !~* '(à confirmer|annul|report|sous réserve)' and q->>'id' ~ '^[0-9]+$' and ravemap_quality_private.nice_time_v382(q) is not null and jsonb_typeof(r.payload#>'{coordinates,0}')='number' and jsonb_typeof(r.payload#>'{coordinates,1}')='number';
revoke all on ravemap_quality_private.nice_candidates_v382 from public,anon,authenticated;