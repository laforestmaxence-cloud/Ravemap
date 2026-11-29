create table public.ravemap_v280_publication_log(event_id uuid primary key references public.events(id) on delete cascade,published_at timestamptz not null default now(),basis text not null,previous_updated_at timestamptz);
alter table public.ravemap_v280_publication_log enable row level security;
create policy publication_log_admin_read on public.ravemap_v280_publication_log for select to authenticated using(public.is_ravemap_admin());
revoke all on public.ravemap_v280_publication_log from public,anon,authenticated;
grant select on public.ravemap_v280_publication_log to authenticated;
grant select,insert on public.ravemap_v280_publication_log to service_role;
create table public.ravemap_v280_settings(id integer primary key check(id=1),enabled boolean not null default false);
insert into public.ravemap_v280_settings values(1,false);
alter table public.ravemap_v280_settings enable row level security;
create policy publication_settings_admin on public.ravemap_v280_settings for all to authenticated using(public.is_ravemap_admin()) with check(public.is_ravemap_admin());
revoke all on public.ravemap_v280_settings from public,anon,authenticated;
grant select,update(enabled) on public.ravemap_v280_settings to authenticated;
grant select on public.ravemap_v280_settings to service_role;
create function public.ravemap_v280_reason(p_id uuid) returns text language plpgsql stable security invoker set search_path='' as $$
declare e public.events%rowtype; v public.venues%rowtype;begin
select * into e from public.events where id=p_id;
if not found then return 'absent';end if;
if e.publication_status<>'review' or e.visibility<>'private' then return 'hors_file';end if;
if public.ravemap_v241_protected(e.id) or exists(select 1 from public.ravemap_v280_publication_log l where l.event_id=e.id) then return 'protege_ou_deja_traite';end if;
if e.event_status<>'scheduled' or e.start_at is null or coalesce(e.end_at,e.start_at)<now() or e.end_at<e.start_at then return 'date_ou_statut';end if;
if coalesce(trim(e.title),'')='' or e.title ~* '^\s*(test|demo|brouillon|annul[ée]e?)\b' or lower(e.title) like 'test %' or lower(e.title) like 'test -%' then return 'titre';end if;
if e.classification_version is distinct from 25 then return 'classification_non_verifiee';end if;
if nullif(trim(e.image_url),'') is not null then return 'droits_image_a_verifier';end if;
select * into v from public.venues where id=e.venue_id;
if not found or coalesce(trim(v.city),'')='' or v.latitude is null or v.longitude is null or not(v.latitude between -90 and 90 and v.longitude between -180 and 180) or (v.latitude=0 and v.longitude=0) then return 'lieu';end if;
if exists(select 1 from public.ravemap_v263_observations o where o.event_id=e.id and o.decision='pending') then return 'changement_a_verifier';end if;
if exists(select 1 from public.event_sources es join public.sources s on s.id=es.source_id where es.event_id=e.id and s.enabled and s.name='openagenda.com' and es.source_url ~ '^https://openagenda\.com/[^/]+/events/[0-9]+([_/]|$)' and es.external_id ~ '^[0-9]+$' and es.external_id=substring(es.source_url from '/events/([0-9]+)') and es.imported_at>=now()-interval '7 days' and position(es.source_url in coalesce(e.description,''))>0) and e.description ~ 'Source : OpenAgenda — [^[:cntrl:]]+' and e.description like '%Licence : Etalab 2.0%' and e.description like '%Date de recuperation : %' and not exists(select 1 from public.ravemap_v274_date_precision d where d.event_id=e.id) then return 'openagenda_etalab';end if;
if exists(select 1 from public.ravemap_v273_feeds f where f.id='datatourisme-public' and f.enabled and f.license='etalab-2.0') and exists(select 1 from public.ravemap_v276_occurrences o join public.event_sources es on es.event_id=o.event_id join public.sources s on s.id=es.source_id where o.event_id=e.id and s.enabled and s.name='data.datatourisme.fr' and o.local_date=(e.start_at at time zone 'UTC')::date and es.source_url in (o.source_uri,o.source_uri||'#date='||o.local_date::text) and es.imported_at>=now()-interval '7 days') and e.description like '%Producteur : %' and e.description like '%Mise à jour : %' and e.description like '%Licence : Etalab 2.0%' then return 'datatourisme_etalab';end if;
return 'provenance_ou_licence_a_verifier';end $$;
revoke execute on function public.ravemap_v280_reason(uuid) from public,anon;
grant execute on function public.ravemap_v280_reason(uuid) to authenticated,service_role;
create function public.ravemap_v280_publish(p_limit integer default 200,p_dry boolean default true) returns jsonb language plpgsql security invoker set search_path='' as $$
declare r record; n integer:=0; a integer:=0; b integer:=0; reason text;begin
if current_user not in ('postgres','service_role') then raise exception 'Service only' using errcode='42501';end if;
if not p_dry and not exists(select 1 from public.ravemap_v280_settings where id=1 and enabled) then return jsonb_build_object('paused',true);end if;
perform pg_advisory_xact_lock(280000);
for r in select e.id,e.updated_at from public.events e where e.publication_status='review' and e.visibility='private' and public.ravemap_v280_reason(e.id) in ('openagenda_etalab','datatourisme_etalab') order by e.start_at,e.id limit greatest(0,least(coalesce(p_limit,200),500)) for update skip locked loop
reason:=public.ravemap_v280_reason(r.id);
if reason not in ('openagenda_etalab','datatourisme_etalab') then continue;end if;
if not p_dry then
update public.events set publication_status='published',visibility='public' where id=r.id and publication_status='review' and visibility='private';
if not found then continue;end if;
insert into public.ravemap_v280_publication_log(event_id,basis,previous_updated_at) values(r.id,reason,r.updated_at);
end if;
n:=n+1;if reason='openagenda_etalab' then a:=a+1;else b:=b+1;end if;
end loop;
return jsonb_build_object('dry_run',p_dry,'count',n,'openagenda',a,'datatourisme',b);end $$;
revoke execute on function public.ravemap_v280_publish(integer,boolean) from public,anon,authenticated;
grant execute on function public.ravemap_v280_publish(integer,boolean) to service_role;
create function public.ravemap_v280_stats() returns jsonb language plpgsql stable security invoker set search_path='' as $$
begin if not coalesce(public.is_ravemap_admin(),false) then raise exception 'Admin only' using errcode='42501';end if;
return jsonb_build_object('total',(select count(*) from public.events),'visible',(select count(*) from public.events where publication_status='published' and visibility='public' and event_status='scheduled' and coalesce(end_at,start_at)>=now()),'review',(select count(*) from public.events where publication_status='review'),'auto_published',(select count(*) from public.ravemap_v280_publication_log),'periods_review',(select count(*) from public.ravemap_v275_periods where period_start<period_end and publication_status='review' and period_end>=current_date),'enabled',(select enabled from public.ravemap_v280_settings where id=1));end $$;
revoke execute on function public.ravemap_v280_stats() from public,anon;
grant execute on function public.ravemap_v280_stats() to authenticated;