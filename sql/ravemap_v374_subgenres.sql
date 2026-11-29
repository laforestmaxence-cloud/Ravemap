create table ravemap_quality_private.subgenre_rules_v374(parent text not null,slug text primary key,label text not null,pattern text not null);
alter table ravemap_quality_private.subgenre_rules_v374 enable row level security;
revoke all on ravemap_quality_private.subgenre_rules_v374 from public,anon,authenticated;
insert into ravemap_quality_private.subgenre_rules_v374 values
('music','techno','Techno','techno'),('music','psytrance','Psytrance','psytrance|psy trance'),('music','trance','Trance','trance'),('music','house','House','house|deep house'),('music','dub','Dub','dub'),('music','reggae','Reggae','reggae'),('music','jazz','Jazz','jazz'),('music','hip-hop','Hip-hop','hip[ -]hop|rap'),('music','rock','Rock','rock'),('music','metal','Metal','metal|métal'),('music','soul','Soul','soul'),('music','funk','Funk','funk'),('music','electro','Électro','electro|électro'),('music','classical','Musique classique','musique classique|classical'),('music','folk','Folk','folk'),('music','blues','Blues','blues'),('music','drum-bass','Drum and bass','drum and bass|drum & bass|dnb'),('music','hardcore','Hardcore','hardcore'),('music','ambient','Ambient','ambient'),('music','disco','Disco','disco'),
('culture','theatre','Théâtre','théâtre|theatre'),('culture','cinema','Cinéma','cinéma|cinema'),('culture','literature','Littérature','littérature|lecture|poésie'),('culture','comedy','Humour','humour|stand[ -]up'),('culture','dance','Danse','danse'),('art','sculpture','Sculpture','sculpture'),('art','painting','Peinture','peinture'),('art','photography','Photographie','photographie|photo'),('art','drawing','Dessin','dessin'),('art','ceramics','Céramique','céramique|poterie'),('art','exhibition','Exposition','exposition'),('workshop','craft','Artisanat','artisanat|métiers d.art'),('workshop','woodwork','Travail du bois','travail du bois|sculpture sur bois|menuiserie'),('nature','hiking','Randonnée','randonnée|randonnee'),('nature','gardening','Jardinage','jardinage|permaculture'),('sport','cycling','Cyclisme','cyclisme|vélo|vtt'),('sport','running','Course à pied','course à pied|running|trail'),('sport','climbing','Escalade','escalade'),('sport','football','Football','football'),('sport','swimming','Natation','natation'),('wellness','yoga','Yoga','yoga'),('wellness','meditation','Méditation','méditation|meditation'),('food','cooking','Cuisine','cuisine|gastronomie'),('market','flea-market','Brocante','brocante|vide[ -]grenier'),('heritage','guided-tour','Visite guidée','visite guidée'),('family','board-games','Jeux de société','jeux de société'),('culture','circus','Cirque','cirque');
create function ravemap_quality_private.subgenre_evidence_v374(p jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
with tags as (
select x.key,t.val#>>'{}' tag,p->x.key evidence
from (values ('openagenda_details','openagenda_v371','keywords'),('nantes_details','nantes_v366','themes'),('nantes_details','nantes_v366','types'),('bordeaux_details','bordeaux_v369','keywords'),('toulouse_details','toulouse_v370','themes'),('toulouse_details','toulouse_v370','category')) x(key,method,field)
cross join lateral jsonb_array_elements(case jsonb_typeof(p->x.key->'values'->x.field) when 'array' then p->x.key->'values'->x.field when 'string' then jsonb_build_array(p->x.key->'values'->x.field) else '[]'::jsonb end) t(val)
where p->x.key->>'method'=x.method and jsonb_typeof(t.val)='string' and nullif(p->x.key->>'license','') is not null
), hits as (
select distinct r.slug,r.parent,r.label,jsonb_build_object('tag',t.tag,'source',t.key,'provider',t.evidence->>'provider','license',t.evidence->>'license','observation_id',t.evidence->'observation_id','occurrence_id',t.evidence->'occurrence_id','external_id',t.evidence->'external_id','observed_at',t.evidence->'observed_at','source_url',coalesce(t.evidence->>'source_url',t.evidence->>'dataset')) evidence
from tags t join ravemap_quality_private.subgenre_rules_v374 r on lower(t.tag) ~ ('(^|[^[:alnum:]])('||r.pattern||')([^[:alnum:]]|$)')
), grouped as (select slug,parent,label,jsonb_agg(evidence order by evidence::text) evidence from hits group by slug,parent,label)
select coalesce(jsonb_object_agg(slug,jsonb_build_object('parent',parent,'label',label,'evidence',evidence)),'{}'::jsonb) from grouped
$$;
revoke all on function ravemap_quality_private.subgenre_evidence_v374(jsonb) from public,anon,authenticated;
create function ravemap_quality_private.refresh_subgenres_v374() returns integer language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
if not pg_catalog.pg_try_advisory_xact_lock(374374) then return 0;end if;
with candidate as (select e.id,case when e.publication_status='published' and e.visibility='public' and e.event_status='scheduled' and coalesce(e.end_at,e.start_at)>=now() then ravemap_quality_private.subgenre_evidence_v374(e.attribute_provenance) else '{}'::jsonb end evidence from public.events e where e.attribute_provenance ?| array['openagenda_details','nantes_details','bordeaux_details','toulouse_details','subgenres_v374']),
desired as (select id,case when evidence='{}'::jsonb then null else jsonb_build_object('method','verified_subgenres_v374','genres',evidence) end value from candidate)
update public.events e set attribute_provenance=case when d.value is null then coalesce(e.attribute_provenance,'{}'::jsonb)-'subgenres_v374' else coalesce(e.attribute_provenance,'{}'::jsonb)||jsonb_build_object('subgenres_v374',d.value) end from desired d where e.id=d.id and e.attribute_provenance->'subgenres_v374' is distinct from d.value;
get diagnostics n=row_count;return n;
end $$;
revoke all on function ravemap_quality_private.refresh_subgenres_v374() from public,anon,authenticated;
select cron.schedule('ravemap-v374-subgenres','11,41 * * * *','select ravemap_quality_private.refresh_subgenres_v374();');
select ravemap_quality_private.refresh_subgenres_v374();