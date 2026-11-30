-- DRAFT ONLY. Apply after 01–03 in staging. No activation.
create or replace function ravemap_quality_private.fingerprint_v429(p_event uuid) returns text language sql stable security invoker set search_path='' as $$
select md5(jsonb_build_array('rules-v430',e.id,e.title,e.description,e.attribute_provenance#>>'{transverse_v402,uid}',r.source_updated,r.payload,q.payload,e.verification,e.classification_locked,(select jsonb_agg(jsonb_build_array(o.field,o.owner,o.revision) order by o.field) from ravemap_quality_private.economy_field_owner_v430 o where o.event_id=e.id))::text)
from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' join ravemap_quality_private.transverse_review_v402 q on q.uid=r.uid
where e.id=p_event and q.payload=r.payload and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload->>'status'='1' and r.payload#>>'{title,fr}'=e.title and r.payload->>'canonicalUrl'=e.attribute_provenance#>>'{transverse_v402,source_url}'
$$;
revoke all on function ravemap_quality_private.fingerprint_v429(uuid) from public,anon,authenticated;

create or replace function ravemap_quality_private.expand_dirty_v429() returns integer language plpgsql security invoker set search_path='' as $$
declare d record;e record;f text;n int:=0;seen int:=0;
begin
if not exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 0;end if;
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
select * into d from ravemap_quality_private.economy_dirty_v429 order by served_at,uid limit 1 for update skip locked;
if not found then return 0;end if;
for e in select id from public.events where attribute_provenance#>>'{transverse_v402,uid}'=d.uid and (d.cursor_id is null or id>d.cursor_id) order by id limit 5 loop
f:=ravemap_quality_private.fingerprint_v429(e.id);
if f is not null and not exists(select 1 from ravemap_quality_private.economy_done_v429 where event_id=e.id and fingerprint=f) then
perform ravemap_quality_private.enqueue_economy_v428(e.id,f);n:=n+1;
end if;
d.cursor_id:=e.id;seen:=seen+1;
end loop;
if seen<5 then delete from ravemap_quality_private.economy_dirty_v429 where uid=d.uid;
else update ravemap_quality_private.economy_dirty_v429 set cursor_id=d.cursor_id,served_at=clock_timestamp() where uid=d.uid;end if;
return n;
end $$;
revoke all on function ravemap_quality_private.expand_dirty_v429() from public,anon,authenticated;

create or replace function ravemap_quality_private.process_one_v429(p_event uuid,p_expected text) returns text language plpgsql security invoker set search_path='' as $$
declare f text;b jsonb;a jsonb;
begin
if not exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 'disabled';end if;
if not pg_try_advisory_xact_lock(726391) then raise exception 'busy' using errcode='55P03';end if;
perform 1 from public.events where id=p_event for update nowait;
if not found then return 'missing';end if;
if not ravemap_quality_private.lock_source_v430(p_event) then return 'unverified';end if;
f:=ravemap_quality_private.fingerprint_v429(p_event);
if f is null then return 'unverified';end if;
if f is distinct from p_expected then return 'changed';end if;
if not ravemap_quality_private.manual_guard_v429(p_event) then return 'protected';end if;
if exists(select 1 from ravemap_quality_private.economy_done_v429 where event_id=p_event and fingerprint=f) then return 'already_done';end if;
b:=ravemap_quality_private.snapshot_v429(p_event);
if ravemap_quality_private.field_allowed_v430(p_event,'classification') then perform ravemap_quality_private.classify_one_v428(p_event);end if;
-- Do not infer price ownership from null prices. Only enrich absent provenance or refresh
-- a previously machine-owned price whose current values still match its recorded values.
if ravemap_quality_private.field_allowed_v430(p_event,'price') and exists(select 1 from public.events e where e.id=p_event and ((e.price_min is null and e.price_max is null and not coalesce(e.attribute_provenance,'{}'::jsonb)?'price_v411' and not coalesce(e.attribute_provenance,'{}'::jsonb)?'price_min' and not coalesce(e.attribute_provenance,'{}'::jsonb)?'price_max') or (e.attribute_provenance#>>'{price_v411,method}'='exact_conditions_fr' and e.price_min is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,min}')::numeric and e.price_max is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,max}')::numeric))) then
perform ravemap_quality_private.price_one_v428(p_event);
end if;
if ravemap_quality_private.field_allowed_v430(p_event,'tags') and exists(select 1 from public.events e where e.id=p_event and (not coalesce(e.attribute_provenance,'{}'::jsonb)?'transverse_tags_v409' or e.attribute_provenance#>>'{transverse_tags_v409,method}'='transverse_v409')) then perform ravemap_quality_private.tags_one_v428(p_event);end if;
if ravemap_quality_private.fingerprint_v429(p_event) is distinct from f then raise exception 'source changed' using errcode='40001';end if;
a:=ravemap_quality_private.snapshot_v429(p_event);
if a is distinct from b then insert into ravemap_quality_private.economy_undo_v429(event_id,before_fields,after_fields) values(p_event,b,a);end if;
insert into ravemap_quality_private.economy_done_v429(event_id,fingerprint) values(p_event,f) on conflict(event_id) do update set fingerprint=excluded.fingerprint,processed_at=now();
return 'done';
end $$;
revoke all on function ravemap_quality_private.process_one_v429(uuid,text) from public,anon,authenticated;

create or replace function ravemap_quality_private.run_economy_v428() returns integer language plpgsql security invoker set search_path='' as $$
declare j record;n int:=0;code text;outcome text;t timestamptz:=clock_timestamp();f text;
begin
if not exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 0;end if;
if not pg_try_advisory_xact_lock(726391) then return 0;end if;
perform ravemap_quality_private.expand_dirty_v429();
for j in select event_id,source_fingerprint from ravemap_quality_private.economy_queue_v428 where not quarantined and next_attempt_at<=now() order by next_attempt_at,queued_at,event_id limit 5 for update skip locked loop
exit when clock_timestamp()-t>interval '2 seconds';
begin
outcome:=ravemap_quality_private.process_one_v429(j.event_id,j.source_fingerprint);
if outcome in ('done','already_done','missing') then
delete from ravemap_quality_private.economy_queue_v428 where event_id=j.event_id;
if outcome='done' then n:=n+1;end if;
elsif outcome='changed' then
f:=ravemap_quality_private.fingerprint_v429(j.event_id);
if f is not null then perform ravemap_quality_private.enqueue_economy_v428(j.event_id,f);else update ravemap_quality_private.economy_queue_v428 set next_attempt_at=now()+interval '24 hours' where event_id=j.event_id;end if;
elsif outcome in ('protected','unverified') then
update ravemap_quality_private.economy_queue_v428 set next_attempt_at=now()+interval '24 hours',last_error_code=outcome where event_id=j.event_id;
else exit;end if;
exception when others then
get stacked diagnostics code=returned_sqlstate;
if code in ('55P03','40001','40P01') then update ravemap_quality_private.economy_queue_v428 set next_attempt_at=now()+interval '5 minutes',last_error_code=code where event_id=j.event_id;else
update ravemap_quality_private.economy_queue_v428 set attempts=attempts+1,next_attempt_at=now()+interval '30 minutes',quarantined=(attempts>=2),last_error_code=code where event_id=j.event_id;
end if;
end;
end loop;
return n;
end $$;
revoke all on function ravemap_quality_private.run_economy_v428() from public,anon,authenticated;
