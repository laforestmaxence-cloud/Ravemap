alter table public.ravemap_v273_feeds add column if not exists worker_token uuid,add column if not exists worker_until timestamptz;
create function public.ravemap_v281_claim(p_token uuid) returns integer language plpgsql security invoker set search_path='' as $$
declare pg integer;begin
if current_user<>'service_role' then raise exception 'Service only' using errcode='42501';end if;
if p_token is null or not exists(select 1 from public.sync_settings where id=1 and enabled) then return null;end if;
update public.ravemap_v273_feeds set worker_token=p_token,worker_until=now()+interval '3 minutes' where id='datatourisme-public' and enabled and license='etalab-2.0' and (worker_until is null or worker_until<now()) returning next_page into pg;
return pg;end $$;
create function public.ravemap_v281_finish(p_token uuid,p_page integer,p_next integer,p_success boolean) returns boolean language plpgsql security invoker set search_path='' as $$
begin if current_user<>'service_role' then raise exception 'Service only' using errcode='42501';end if;
update public.ravemap_v273_feeds set next_page=case when p_success and p_next>=1 then p_next else next_page end,checked_at=now(),worker_token=null,worker_until=null where id='datatourisme-public' and worker_token=p_token and next_page=p_page;
return found;end $$;
create function public.ravemap_v281_batch(p_token uuid,p_items jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare x jsonb;r jsonb;out jsonb:='[]'::jsonb;begin
if current_user<>'service_role' then raise exception 'Service only' using errcode='42501';end if;
if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)>25 then raise exception 'Invalid batch';end if;
if not exists(select 1 from public.ravemap_v273_feeds where id='datatourisme-public' and worker_token=p_token and worker_until>now() and enabled and license='etalab-2.0') then raise exception 'Worker lease invalid';end if;
if not exists(select 1 from public.sync_settings where id=1 and enabled) then raise exception 'Paused';end if;
for x in select value from jsonb_array_elements(p_items) loop
begin r:=public.ravemap_v276_store(x->'event',(x->>'start')::date,(x->>'end')::date,(x->>'updated')::date,x->>'producer');out:=out||jsonb_build_array(r);
exception when others then out:=out||jsonb_build_array(jsonb_build_object('status','error','code',sqlstate));end;
end loop;return out;end $$;
revoke execute on function public.ravemap_v281_claim(uuid),public.ravemap_v281_finish(uuid,integer,integer,boolean),public.ravemap_v281_batch(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_v281_claim(uuid),public.ravemap_v281_finish(uuid,integer,integer,boolean),public.ravemap_v281_batch(uuid,jsonb) to service_role;