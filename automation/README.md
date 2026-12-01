# Autonomie RaveMap — phase 2

## Utilisation
Les modifications de la branche design/v45-5 déclenchent le workflow GitHub Actions ravemap-autonomy-v1.yml. Les contrôles sont déterministes, sans dépendance npm ni API IA. Les tâches sont décrites dans automation/tasks.json. Le moteur de file sélectionne une tâche de contrôle autorisée, enregistre son bail dans automation/state-v1:automation-state/state.json, exécute la tâche puis écrit latest.json et l'état final sur cette branche. Les rapports successifs restent dans l'historique Git. Les contrôles de régression sont également exécutés sur chaque révision déclenchante. Le navigateur V48 existant reste indépendant.

## Verrouillage et reprise
Une seule exécution de ce workflow à la fois (groupe concurrency). GitHub peut remplacer une exécution en attente : aucune garantie de traitement de tous les commits. Le bail persistant expire au bout de 15 minutes, le job est limité à 10 minutes. Un bail expiré est récupéré au prochain déclenchement; les échecs observés ont un délai de reprise et au plus 3 tentatives pour les contrôles initiaux. Un échec terminal n'est pas réessayé sans nouvelle décision. Les dépendances non terminées empêchent la sélection. Les pushes d'état sont non forcés et ciblent explicitement automation/state-v1. Le workflow ne pousse ni main ni design/v45-5. Les autres agents (dont ChatGPT) ne partagent pas encore ce bail : ils doivent utiliser des révisions de fichiers et des mises à jour non forcées, ne pas toucher à l'état en parallèle. Le token GitHub a un droit contents:write pour la persistance; ce droit n'est pas intrinsèquement limité à une branche. Les deux checkouts ne persistent pas les identifiants. Aucun code IA non contrôlé ne doit tourner dans ce job.

## Déclenchements et coûts
Le cron GitHub et workflow_dispatch exigent la présence du workflow sur la branche par défaut. Sans modification de main, seul le déclenchement push sur la branche de développement est préparé; une reprise nécessite un nouvel événement admissible (par exemple un nouveau commit réel de l'automatisation ChatGPT). Aucun cron indépendant actif, aucune garantie de délai ou de session 24h/24. Ne pas créer de commits factices pour maintenir un runner occupé.
Les exécuteurs standard sont gratuits dans un dépôt public selon la documentation GitHub. Pas de runner large, de clé API, de serveur, d'artefact supplémentaire ni d'achat. Si le dépôt devient privé, revalider le budget avant toute exécution.

## Futur fournisseur IA : non activé
Les tâches kind=agent restent en attente; kind=approval ne peut jamais être réclamé par le moteur. Aucun fournisseur, compte, clé ou appel IA n'a été configuré. Avant activation, ajouter un adaptateur qui reçoit exclusivement id de tâche, description publique validée, SHA de base et chemins autorisés; qui retourne une proposition de patch et des preuves de tests, sans commande arbitraire issue de la réponse. Exiger une offre gratuite vérifiée, une limite de requêtes et de tokens, aucun basculement payant, arrêt sur quota ou coût inconnu. Ne pas transmettre de données personnelles, secrets, exports Supabase ou données non publiques. Exécution dans un sandbox séparé, sans token d'écriture ni secrets de production; validation du patch, contrôle des fichiers modifiés et tests, puis commit via un composant de confiance sur branche isolée avec comparaison de SHA. Protection de main et approbation de publication à vérifier avant activation. Les demandes de photos/profil/rangs restent dans ROADMAP-V49.md, sans activation de stockage.

## Commandes de vérification
node --test automation/queue.test.mjs
node automation/run.mjs ci
bash automation/verify-sql.sh
bash automation/verify-sql.sh --postgrest
bash design-system/private-media-v602.integration.sh

L’option `--postgrest` ajoute la vérification des jetons signés et de la
révocation administrateur via une API jetable sur le réseau loopback du
conteneur PostgreSQL. Le scénario utilise exclusivement des identités et
des observations synthétiques.

Sources officielles : https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows ; https://docs.github.com/en/billing/concepts/product-billing/github-actions ; https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax

## Coordination des branches de travail

Pour un changement préparé en parallèle, vérifier les commits et PR ouverts de
`design/v45-5`, puis créer une branche dédiée et ouvrir une PR brouillon vers
cette branche. Indiquer l’identifiant du backlog, le SHA de départ, les fichiers
et les tests. Avant intégration, comparer la branche de développement et les
autres PR aux fichiers proposés et résoudre tout recouvrement. Le coordinateur
garde l’écriture exclusive sur `automation/state-v1`. Une PR rend le périmètre
visible, le bail du coordinateur couvre uniquement son workflow.

Le rapport de file affiche `failed_dependency` pour une tâche en attente dont
une dépendance directe ou indirecte a épuisé ses tentatives. Une dépendance qui
peut encore reprendre reste en attente normale. Les tâches indépendantes
restent admissibles selon les règles de sélection existantes. Un contrôle
par ailleurs admissible affiche `awaiting_lease` pendant un bail actif.
Une tâche abandonnée affiche `lease_expired` jusqu’à sa récupération au
prochain passage du coordinateur.

Le résultat d’un contrôle est lié au propriétaire du bail, à la tâche et au
SHA contrôlé. La reprise refuse de valider un résultat laissé par une autre
révision. Le test `writer-fencing.test.mjs` utilise un dépôt Git jetable
pour vérifier une acquisition simultanée, le rejet d'un ancien propriétaire
après réattribution et l’écriture atomique du code et de la libération sur
une même référence. Ce scénario suppose un coordinateur de confiance qui
contrôle les échéances. Le dépôt distant et les autres agents utilisent
leurs règles actuelles, décrites dans [PHASE8.md](PHASE8.md).


## Reprise planifiée avec ChatGPT Plus

Codex Cloud exécute le développement sur les machines d’OpenAI. Les tâches
planifiées du web peuvent relire GitHub avec un connecteur autorisé, par exemple
pour suivre une PR ou préparer une reprise dans un fil existant. Une tâche
de bureau attachée à un projet local dépend de la machine et de l’application.
Une planification web ne garantit pas à elle seule un environnement Codex
Cloud persistant, les droits d’écriture Git ni la disponibilité de PostgreSQL.
Vérifier ces capacités avec un premier cycle réel et garder le point de
reprise dans GitHub. Les tâches Work peuvent aussi suivre des événements PR
GitHub éligibles. Éviter les déclencheurs sur les commits de l’agent lui-même.

Le projet dispose d’une tâche horaire « Développement autonome RaveMap ».
Sa sélection d’environnement est héritée. Vérifier la destination et le
résultat du dernier cycle dans **Planifié** avant de compter sur l’exécution
ordinateur éteint. Utiliser une seule tâche d’écriture. La limite officielle
de Plus est de cinq tâches planifiées actives. Les exécutions consomment
l’usage du forfait. À la limite, attendre la réinitialisation. Consulter
**Paramètres → Utilisation** pour le solde et l’échéance disponibles.

### Consigne de reprise à utiliser dans la tâche existante

> Relire les SHA distants de `design/v45-5` et de la branche de la PR
> brouillon #4 dans `laforestmaxence-cloud/Ravemap`. Lire les deux roadmaps
> au SHA de la PR et vérifier les CI. Si la PR a été fermée ou qu’un autre
> cycle écrit sur la même branche, examiner le nouvel état avant de créer
> des changements. Choisir la prochaine tâche admissible par dépendance.
> Avec un environnement cloud et des droits Git vérifiés, tester hors
> production, committer sur la branche de travail de la PR sans force push,
> puis consigner SHA, CI, échecs et prochaine étape dans le journal. Si les
> outils permettent uniquement la lecture, relever le SHA, les résultats
> et le blocage exact. Arrêter au quota inclus. Budget additionnel zéro,
> aucune API payante, aucun Qwen, aucune fusion, aucun déploiement et aucun
> accès au Supabase actif.

Sources officielles : https://help.openai.com/en/articles/20001545-using-codex-cloud ,
https://developers.openai.com/codex/app/automations ,
https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt ,
https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-usage-limits .
