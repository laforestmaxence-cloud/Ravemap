# V48.7 — images, pagination et marqueurs

Mesures exécutées dans le moteur JavaScript du connecteur avec les fonctions avant/après extraites du dépôt. DOM minimal simulé, fonctions de cartes/recommandations dépendantes simulées. Pas de mesure réelle du heap, de Chromium/Safari ni de frame rate. Date.now, essais uniques indicatifs, pas une mesure de latence utilisateur.

## Images
16 fichiers récupérés en base64, en-têtes RIFF WEBP VP8 vérifiés. Total exact 288132 octets (281,38 KiB). Min online 9758, max other 29118 octets. Pas de décodage ni recompression. media443: lazy par défaut, eager pour detail ou compact, async decoding, fallback local. Poids des images distantes et mémoire décodée inconnus.

## Pagination
1000 événements fictifs, lots de 50. Fonction renderAgenda exacte avec DOM simulé, avant SHA 7a465d1, après index et demo relus et identiques. Cartes créées avant/après, recommandations reconstruites avant/après, ms avant/après:

| Pages | Cartes avant | Cartes après | Recommandations avant/après | ms avant/après |
|---:|---:|---:|---:|---:|
|1|50|50|1/1|2/2|
|2|150|100|2/1|3/2|
|5|750|250|5/1|11/4|
|10|2750|500|10/1|26/5|
|20|10500|1000|20/1|88/10|

1000 cartes finales dans les deux versions; 9500 suppressions de cartes évitées au 20e lot. Correction: append, préservation des cartes et recommandations existantes, focus vers première nouvelle carte. Le DOM final grandit toujours avec la pagination; pas de virtualisation. Aucun test visuel ou focus réel.

## Marqueurs
Fonction flushMarkers exacte, 25000 objets, Leaflet et bounds simulés. Cache 1000 entrées à chaque zone de test. Même zone: zéro création/ajout/suppression supplémentaire. Déplacement moitié zone: 500 nouveaux, 500 retirés. Deux catégories: deux objets icônes réutilisés. 5 passages: 17,12,11,12,11 ms (indicatifs). Retour zone initiale: recréation attendue des marqueurs sortis du cache; pas de croissance permanente observée des entrées. Aucun changement Leaflet ni cache, aucun poids mémoire inféré.

## État
Syntaxe HTML inline contrôlée avant écriture. Fonctions renderAgenda identiques après relecture. Main SHA ac5da67cb14c809a16d06fd446e628157f60b294 confirmée inchangée. Aucun accès Supabase. Tests réels DOM/heap/images distantes et Safari encore nécessaires.
