# Today / RaveMap

## Reprise

Le développement semi-autonome utilise la branche GitHub `codex/continuous-development` du dépôt `laforestmaxence-cloud/Ravemap`. La PR #4 et la branche `design/v45-5` ont leur propre historique. Lire leurs changements et leurs CI pour repérer les travaux déjà réalisés. Garder les modifications utilisateur et les fichiers locaux non suivis.

1. À chaque réveil, exécuter `bash automation/resume.sh` pour afficher le statut, les SHA, les PR, les CI, le bail et la file. Puis récupérer les références GitHub, vérifier l’URL d’origin, le SHA, les modifications locales, les PR ouvertes, leurs fichiers et les CI. Dans un nouvel environnement, cloner le dépôt sur la branche dédiée. En présence de travail local en cours, utiliser une copie de travail séparée. Lire les consignes au SHA distant.
2. Lire `design-system/ROADMAP-MASTER.md` en entier pour les priorités, dépendances, décisions et portes de sortie. Consulter `design-system/ROADMAP-V49.md` et les commits pour les résultats récents. Exécuter `node automation/session.mjs` depuis le dépôt. Le tableau maître couvre 78 lignes à l’installation. Le sélecteur les relit à chaque lancement.
3. Prendre la première étape réalisable. Vérifier également les dépendances décrites en prose dans la roadmap. Si un jalon prioritaire contient du travail nouvellement admissible, décomposer ce travail dans `automation/session-work.json` et relancer la sélection. Après chaque lot, compléter les étapes suivantes avec critères vérifiables. Au blocage, inscrire sa cause et la condition de reprise, puis sélectionner une autre étape. Revoir les blocages à la lumière des nouveaux commits et preuves.

## Coordination et exécution

Un coordinateur publie sur la branche dédiée. Acquérir le bail distant avec l’outil documenté dans `automation/README.md` avant de sélectionner les fichiers à modifier. Un autre propriétaire actif garde la main. Utiliser alors la lecture seule, les audits ou des recherches indépendantes. Les autres agents ont des fichiers ou worktrees distincts, un objectif, une preuve attendue et un responsable identifié. Le coordinateur réserve les fichiers partagés, les roadmaps, la file et le Git distant. Vérifier les chevauchements avant intégration. Réserver les tâches parallèles aux ressources déjà incluses et disponibles.

Enchaîner programmation, tests ciblés, correction des échecs et commits cohérents. Vérifier le point d’entrée réellement utilisé et les copies embarquées. Continuer les lots admissibles tant que l’environnement, l’usage inclus et le bail le permettent. Au manque d’espace, utiliser les moteurs déjà installés, des fixtures légères et des suites ciblées. Préserver les travaux et sauvegardes des autres sessions.

Consigner dans Git les identifiants de roadmap, le périmètre, la commande de test, son résultat, les limites et la prochaine étape. Utiliser `done` avec une preuve sur les sous-tâches terminées, `blocked` avec la cause vérifiée sur les autres. Vérifier la branche et le SHA distant après publication avec le bail. En cas de divergence, conserver les commits locaux, relire le nouveau travail, réconcilier dans un worktree et retester avant publication. Contrôler les CI du SHA exact et corriger les régressions. Libérer le bail à la fin de la session.

## Budget et autorisations

Budget supplémentaire de zéro euro. Utiliser exclusivement l’usage inclus. Arrêter au quota et reprendre à son renouvellement. Aucun achat, API payante, Qwen, basculement facturé ou infrastructure payante. Données synthétiques et services locaux jetables pour les tests. Aucun accès au Supabase actif, aucune donnée personnelle réelle, aucun contact externe, aucun secret dans Git ou les journaux. Préserver les branches protégées, les historiques et les données. Fusion, déploiement public, modification de production, opération irréversible ou décision produit importante exigent une autorisation explicite. Traiter les décisions techniques courantes de manière autonome.

## Planification

Le réveil horaire est configuré dans les tâches planifiées de ChatGPT avec l’environnement Codex Cloud hérité. La supervision existante conserve sa fonction de lecture. En cas de reprise manquée, les sources de vérité sont le dernier SHA GitHub, le bail, la file versionnée et les CI. Avant de modifier une programmation, vérifier la liste effective et le dernier résultat pour éviter les doublons. Les limites d’usage, l’indisponibilité du service et les permissions peuvent différer entre sessions.
