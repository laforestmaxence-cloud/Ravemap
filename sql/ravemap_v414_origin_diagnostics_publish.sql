alter table ravemap_quality_private.origin_checks_v413 add column diagnostic jsonb;
create or replace function public.ravemap_origin_finish_v413(p_token uuid,p_http integer,p_event jsonb) returns boolean language plpgsql security invoker set search_path='' as $$
declare c record;q record;ok boolean:=false;diag jsonb;j jsonb;ts timestamptz;begin
perform pg_advisory_xact_lock(726391);
select * into c from ravemap_quality_private.origin_checks_v413 where token=p_token and http is null for update;if not found then return false;end if;
select * into q from ravemap_quality_private.transverse_review_v402 where uid=c.uid for update;
ts:=ravemap_quality_private.safe_timestamp_v369(p_event->>'updatedAt');
diag:=jsonb_build_object('http_ok',p_http=200,'uid_match',coalesce(p_event->>'uid'=c.uid,false),'agenda_match',coalesce(p_event#>>'{originAgenda,uid}'=c.agenda_uid,false),'license_id',p_event#>>'{rights,license,id}','licensor_present',nullif(trim(p_event#>>'{rights,licensor,name}'),'') is not null,'publisher_match',coalesce(p_event#>>'{rights,publisher,agendaUid}'=c.agenda_uid,false),'url_match',coalesce(p_event->>'canonicalUrl'=q.payload->>'canonicalUrl',false),'version_match',coalesce(ts=ravemap_quality_private.safe_timestamp_v369(q.payload->>'updatedAt'),false));
ok:=coalesce(p_http=200 and p_event->>'uid'=c.uid and p_event#>>'{originAgenda,uid}'=c.agenda_uid and p_event#>>'{rights,license,id}'='etalab-2.0' and nullif(trim(p_event#>>'{rights,licensor,name}'),'') is not null and p_event#>>'{rights,publisher,agendaUid}'=c.agenda_uid and p_event->>'canonicalUrl'=q.payload->>'canonicalUrl' and ts=ravemap_quality_private.safe_timestamp_v369(q.payload->>'updatedAt') and q.payload#>>'{rights,license,id}' is null,false);
update ravemap_quality_private.origin_checks_v413 set http=p_http,verified=ok,diagnostic=diag,proof=case when ok then jsonb_build_object('rights',p_event->'rights','updatedAt',p_event->>'updatedAt','canonicalUrl',p_event->>'canonicalUrl') else null end where uid=c.uid;
if ok then
j:=jsonb_set(q.payload,'{rights}',p_event->'rights',true);
insert into ravemap_quality_private.transverse_raw_v400(uid,source_updated,payload,observed_at) values(c.uid,ts,j,now()) on conflict(uid) do update set source_updated=excluded.source_updated,payload=excluded.payload,observed_at=excluded.observed_at where ravemap_quality_private.transverse_raw_v400.source_updated<=excluded.source_updated;
if found then update ravemap_quality_private.transverse_review_v402 set payload=j,observed_at=now() where uid=c.uid;end if;
end if;
return ok;end $$;
grant execute on function ravemap_quality_private.safe_timestamp_v369(text) to service_role;
revoke all on function public.ravemap_origin_finish_v413(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_origin_finish_v413(uuid,integer,jsonb) to service_role;