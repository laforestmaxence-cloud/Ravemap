# V33 — Architecture européenne
Préparation, pas activation internationale. Exigences P01–P30 inchangées.
- Pays ISO 3166-1 alpha-2, langues BCP 47, monnaies ISO 4217, fuseaux IANA par lieu/événement, dates UTC avec heure locale source préservée.
- Champs initialement facultatifs; aucune attribution de pays à partir de la langue, aucune devise déduite d'un prix. Backfill seulement avec preuve géographique/source; conserver inconnus.
- Séparer pays de recherche, langue interface, langue source, devise affichée. Pas de conversion implicite.
- Adapter les imports par pays, licence, provenance, précision de date, annulations et déduplication transfrontalière.
- Rechercher et afficher par fuseau de destination; tests changement d'heure, minuit, Portugal/France, événements transfrontaliers.
- Déployer France en premier, puis pays pilotes après audit sources et qualité. Espagne et Portugal candidats non validés.
- Routage multimodal à choisir selon couverture, coût et licence. IA facultative.
- Migration additive, aucun changement des jobs existants sans tests. Vérifier RLS, compatibilité API et mobile.
- Gates : clôture V32.5, audit schéma et robot, migration de test, tests de dates/devise, couverture sources, traduction interface.
