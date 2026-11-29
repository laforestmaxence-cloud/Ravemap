create table public.ravemap_v273_feeds(id text primary key,format text not null check(format in ('json','rss','ics','datatourisme')),endpoint text not null,license text not null,license_url text not null,attribution text not null,enabled boolean not null default false,checked_at timestamptz,notes text);
alter table public.ravemap_v273_feeds enable row level security;
create policy feeds_admin_read on public.ravemap_v273_feeds for select to authenticated using(public.is_ravemap_admin());
revoke all on public.ravemap_v273_feeds from public,anon,authenticated;
grant select on public.ravemap_v273_feeds to authenticated;
grant select,update on public.ravemap_v273_feeds to service_role;
insert into public.ravemap_v273_feeds(id,format,endpoint,license,license_url,attribution,notes) values
('datatourisme','datatourisme','https://api.datatourisme.fr/v1/entertainmentAndEvent','etalab-2.0','https://www.datatourisme.fr/utiliser-les-donnees/','DATAtourisme / producteurs territoriaux','API key and actual schema validation required'),
('france-evasion','json','https://france-evasion-regions.com/api/open/evenements.json','etalab-2.0','https://www.data.gouv.fr/dataservices/api-tourisme-france-evasion-regions','France Évasion Régions / DATAtourisme','Validate actual schema and attribution before activation'),
('paris','json','https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/records','odbl','https://opendata.paris.fr/explore/dataset/que-faire-a-paris-/information/','Ville de Paris','Separate ODbL licensing review required');
create function public.ravemap_v273_import(p_feed text,p_event jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare f public.ravemap_v273_feeds%rowtype; e jsonb; u text; begin
if current_user not in ('service_role','postgres') then raise exception 'Service only' using errcode='42501';end if;
select * into f from public.ravemap_v273_feeds where id=p_feed and enabled and license='etalab-2.0';
if not found then raise exception 'Feed not licensed or enabled';end if;
u:=p_event->>'source_url';
if u is null or u !~ '^https://[A-Za-z0-9.-]+(/|$)' or coalesce(trim(p_event->>'external_id'),'')='' then raise exception 'Invalid provenance';end if;
e:=p_event||jsonb_build_object('external_id',p_feed||':'||(p_event->>'external_id'),'category','other','description',coalesce(p_event->>'description','')||chr(10)||'Source : '||f.attribution||chr(10)||'Licence : Etalab 2.0 — '||f.license_url||chr(10)||'Source originale : '||u);
return public.import_source_event(e);end $$;
revoke execute on function public.ravemap_v273_import(text,jsonb) from public,anon,authenticated;
grant execute on function public.ravemap_v273_import(text,jsonb) to service_role;