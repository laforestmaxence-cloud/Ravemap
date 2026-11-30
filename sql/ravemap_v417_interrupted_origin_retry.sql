create or replace function public.ravemap_origin_claim_v413() returns jsonb language plpgsql security invoker set search_path='' as $$
declare r record;t uuid:=gen_random_uuid();d date:=(now() at time zone 'Europe/Paris')::date;
begin
if not pg_try_advisory_xact_lock(413413) then return null;end if;
if (select count(*) from ravemap_quality_private.origin_checks_v413 where attempted_at>=d::timestamp at time zone 'Europe/Paris')+(select count(*) from ravemap_quality_private.origin_retry_history_v415 where attempted_at>=d::timestamp at time zone 'Europe/Paris')>=100 then return null;end if;
select q.uid,q.payload#>>'{originAgenda,uid}' agenda into r
from ravemap_quality_private.origin_checks_v413 c join ravemap_quality_private.transverse_review_v402 q on q.uid=c.uid
where not c.verified and (c.http is null or c.http=0 or c.http=429 or c.http between 500 and 599) and c.attempted_at<=now()-interval '10 minutes'
and (select count(*) from ravemap_quality_private.origin_retry_history_v415 h where h.uid=c.uid)<2
and q.payload#>>'{rights,license,id}' is distinct from 'etalab-2.0' and q.uid~'^[0-9]+$' and q.payload#>>'{originAgenda,uid}'~'^[0-9]+$' and ravemap_quality_private.leisure_exclusion_v406(q.payload) is null
order by (q.uid='12795065') desc,c.attempted_at,q.uid limit 1 for update of c skip locked;
if not found then
select q.uid,q.payload#>>'{originAgenda,uid}' agenda into r from ravemap_quality_private.transverse_review_v402 q where q.payload#>>'{rights,license,id}' is distinct from 'etalab-2.0' and q.uid~'^[0-9]+$' and q.payload#>>'{originAgenda,uid}'~'^[0-9]+$' and not exists(select 1 from ravemap_quality_private.origin_checks_v413 c where c.uid=q.uid) and ravemap_quality_private.leisure_exclusion_v406(q.payload) is null order by q.observed_at,q.uid limit 1;
end if;
if not found then return null;end if;
insert into ravemap_quality_private.transverse_quota_v400(day,reserved) values(d,100) on conflict(day) do update set reserved=ravemap_quality_private.transverse_quota_v400.reserved+100 where ravemap_quality_private.transverse_quota_v400.reserved<=89900;
if not found then return null;end if;
insert into ravemap_quality_private.origin_retry_history_v415 select c.uid,c.attempted_at,to_jsonb(c)-'token' from ravemap_quality_private.origin_checks_v413 c where c.uid=r.uid;
insert into ravemap_quality_private.origin_checks_v413(uid,agenda_uid,token) values(r.uid,r.agenda,t) on conflict(uid) do update set token=excluded.token,agenda_uid=excluded.agenda_uid,attempted_at=now(),http=null,verified=false,proof=null,diagnostic=null;
return jsonb_build_object('uid',r.uid,'agenda',r.agenda,'token',t);end $$;
revoke all on function public.ravemap_origin_claim_v413() from public,anon,authenticated;
grant execute on function public.ravemap_origin_claim_v413() to service_role;
create index if not exists origin_interrupted_v417 on ravemap_quality_private.origin_checks_v413(attempted_at,uid) where not verified and (http is null or http=0 or http=429 or http between 500 and 599);