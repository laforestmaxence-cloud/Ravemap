# V57.7 — Audit initial A05 / B01–B03
Date : 1er décembre 2026. Révision lue : 59cc7df1291839e778fe4df28a5f2ddc638fdd82. Audit statique ciblé du dépôt, pas une inspection de Supabase actif.

## A05 — Architecture et frontières
| Composant | Preuve dans le dépôt | Limite / action |
|---|---|---|
| Application principale | index.html (2940 lignes), Leaflet 1.9.4, markercluster 1.5.3, SDK Supabase @2, ravemap-v443.js et v472.js | Inventorier appels REST/RPC et auth; SDK majeur non épinglé précisément; ne pas remplacer le frontend par la démo. |
| Design / aperçu | design-system/index.html, preview-social-v50.html, social-profile-v498.html, durable-memories-v542.mjs, visited-map-v504.html | Démonstration isolée, IndexedDB et copies srcdoc; vérifier adaptation au vrai catalogue sans données fictives. |
| Social | social-api-v510.mjs exporte mockSocialApi; social-accounts-v508.sql utilise current_setting('test.social_uid',true); social-content-v509.sql possède des RLS de test | Ne jamais migrer la fonction d'identité de test telle quelle. A06 : identité serveur fiable, politiques et tests intercomptes réels en environnement isolé. |
| Import | supabase/functions/openagenda-sync-v351/index.ts, openagenda-transverse-v400/index.ts, datatourisme-import-v362/index.ts | Plusieurs générations coexistent; déterminer l'entrypoint actif avant consolidation. |
| SQL / opérations | sql/, supabase/patches/, automation/, .github/workflows/ | Inventaire des versions, RPC, tâches et dépendances à compléter; pas de suppression sur seule ressemblance de nom. |
| Secrets | Importateurs lisent des variables d'environnement; clés non reproduites ici | Audit des références et droits uniquement; aucune rotation/lecture de secrets ni accès projet actif. |

## B01 — Sources et droits : inventaire initial, pas validation juridique
- OpenAgenda V351 : conversion exige rights.license.id etalab-2.0; SQL V360 accepte objet ou chaîne et refuse les autres valeurs; V413 contrôle identité d'agenda, licensor et URL. Les licences et crédits effectifs de chaque événement, quotas et conditions API restent à vérifier.
- DATAtourisme V362 : ressource tabulaire data.gouv.fr identifiée (2c6023f2-ffce-4c1a-9728-bdc020e463b5); SQL V354 exige feed actif, licence etalab-2.0 et endpoint exact, empreinte et provenance. Ne pas déduire droits des images ou réutilisation commerciale de chaque contenu sans preuve.
- Shotgun, Facebook et autres sites : pas de droit d'ingestion établi par cet audit. Pas de scraping ni activation de source.
- Fond de carte personnel : Natural Earth v5.1.2, attribution et domaine public documentés en V57.6; indépendant des licences événementielles.

## B02 — Chaîne d'import (lecture de code)
- OpenAgenda V351 : lecture source, classification, conversion, contrôle licence, capture et appels DB; authentification admin via getUser et RPC. V400 transverse : claim SQL, page avec curseur, finish avec résultat HTTP/erreur. V400 et V351 sont des chemins distincts.
- DATAtourisme V362 : requête POST protégée par secret d'environnement, service role côté serveur, source tabulaire; V354 stockage brut privé, empreinte et unicité (poi_uri,fingerprint). Idempotence du brut ne prouve pas idempotence de la publication.
- Reste : tracer par chemin les transformations, états, droits, annulations, fuseaux, tests HTTP → SQL → publication et échecs/reprises. Pas de preuve d'état réel des jobs ou du déploiement.

## B03 — Anomalie prioritaire confirmée dans une définition historique
Le fichier sql/ravemap_v418_verified_location_without_deleted.sql contient `when l->'deleted'='false'::jsonb then true` : une localisation explicitement non supprimée contourne les autres conditions dans cette définition. La garde de test design-system/geo-transverse-v495.sql refuse les mauvaises coordonnées/adresses même quand deleted=false, mais crée des fonctions pg_temp; design-system/openagenda-offline-v494.ts utilise la garde JS dans une copie hors ligne. Les tests V495 verts ne prouvent donc pas que le chemin SQL de publication réel est protégé. V422 appelle publish_transverse_occurrences_v404; V424 redéfinit ce publisher et sa file de quarantaine. Il faut relever la dernière définition et tous les appels effectifs avant de proposer un correctif de migration, sans toucher aux données existantes.
Priorité suivante : B03, test d'intégration hors production sur la définition cible (deleted=false, ville/postcode divergent, coordonnées non numériques, absence de lieu, pays/fuseau), maintien en revue/quarantaine et conservation du payload. Ensuite A06 : interface d'identité et RLS avec preuves intercomptes, sans déployer. A05/B01/B02/B03 restent EN COURS.

## J0 — Preuves
CI 46540580513 / 59cc7df1 : coordinate 142278193259, browser-photos 142278193684, succès; 97 Node, 12 géo SQL, 56 PASS navigateur (dont Natural Earth, pan/pinch synthétique, zoom, reset, confidentialité sur les deux moteurs). CI 46540580520 : regression/mobile succès, 3 mobiles et 1 skip offline WebKit, huit régressions selon référence précédente. 194 contrôles cumulés selon méthode historique (192+2), incluant 18 anciens cas d'audit, hors skip. CI 46540431589 annulée, remplacée par CI verte. ZIP 15435867969 téléchargé et contrôlé localement par zipfile/hashlib : 560133 octets, 56 entrées, 16 WebP, CRC sans erreur, SHA256 1ccb7c1eab397aab472a85d0615d69b7d4b597520ea3f37d58092f021fc6cd55 identique à GitHub; Natural Earth présent dans éditeur et aperçu autonome. Périmètre local seulement, pas de test physique ni preuve de présence serveur. A01–A04 acquis sur ce périmètre.

Aucune modification de code runtime, de Supabase, production, données personnelles ou secret. Aucune dépense engagée, aucun Qwen. L'audit ne vaut ni validation juridique des licences ni audit de sécurité complet.
