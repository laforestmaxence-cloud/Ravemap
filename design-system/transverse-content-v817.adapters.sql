-- V817 offline adapters derived from actual historic V400/V402 RPCs. Existing functions unchanged.
BEGIN;
DO $$ BEGIN IF current_database()<>'ravemap_v817_contract_test' THEN RAISE EXCEPTION 'offline only'; END IF; END $$;
create function ravemap_content_v817.finish_v400(p_token uuid,p_http integer,p_total integer,p_events jsonb,p_after jsonb,p_error text default null) returns jsonb language plpgsql security invoker set search_path='' as $$
declare s ravemap_quality_private.transverse_state_v400%rowtype;n integer:=0; x record;
begin
select * into s from ravemap_quality_private.transverse_state_v400 where id=1 and lease=p_token for update;
if not found then return jsonb_build_object('status','invalid_lease');end if;
if p_http=200 and p_error is null and jsonb_typeof(p_events)='array' and jsonb_array_length(p_events)<=100 and (p_after is null or (jsonb_typeof(p_after)='array' and p_after<>s.cursor and jsonb_array_length(p_after)>0) or (jsonb_typeof(p_after)='array' and s.cursor is null and jsonb_array_length(p_after)>0)) then
FOR x IN
 select distinct on (e->>'uid') e->>'uid' uid,ravemap_quality_private.safe_timestamp_v369(e->>'updatedAt') source_updated,e payload
 from jsonb_array_elements(p_events) e
 where e->>'uid' ~ '^[0-9]{1,20}$' and ravemap_quality_private.safe_timestamp_v369(e->>'updatedAt') is not null and coalesce(e#>>'{rights,license,id}',e#>>'{rights,license}')='etalab-2.0'
 order by e->>'uid',ravemap_quality_private.safe_timestamp_v369(e->>'updatedAt') desc
 LOOP
 IF ravemap_content_v817.put_raw(x.uid,x.source_updated,x.payload,now()) THEN n:=n+1; END IF;
 END LOOP;

update ravemap_quality_private.transverse_state_v400 set cursor=p_after,watermark=case when p_after is null then window_end-interval '5 minutes' else watermark end,window_start=case when p_after is null then null else window_start end,window_end=case when p_after is null then null else window_end end,last_success=now(),last_http=p_http,last_total=p_total,last_received=jsonb_array_length(p_events),last_error=null,lease=null,lease_until=null where id=1;
return jsonb_build_object('status','success','saved',n,'received',jsonb_array_length(p_events));
end if;
update ravemap_quality_private.transverse_state_v400 set last_http=p_http,last_error=left(coalesce(p_error,'invalid_page'),200),lease=null,lease_until=null where id=1;
return jsonb_build_object('status','failed');
end $$;
create function ravemap_content_v817.capture_v402(p_token uuid,p_events jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare n int:=0; x record;
begin
if not exists(select 1 from ravemap_quality_private.transverse_state_v400 where id=1 and lease=p_token and lease_until>now()) then raise exception 'invalid lease';end if;
if jsonb_typeof(p_events)<>'array' or jsonb_array_length(p_events)>100 or octet_length(p_events::text)>10000000 then raise exception 'invalid page';end if;
FOR x IN select distinct on (e->>'uid') e->>'uid' uid,e payload from jsonb_array_elements(p_events) e where e->>'uid'~'^[0-9]{1,20}$' order by e->>'uid',e->>'updatedAt' desc LOOP
 IF ravemap_content_v817.put_review(x.uid,x.payload,now()) THEN n:=n+1; END IF;
 END LOOP;
return n;
end $$;
REVOKE ALL ON FUNCTION ravemap_content_v817.finish_v400(uuid,integer,integer,jsonb,jsonb,text),ravemap_content_v817.capture_v402(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION ravemap_content_v817.finish_v400(uuid,integer,integer,jsonb,jsonb,text),ravemap_content_v817.capture_v402(uuid,jsonb) TO service_role;
COMMIT;
