create table if not exists ravemap_quality_private.origin_retry_history_v415 (uid text not null,attempted_at timestamptz not null,record jsonb not null,primary key(uid,attempted_at));
alter table ravemap_quality_private.origin_retry_history_v415 enable row level security;
revoke all on ravemap_quality_private.origin_retry_history_v415 from public,anon,authenticated;
grant select,insert on ravemap_quality_private.origin_retry_history_v415 to service_role;
create or replace function public.ravemap_origin_claim_v413() returns jsonb language plpgsql security invoker set search_path='' as $$
declare r record;t uuid:=gen_random_uuid();d date:=(now() at time zone 'Europe/Paris')::date;begin
perform pg_advisory_xact_lock(413413);
if (select count(*) from ravemap_quality_private.origin_checks_v413 where attempted_at>=d::timestamp at time zone 'Europe/Paris')+(select count(*) from ravemap_quality_private.origin_retry_history_v415 where attempted_at>=d::timestamp at time zone 'Europe/Paris')>=100 then return null;end if;
select q.uid,q.payload#>>'{originAgenda,uid}' agenda into r from ravemap_quality_private.transverse_review_v402 q left join ravemap_quality_private.origin_checks_v413 c on c.uid=q.uid where q.payload#>>'{rights,license,id}' is distinct from 'etalab-2.0' and q.uid~'^[0-9]+$' and q.payload#>>'{originAgenda,uid}'~'^[0-9]+$' and ravemap_quality_private.leisure_exclusion_v406(q.payload) is null and (c.uid is null or (q.uid='12795065' and c.http=200 and not c.verified and not exists(select 1 from ravemap_quality_private.origin_retry_history_v415 h where h.uid=q.uid))) order by (q.uid='12795065') desc,q.observed_at,q.uid limit 1;
if not found then return null;end if;
insert into ravemap_quality_private.transverse_quota_v400(day,reserved) values(d,100) on conflict(day) do update set reserved=ravemap_quality_private.transverse_quota_v400.reserved+100 where ravemap_quality_private.transverse_quota_v400.reserved<=89900;
if not found then return null;end if;
insert into ravemap_quality_private.origin_retry_history_v415 select c.uid,c.attempted_at,to_jsonb(c)-'token' from ravemap_quality_private.origin_checks_v413 c where c.uid=r.uid;
insert into ravemap_quality_private.origin_checks_v413(uid,agenda_uid,token) values(r.uid,r.agenda,t) on conflict(uid) do update set token=excluded.token,agenda_uid=excluded.agenda_uid,attempted_at=now(),http=null,verified=false,proof=null,diagnostic=null;
return jsonb_build_object('uid',r.uid,'agenda',r.agenda,'token',t);end $$;
revoke all on function public.ravemap_origin_claim_v413() from public,anon,authenticated;
grant execute on function public.ravemap_origin_claim_v413() to service_role;