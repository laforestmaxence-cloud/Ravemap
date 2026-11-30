insert into ravemap_quality_private.territory_sources_v368(id,dataset_url,license,endpoint,enabled) values('clermont','https://opendata.clermontmetropole.eu/explore/assets/agenda-vcf/','Licence Ouverte 2.0','https://opendata.clermontmetropole.eu/api/explore/v2.1/catalog/datasets/agenda-vcf/records',true) on conflict(id) do nothing;
CREATE OR REPLACE FUNCTION ravemap_quality_private.sync_territory_v368()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare s record; h record; j jsonb; n integer:=0; req bigint; offset_value integer; fetched integer; day text:=to_char(now() at time zone 'Europe/Paris','YYYY-MM-DD');
begin
for s in select * from ravemap_quality_private.territory_sources_v368 where enabled for update skip locked loop
 if s.request_id is not null then
 select status_code,timed_out,content into h from net._http_response where id=s.request_id;
 if not found and s.requested_at>now()-interval '5 minutes' then continue; end if;
 if not found or h.status_code is distinct from 200 or h.timed_out is true then update ravemap_quality_private.territory_sources_v368 set request_id=null,last_status='http_error' where id=s.id;continue;end if;
 begin
 j:=h.content::jsonb;
 if jsonb_typeof(j->'results') is distinct from 'array' or jsonb_array_length(j->'results')>100 then raise exception 'invalid response';end if;
 insert into ravemap_quality_private.territory_rows_v368(source_id,external_id,payload,observed_at)
 select distinct on (ext) s.id,ext,case when s.id='bordeaux' then jsonb_build_object('title',x->'title_fr','first_start',x->'firstdate_begin','last_end',x->'lastdate_end','status',x->'status','accessibility',x->'accessibility_label_fr','conditions',left(x->>'conditions_fr',2000),'age_min',x->'age_min','age_max',x->'age_max','keywords',x->'keywords_fr','updated',x->'updatedat','origin_agenda',x->'originagenda_uid','city',x->'location_city')
 when s.id='clermont' then jsonb_build_object('title',x->'nom','first_date',x->'ouverture_datedebut','last_date',x->'ouverture_datefin','city',x->'localisation_adresse_commune_nom','commune_code',x->'localisation_adresse_commune_code','postal_code',x->'localisation_adresse_codepostal','venue',x->'localisation_adresse_nomdulieu','address',x->'localisation_adresse_adresse1','category',x->'informationsfeteetmanifestation_categories_item_libellefr','themes',x->'informationsfeteetmanifestation_themes_item_libellefr','tariff',x->'descriptiontarif_tarifsenclair_libellefr','accessibility',x->'tourisme_adapte','state',x->'state','schedule',x->'ouverture_periodeenclair_libellefr','opening_type',x->'ouverture_type','coordinates',x->'geo_point_2d','producer',x->'gestion_membreproprietaire_nom','updated',x->'gestion_datemodification') else jsonb_build_object('title',x->'nom_de_la_manifestation','first_date',x->'date_debut','last_date',x->'date_fin','free',x->'manifestation_gratuite','normal_price',x->'tarif_normal','child_price',x->'tarif_enfant','child_age',x->'tranche_age_enfant','themes',x->'theme_de_la_manifestation','category',x->'categorie_de_la_manifestation','city',x->'commune','venue',x->'lieu_nom','address',x->'lieu_adresse_1','latitude',x->'googlemap_latitude','longitude',x->'googlemap_longitude') end,now()
 from jsonb_array_elements(j->'results') x cross join lateral (select case when s.id='bordeaux' then x->>'uid' when s.id='clermont' then x->>'id' else x->>'identifiant' end as ext) y where ext ~ '^[A-Za-z0-9_-]{1,100}$' order by ext
 on conflict(source_id,external_id) do update set payload=excluded.payload,observed_at=excluded.observed_at;
 fetched:=jsonb_array_length(j->'results');
 update ravemap_quality_private.territory_sources_v368 set request_id=null,last_status='success',last_success_at=now(),next_offset=case when fetched<100 or s.next_offset+fetched>=least(10000,(j->>'total_count')::integer) then 0 else s.next_offset+fetched end where id=s.id returning next_offset into s.next_offset;
 exception when others then update ravemap_quality_private.territory_sources_v368 set request_id=null,last_status='invalid_response' where id=s.id;continue;end;
 end if;
 -- Bounded rolling sample, with stable order and explicit future-date restriction.
 offset_value:=s.next_offset;
 if s.id='bordeaux' and s.endpoint='https://opendata.bordeaux-metropole.fr/api/explore/v2.1/catalog/datasets/met_agenda/records' then
 select net.http_get(s.endpoint||'?limit=100&where=lastdate_end%20%3E%3D%20%22'||day||'%22&order_by=uid&offset='||offset_value,timeout_milliseconds:=15000) into req;
 elsif s.id='toulouse' and s.endpoint='https://data.toulouse-metropole.fr/api/explore/v2.1/catalog/datasets/agenda-des-manifestations-culturelles-so-toulouse/records' then
 select net.http_get(s.endpoint||'?limit=100&where=date_fin%20%3E%3D%20%22'||day||'%22&order_by=identifiant&offset='||offset_value,timeout_milliseconds:=15000) into req;
 elsif s.id='clermont' and s.endpoint='https://opendata.clermontmetropole.eu/api/explore/v2.1/catalog/datasets/agenda-vcf/records' then
 select net.http_get(s.endpoint||'?limit=100&where=ouverture_datefin%20%3E%3D%20%22'||day||'%22&order_by=id&offset='||offset_value,timeout_milliseconds:=15000) into req;
 else continue;end if;
 update ravemap_quality_private.territory_sources_v368 set request_id=req,requested_at=now() where id=s.id;n:=n+1;
end loop;return n;
end $function$;
revoke all on function ravemap_quality_private.sync_territory_v368() from public,anon,authenticated;
select ravemap_quality_private.sync_territory_v368();