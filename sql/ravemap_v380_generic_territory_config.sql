create table ravemap_quality_private.territory_config_v380(source_id text primary key references ravemap_quality_private.territory_sources_v368(id),endpoint text not null check(endpoint ~ '^https://[a-zA-Z0-9.-]+/api/explore/v2[.]1/catalog/datasets/[a-zA-Z0-9_-]+/records$'),id_field text not null check(id_field ~ '^[a-zA-Z0-9_]+$'),end_field text not null check(end_field ~ '^[a-zA-Z0-9_]+$'),field_map jsonb not null check(jsonb_typeof(field_map)='object'));
alter table ravemap_quality_private.territory_config_v380 enable row level security;
revoke all on ravemap_quality_private.territory_config_v380 from public,anon,authenticated;
insert into ravemap_quality_private.territory_config_v380 values
('clermont','https://opendata.clermontmetropole.eu/api/explore/v2.1/catalog/datasets/agenda-vcf/records','id','ouverture_datefin','{"title":"nom","first_date":"ouverture_datedebut","last_date":"ouverture_datefin","city":"localisation_adresse_commune_nom","commune_code":"localisation_adresse_commune_code","postal_code":"localisation_adresse_codepostal","venue":"localisation_adresse_nomdulieu","address":"localisation_adresse_adresse1","category":"informationsfeteetmanifestation_categories_item_libellefr","themes":"informationsfeteetmanifestation_themes_item_libellefr","tariff":"descriptiontarif_tarifsenclair_libellefr","accessibility":"tourisme_adapte","state":"state","schedule":"ouverture_periodeenclair_libellefr","opening_type":"ouverture_type","coordinates":"geo_point_2d","producer":"gestion_membreproprietaire_nom","updated":"gestion_datemodification"}'),
('bordeaux','https://opendata.bordeaux-metropole.fr/api/explore/v2.1/catalog/datasets/met_agenda/records','uid','lastdate_end','{"title":"title_fr","first_start":"firstdate_begin","last_end":"lastdate_end","status":"status","accessibility":"accessibility_label_fr","conditions":"conditions_fr","age_min":"age_min","age_max":"age_max","keywords":"keywords_fr","updated":"updatedat","origin_agenda":"originagenda_uid","city":"location_city"}'),
('toulouse','https://data.toulouse-metropole.fr/api/explore/v2.1/catalog/datasets/agenda-des-manifestations-culturelles-so-toulouse/records','identifiant','date_fin','{"title":"nom_de_la_manifestation","first_date":"date_debut","last_date":"date_fin","free":"manifestation_gratuite","normal_price":"tarif_normal","child_price":"tarif_enfant","child_age":"tranche_age_enfant","themes":"theme_de_la_manifestation","category":"categorie_de_la_manifestation","city":"commune","venue":"lieu_nom","address":"lieu_adresse_1","latitude":"googlemap_latitude","longitude":"googlemap_longitude"}');
create function ravemap_quality_private.map_territory_v380(x jsonb,m jsonb) returns jsonb language sql immutable security invoker set search_path='' as $$select coalesce(jsonb_object_agg(k,case when k='conditions' then to_jsonb(left(x->>v,2000)) else x->v end),'{}'::jsonb) from jsonb_each_text(m) a(k,v)$$;
revoke all on function ravemap_quality_private.map_territory_v380(jsonb,jsonb) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION ravemap_quality_private.sync_territory_v368()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare s record; cfg record; h record; j jsonb; n integer:=0; req bigint; offset_value integer; fetched integer; day text:=to_char(now() at time zone 'Europe/Paris','YYYY-MM-DD');
begin
for s in select * from ravemap_quality_private.territory_sources_v368 where enabled for update skip locked loop
 select * into cfg from ravemap_quality_private.territory_config_v380 where source_id=s.id and endpoint=s.endpoint;
 if not found then continue;end if;
 if s.request_id is not null then
 select status_code,timed_out,content into h from net._http_response where id=s.request_id;
 if not found and s.requested_at>now()-interval '5 minutes' then continue; end if;
 if not found or h.status_code is distinct from 200 or h.timed_out is true then update ravemap_quality_private.territory_sources_v368 set request_id=null,last_status='http_error' where id=s.id;continue;end if;
 begin
 j:=h.content::jsonb;
 if jsonb_typeof(j->'results') is distinct from 'array' or jsonb_array_length(j->'results')>100 then raise exception 'invalid response';end if;
 insert into ravemap_quality_private.territory_rows_v368(source_id,external_id,payload,observed_at)
 select distinct on (ext) s.id,ext,ravemap_quality_private.map_territory_v380(x,cfg.field_map),now()
 from jsonb_array_elements(j->'results') x cross join lateral (select x->>cfg.id_field as ext) y where ext ~ '^[A-Za-z0-9_-]{1,100}$' order by ext
 on conflict(source_id,external_id) do update set payload=excluded.payload,observed_at=excluded.observed_at;
 fetched:=jsonb_array_length(j->'results');
 update ravemap_quality_private.territory_sources_v368 set request_id=null,last_status='success',last_success_at=now(),next_offset=case when fetched<100 or s.next_offset+fetched>=least(10000,(j->>'total_count')::integer) then 0 else s.next_offset+fetched end where id=s.id returning next_offset into s.next_offset;
 exception when others then update ravemap_quality_private.territory_sources_v368 set request_id=null,last_status='invalid_response' where id=s.id;continue;end;
 end if;
 -- Bounded rolling sample, with stable order and explicit future-date restriction.
 offset_value:=s.next_offset;
 select net.http_get(cfg.endpoint||'?limit=100&where='||cfg.end_field||'%20%3E%3D%20%22'||day||'%22&order_by='||cfg.id_field||'&offset='||offset_value,timeout_milliseconds:=15000) into req;
 
 update ravemap_quality_private.territory_sources_v368 set request_id=req,requested_at=now() where id=s.id;n:=n+1;
end loop;return n;
end $function$;
revoke all on function ravemap_quality_private.sync_territory_v368() from public,anon,authenticated;