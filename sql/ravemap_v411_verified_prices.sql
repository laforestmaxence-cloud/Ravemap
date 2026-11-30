create or replace function ravemap_quality_private.parse_price_v411(p text) returns jsonb language plpgsql immutable security invoker set search_path='' as $$
declare s text; m text[]; lo numeric; hi numeric; begin
s:=lower(trim(regexp_replace(replace(replace(coalesce(p,''),chr(160),' '),chr(8239),' '),'[[:space:]]+',' ','g')));
if s ~ '^(gratuit(e)?|entr[ée]e (libre( et gratuite)?|gratuite)|acc[èe]s gratuit)([ ,;:]+(sur (inscription|r[ée]servation)|0 *€))?$' then return jsonb_build_object('min',0,'max',0,'kind','free','reservation',s ~ 'sur (inscription|r[ée]servation)');end if;
m:=regexp_match(s,'^(tarif( unique)? *: *)?([0-9]{1,4}([,.][0-9]{1,2})?) *(€|euros?)$');
if m is not null then lo:=replace(m[3],',','.')::numeric;return jsonb_build_object('min',lo,'max',lo,'kind',case when lo=0 then 'free' else 'fixed' end);end if;
m:=regexp_match(s,'^(tarifs? *: *|tarifs? de |de )?([0-9]{1,4}([,.][0-9]{1,2})?) *€? *(à|–|-) *([0-9]{1,4}([,.][0-9]{1,2})?) *(€|euros?)$');
if m is not null then lo:=replace(m[2],',','.')::numeric;hi:=replace(m[5],',','.')::numeric;if lo<=hi then return jsonb_build_object('min',lo,'max',hi,'kind','range');end if;end if;
return null;end $$;
revoke all on function ravemap_quality_private.parse_price_v411(text) from public,anon,authenticated;
create or replace function ravemap_quality_private.enrich_prices_v411() returns integer language plpgsql security invoker set search_path='' as $$
declare n int;begin
perform pg_advisory_xact_lock(726391);
with c as (select e.id,r.uid,r.source_updated,r.payload#>>'{conditions,fr}' evidence,r.payload->>'canonicalUrl' url,ravemap_quality_private.parse_price_v411(r.payload#>>'{conditions,fr}') parsed from public.events e join ravemap_quality_private.transverse_raw_v400 r on r.uid=e.attribute_provenance#>>'{transverse_v402,uid}' join ravemap_quality_private.transverse_review_v402 q on q.uid=r.uid and q.payload=r.payload where e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and not e.classification_locked and e.price_min is null and e.price_max is null and r.payload#>>'{rights,license,id}'='etalab-2.0' and r.payload->>'status'='1' and r.payload->>'canonicalUrl'=e.attribute_provenance#>>'{transverse_v402,source_url}' and r.payload#>>'{title,fr}'=e.title and coalesce(e.currency_code,'EUR')='EUR')
update public.events e set price_min=(c.parsed->>'min')::numeric,price_max=(c.parsed->>'max')::numeric,currency_code='EUR',attribute_provenance=e.attribute_provenance||jsonb_build_object('price_v411',jsonb_build_object('method','exact_conditions_fr','source_uid',c.uid,'source_updated_at',c.source_updated,'source_url',c.url,'license','etalab-2.0','evidence',c.evidence,'parsed',c.parsed)) from c where e.id=c.id and c.parsed is not null and e.price_min is null and e.price_max is null;
get diagnostics n=row_count;return n;end $$;
revoke all on function ravemap_quality_private.enrich_prices_v411() from public,anon,authenticated;
select cron.schedule('ravemap-v411-prices','6-59/10 * * * *','select ravemap_quality_private.enrich_prices_v411()');