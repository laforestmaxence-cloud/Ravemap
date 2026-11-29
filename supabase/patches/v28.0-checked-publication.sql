create or replace function public.ravemap_v280_publish(p_limit integer default 200,p_dry boolean default true) returns jsonb language plpgsql security invoker set search_path='' as $$
declare r record; n integer:=0; a integer:=0; b integer:=0; reason text;begin
if current_user not in ('postgres','service_role') then raise exception 'Service only' using errcode='42501';end if;
if not p_dry and not exists(select 1 from public.ravemap_v280_settings where id=1 and enabled) then return jsonb_build_object('paused',true);end if;
perform pg_advisory_xact_lock(280000);
for r in select e.id,e.updated_at from public.events e where e.publication_status='review' and e.visibility='private' and public.ravemap_v280_reason(e.id) in ('openagenda_etalab','datatourisme_etalab') order by e.start_at,e.id limit greatest(0,least(coalesce(p_limit,200),500)) for update skip locked loop
reason:=public.ravemap_v280_reason(r.id);
if reason not in ('openagenda_etalab','datatourisme_etalab') then continue;end if;
if not p_dry then
update public.events set publication_status='published',visibility='public',checked_at=now() where id=r.id and publication_status='review' and visibility='private';
if not found then continue;end if;
insert into public.ravemap_v280_publication_log(event_id,basis,previous_updated_at) values(r.id,reason,r.updated_at);
end if;
n:=n+1;if reason='openagenda_etalab' then a:=a+1;else b:=b+1;end if;
end loop;
return jsonb_build_object('dry_run',p_dry,'count',n,'openagenda',a,'datatourisme',b);end $$;
revoke execute on function public.ravemap_v280_publish(integer,boolean) from public,anon,authenticated;
grant execute on function public.ravemap_v280_publish(integer,boolean) to service_role;
