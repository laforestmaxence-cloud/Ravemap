alter table public.venues add column if not exists geo_country_source text, add column if not exists geo_timezone_source text, add column if not exists geo_checked_at timestamptz;
create or replace function ravemap_geo.enrich_venue() returns trigger language plpgsql security definer set search_path='' as $b$
declare pt extensions.geometry; c text; z text; cv text; zv text;
begin
if tg_op='UPDATE' then
 if new.latitude is distinct from old.latitude or new.longitude is distinct from old.longitude then
 if old.geo_country_source like 'Natural Earth%' and new.country_code is not distinct from old.country_code then new.country_code=null;new.geo_country_source=null;end if;
 if old.geo_timezone_source like 'Boundary%' and new.timezone is not distinct from old.timezone then new.timezone=null;new.geo_timezone_source=null;end if;
 end if;
end if;
if new.latitude between -90 and 90 and new.longitude between -180 and 180 then
 pt=extensions.st_setsrid(extensions.st_makepoint(new.longitude,new.latitude),4326);
 select min(code),min(dataset_version) into c,cv from ravemap_geo.boundaries where kind='country' and extensions.st_contains(shape,pt) having count(*)=1 and min(extensions.st_distance(extensions.st_boundary(shape)::extensions.geography,pt::extensions.geography))>20000;
 select min(code),min(dataset_version) into z,zv from ravemap_geo.boundaries where kind='timezone' and extensions.st_contains(shape,pt) having count(*)=1 and min(extensions.st_distance(extensions.st_boundary(shape)::extensions.geography,pt::extensions.geography))>5000;
 if new.country_code is null and c is not null then new.country_code=c;new.geo_country_source=cv;end if;
 if new.timezone is null and z is not null and exists(select 1 from pg_catalog.pg_timezone_names where name=z) then new.timezone=z;new.geo_timezone_source='Boundary: '||zv;end if;
end if;
new.geo_checked_at=now();return new;
end$b$;
revoke all on function ravemap_geo.enrich_venue() from public,anon,authenticated;
create trigger ravemap_v332_enrich_venue before insert or update of latitude,longitude on public.venues for each row execute function ravemap_geo.enrich_venue();