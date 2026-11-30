-- DRAFT ONLY. Requires V42.8 and V42.9/01. No production execution.
-- Conservative field protection: skip organizer-confirmed and locked events entirely.
create or replace function ravemap_quality_private.manual_guard_v429(p_event uuid) returns boolean language sql stable security invoker set search_path='' as $$
select coalesce((select e.verification is distinct from 'organizer_confirmed' and not coalesce(e.classification_locked,true)
and e.classification_details->>'manual_review' is distinct from 'true'
and not exists(select 1 from public.event_genres g where g.event_id=e.id and g.assignment_method='manual')
and not exists(select 1 from public.event_subcategories g where g.event_id=e.id and g.assignment_method='manual')
and not exists(select 1 from public.event_interests g where g.event_id=e.id and g.assignment_method='manual')
and not exists(select 1 from jsonb_each(coalesce(e.attribute_provenance,'{}'::jsonb)) a where a.value->>'method' in ('manual','organizer_confirmed') or a.value->>'assignment_method'='manual')
from public.events e where e.id=p_event),false)
$$;
revoke all on function ravemap_quality_private.manual_guard_v429(uuid) from public,anon,authenticated;
create or replace function ravemap_quality_private.snapshot_v429(p_event uuid) returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('category_id',e.category_id,'classification_review_required',e.classification_review_required,'classification_version',e.classification_version,'classified_at',e.classified_at,'classification_details',e.classification_details,'price_min',e.price_min,'price_max',e.price_max,'currency_code',e.currency_code,'attribute_provenance',e.attribute_provenance,'updated_at',e.updated_at)
from public.events e where e.id=p_event
$$;
revoke all on function ravemap_quality_private.snapshot_v429(uuid) from public,anon,authenticated;
create or replace function ravemap_quality_private.process_one_v429(p_event uuid,p_expected text) returns text language plpgsql security invoker set search_path='' as $$
declare f text;b jsonb;a jsonb;
begin
if not exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return 'disabled';end if;
if not pg_try_advisory_xact_lock(726391) then raise exception 'busy' using errcode='55P03';end if;
perform 1 from public.events where id=p_event for update nowait;
if not found then return 'missing';end if;
f:=ravemap_quality_private.fingerprint_v429(p_event);
if f is null then return 'unverified';end if;
if f is distinct from p_expected then return 'changed';end if;
if not ravemap_quality_private.manual_guard_v429(p_event) then return 'protected';end if;
if exists(select 1 from ravemap_quality_private.economy_done_v429 where event_id=p_event and fingerprint=f) then return 'already_done';end if;
b:=ravemap_quality_private.snapshot_v429(p_event);
perform ravemap_quality_private.classify_one_v428(p_event);
-- Do not infer price ownership from null prices. Only enrich absent provenance or refresh
-- a previously machine-owned price whose current values still match its recorded values.
if exists(select 1 from public.events e where e.id=p_event and ((e.price_min is null and e.price_max is null and not coalesce(e.attribute_provenance,'{}'::jsonb)?'price_v411' and not coalesce(e.attribute_provenance,'{}'::jsonb)?'price_min' and not coalesce(e.attribute_provenance,'{}'::jsonb)?'price_max') or (e.attribute_provenance#>>'{price_v411,method}'='exact_conditions_fr' and e.price_min is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,min}')::numeric and e.price_max is not distinct from (e.attribute_provenance#>>'{price_v411,parsed,max}')::numeric))) then
perform ravemap_quality_private.price_one_v428(p_event);
end if;
if exists(select 1 from public.events e where e.id=p_event and (not coalesce(e.attribute_provenance,'{}'::jsonb)?'transverse_tags_v409' or e.attribute_provenance#>>'{transverse_tags_v409,method}'='transverse_v409')) then perform ravemap_quality_private.tags_one_v428(p_event);end if;
if ravemap_quality_private.fingerprint_v429(p_event) is distinct from f then raise exception 'source changed' using errcode='40001';end if;
a:=ravemap_quality_private.snapshot_v429(p_event);
if a is distinct from b then insert into ravemap_quality_private.economy_undo_v429(event_id,before_fields,after_fields) values(p_event,b,a);end if;
insert into ravemap_quality_private.economy_done_v429(event_id,fingerprint) values(p_event,f) on conflict(event_id) do update set fingerprint=excluded.fingerprint,processed_at=now();
return 'done';
end $$;
revoke all on function ravemap_quality_private.process_one_v429(uuid,text) from public,anon,authenticated;
-- Individual rollback, disabled worker required. Full tracked snapshot CAS prevents reverting later edits.
create or replace function ravemap_quality_private.undo_one_v429(p_journal bigint) returns boolean language plpgsql security invoker set search_path='' as $$
declare j record;b jsonb;
begin
if exists(select 1 from ravemap_quality_private.economy_control_v428 where id and enabled) then return false;end if;
if not pg_try_advisory_xact_lock(726391) then return false;end if;
select * into j from ravemap_quality_private.economy_undo_v429 where id=p_journal and reverted_at is null for update nowait;
if not found then return false;end if;
perform 1 from public.events where id=j.event_id for update nowait;
if not found or not ravemap_quality_private.manual_guard_v429(j.event_id) or ravemap_quality_private.snapshot_v429(j.event_id) is distinct from j.after_fields then return false;end if;
b:=j.before_fields;
update public.events e set category_id=b->>'category_id',classification_review_required=(b->>'classification_review_required')::boolean,classification_version=(b->>'classification_version')::integer,classified_at=(b->>'classified_at')::timestamptz,classification_details=nullif(b->'classification_details','null'::jsonb),price_min=(b->>'price_min')::numeric,price_max=(b->>'price_max')::numeric,currency_code=b->>'currency_code',attribute_provenance=nullif(b->'attribute_provenance','null'::jsonb) where e.id=j.event_id;
update ravemap_quality_private.economy_undo_v429 set reverted_at=now() where id=p_journal;
-- Keep completion fingerprint to prevent immediately undoing the rollback on unchanged input.
return true;
end $$;
revoke all on function ravemap_quality_private.undo_one_v429(bigint) from public,anon,authenticated;
