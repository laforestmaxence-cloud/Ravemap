alter table public.venues add column country_code text check(country_code ~ '^[A-Z]{2}$'), add column timezone text;
alter table public.events add column currency_code text check(currency_code ~ '^[A-Z]{3}$'), add column source_language text check(source_language ~ '^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$');
comment on column public.venues.country_code is 'ISO 3166-1 alpha-2; null when unverified';
comment on column public.venues.timezone is 'IANA timezone; null when unverified';
comment on column public.events.currency_code is 'ISO 4217; null when unknown; never inferred from language';
comment on column public.events.source_language is 'BCP 47 language tag; null when unknown';
create or replace function ravemap_social_private.validate_venue_timezone() returns trigger language plpgsql security invoker set search_path='' as $b$begin if new.timezone is not null and not exists(select 1 from pg_catalog.pg_timezone_names where name=new.timezone) then raise exception 'Invalid timezone';end if;return new;end$b$;
create trigger ravemap_v33_timezone_guard before insert or update of timezone on public.venues for each row execute function ravemap_social_private.validate_venue_timezone();