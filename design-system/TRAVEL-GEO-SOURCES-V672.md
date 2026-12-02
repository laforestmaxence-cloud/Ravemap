# Sources géographiques Travel — V67.2
Vérification documentaire le 2 décembre 2026. Aucune archive téléchargée ni donnée réelle intégrée.

- INSEE COG 2026 : https://www.insee.fr/fr/information/8740222 ; conditions https://www.insee.fr/fr/information/2008466 — Licence Ouverte 2.0 sauf exception, attribution Source : Insee et date de mise à jour. Sélection des communes COM, code INSEE (pas code postal).
- IGN Admin Express COG : https://www.data.gouv.fr/datasets/admin-express-admin-express-cog-admin-express-cog-carto-admin-express-cog-carto-pe-admin-express-cog-carto-plus-pe — Licence Ouverte 2.0; millésime 2026 et formats WGS84 documentés https://cartes.gouv.fr/aide/fr/partenaires/ign/generalites-ign/actualites/2026-05-admin-express-cog/. Utiliser géométrie officielle et point représentatif intérieur, conserver méthode et précision, attribution IGN et millésime.
- Timezone Boundary Builder : https://github.com/evansiroky/timezone-boundary-builder/blob/master/DATA_LICENSE — données ODbL 1.0; attribuer OpenStreetMap et TBB. Séparer les données dérivées et analyser obligations de partage à l'identique avant toute redistribution. Ne pas confondre licence du code MIT et licence des données.
- IANA tzdb : https://www.iana.org/time-zones/tz-link — données de règles temporelles dans le domaine public; pas une source de polygones.
- Natural Earth : fond indicatif existant, non utilisé pour localiser une commune.

## Pipeline candidat hors ligne
1. Télécharger archives officielles à millésime commun, enregistrer URL exacte, version, licence, attribution et calcul SHA256 des octets. Vérifier les fichiers avant traitement.
2. Extraire communes et positions en WGS84 (longitude/latitude), jointure exacte par code INSEE. Refuser les doublons avant toute exclusion, codes manquants et géométries invalides.
3. Jointure point-polygone avec version TBB identifiée, mettre en quarantaine les cas zéro ou plusieurs fuseaux; conserver méthode et provenance. Ne jamais déduire le fuseau du nom de la commune.
4. Export normalisé reference [{code,country,label}], positions [{code,latitude,longitude,timezone,zoneMatches,source}], manifest {reference,positions,zones} avec provider, license, version, sha256. prepareCommunes valide la structure déclarée seulement, pas l'authenticité des sources ni la jointure spatiale. Tests synthétiques uniquement.
5. Vérifier couverture et échantillons, règles IANA et droits de diffusion; aucune activation en production sans revue.
