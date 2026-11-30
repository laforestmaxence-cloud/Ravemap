create table ravemap_quality_private.origin_checks_v413(uid text primary key,agenda_uid text not null,token uuid not null,attempted_at timestamptz not null default now(),http integer,verified boolean not null default false,proof jsonb);
alter table ravemap_quality_private.origin_checks_v413 enable row level security;
revoke all on ravemap_quality_private.origin_checks_v413 from public,anon,authenticated;
grant select,insert,update on ravemap_quality_private.origin_checks_v413 to service_role;
create or replace function public.ravemap_origin_claim_v413() returns jsonb language plpgsql security invoker set search_path='' as $$ declare r record;t uuid:=gen_random_uuid();d date:=(now() at time zone 'Europe/Paris')::date;begin
perform pg_advisory_xact_lock(413413);
if (select count(*) from ravemap_quality_private.origin_checks_v413 where attempted_at>=d::timestamp at time zone 'Europe/Paris')>=100 then return null;end if;
select q.uid,q.payload#>>'{originAgenda,uid}' agenda into r from ravemap_quality_private.transverse_review_v402 q where q.payload#>>'{rights,license,id}' is distinct from 'etalab-2.0' and q.uid~'^[0-9]+$' and q.payload#>>'{originAgenda,uid}'~'^[0-9]+$' and ravemap_quality_private.leisure_exclusion_v406(q.payload) is null and not exists(select 1 from ravemap_quality_private.origin_checks_v413 c where c.uid=q.uid) order by q.observed_at,q.uid limit 1;
if not found then return null;end if;
insert into ravemap_quality_private.transverse_quota_v400(day,reserved) values(d,100) on conflict(day) do update set reserved=ravemap_quality_private.transverse_quota_v400.reserved+100 where ravemap_quality_private.transverse_quota_v400.reserved<=89900;
if not found then return null;end if;
insert into ravemap_quality_private.origin_checks_v413(uid,agenda_uid,token) values(r.uid,r.agenda,t);
return jsonb_build_object('uid',r.uid,'agenda',r.agenda,'token',t);end $$;
create or replace function public.ravemap_origin_finish_v413(p_token uuid,p_http integer,p_event jsonb) returns boolean language plpgsql security invoker set search_path='' as $$ declare c record;q record;ok boolean:=false;begin
select * into c from ravemap_quality_private.origin_checks_v413 where token=p_token and http is null for update;if not found then return false;end if;
select * into q from ravemap_quality_private.transverse_review_v402 where uid=c.uid for update;
ok:=coalesce(p_http=200 and p_event->>'uid'=c.uid and p_event#>>'{originAgenda,uid}'=c.agenda_uid and p_event#>>'{rights,license,id}'='etalab-2.0' and nullif(trim(p_event#>>'{rights,licensor,name}'),'') is not null and p_event#>>'{rights,publisher,agendaUid}'=c.agenda_uid and p_event->>'canonicalUrl'=q.payload->>'canonicalUrl' and p_event->>'updatedAt'=q.payload->>'updatedAt',false);
update ravemap_quality_private.origin_checks_v413 set http=p_http,verified=ok,proof=case when ok then jsonb_build_object('rights',p_event->'rights','updatedAt',p_event->>'updatedAt','canonicalUrl',p_event->>'canonicalUrl') else null end where uid=c.uid;
return ok;end $$;
revoke all on function public.ravemap_origin_claim_v413(),public.ravemap_origin_finish_v413(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_origin_claim_v413(),public.ravemap_origin_finish_v413(uuid,integer,jsonb) to service_role;
grant execute on function ravemap_quality_private.leisure_exclusion_v406(jsonb) to service_role;