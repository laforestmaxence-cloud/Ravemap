create extension if not exists postgis with schema extensions;
create schema if not exists ravemap_geo;
revoke all on schema ravemap_geo from public,anon,authenticated;
create table ravemap_geo.boundaries(kind text not null check(kind in ('country','timezone')),code text not null, dataset_version text not null, shape extensions.geometry(MultiPolygon,4326) not null, primary key(kind,code),check(extensions.st_isvalid(shape)));
alter table ravemap_geo.boundaries enable row level security;
create index ravemap_geo_boundaries_gist on ravemap_geo.boundaries using gist(shape);
create function ravemap_geo.lookup(p_lat double precision,p_lon double precision) returns table(country_code text,timezone text) language sql stable security invoker set search_path='' as $b$
select case when count(*) filter(where kind='country')=1 then min(code) filter(where kind='country') end,case when count(*) filter(where kind='timezone')=1 then min(code) filter(where kind='timezone') end
from ravemap_geo.boundaries where p_lat between -90 and 90 and p_lon between -180 and 180 and extensions.st_contains(shape,extensions.st_setsrid(extensions.st_makepoint(p_lon,p_lat),4326))
$b$;
revoke all on function ravemap_geo.lookup(double precision,double precision) from public,anon,authenticated;