-- DRAFT: execute only in staging after installing 01..04. Never run on production during IO incident.
begin;
set local statement_timeout='5s';
do $$ begin
if (ravemap_quality_private.parse_price_v428('Entrée libre.') ->> 'min')::numeric is distinct from 0 then raise exception 'legacy free regression';end if;
if (ravemap_quality_private.parse_price_v428('15 €')->>'max')::numeric is distinct from 15 then raise exception 'fixed regression';end if;
if ravemap_quality_private.parse_price_v428('5 € à 12 €')->>'max' is distinct from '12' then raise exception 'range regression';end if;
if ravemap_quality_private.parse_price_v428('12 € à 5 €') is not null then raise exception 'reversed range accepted';end if;
if ravemap_quality_private.parse_price_v428('Gratuit pour les enfants') is not null then raise exception 'conditional free accepted';end if;
if ravemap_quality_private.run_economy_v428()<>0 then raise exception 'disabled worker ran';end if;
end $$;
rollback;
-- Additional fixture tests required before rollout: V405 vs V410 precedence, manual categories,
-- price manual override, legacy provenance migration, invalid or changed license, repeated same tag
-- payload with changed observed_at, duplicate queue fingerprint, changed fingerprint reactivation,
-- five-item cap, rollback on failure, concurrent source updates, missing review and event deletion.
