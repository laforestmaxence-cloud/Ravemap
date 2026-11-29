create table ravemap_quality_private.nantes_rows_v366(occurrence_id text primary key,payload jsonb not null,observed_at timestamptz not null default now());
alter table ravemap_quality_private.nantes_rows_v366 enable row level security;
revoke all on ravemap_quality_private.nantes_rows_v366 from public,anon,authenticated;
create table ravemap_quality_private.nantes_sync_v366(id integer primary key check(id=1),offset_next integer not null default 0,request_id bigint,requested_at timestamptz,last_status text,last_success_at timestamptz);
alter table ravemap_quality_private.nantes_sync_v366 enable row level security;
revoke all on ravemap_quality_private.nantes_sync_v366 from public,anon,authenticated;
insert into ravemap_quality_private.nantes_sync_v366(id) values(1);
create function ravemap_quality_private.sync_nantes_v366() returns text language plpgsql security invoker set search_path='' as $$
declare s ravemap_quality_private.nantes_sync_v366%rowtype; h record; j jsonb; n integer; req bigint;
begin
 select * into s from ravemap_quality_private.nantes_sync_v366 where id=1 for update;
 if s.request_id is not null then
 select status_code,timed_out,content into h from net._http_response where id=s.request_id;
 if not found then
 if s.requested_at>now()-interval '5 minutes' then return 'pending'; end if;
 update ravemap_quality_private.nantes_sync_v366 set request_id=null,last_status='timeout' where id=1;return 'timeout';
 end if;
 if h.status_code is distinct from 200 or h.timed_out is true then update ravemap_quality_private.nantes_sync_v366 set request_id=null,last_status='http_error' where id=1;return 'http_error';end if;
 begin j:=h.content::jsonb; if jsonb_typeof(j->'results') is distinct from 'array' or jsonb_array_length(j->'results')>100 then raise exception 'invalid response'; end if;
 insert into ravemap_quality_private.nantes_rows_v366(occurrence_id,payload,observed_at)
 select distinct on (x->>'id_agenda_in') x->>'id_agenda_in',jsonb_build_object('nom',x->'nom','date',x->'date','heure_debut',x->'heure_debut','lien_agenda',x->'lien_agenda','h_moteur',x->'h_moteur','h_visuel',x->'h_visuel','h_auditif',x->'h_auditif','h_lsf',x->'h_lsf','h_hyperacousie',x->'h_hyperacousie','h_psychique',x->'h_psychique','h_intellectuel',x->'h_intellectuel','gratuit',x->'gratuit','precisions_tarifs_evt',left(x->>'precisions_tarifs_evt',2000),'precisions_public',x->'precisions_public','themes_libelles',x->'themes_libelles','types_libelles',x->'types_libelles','annule',x->'annule','reporte',x->'reporte','modification',x->'modification'),now()
 from jsonb_array_elements(j->'results') x where x->>'id_agenda_in' ~ '^[0-9]+(_[0-9]+)?$' order by x->>'id_agenda_in'
 on conflict(occurrence_id) do update set payload=excluded.payload,observed_at=excluded.observed_at;
 n:=jsonb_array_length(j->'results');
 update ravemap_quality_private.nantes_sync_v366 set offset_next=case when n<100 or offset_next+n>=least(10000,(j->>'total_count')::integer) then 0 else offset_next+n end,request_id=null,last_status='success',last_success_at=now() where id=1 returning * into s;
 exception when others then update ravemap_quality_private.nantes_sync_v366 set request_id=null,last_status='invalid_response' where id=1;return 'invalid_response';end;
 end if;
 select net.http_get('https://data.nantesmetropole.fr/api/explore/v2.1/catalog/datasets/244400404_agenda-evenements-nantes-metropole_v3/records?limit=100&order_by=id_agenda_in&offset='||s.offset_next,timeout_milliseconds:=15000) into req;
 update ravemap_quality_private.nantes_sync_v366 set request_id=req,requested_at=now() where id=1;return 'queued';
end $$;
revoke all on function ravemap_quality_private.sync_nantes_v366() from public,anon,authenticated;
select cron.schedule('ravemap-v366-nantes-sync','*/5 * * * *','select ravemap_quality_private.sync_nantes_v366();');
select ravemap_quality_private.sync_nantes_v366();