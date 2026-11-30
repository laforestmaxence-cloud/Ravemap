# RaveMap — idées validées à planifier

- Illustrations de catégorie : remplacer le marquage intrusif par « Visuel d’illustration », expliquer l’origine IA dans les informations et conserver une distinction honnête avec les photos réelles. Vérifier les obligations de transparence applicables avant publication.
- Événements proposés : photos personnelles multiples, couverture, galerie, compression, droits, modération, stockage sécurisé.
- Profil : photo personnelle, avatar par défaut, visibilité et suppression, stockage sécurisé.
- Carnet et badges : niveaux Bronze, Argent, Or, Platine selon sorties effectuées. Seuils 5/20/50/100 proposés uniquement, à valider. Badges par univers, progression, distinction participation déclarée/vérifiée.
- Robot : incohérence Arras/Lille sur Cliktature - cie Racines Carrées (Hip Open Dance 2027), vérifier source, ville, adresse, GPS, classification et description.

Ces points sont à planifier, pas implémentés. Préserver les corrections V49.1. Aucun changement de production ou Supabase pour cette note.

## Précision future : rangs d'explorateur
Souhait utilisateur : plusieurs sous-rangs par métal, esthétique premium inspirée de la progression compétitive de Counter-Strike mais insignes originaux RaveMap. Proposition non validée : Bronze I–III, Argent I–III, Or I–III, Platine I–III, Diamant I–III, Maître I–II, Légendaire (18 rangs). Étudier XP, défis, classements facultatifs entre amis, progression par diversité, badges rares, prévention des abus et distinction sorties déclarées/vérifiées. Concevoir les visuels ultérieurement. Ne pas implémenter maintenant.

## V49.2 — décisions complémentaires
- Aucun cartouche visible sur les visuels génériques, information générale accessible dans le profil et texte alternatif explicite. Transparence réglementaire à vérifier avant publication.
- Rangs compétitifs inspirés du prestige des jeux de classement, sans reprendre leurs graphismes : Bronze I–III, Argent I–III, Or I–III, Platine I–III à titre de piste. Seuils et design à valider ultérieurement. Pas de classement public obligatoire.
- Photos événementielles et profils personnels reportés, sans activation du stockage à ce stade.

## V49.3 — première session autonome
Audit lecture seule de 7801 lieux terminé; module de détection conservateur ajouté et 9/9 cas fictifs réussis. Voir AUDIT-V493.md. Prochaine tâche : vérifier les candidats réels (Seclin notamment), identifier l'import fautif, préparer un garde de publication hors production. Aucune modification Supabase ni déploiement. V49.2 reste à publier après validation.

## Autonomie — phase 2
Moteur et workflow GitHub Actions préparés sur design/v45-5; état isolé automation/state-v1; 16 tests Node réussis et 4 cycles de file sur fixtures. Contrôles sur code réel et 16 WebP confirmés. Voir automation/AUDIT-PHASE2.md et automation/README.md. Exécution du runner GitHub encore non confirmée. Pas de cron indépendant sur branche non par défaut; reprise au prochain push. Agent IA gratuit désactivé jusqu'à validation d'un fournisseur et de son isolation. Prochaine tâche : vérifier exécution distante puis préparer adaptateur gratuit. V49.4 robot reste prochaine tâche métier.

## V49.4 — contrôle préventif OpenAgenda (30 novembre 2026)
- Audit Supabase en lecture seule : 8 événements publics associés au lieu Ibérica, ville enregistrée Lille, adresse 59113 Seclin. Les 8 liens proviennent du même agenda Métropole européenne de Lille et du même source_id. Importations du 29 au 30 novembre. La provenance est confirmée, mais la fonction exacte ayant écrit le lieu et l'état du JSON source au moment de l'import restent à établir.
- Module hors production design-system/geo-gate-v494.mjs : contrôle des entrées OpenAgenda, décisions hold/review/pass_geo_screen, aucune correction automatique. Un passage au filtre géographique ne vaut pas autorisation de publication. Pas de géocodage externe.
- 15 tests ajoutés (dont le lieu réel enregistré adapté au format OpenAgenda, pas un JSON original), raccordés au CI existant. Résultat distant à vérifier. Commits 77e278ceb14ecd795b694e95ccbd03b756cadb2e, c3dd869e03440a75095fb03fbfc343374366bf56, a19f99addc964c54d1e0c3154bae52c9d4f617b5.
- Prochaine étape : confirmer les tests distants, vérifier le JSON source et les RPC d'import, intégrer le garde dans une copie hors production de la chaîne réellement responsable et tester le chemin complet. Ne pas modifier les événements déjà publiés ni déployer sans accord.
- Décision utilisateur : arrêt des expérimentations Qwen, développement fonctionnel avec ChatGPT manuel et horaire. Ensuite reprendre les fonctionnalités déjà validées, photos et profils notamment; rangs à préciser avant implémentation.

## V49.4 suite — conversion historique hors production
CI 46473507849 : 31/31 réussis, dont 15 tests géographiques. Provenance des 8 événements Seclin : aucun marqueur transverse_v402; importateur historique plausible mais auteur exact non prouvé. RPC transversal de publication publish_guarded_v422 -> publish_transverse_occurrences_v404 identifié; protection SQL encore à préparer. Extraction du code réel de conversion openagenda-sync v7 (application 35.1) dans openagenda-offline-v494.ts, garde V49.4 avant conversion, traitement de page sans réseau/DB; 5 tests d'intégration simulés raccordés au CI Node 22. Commits 8f2d13471c747593dbc70164d43d7b4d2262b03f, 4ec3716ee26d32a7d2d87d4ddb03f171c3c473ed, b4cd10797879daebd232e12b06133e94fba06938. Vérifier résultat distant; pas un test HTTP/DB complet. V49.5 audit complémentaire restant. V49.6 : préparation photos profil dans PROFILE-PHOTOS-V496.md, aucune activation stockage. Aucun déploiement ni écriture Supabase.

### Preuve CI V49.4
Exécution 46474269502 sur b4cd10797879daebd232e12b06133e94fba06938 : 36/36 tests réussis, 0 échec, cinq tests d'intégration de conversion simulée réussis. https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46474269502 . V49.4 conversion historique hors production validée; intégration HTTP/DB et garde RPC transversal encore nécessaires. V49.6 préparation documentée (60da0d969b383829719048f71f7454785853726c).

## V49.5–V49.6 — SQL et éditeur photo isolé
Audit lecture seule : 7801 lieux, 0 ville vide, 0 GPS absent/hors limites/(0,0), 8 adresses vides. location_allowed_v418 retourne true immédiatement pour deleted=false, sans les autres contrôles; garde SQL temporaire geo-transverse-v495.sql et 12 assertions ajoutés (29756d22f6e240f12f93a81ec7713d032da3c9f6, 74146da1b7e95be4e929f13608bd2ef127ca3bdb). Ne pas déployer : examiner les faux positifs, la gestion durable des événements retenus et la compatibilité des adresses avant intégration au publisher. V49.6 : éditeur HTML autonome profile-photo-v496.html (0266511a32bb5d7514c1405b188c310ecfa3a1a1), sélection JPEG/PNG/WebP, aperçu, cadrage, zoom, JPEG 512px <=300 Kio, mémoire seule, CSP sans réseau. HEIC non pris en charge; Safari iPhone non testé. Quatre tests de structure/géométrie (dba30e24fa69be4ac8473bffb4a7eac6dd1629ad), CI PostgreSQL jetable et tests Node raccordés (7786c3a2493c34df9732a0fbf6a2445b937dedee). Résultats CI à confirmer. Prochaine étape : vérifier CI, tester réellement navigateur et compression, puis intégrer au profil de démonstration et préparer stockage sécurisé sans activation. Aucun déploiement, aucune écriture Supabase.
