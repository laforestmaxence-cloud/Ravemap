# V67.8 — Acquisition : liens et conditions de reprise

INSEE COG 2026, page officielle https://www.insee.fr/fr/information/8740222 :
- ZIP CSV : https://www.insee.fr/fr/statistiques/fichier/8740222/cog_ensemble_2026_csv.zip
- CSV communes : https://www.insee.fr/fr/statistiques/fichier/8740222/v_commune_2026.csv

IGN Admin Express COG 2026, documentation https://cartes.gouv.fr/aide/fr/partenaires/ign/generalites-ign/actualites/2026-06-flatgeobuf-geoparquet/ :
- Catalogue des fichiers GeoParquet : https://data.geopf.fr/chunk/telechargement/resource/ADMIN-EXPRESS-COG-PARTIEL/ADMIN-EXPRESS-COG_4-0__GEOPARQUET_WGS84G_FRA_2026-01-01?page=1&limit=50
- Le lien direct de la couche commune reste à confirmer dans ce catalogue (ne pas substituer l'exemple département).
Les URL INSEE sont celles des liens officiels ; les binaires et le catalogue IGN ne sont pas accessibles via les outils disponibles lors de la vérification. Aucun SHA256 éditeur confirmé. Le conteneur retourne curl erreur 6 pour www.insee.fr ; ogr2ogr absent. Ne pas inventer d'empreinte.

Méthode autorisée sans fusion : téléchargement depuis les sites officiels dans un environnement disposant d'un accès réseau autorisé, puis transfert local des fichiers et vérification de leur provenance, taille, millésime et empreinte. Les checksums calculés après réception attestent l'intégrité ultérieure mais pas l'authenticité indépendante. Si aucun digest officiel n'existe, documenter explicitement la provenance et le statut du digest observé. Ne pas activer un workflow payant, ni modifier la branche principale. Le workflow_dispatch V67.7 est bloqué tant que le workflow n'existe pas sur la branche par défaut (https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow). Une exécution sur un environnement Codex autorisé ou une remise manuelle des fichiers est à étudier, pas considérée réalisée.

Tests : trois nouveaux tests Python du convertisseur, banc alterné de cinq mesures par moteur, 35 000 coordonnées distinctes synthétiques, 400 rectangles. Pas de données officielles importées, aucune redistribution. Licences et procédure V67.5 restent applicables.
