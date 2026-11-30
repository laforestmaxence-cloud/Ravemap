create function ravemap_quality_private.clermont_time_v380(p jsonb) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare m text[]; d date; expected text; start_ts timestamptz; end_ts timestamptz; months text[]:=array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']; days text[]:=array['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
begin
if p->>'state' is distinct from 'PUBLISHED' or p->>'first_date' is distinct from p->>'last_date' or coalesce(p->>'first_date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then return null;end if;
d:=(p->>'first_date')::date;
expected:=days[extract(dow from d)::int+1]||' '||extract(day from d)::int||case when extract(day from d)=1 then '(er)?' else '' end||' '||months[extract(month from d)::int]||' '||extract(year from d)::int;
m:=regexp_match(lower(trim(p->>'schedule')),'^'||expected||',? (?:de |à partir de )([0-9]{1,2})h([0-9]{2})?(?: à ([0-9]{1,2})h([0-9]{2})?)?[.]?$');
if m is null then return null;end if;
start_ts:=(d+make_time(m[2]::int,coalesce(m[3],'0')::int,0)) at time zone 'Europe/Paris';
if m[4] is not null then end_ts:=(d+make_time(m[4]::int,coalesce(m[5],'0')::int,0)) at time zone 'Europe/Paris';end if;
if start_ts<=now() or end_ts<=start_ts then return null;end if;
return jsonb_build_object('start_at',start_ts,'end_at',end_ts);
exception when others then return null;
end $$;
revoke all on function ravemap_quality_private.clermont_time_v380(jsonb) from public,anon,authenticated;
create view ravemap_quality_private.clermont_candidates_v380 with (security_invoker=true) as select external_id,payload,observed_at,ravemap_quality_private.clermont_time_v380(payload) as timing from ravemap_quality_private.territory_rows_v368 where source_id='clermont' and observed_at>now()-interval '2 days' and ravemap_quality_private.clermont_time_v380(payload) is not null and nullif(trim(payload->>'title'),'') is not null and nullif(trim(payload->>'city'),'') is not null and jsonb_typeof(payload#>'{coordinates,lat}')='number' and jsonb_typeof(payload#>'{coordinates,lon}')='number';
revoke all on ravemap_quality_private.clermont_candidates_v380 from public,anon,authenticated;