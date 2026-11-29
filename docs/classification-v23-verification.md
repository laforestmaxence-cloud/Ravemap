# RaveMap — V23.4 à V23.6

Audit du 29 novembre 2026.

- 329 règles actives : 82 catégorie, 116 genre, 101 sous-catégorie, 30 intérêt. Aucune règle vide ou de poids non positif.
- Moteur existant : ravemap_normalize, ravemap_rule_scores, ravemap_classify_text, ravemap_classify_event.
- 348 événements version 23, 226 sans demande de vérification et 122 à vérifier. Aucun résultat stocké divergent du recalcul sur les événements non verrouillés.
- Le moteur conserve la catégorie originale, respecte le verrou et remplace uniquement les associations automatiques.
- Déclencheur actif ravemap_classification_on_import AFTER INSERT ON public.event_sources. Il appelle ravemap_classify_event pour les événements non verrouillés de version inférieure à 23.

## Tests SQL

```sql
select title, public.ravemap_classify_text(title,description) as result
from (values ('Concert reggae',''),('Festival psytrance',''),('Atelier yoga',''),('xyzzy','')) v(title,description);

select count(*) as stale from public.events
where not classification_locked and (classification_version<>23 or classification_details is distinct from public.ravemap_classify_text(title,description));
```

Résultats : musique/reggae, festival/psytrance, ambiguïté atelier/bien-être, preuve insuffisante ; stale = 0.

Test transactionnel réel du déclencheur réussi, sans événement de test persistant :

```sql
begin;
do $$ declare eid uuid; v integer; c text; begin
insert into public.events(title,category_id,start_at) values ('Concert reggae test interne','other',now()+interval '1 day') returning id into eid;
insert into public.event_sources(event_id,source_id,source_url) select eid,id,'https://example.invalid/ravemap-test/'||eid from public.sources limit 1;
select classification_version,category_id into v,c from public.events where id=eid;
if v<>23 or c<>'music' or not exists(select 1 from public.event_genres where event_id=eid and genre_id='reggae') then raise exception 'Test import failed'; end if;
end $$;
rollback;
```

Aucune réinstallation ni reclassification massive nécessaire : les données et le déclencheur étaient déjà en place. Ce test ne valide pas les appels réseau des fournisseurs ni la planification du robot.
