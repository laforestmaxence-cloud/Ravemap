create or replace function ravemap_quality_private.clermont_time_v380(p jsonb) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare m text[]; d date; expected text; start_ts timestamptz; end_ts timestamptz; months text[]:=array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']; days text[]:=array['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
begin
if p->>'state' is distinct from 'PUBLISHED' or p->>'first_date' is distinct from p->>'last_date' or coalesce(p->>'first_date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then return null;end if;
d:=(p->>'first_date')::date;
expected:=days[extract(dow from d)::int+1]||' '||extract(day from d)::int||case when extract(day from d)=1 then '(?:er)?' else '' end||' '||months[extract(month from d)::int]||' '||extract(year from d)::int;
m:=regexp_match(lower(trim(p->>'schedule')),'^'||expected||',? (?:de |à partir de )([0-9]{1,2})h([0-9]{2})?(?: à ([0-9]{1,2})h([0-9]{2})?)?[.]?$');
if m is null or m[1] is null then return null;end if;
if m[1]::int>23 or coalesce(m[2],'0')::int>59 or coalesce(m[3],'0')::int>23 or coalesce(m[4],'0')::int>59 then return null;end if;
start_ts:=(d+make_time(m[1]::int,coalesce(m[2],'0')::int,0)) at time zone 'Europe/Paris';
if m[3] is not null then end_ts:=(d+make_time(m[3]::int,coalesce(m[4],'0')::int,0)) at time zone 'Europe/Paris';end if;
if start_ts is null or start_ts<=now() or (end_ts is not null and end_ts<=start_ts) then return null;end if;
return jsonb_build_object('start_at',start_ts,'end_at',end_ts);
exception when others then return null;
end $$;
revoke all on function ravemap_quality_private.clermont_time_v380(jsonb) from public,anon,authenticated;