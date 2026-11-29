create or replace function ravemap_geo.enrich_international_v347() returns trigger language plpgsql security definer set search_path='' as $$
declare pt extensions.geometry; c text; cv text; z text;
begin
if tg_op='UPDATE' then
 if new.latitude is distinct from old.latitude or new.longitude is distinct from old.longitude then
 if old.geo_country_source like 'V34.7:%' and new.country_code is not distinct from old.country_code then new.country_code:=null;new.geo_country_source:=null;end if;
 end if;
 if (new.latitude is distinct from old.latitude or new.longitude is distinct from old.longitude or new.country_code is distinct from old.country_code) and old.geo_timezone_source like 'V34.7:%' and new.timezone is not distinct from old.timezone then new.timezone:=null;new.geo_timezone_source:=null;end if;
end if;
if new.latitude between -90 and 90 and new.longitude between -180 and 180 then
 pt:=extensions.st_setsrid(extensions.st_makepoint(new.longitude,new.latitude),4326);
 if new.country_code is null then
 select min(code),min(dataset_version) into c,cv from ravemap_geo.boundaries where kind='country' and dataset_version like '%1:50m%' and extensions.st_contains(shape,pt) having count(*)=1 and min(extensions.st_distance(extensions.st_boundary(shape)::extensions.geography,pt::extensions.geography))>5000;
 if c is not null then new.country_code:=c;new.geo_country_source:='V34.7: '||cv||'; margin >5 km';end if;
 end if;
 if new.timezone is null then
 z:=case when new.country_code='FR' and new.latitude between 41 and 51.5 and new.longitude between -5.5 and 10 then 'Europe/Paris' when new.country_code='BE' then 'Europe/Brussels' when new.country_code='AT' then 'Europe/Vienna' when new.country_code='CH' then 'Europe/Zurich' when new.country_code='GB' then 'Europe/London' when new.country_code='CZ' then 'Europe/Prague' when new.country_code='ES' and new.latitude between 36 and 44 and new.longitude between -10 and 4 then 'Europe/Madrid' else null end;
 if z is not null and exists(select 1 from pg_catalog.pg_timezone_names where name=z) then new.timezone:=z;new.geo_timezone_source:='V34.7: IANA zone.tab; conservative country or mainland bounds';end if;
 end if;
end if;
return new;
end $$;
revoke all on function ravemap_geo.enrich_international_v347() from public,anon,authenticated;
create trigger ravemap_v347_international before insert or update of latitude,longitude,country_code on public.venues for each row execute function ravemap_geo.enrich_international_v347();
