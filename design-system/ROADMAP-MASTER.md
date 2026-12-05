# TODAY / RAVEMAP — FEUILLE DE ROUTE GÉNÉRALE UNIQUE

**Version 1.0 — 1er décembre 2026**  
**Statut :** document maître proposé, prêt à intégrer au dépôt après validation.  
**Nom commercial provisoire :** Today. **Nom technique :** RaveMap.  
**Dépôt :** `laforestmaxence-cloud/Ravemap` — branche de travail `design/v45-5`.  
**Emplacement proposé :** `design-system/ROADMAP-MASTER.md`.

## 0. Mode d'emploi et sources de vérité

Ce document rassemble la stratégie, les décisions utilisateur et la séquence de réalisation. Il ne remplace ni le code, ni les preuves d'exécution, ni le journal historique [ROADMAP-V49.md](https://github.com/laforestmaxence-cloud/Ravemap/blob/design/v45-5/design-system/ROADMAP-V49.md). À chaque cycle, lire les deux documents et les résultats CI les plus récents. Le journal technique reste la source de vérité pour les commits, les tests et les incidents; le document maître fixe les objectifs et priorités. En cas de conflit, respecter la dernière décision explicite du fondateur, les restrictions de sécurité et les preuves disponibles; signaler le conflit.

Sources : décisions de conception et de développement V1–V57, échanges commerciaux RaveMap/Today, lecture GitHub du 1er décembre 2026 (blob ROADMAP-V49.md `5fb816fbaa7033678975f634b49cfe6fe7288f6d`). Les résultats CI cités ci-dessous proviennent du journal GitHub; ils n'ont pas été réexécutés pour la rédaction de ce document. Aucun changement de code, de production, de Supabase ou d'automatisation n'a été réalisé par cette rédaction.

**États de suivi :** ACQUIS = preuve disponible sur périmètre précisé; PROTO = démonstration ou implémentation isolée, pas nécessairement prête pour le public; EN COURS = travail engagé, validation incomplète; VALIDÉ = décision utilisateur, non synonyme de code réalisé; À FAIRE = travail non attesté; À ARBITRER = hypothèse ou décision non prise; BLOQUÉ = prérequis absent. Les identifiants du backlog sont stables et indépendants des versions techniques. Ne jamais présenter un prototype, une fixture ou une estimation comme un résultat de production.

## 1. Vision, identité et stratégie validées

Today est le moteur de recherche des envies humaines appliqué au monde réel. Sa mission : transformer une envie en expérience réelle, en découvrant ce qui existe, en rapprochant les personnes intéressées et, lorsque l'offre manque, en favorisant la création d'une expérience. Positionnement proposé : « Vis plus. Cherche moins. » / « Le moteur de recherche de tes envies. » La marque vise une communication accessible et universelle, conserve une place aux scènes alternatives et dépasse largement la musique. Today est un nom provisoire : recherche d'antériorité, domaines, magasins d'applications et protection juridique avant adoption officielle. Aucun renommage technique automatique.

### Décisions structurantes

- Lancement public sur toute la France, sans restriction artificielle du catalogue. Les différences de densité locale doivent être transparentes. Une fonction complexe peut être expérimentée localement sans limiter l'accès national au catalogue.
- Publics prioritaires : jeunes amateurs de sorties, voyageurs/nomades, couples et groupes d'amis, personnes souhaitant rencontrer du monde. Campagnes adaptées à chacun, uniquement sous la marque, sans apparition du fondateur.
- Trois piliers : moteur des envies, assistant de voyage, réseau social centré sur les expériences réelles. L'IA doit notamment rapprocher les envies; l'assistant reste facultatif et contrôlable.
- Activités : événements, festivals, petites soirées et associations, artisans et ateliers, lieux insolites, nature/randonnées, sports, restaurants et expériences culinaires, patrimoine et culture, activités gratuites. Ajouter les expériences permanentes en distinguant leurs horaires des événements datés.
- Contributions ouvertes : ajout de lieux/événements avec contrôle et confirmation organisateur lorsque pertinent; demandes d'activités inexistantes; propositions d'expériences rémunérées pour créateurs majeurs éligibles et vérifiés, artisans, professionnels, associations, organisateurs, collectivités et passionnés. Pas de troc, monnaie virtuelle ni rémunération financière des contributions au catalogue. Jours Plus offerts possibles après validation; une activité rémunérée reste distincte d'une contribution éditoriale.
- Aucun événement réservé aux abonnés du seul fait de l'abonnement. Freemium fondé sur les services supplémentaires. Pas de revente de données personnelles; publicité discrète, pertinente et identifiée; consentement lorsque requis. Les statistiques professionnelles doivent être agrégées avec protection contre la réidentification.
- Ambition : entreprise européenne puis internationale, largement automatisée, initialement gérée seul, autofinancée si possible, ouverte à l'investissement si nécessaire et à une éventuelle revente. Réinvestir presque tout le bénéfice disponible la première année, sans confondre bénéfice, trésorerie et chiffre d'affaires.
- Budget avant revenus : 0 € supplémentaire autant que possible; test publicitaire de 100 € envisagé, non autorisé à la dépense. Budget initial historique inférieur à 500 €, à confirmer avant engagement. Aucun Qwen, aucune dépense, aucune modification de production ou Supabase sans autorisation explicite.

## 2. État de départ technique — V57.3

| Domaine | État attesté ou rapporté | Reste à vérifier / réaliser |
|---|---|---|
| Carte, agenda, recherche, géolocalisation, filtres | Fonctions existantes rapportées dans l'historique; refonte premium, ouverture carte et 5 onglets | Vérifier par rapport à la branche et au produit réellement publié; tests Safari iPhone physique |
| Design | Trois thèmes préservés; 16 illustrations WebP originales; fiches premium et aperçu autonome | Qualité réelle mobile, accessibilité, attribution des visuels et licences, branding Today après accord |
| Données | Import OpenAgenda, classification et contrôles géographiques; protections SQL hors production; DATAtourisme envisagé | Inventaire actuel sources/licences, chaîne HTTP/DB, couverture, protections de publication et réconciliation |
| Recommandations | Moteur existant, envies/disponibilités, pépites et gratuité rapportés | Auditer ce qui est réellement branché; moteur sémantique multilingue et qualité mesurée |
| Médias et profil | Éditeurs, galerie, avatar, IndexedDB et tests locaux | Stockage serveur, identité réelle, politiques d'accès, synchronisation multi-appareils, HEIC et gestes réels |
| Social | Amis, invitations, blocage, visibilité, notifications locales testés sur le périmètre de démo | Autorisation serveur, comptes réels, notifications réelles et modération |
| Carnet | Confidentialité locale du carnet imbriqué validée sur 4c5dafd; dérivation privée depuis déclarations locales engagée | CI postérieures à 13f7d097, coordonnées réelles sur carte, suppression/réconciliation, aucune preuve de présence serveur |
| Prestige | 18 insignes B Prestige, moteur et preuves en simulation | Seuils et finitions à arbitrer; preuve vérifiée serveur, anti-abus, pas de fausse participation |
| Autonomie | GitHub Actions et file de tâches phase 2; automatisation ChatGPT horaire existante | Pas de garantie d'exécution continue; gestion quotas, conflits, reprises et rapports; agents métier non installés |
| Monétisation/marketing | Décisions stratégiques validées | Paiements, partenaires, acquisition, agents et offres réelles non attestés |

### Référence de non-régression

- CI [46536592071](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46536592071) sur `4c5dafd` : 97 tests Node + 12 contrôles géographiques SQL + 44 contrôles navigateur; CI [46536591905](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46536591905) : 8 régressions + 3 mobiles; audit antérieur 18 cas. Total documenté 182, sans double comptage; autres suites SQL et skip WebKit offline préexistant à conserver comme tels.
- ZIP `15435605010` : contrôle documenté, 463574 octets, 56 entrées, 16 WebP, SHA256 `9675fce132550109a26eb6000f74ece5690560dc58a06d6ed31102e1b3087370`. Ne pas le confondre avec une archive des modifications plus récentes.
- Dernier travail V57.3 décrit : `61ea8e1` à `13f7d097`. CI [46537483868](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46537483868) et [46537483873](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46537483873) non confirmées dans le journal consulté. Lire l'état courant avant de choisir la prochaine tâche; ne pas relancer un correctif déjà fait.
- Données fictives isolées et déclaration locale non vérifiée; aucune preuve d'autorisation serveur, aucune notification push, aucun test physique iPhone récent certifié, aucun déploiement récent autorisé.

## 3. Séquence de livraison (priorités proposées, pas dates promises)

| Jalon | But | Porte de sortie |
|---|---|---|
| J0 — V57.3+ | Stabiliser l'existant et documenter la vérité technique | CI et ZIP vérifiés, régressions corrigées, carte/carnet privés cohérents |
| J1 — Fondations | Intégrer le produit réel, données et sécurité | Identité, autorisations, imports et restauration testés hors production |
| J2 — Bêta France | Carte intelligente, envies, voyage et rencontres | Parcours complets sur appareils réels, couverture mesurée, consentements et modération; validation humaine |
| J3 — Lancement national gratuit | Catalogue complet et découverte, acquisition initiale | Pages publiques utiles, partenaires pilotes, mesures de fidélisation, validation de publication |
| J4 — Premiers revenus | Plus/Explorer et services partenaires | Valeur prouvée, paiements et désabonnement testés, fiscalité/conditions vérifiées |
| J5 — Marché collaboratif | Demande inversée, expériences, créateurs | Réservations réelles sûres, support, litiges, annulations, économie unitaire acceptable |
| J6 — Intelligence territoriale et automatisation | Pro, collectivités, Founder Studio, acquisition industrialisée | Agrégation fiable, réidentification maîtrisée, consentements et quotas, clients réels |
| J7 — Europe | Répliquer le modèle selon les données | Sélection documentée des pays, licences, localisation, support et marge validés |

Les travaux SEO, données, sécurité, préparation commerciale et coordination peuvent avancer en parallèle avec des périmètres isolés. Aucune date ne doit être déduite d'un numéro de version. Le premier lancement n'attend pas l'intégralité des ambitions.

## 4. Backlog maître — Produit et infrastructure

Les statuts indiquent le point de départ de ce document, à réviser avec preuves. Le jalon fixe le moment cible de validation, pas nécessairement le début du travail.

### A — Stabilisation et infrastructure

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| A01 | J0 | ACQUIS | Récupérer CI postérieures à 13f7d097, corriger échecs et préserver 182 contrôles acquis sans supprimer d'assertions. |
| A02 | J0 | ACQUIS | Carnet depuis déclarations explicites : exclure futur/en cours/annulé/online/statut ou GPS invalide; dédoublonner, retirer si dernière déclaration supprimée; confidentialité privée et isolation compte/invité. |
| A03 | J0 | ACQUIS | Afficher les lieux dérivés à leurs coordonnées valides sur la carte, sans inventer de visites ni confondre fixtures et réels; tester reload, révocation, quota, concurrence. |
| A04 | J0 | ACQUIS | Vérifier nouvel ZIP via téléchargement, CRC, SHA256, inventaire et aperçu autonome; synchroniser srcdoc; vérifier preuve de stockage selon contexte HTTP/file://. |
| A05 | J1 | EN COURS | Audit des composants existants, supprimer les duplications uniquement après tests; cartographier frontend, SQL, Edge Functions, jobs et secrets. |
| A06 | J1 | PROTO | Identité Supabase/Auth, séparation des comptes, sessions, RLS deny-by-default, contrôle d'accès serveur pour chaque opération; tests intercomptes. |
| A07 | J1 | EN COURS | Stockage médias sécurisé, quotas, compression, contrôle format/taille, suppression et révocation, accès privé et URLs signées; migration réversible. |
| A08 | J1 | EN COURS | Sauvegarde/restauration, observabilité, alertes erreurs, migrations testées en environnement isolé, secrets non exposés, limitation de débit. |
| A09 | J2 | BLOQUÉ | Test physique Safari iPhone, tactile/pincement, HEIC, ouverture preview HTTPS isolée, appareils variés et accessibilité; nécessite fondateur/appareils. |
| A10 | J2 | À FAIRE | Audit sécurité, confidentialité et conformité applicable, export/suppression de compte, plan de réponse incidents; validation avant ouverture publique. |
| A11 | J1 | À ARBITRER | Hors ligne : définir périmètre réellement utile, cache et synchronisation sans exposer de données privées. |

### B — Données, catalogue et qualité

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| B01 | J1 | EN COURS | Inventorier sources, licences, crédits, quotas et droits commerciaux; OpenAgenda et DATAtourisme prioritaires, sites/Shotgun/Facebook seulement via accès et réutilisation autorisés. |
| B02 | J1 | EN COURS | Chaîne d'import réelle auditée, normalisation date/fuseau/adresse/GPS, provenance, source IDs, import idempotent et reprise sur erreur. |
| B03 | J1 | ACQUIS hors production (candidat) | Garde géographique avant publication (ex. Arras/Lille, Seclin), mise en attente et revue des cas ambigus; aucune suppression excessive ni correction inventée. |
| B04 | J1 | PROTO | Taxonomie catégories/genres/envies, reclassification des données existantes et nouvelles; vérifier versions 23.4–23.6 et 34.x avant modification. |
| B05 | J2 | PROTO | Dédoublonnage conservateur, état annulé/reporté, liens, dates, renouvellement; mesure de couverture et fraîcheur par département. |
| B06 | J2 | À FAIRE | Modèle distinct événement/lieu/activité permanente/expérience; intégrer nouveaux univers, prix et accessibilité selon source. |
| B07 | J2 | À FAIRE | Contributions, confirmation organisateur, vérification, modération, droits images et transparence des illustrations IA; historique des corrections. |
| B08 | J3 | À FAIRE | Tableau couverture nationale : événements actifs, source, fraîcheur, erreurs, densité par zone et envies non satisfaites; ne pas annoncer un catalogue exhaustif du monde réel. |

### C — Découverte et moteur des envies

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| C01 | J2 | PROTO | Carte plein écran, épingles, aperçu, agenda, recherche, géolocalisation volontaire, thèmes et navigation cinq onglets; audit sans perdre l'existant. |
| C02 | J2 | PROTO | Fiches immersives : description, horaires, prix, source, réservation lorsqu'elle existe, accessibilité, favori, partage; jamais inventer d'information. |
| C03 | J2 | PROTO | 16 envies concrètes, recherche libre, filtres de date/distance/catégorie/budget et disponibilités; distinguer les fonctions existantes des nouvelles. |
| C04 | J2 | À FAIRE | Compréhension sémantique d'une envie exprimée en langage naturel; contraintes fortes appliquées avant classement; résultats explicables et sans hallucinations. |
| C05 | J3 | PROTO | Pépites méconnues, activités gratuites, suggestions du jour et Surprends-moi basique; signaler manque de données plutôt qu'inventer popularité. |
| C06 | J4 | À FAIRE | Personnalisation des goûts modifiable et réinitialisable, diversité et contrôle de l'utilisateur; test de personnalité optionnel à définir. |
| C07 | J4 | À FAIRE | Assistant IA facultatif, quotas et coûts contrôlés, recommandations à partir de résultats réels, suggestions avancées et alertes volontaires. |
| C08 | J3 | À FAIRE | Envie collective simple : invitation par lien, votes, préférences, budget et disponibilités; accès web invité; version avancée Plus à définir. |
| C09 | J4 | À FAIRE | Surprends-moi avancé avec intensité de découverte, contraintes respectées et explication; aucune réservation automatique. |

### D — Travel, Connect, Memories

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| D01 | J2 | PROTO | Mode voyage autour de moi, destination et trajet; vérifier itinéraires et fournisseur de routage, temps réels et fuseaux. |
| D02 | J4 | PROTO | Voyage vivant : recommandations par étape raccordées à D01 sur fixtures en V66.7 (190b357d); budget total raccordé en V66.8; intégration hôte, temps réels, météo si source fiable à valider; pas de réservation implicite. |
| D03 | J4 | PROTO | Voyage mystère raccordé à D01 sur fixtures en V66.7 (190b357d); destinations selon envies, intégration hôte, itinéraires partageables, budget total raccordé en V66.8, confidentialité et révocation du lien à valider. |
| D04 | J2 | PROTO | Profil, avatar, pseudo, amis/demandes, retrait/blocage, confidentialité publique/amis/moi; vérifier serveur et comptes réels. |
| D05 | J2 | PROTO | Participants visibles selon autorisations, invitations depuis fiche événement (fenêtre basse, sélection multiple) et suppression depuis profil; notifications et refus cohérents. |
| D06 | J2 | À FAIRE | Groupes de sorties spontanées, communautés locales et rencontres par envies communes, avec accord, signalements, règles de sécurité et sans localisation en temps réel automatique. |
| D07 | J3 | PROTO | Carnet, photos et carte de vie privée par défaut; distinction déclaration/participation vérifiée; partage volontaire et suppression. |
| D08 | J3 | PROTO | Insignes B Prestige, niveau général toutes catégories, progression; finaliser barème et design avec fondateur, ne pas récompenser une fausse visite. |
| D09 | J3 | EN COURS | Défi des 30 expériences et récapitulatif « Mon année avec Today » fondés sur des données réelles ou explicitement déclarées; partage optionnel et export. |
| D10 | J4 | À ARBITRER | Organisation fine des communautés, groupes temporaires, passions, voyageurs : choix restants à préciser sans supposer leur validation. |

## 5. Modèle économique et backlog commercial

### Offres consommateurs validées dans leur principe

| Today Free | Today Plus | Today Explorer |
|---|---|---|
| 0 € | 3,99 €/mois (France) | 8,99 €/mois (France) |
| Tous les événements et découverte essentielle, carte, recherche par envies, fonctions sociales de base et voyage simple | Services avancés envisagés : personnalisation, alertes, envie collective avancée, sans publicité | Assistant IA avancé, voyage vivant, programmes multijours, optimisation budget, avantages partenaires éventuels |

Le détail des droits reste à valider avant implémentation. Adaptation tarifaire par pays; essai gratuit de 7 jours et parrainage validés dans leur principe. Règles d'éligibilité, durée des jours offerts, renouvellement, prix annuels et limites IA à arbitrer. Les services de base doivent rester réellement utiles. Ne pas créer de paywall sur l'information ou les protections essentielles.

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| E01 | J4 | VALIDÉ | Définir matrice des droits Free/Plus/Explorer, référence France, prix locaux, valeur mesurée; test avant généralisation. |
| E02 | J4 | À FAIRE | Paiement abonnement, taxes applicables, facturation, droits serveur, essai 7 jours, renouvellement clair, résiliation, remboursements et webhooks idempotents. |
| E03 | J4 | VALIDÉ | Parrainage Plus offert, contributions validées récompensables en jours Plus, pas d'argent; plafonds et antifraude à définir. |
| E04 | J4 | À FAIRE | Publicité contextuelle discrète et identifiée; préférences, consentement applicable et contrôle du classement organique; aucune revente de données personnelles. |
| E05 | J5 | VALIDÉ | Today Creator : inscription gratuite, publication d'activités gratuites sans frais, commissions dégressives pour réguliers, réduction associations. Taux exacts à définir. |
| E06 | J5 | À FAIRE | Créateurs majeurs éligibles, identité/activité/qualifications/assurances selon cas, conditions, réputation, avis après expérience vérifiable. |
| E07 | J5 | À FAIRE | Réservation et paiement marketplace via prestataire adapté, remboursements, annulation, versements, litiges, support humain et fiscalité; pas de fonds gérés artisanalement. |
| E08 | J5 | EN COURS | RaveWish / demandes non satisfaites : regrouper envies similaires, recueillir votes, contacter prestataires volontaires après validation, proposer dates/prix, permettre création utilisateur. |
| E09 | J5 | EN COURS | Distinguer intérêt/vote/réservation; seuil minimum explicite, confirmation et expiration, activité créée sans promesse de résultat. |
| E10 | J6 | VALIDÉ | Today Pro : détection de demande et opportunités organisateurs; tester volonté de payer, données fiables et résultats mesurables. |
| E11 | J6 | VALIDÉ | Today Territoires / Insights : observatoire agrégé des envies, offre/demande et rapports collectivités; seuils d'anonymisation, faible volume masqué, aucun export individuel. |
| E12 | J6 | À ARBITRER | Tarifs Pro/Territoires, commissions, licences, offres promotionnelles. Pistes historiques : Pro 29,90 € HT/mois, Territoires dès 99 € HT/mois, commissions 5–12 %; non approuvés ni validés par le marché. |

## 6. Acquisition, marque et partenariats

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| F01 | J2 | VALIDÉ | Today provisoire; vérifier antériorités INPI/EUIPO, domaines et stores; identité universelle; aucun changement définitif sans décision. |
| F02 | J3 | VALIDÉ | Quatre campagnes : sorties, voyage, couples/amis, rencontres; communication exclusivement marque. |
| F03 | J3 | EN COURS | Pages SEO utiles par événement/ville/envie, données structurées pertinentes, indexation, sitemap, canonical, gestion expirés et Search Console; éviter pages pauvres ou trompeuses. |
| F04 | J3 | VALIDÉ | Contenus Instagram/TikTok : insolite, festivals, gratuit, voyage, rencontres, nouvelles expériences; démos, animations, montages musicaux autorisés, voix off IA, témoignages volontaires. |
| F05 | J3 | À FAIRE | Chaîne contenu : sélectionner données réelles, scripts, droits images/musiques, montage, validation humaine, programmation et analyse. Vérifier permissions API et conditions avant automatisation publique. |
| F06 | J6 | VALIDÉ | Monter progressivement à plusieurs publications nationales/jour, contenus régionaux et par public, comptes régionaux à terme; augmenter uniquement si qualité et conversion démontrées. |
| F07 | J3 | VALIDÉ | Partenaires prioritaires : offices de tourisme, campings et aires de camping-car; festivals et associations ensuite. Prospection personnalisée et conforme, aucun spam. |
| F08 | J3 | VALIDÉ | Kit gratuit : QR code fonctionnel, affiche, guide des environs, page établissement, module intégrable, statistiques agrégées du lien; tester attribution et actualisation. |
| F09 | J3 | À FAIRE | CRM : prospects, origine licite, pertinence, brouillons, approbation, suivi réponses/opposition, relances limitées et envoi autorisé. |
| F10 | J3 | VALIDÉ | Campagnes virales : Ma carte de vie, défi 30 expériences, voyage mystère, week-end des amis, prochaine aventure en couple, Mon année avec Today, Scanne et découvre. Partage des envies non satisfaites et parrainage également retenus. |
| F11 | J3 | À FAIRE | Liens partageables utilisables sans installation, attribution, conversion et protection du partage privé; ne jamais publier une localisation individuelle sans accord. |
| F12 | J3 | VALIDÉ | Test publicitaire de 100 € envisagé : proposition 4 × 25 €, après validation du produit et autorisation de dépense; mesurer activation et rétention, pas seulement vues. |
| F13 | J6 | À FAIRE | Croissance vers 100 000 inscriptions cumulées : objectif non garanti; mesurer utilisateurs actifs séparément. Après ce cap, fidélisation, expansion UE, automatisations et réinvestissement. |

### Objectifs d'acquisition (propositions à mesurer)

À 100 inscriptions : entretiens, qualité des recherches et parcours. À 1 000 : retour à 7/30 jours, récurrence. À 5 000 : expérimentation des services payants si valeur prouvée. À 10 000 : vérifier coûts unitaires et premiers partenaires. À 50 000 : consolider densité et support. À 100 000 : décision expansion fondée sur rétention et données. Ces paliers n'autorisent ni publication ni dépense à eux seuls.

## 7. Today Core / Founder Studio — Entreprise automatisée

Cinq agents prioritaires validés : Director (coordination), Data, Developer, Sales et SEO. Les noms désignent des rôles et non des agents effectivement déployés. Marketing vidéo, Finance, Support, Trust, Intelligence, Community, Design et Global à ajouter selon besoin et budget. L'IA est réservée aux tâches qui la nécessitent; code classique pour calculs, QR, dédoublonnage simple, imports, statistiques et tests. Ne pas supposer qu'un abonnement ChatGPT inclut l'API.

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| G01 | J0 | PROTO | Réutiliser file de tâches et workflow GitHub Actions existants, automatisation ChatGPT horaire, journal et verrou de concurrence; aucune promesse de service 24 h continu. |
| G02 | J1 | À FAIRE | Today Core : objectifs, identifiants stables, états, dépendances, responsable, bail/lock, reprise idempotente, preuve, historique; circuit breaker et arrêt manuel. |
| G03 | J1 | À FAIRE | Permissions minimales, secrets isolés, plafonds de quotas, dépenses à 0 par défaut, alerte en cas d'échec répété; protection branche/production. |
| G04 | J1 | PROTO | Developer : modifications sur branche autorisée, tests Node/SQL/Chromium/WebKit, contrôle ZIP, rapport SHA/CI et documentation; aucune fusion/déploiement sans accord. |
| G05 | J2 | À FAIRE | Data : inventaire sources, licence, qualité, import en staging, doublons, couverture, alertes; ne pas publier automatiquement une source non approuvée. |
| G06 | J3 | À FAIRE | Sales : identifier partenaires, préparer messages, CRM et kits; aucune action publique sans validation. |
| G07 | J3 | À FAIRE | SEO : pages utiles en prévisualisation, audit indexation, suggestions de correction et suivi réel; publication validée. |
| G08 | J3 | À FAIRE | Founder Studio privé mobile : finances, agents pause/reprise, validations, partenaires, croissance, données, suivi technique, sécurité; authentification et audit des actions. |
| G09 | J3 | À FAIRE | Rapport quotidien, hebdomadaire, alertes décisions/anomalies et état actualisé; inclure actions réelles, limites, coûts, erreurs et preuves. |
| G10 | J6 | À FAIRE | Marketing automatisé, Finance, Support, Trust, Intelligence, Global et autres rôles selon besoin; validation humaine des contenus et décisions sensibles. |

**Outils envisagés (à vérifier selon quotas et droits) :** GitHub Actions et Pages, Supabase et éventuellement Cron/Queues, Python, FFmpeg, ChatGPT, Gmail, Search Console, outils officiels Instagram/TikTok. Pas d'ajout de fournisseur payant ni de Qwen. La publication programmée et les API externes sont conditionnées aux accès approuvés. Ne jamais contourner les limites de plateforme.

### Politique opérationnelle

| Autorisation | Exemples |
|---|---|
| Autonome, sans risque | Lire, analyser, tester, préparer brouillons, prévisualiser localement, écrire code sur branche de travail déjà autorisée, documenter résultats |
| Approbation humaine avant action | Publier, démarcher réellement, déployer, changer tarifs, activer nouveau fournisseur, modifier production/Supabase, dépenser, signer contrat, partager données |
| Arrêt et alerte | Fuite, risque de perte de données, quota/dépense non autorisée, régression critique, violation licence, comportement anormal, incohérence d'identité |

Les droits sont minimaux, avec contrôle d'accès côté serveur. Un rapport n'est pas une preuve d'exécution sans commit/log/artifact ou résultat vérifiable. Un agent ne peut pas s'octroyer ses propres permissions. Un arrêt général doit conserver l'accès humain aux outils indispensables de sécurité et de restauration.

## 8. Expansion internationale

| ID | Jalon | État | Livraison / critère principal |
|---|---|---|---|
| H01 | J1 | EN COURS | Préparer langues, pays, devises, fuseaux, formats, traduction et recherche translingue; aucune dépendance France codée en dur sans justification. |
| H02 | J7 | VALIDÉ | Choix du premier pays selon données et potentiel commercial, pas selon préférence présupposée. Étudier Espagne, Belgique, Allemagne, Portugal, Italie, Pays-Bas et autres marchés pertinents. |
| H03 | J7 | À FAIRE | Grille comparée : données/licences, demande touristique et locale, coût acquisition, monétisation, adaptation, concurrence, conformité/support. Pondération à valider. |
| H04 | J7 | À FAIRE | Tester un marché choisi, sources, langues, partenaires, coûts, rétention; adapter prix, fiscalité, droit consommateur, sécurité et support. |
| H05 | J7 | À FAIRE | Déployer progressivement après accord humain et preuve de viabilité; préparer réplication et documentation pour chaque nouveau pays. |

## 9. Mesures de réussite et finance

**Indicateur directeur :** expériences réellement vécues grâce à Today, mesurées lorsque possible par signal volontaire, réservation ou participation vérifiée, avec distinction explicite entre catégories de preuve. Ne pas maximiser le temps d'écran. Ne jamais attribuer une visite automatiquement à partir d'un favori, d'une invitation ou d'une coordonnée GPS.

| Domaine | Indicateurs |
|---|---|
| Produit | Recherches satisfaites, temps jusqu'à résultat utile, taux sans résultat, favoris et sorties, rétention J7/J30, désactivation de personnalisation |
| Data | Nombre actif, couverture par zone et catégorie, fraîcheur, doublons, anomalies, provenance et licences |
| Acquisition | Visites par canal, inscriptions uniques, activation, actifs mensuels, rétention, coût par actif, parrainages et partenaires |
| Commercial | Prospects, accords, partenaires actifs, abonnements et désabonnements, réservations, conversions réelles |
| Finance | CA HT, encaissements, commissions nettes, TVA/taxes, frais de paiement, IA/hébergement, marge, trésorerie et réserve |
| Technique | Tests réussis/échoués/ignorés, incidents, temps de réponse, quotas, preuves ZIP et état des tâches |
| Confiance | Signalements, temps de traitement, remboursements, fraudes, défauts de confidentialité, vérifications créateurs |

Ne pas inventer de chiffres pour remplir le tableau. Indiquer « non mesuré » et l'origine, la période et le dénominateur de chaque mesure. Les hypothèses financières des conversations sont des scénarios, pas des prévisions. Le budget 0 € est un objectif avant revenus; certains coûts légaux, techniques et humains peuvent être incontournables. Les dépenses nécessitent l'autorisation du fondateur. Le seuil de rentabilité dépend des coûts réels et de la conversion; ne pas engager de campagnes avant d'avoir des mesures de valeur et une capacité de support.

## 10. Première liste d'exécution ordonnée

1. Lire ce document et ROADMAP-V49.md courant; récupérer les CI récentes et les changements depuis la dernière preuve; vérifier que le périmètre autorisé n'a pas changé.
2. A01–A04 : finir V57.3+, vérifier dérivation carnet, projection privée réelle, concurrence, quota, compte/invité, suppressions et archive. Ne pas créer de fausses visites. Si CI rouge, traiter la cause avant ajout de fonctionnalité.
3. A05–A08 et B01–B05 : auditer interfaces existantes, définir migration serveur et sécurité hors production, inventaire des sources et gardes géographiques; préserver acquis.
4. C01–C04, D01, D04–D06 : rendre les fonctions essentielles utilisables de bout en bout avec données et identité réelles, dans une préproduction approuvée. Maintenir moteur des envies, voyage, rencontres au cœur du lancement.
5. G02–G05 : consolider coordination, preuves, sécurité, file de tâches et contrôles de quotas. Ne pas lancer cinq agents indépendants avant d'avoir un mécanisme de verrouillage fiable.
6. A09–A10 : organiser tests physiques et revue de sécurité; définir ce qui est suffisamment fiable pour une bêta. Si accès iPhone ou compte de test absent, signaler le blocage, poursuivre uniquement tâches indépendantes.
7. F01–F09 et G06–G09 : préparer identité, pages SEO, CRM, kits, Founder Studio et contenu en brouillon. Aucune communication publique sans validation.
8. J3 : lancement national gratuit après accord explicite, avec catalogue vérifié et fonctions de base. Mesurer l'utilité avant monétisation.
9. J4 puis J5 : services Plus/Explorer, voyages avancés, création à la demande et marketplace après validation juridique, sécurité et demande réelle.
10. J6–J7 : observatoire, agents supplémentaires, croissance et internationalisation après validation des métriques et coûts.

### Définition d'une tâche terminée

Objectif et dépendances identifiés; code/doc réellement modifié si nécessaire; SHA et liens de preuve; tests ciblés et non-régression exécutés; limites et anomalies consignées; confidentialité et coûts respectés; documentation et archive synchronisées si concernées; résultat reproductible. État « en attente CI » n'est jamais « terminé ». Ne pas retirer ou affaiblir des tests pour rendre le résultat vert. Ne pas compter deux fois une assertion. Ne pas déclarer une fonctionnalité « production » si elle tourne seulement dans un prototype.

### Format de rapport pour chaque session

```
Date / version / branche :
ID backlog + objectif :
État réel avant / après :
Commits et fichiers :
CI (liens, acquis, échecs, skips) :
Archive (ID, SHA256, CRC, périmètre) :
Limites / blocages / autorisations nécessaires :
Dépenses / production / données personnelles :
Prochaine tâche unique + condition de démarrage :
```

## 11. Décisions restant ouvertes (ne pas les inventer)

- Adoption officielle de Today, slogan définitif, domaines et protection de marque; conserver RaveMap techniquement d'ici là.
- Répartition détaillée Free/Plus/Explorer, quotas assistant, essai/parrainage, tarifs locaux, commissions exactes, prix professionnels, publicité et taxes.
- Architecture communautaire fine, modération, limites d'âge selon services, tests de personnalité, mode hors ligne, seuils et design Prestige, fournisseurs routage et IA.
- Politique juridique et fiscale marketplace, assurances, conditions d'annulation et responsabilité, choix prestataire de paiement, règles de preuve des expériences.
- Budget réel, statut de l'entreprise, dates de lancement, pays suivants, seuils d'agrégation et objectifs de rétention fondés sur données.
- Autorisation explicite d'intégrer le présent document au dépôt, de modifier les consignes de l'automatisation existante, de changer la production/Supabase ou de publier.

## 12. Horizon indicatif et suivi des versions

Ordre de grandeur évoqué auparavant : première version publique 2–4 semaines; premiers services commerciaux 1–3 mois; écosystème avancé 3–6 mois; vision complète 6–12 mois dans un scénario favorable. Ce ne sont ni des engagements ni un chiffrage audité; un produit sécurisé, une marketplace et une entreprise européenne peuvent demander nettement davantage de temps, de ressources et d'interventions humaines. Recalculer les estimations avec la cadence réelle des tâches terminées, les dépendances, les tests physiques, les autorisations et les coûts. Ne pas extrapoler les 14 heures personnelles déjà consacrées comme 14 heures de travail d'ingénierie.

Pour maintenir une référence unique, conserver les identifiants de ce document, mettre à jour les statuts à partir de preuves, enregistrer les décisions datées et relier les nouvelles entrées du journal technique à un ID backlog. Ne jamais réécrire l'historique. Toute nouvelle fonctionnalité non prévue passe par arbitrage ou ajout explicite et documenté.

**Fin — ROADMAP-MASTER V1.0**

## 13. Mise à jour opérationnelle V57.7 — 1er décembre 2026

J0 A01–A04 acquis **sur périmètre local**, CI [46540580513](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46540580513) et [46540580520](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46540580520) réussies sur 59cc7df1; 194 contrôles cumulés (192+2). ZIP 15435867969 contrôlé effectivement, CRC OK, SHA256 1ccb7c1eab397aab472a85d0615d69b7d4b597520ea3f37d58092f021fc6cd55. Tests physiques A09 reportés; identité et données serveur non validées.

[AUDIT-V577.md](./AUDIT-V577.md) ouvre A05/B01–B03, commit 477ed434. Prochaine priorité B03 : vérifier la chaîne de publication SQL et corriger hors production le contournement historique `deleted=false` de V418, sans assimiler le test pg_temp V495 à un correctif déployé. Préserver la file de revue. Ensuite A06 et poursuite A05/B01/B02; aucun Qwen, aucune dépense, aucun déploiement, aucun accès Supabase actif.

## 14. Mise à jour V57.8 — B03 correctif intégré hors production

[Audit V57.8](./AUDIT-V578.md). Correctif candidat [73b41ffd](https://github.com/laforestmaxence-cloud/Ravemap/commit/73b41ffdad6c60731c7a2468a07f8b72fdf353fd), test corrigé [25ac6029](https://github.com/laforestmaxence-cloud/Ravemap/commit/25ac60294f0b5efddf9e458648a5613a7dcdb547). CI [46544059610](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46544059610) : 97 Node et 12 géo historiques passés; nouveaux cas guard et publication passés, échec d'assertion SQL de comparaison de tables corrigé; CI suivante [46544213362](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46544213362) non confirmée. 194 acquis historiques conservés, pas de nouveau décompte ni ZIP confirmé. B03 EN COURS jusqu'à preuve intégrale. A05 inventaire statique tables/RPC/auth; B01 règles publiques OpenAgenda/DATAtourisme documentées; B02 écart index.ts/v40.2-detailed et capture/reprise; A06 frontière auth.uid() versus identité de test. Priorité unique : confirmer CI corrigée, traiter tout échec puis tester contrat B02; A06 ensuite en environnement isolé. Pas de production, Supabase actif, dépenses ni Qwen.


### V57.8 — deuxième exécution et correctif de l'assertion de reprise
CI 46544213362/25ac6029, job 142291120367 : PASS conservation intégrale des snapshots brut/revue, idempotence, payload inchangé maintenu en quarantaine, correction non publiée sans revue concordante, en plus des trois premières notices V578. Dernière assertion de reprise après correction/revue échoue (recovery failed). Commit c91ab6d4 sépare l'appel publish_guarded_v422() des SELECT count(*) pour éviter une observation dans la même expression SQL et ajoute diagnostic des trois valeurs; cause exacte encore à confirmer, aucun assouplissement de l'assertion ni changement du publisher. CI regression 46544213388 success. 194 acquis historiques; B03 toujours EN COURS, suite intégrale et ZIP à confirmer. Prochaine priorité : lire CI c91ab6d4 ou suivante, si échec diagnostiquer les valeurs et corriger le vrai défaut, ne pas passer à B02 avant validation. Aucun déploiement, aucune dépense, aucun Qwen, Supabase actif non touché.

### Preuve B03 — 1er décembre 2026, V57.9
CI [46597022952](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46597022952) sur `f9de2c21` : PostgreSQL jetable, garde et publisher intégrés, 16 fixtures, conservation brut/revue, quarantaine, correction avec revue concordante publiée une seule fois, refus droits clients; 97/97 Node et 56 PASS navigateur. ZIP 15462152101 contrôlé (CRC, 56 entrées, 16 WebP, SHA256 fbcddf11c7f909135b86b12a4c1c1f9aac8a92516ba7234fd52a7dc3f4c38589). B03 acquis uniquement sur ce candidat hors production; correspondance GPS/commune et schéma/chemin actif non attestés, aucune migration autorisée. B02 peut avancer hors production; nouveau contrat atomique en cours, non encore validé. Voir journal V57.9.

### Preuve B02 — V58.1
CI [46598184100](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46598184100) sur `08f495ec` : six notices PASS B02 (reproduction historique, capture atomique, version ancienne, curseur répété, bail, rollback/reprise), neuf notices B03 et 97 Node sans échec, jobs coordinate et browser success. ZIP 15461928264 téléchargé et contrôlé (560133 octets, 56 entrées, 16 WebP, CRC intact, SHA256 fd0e7ba9e79d7b9c18a7ec02aeedb41503c3002b0f317340f2092fabb18b6b43). B02 reste EN COURS : concurrence réelle et pagination ajoutées dans 0725528f et 890ba396, résultats CI non confirmés; aucun changement d'entrypoint actif ni migration. 194 contrôles historiques restent la référence.

### Preuve B02 — V58.2
CI [46604277094](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46604277094) sur `c320acaf` success : 97 Node, 56 PASS navigateur, B03 et B02 V579 conservés, trois contrôles concurrents réels et pagination validés. CI [46604277034](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46604277034) regression/mobile success. ZIP 15465800738 contrôlé CRC/SHA256 `ff8d4b4f86744fc05b94ad75190ac04e6f84e9b63e175ae5a6ea091f58ca06c8`. B02 EN COURS : contrat HTTP injecté et RPC additive V582 avec rollback seulement candidats hors production, CI nouvelles non confirmées. Aucun déploiement ni modification du chemin actif, 194 acquis historiques préservés.

### Preuve B02 / B01 / A05 — V58.3
CI [46605487112](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46605487112) sur edc0e7a5 : 104 Node, 56 PASS navigateur, trois PASS V582 (privilèges, validation, rollback); ZIP 15465753296 vérifié CRC/SHA256 `f7eca61ba80e267c6e5e9da32b93f038c9070166ba5a8cf9696b3575bbe5e900`. CI [46606057379](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46606057379) sur 3bd15d70 : coordinate success, trois PASS d'intégration HTTP loopback et PostgreSQL jetable, navigateur non confirmé à la lecture; régression/mobile [46606057417](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46606057417) success. B02 EN COURS (HTTP/SQL OpenAgenda validé hors production; publisher, DATAtourisme et chemin actif restent à valider). [AUDIT-V583.md](./AUDIT-V583.md) consigne preuve de crédit texte, défaut de preuve des droits image et cartographie A05. B01/A05 EN COURS, A06 PROTO. 194 acquis historiques conservés. Aucun déploiement ni modification Supabase actif.

### Preuve B02/B03 et B01 — V58.6
CI 46607337956 sur afffd0a4 : coordinate 142503369406 et browser 142503369803 success, 104 Node sans échec, 56 PASS navigateur, deux PASS V584 (HTTP/import/revue/publication valide/quarantaine, correction unique). ZIP 15465713620 vérifié localement : 560133 octets, 56 entrées, 16 WebP, CRC None, SHA256 c7f81be0c0507766c91131853ec9bae35d103d16e515a783050f9e3edb783743. B02 OpenAgenda chaîne intégrée acquise hors production; B02 global EN COURS (DATAtourisme, chemin actif). B01 : contrat candidat image_rights_v586 vérifié spécifique URL, crédit, licence commerciale autorisée, preuve HTTPS, dates de vérification et expiration; aucun mapping fournisseur ou confiance serveur attestés. Les cinq appels index.html utilisent eventMedia; raw media retourne illustration locale, crédit spécifique uniquement si preuve acceptée. Tests Node et navigateur ajoutés, résultats nouveaux non confirmés. Aucun déploiement, Supabase actif, dépense ou Qwen. 194 acquis historiques conservés. Prochaine priorité CI, tests positif/expiration/fallback et audit provenance serveur avant activation.

### Suivi B01/B02 — V58.8
CI 46608086792 : coordinate failure en fin de job, verifyMedia exigeait une URL source sans preuve; browser success. CI 46608086882 browser success, 46608086835 mobile/regression success. cfe208b79f96611105e96080b60f462915bb1b8c adapte le contrôle historique avec preuve spécifique, ajoute refus sans preuve et crédit, conserve les erreurs/fallback; étend Chromium/WebKit avec URL autorisée, crédit, expiration, URL discordante et erreur image simulée. Nouvelle CI à confirmer. ZIP 15466787920 téléchargé, digest GitHub sha256:675a73289e8f5eb85f7bf61c1fe0513e7b203d1a4aa2cf4e63865e75e05fa368; vérification locale non attestée dans ce cycle. B02 : ajout d'un test PostgreSQL jetable utilisant V354/V355 réels, rejeu identique, observation ancienne conservée, distinction ordre arrivée/date source, historique, date invalide, ACL, concurrence réelle de doublon et visibilité transactionnelle. Résultats nouveaux non attestés; aucune modification de l'import actif. B01 provenance serveur non prouvée, pas de mapping inventé. 194 acquis historiques conservés. Aucun Qwen, dépense engagée, Supabase actif ou déploiement.

### Suivi V58.9 — B02 et G02

Base V58.8 `f5832e1`. Les workflows [autonomie](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46608771632) et [régression/mobile](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46608771530) sont verts sur cette révision. B02 reste EN COURS. Le candidat V58.9 sélectionne la version DATAtourisme par date source puis par identifiant d’observation en cas d’égalité, côté lecture privée. La suite jetable valide la conservation de l’historique, les droits et la correction datée du même jour. Le formulaire de publication et le chemin actif restent à vérifier. B01 reste EN COURS sur la provenance serveur des photos, B03 acquis sur le candidat isolé, A06 PROTO.

G02 avance sur le signalement des dépendances en échec terminal et la coordination par branche et PR brouillon. Un bail commun reste à concevoir avec l’adoption par tous les agents. Suite prioritaire B02 : relier le contrat de lecture à un candidat de publication DATAtourisme isolé et vérifier reprise, annulation et refus de régression de la version source. Voir le journal V58.9 pour les preuves et limites.

### Suivi V59.0 — B02, finalisation DATAtourisme

La définition historique V281 peut avancer le curseur alors que le bail est expiré et avant qu’un autre travailleur le remplace. Le candidat V59.0 vérifie le jeton, la page et l’échéance après verrouillage de la ligne du flux. Le test PostgreSQL jetable confirme le refus des baux expirés ou remplacés et la reprise de la page après échec. B02 reste EN COURS. Prochaine priorité : intégrer capture, sélection de la date source et publication dans un scénario isolé, puis vérifier l’atomicité, annulations et reprise lors d’une panne en milieu de page. La publication réelle reste distincte de ces preuves.

### Suivi V59.1 — B02, transaction de page jusqu’à la revue et G02, reprise

Le candidat V59.1 associe dans PostgreSQL jetable la capture DATAtourisme, la sélection par date source, l’écriture des périodes multi-jours en revue et la finalisation du curseur. Les tests vérifient l’absence d’écriture pour une observation dépassée, le refus d’une période absente de la source, le rollback après une première écriture et la reprise de la page. Les politiques historiques gardent ces périodes invisibles au public. B02 reste EN COURS. Prochaine priorité : tester le chemin mono-jour et la réconciliation lors d’une modification ou suppression de période à partir d’un contrat source vérifié, puis le passage de la revue à la publication. G02 dispose d’une procédure de reprise et d’un prompt durable dans `automation/README.md`.

### Suivi V59.2 — B02, mono-jour et rollback entre lots

La suite V59.2 couvre l’identité mono-jour et son rejeu à travers V276 et V273, avec une fixture à la frontière de `import_source_event` dont la définition ne figure pas dans le dépôt. Elle force une panne dans le deuxième lot après le premier lot de 25 et vérifie que la page reste entièrement rejouable. B02 reste EN COURS. Prochaine priorité isolée : vérifier le contrat source de correction ou retrait d’une période et construire un candidat de réconciliation soumis à revue. La publication éventuelle dépend de la définition réelle de l’import terminal et de la politique de validation.

### Suivi V59.3 — B02, revue des périodes qui divergent

Un candidat en lecture seule repère les périodes locales absentes d’une liste source valide, issue d’une observation strictement plus récente. Les listes absentes, vides ou invalides restent sans effet. Le [jeu de données officiel](https://www.data.gouv.fr/datasets/datatourisme-la-plateforme-nationale-des-donnees-touristiques) décrit le CSV comme une représentation simplifiée. Une omission ne suffit pas à établir une annulation. B02 reste EN COURS sur le contrat de retrait explicite, l’import terminal mono-jour et l’intégration à la revue. Prochaine tâche autonome : brancher ce signal privé à une revue isolée, avec motifs et provenance. Une transition de publication dépend de la politique validée et de preuves source.

### Suivi V59.4 — B02, provenance de la revue

Le résultat privé de revue d’une période inclut désormais l’URI, l’état de publication, le motif, le producteur et l’identifiant exact de l’observation justificative. Les périodes archivées restent exclues. B02 reste EN COURS. Pour avancer sur une transition de publication, il manque la définition versionnée de `import_source_event` et un signal source fiable de retrait. La lecture de revue peut être intégrée à un écran isolé après identification de son contrat d’autorisation admin.

### Suivi V60.0 — J0/J1, vérifications locales du 1er décembre 2026

Les deux CI de V59.4 `1b8cec0` sont réussies sur la PR brouillon #4.
L’artefact GitHub V58.8 `15466119063` a été vérifié en téléchargement,
CRC, SHA256, inventaire et contenu exact. Les candidats V60.0 sont
vérifiés localement. Le journal répertorie les commits, les tests, les
archives et la file de reprise. [ROADMAP-V49.md](./ROADMAP-V49.md)

- **B02 EN COURS.** Revue privée en lecture seule avec provenance exacte,
  vérification de l’autorisation serveur et de la révocation dans un
  PostgREST jetable, observations concurrentes visibles après commit,
  refus des pages mal formées et sauts de curseur. L’import terminal
  `import_source_event` reste absent des définitions déployables
  versionnées consultées. L’omission d’une période reste un motif de revue.
- **B01 EN COURS.** Les dates impossibles provoquent un fallback local
  sans requête photo externe. Chromium et WebKit confirment les cas
  d’affichage autorisé, de crédit et de refus. Le producteur serveur
  de la preuve par média reste à établir.
- **B03 ACQUIS sur le candidat isolé.** Tests intégrés rejoués avec
  conservation du brut, de la revue et de la quarantaine.
- **A05/A06/G04.** Suite SQL réutilisable en local et depuis une PR
  autorisée. Les DDL versionnés du profil, des favoris et du carnet
  imposent la séparation de comptes dans PostgreSQL jetable.
- **A08 EN COURS.** Restauration exacte du brut et de l’historique
  DATAtourisme puis reprise de capture dans un cluster jetable.
- **G02/G03 EN COURS.** Rapports de bail, pause des nouvelles tâches,
  résultat lié au SHA, essai de mise à jour atomique en Git jetable.
  Le protocole commun d’écriture reste soumis à adoption.

La branche de développement distante reste sur V59.4. Les candidats
et les preuves sont conservés dans le checkout isolé. Budget
supplémentaire de 0 €. La prochaine preuve bloquante B02 est la
définition versionnée de l’import terminal. B01 et A07 peuvent avancer
sur des contrats isolés avec données synthétiques.

### Suivi V60.1 — A07 et G02

A07 passe au stade candidat isolé. Les politiques d’accès et de suppression
du compartiment privé passent sur PostgreSQL jetable avec un catalogue
Storage simulé. Le prochain essai concerne les opérations sur les fichiers
via l’API Storage, puis la compression et les quotas cumulés. G02 refuse
les résultats d’un bail expiré même si la tâche, le SHA et son propriétaire
sont identiques après reprise. [ROADMAP-V49.md](./ROADMAP-V49.md)

### Suivi V60.2 — A07, stockage des fichiers vérifié en local

L’API Storage v1.25.7 sur PostgreSQL jetable confirme l’isolation,
les limites de type déclaré et de taille, la suppression des octets
et l’invalidation d’une URL signée après cette suppression. Les tests
utilisent un PNG synthétique et deux comptes de test. A07 reste en
cours sur la validation binaire, la compression et les quotas cumulés.
[ROADMAP-V49.md](./ROADMAP-V49.md)

## V60.3 — H01, dates du catalogue

Le catalogue écarte les périodes comportant un jour impossible et conserve les périodes valides de la même page. Les fiches tolèrent les métadonnées de précision incomplètes. Quatre nouveaux tests couvrent les années bissextiles, les passages à l’heure d’été et d’hiver à Paris et le franchissement de minuit. Validation locale sur données synthétiques, 138 tests Node réussis. Les 12 tests de fiabilité passent également avec les fuseaux système de Tokyo et Los Angeles. Vérification navigateur et téléphone en attente.

## V60.4 — A07, formats de photo de profil

L’éditeur local et ses deux copies embarquées vérifient la signature JPEG, PNG ou WebP avant le décodage. Le navigateur système Chromium a rejeté un PNG annoncé comme JPEG puis recadré et encodé la photo valide en JPEG de 512 × 512 pixels (3 Kio). Les 141 tests Node passent. La vérification à l’entrée du stockage, le quota cumulé et la validation WebKit de cette révision restent ouverts.

## Reprise permanente — V60.5

Le développement semi-autonome se poursuit sur codex/continuous-development. AGENTS.md est le point d’entrée de chaque session. Le sélecteur dans automation/session.mjs relit le tableau des 78 tâches et la liste versionnée des étapes en cours. Les preuves, leurs limites et les prochains lots figurent dans ROADMAP-V49.md et automation/session-work.json. La correction H01 cba1e08 couvre la liste et la fiche événement face à une précision de date incomplète.

## V61.6 — État des lots A07, A08, B04 et G02

Les preuves d’exécution figurent dans ROADMAP-V49.md, section V61.6. Le lien entre preuve de stockage et objet, les diagnostics d’import et les dépendances du coordinateur sont testés localement. B04 identifie une divergence vérifiée entre deux classificateurs historiques pour « Atelier yoga ». La décision de priorité précède une modification des données. Le raccordement du registre à des preuves authentifiées du service de fichiers reste ouvert.

## V61.7 — Progression sur A07, A08, H01, C03 et G04

Les preuves détaillées sont consignées dans le journal V61.7. Le rapprochement A07 utilise désormais des octets lus par HTTP dans un Storage jetable. La libération du quota après une suppression distante nécessite encore une preuve de neutralisation des écritures tardives. Les parcours mobiles distinguent les jours du lieu et de l’appareil et permettent de relancer une recherche interrompue.

## V61.8 — A07 et A08

Les tests isolés couvrent désormais le refus d’une écriture tardive après redémarrage du service et le rejeu de pages DATAtourisme restaurées avec contrôle de provenance. La preuve de suppression physique sur un backend contenant d’autres médias constitue la prochaine étape A07. Les commits, conditions et commandes figurent dans la section V61.8 du journal technique.

## V61.9 — A07, A08 et H01

La preuve de suppression par objet est validée sur un Storage fichier non vide. Le rejeu d’une correction DATAtourisme conserve la provenance des autres fiches. L’affichage des prix tient compte des unités monétaires fournies. Les preuves, limites et commits figurent dans le journal V61.9.

## V62.0 — reprise depuis la revue 13e7dab

E08/E09, D09, F03 et A07 ont été intégrés sur la branche Codex. La base de revue a reproduit 175 tests Node ciblés et 38 Python. À la révision 7ee6e5b, 208 tests Node (tests/*.test.mjs et fiabilité V321), trois parcours Chromium RaveWish et le scénario PostgreSQL vers cinq pages HTML ont réussi. Le scénario de retrait vérifie le manifeste sur deux instantanés. La passerelle Storage isolée a réussi cinq scénarios supplémentaires. Aucun parcours de réservation ni service public activé.

Reprise : vérifier les contrôles GitHub exacts de la tête, notamment WebKit, et le comportement du carnet sur navigateur. Poursuivre la liaison multi-compte RaveWish à un service isolé avec identité vérifiée et valider les limites statistiques avant toute diffusion. Les preuves locales ne couvrent pas Safari sur appareil ni une restauration complète du système déployé.

## V62.1 — vote multi-compte RaveWish en environnement isolé

Le service privé associe des jetons opaques révocables aux comptes fournis par son hôte. Les trois scénarios vérifient les votes simultanés, l’effacement d’un compte, la révocation pendant une requête HTTP sur loopback et le retrait après le seuil de dix votants. Le registre conserve une empreinte de blocage après effacement. Les tests utilisent des comptes synthétiques. Le fournisseur d’identité et le navigateur restent à raccorder. Commande vérifiée : `node --test tests/*.test.mjs tests/v321-reliability.test.cjs`, 211 réussites.

## V62.2 — identité RaveWish signée en environnement isolé

Le service échange une assertion Ed25519 pour une session privée. Le renouvellement invalide le jeton précédent et préserve les votes du même compte. Le changement de compte masque les votes précédents. Les assertions expirées, rejouées, mal signées ou destinées à un autre service sont refusées. Tests locaux : 212 contrôles Node et un parcours Chromium Android sur serveur HTTP loopback. Le registre de rejeu et les sessions résident dans le processus du serveur de test. Le panneau applicatif utilise encore son stockage local.

## V62.3 — protection des sessions RaveWish entre instances

Deux connexions au même fichier SQLite privé partagent les assertions consommées et les empreintes des jetons. Une assertion consommée reste refusée après fermeture et réouverture. Le renouvellement enregistre la nouvelle session et révoque l’ancienne dans une transaction. Une panne injectée pendant cette révocation conserve la session initiale et permet une nouvelle tentative. Les vérifications locales ont réussi : 213 tests Node et un parcours Chromium Android. Le panneau applicatif reste à raccorder au service isolé.

## V62.4 — reprise d’une demande RaveWish après coupure réseau

La commande `node automation/wish-demo.mjs` ouvre un serveur sur loopback et affiche son adresse. Le panneau utilise un compte synthétique, le répertoire officiel des communes et une base SQLite en mémoire. Le test Chromium interrompt la réponse après l’écriture côté serveur puis réessaie la demande : une seule ligne apparaît et le vote aboutit. Les 213 tests Node passent. L’application habituelle conserve son stockage local. La démo crée un nouveau compte synthétique à chaque chargement de page.

## V62.5 — renouvellement et fermeture de la session fictive

La démo renouvelle le jeton de cinq minutes pour le même compte après un refus HTTP 401, dans une fenêtre maximale de trente minutes. Les deux jetons restent en mémoire dans la page. Fermer la session rend les deux inutilisables. Un rechargement ouvre un nouveau compte synthétique. Preuves locales : 213 tests Node et quatre parcours Chromium Android, dont expiration simulée, conservation de la demande, vote et fermeture.

## V62.6 — reprise après perte de réponse et fermeture simultanée

Dans la démo, fermer la session masque immédiatement le panneau. Une réponse de renouvellement retardée ne peut plus réinstaller le jeton. Si la réponse est perdue après renouvellement, une nouvelle tentative réussit et crée une seule demande. Si l’accusé de fermeture est perdu, la fermeture peut être confirmée à la tentative suivante. Vérifications locales : 213 tests Node et dix parcours Chromium Android. Prochaine vérification : effacement complet du compte fictif et invalidation du droit de renouvellement.

## V62.7 — effacement, import et aperçu déconnecté

- E08/E09. Un effacement retire les demandes, les sessions et le droit de renouvellement dans la même transaction. Une preuve temporaire permet de confirmer une réponse perdue. Un compte voisin conserve son accès. La délivrance d’un nouveau jeton pour un compte effacé est refusée avant écriture.
- A07/A08. Cinq scénarios Storage/PostgreSQL ont réussi. L’exercice de restauration PostgreSQL a d’abord échoué faute d’espace ; le banc libère désormais le conteneur synthétique source après export et alloue un espace temporaire de 128 Mio par cluster. La restauration sur un nouveau cluster a contrôlé les octets, les quotas, la suppression et les droits. Le banc SQLite RaveWish restaure une copie synthétique en consultant une autorité d’effacement à jour et un point de contrôle indépendant. Il refuse une destination existante, une preuve manquante ou une base occupée.
- B01/B04/H01. Les photos expirées reviennent à l’illustration locale sur carte visible, différée ou réattachée. Les indices de programmation distinguent le festival en plein air d’une activité isolée. Catégories de repli, UTC quand le fuseau est inconnu, recherche Unicode et diagnostic catalogue expurgé sont alignés entre application et démo.
- B02. La page DATAtourisme contrôle la ville et la paire de coordonnées contre l’observation source. Une contradiction annule la page entière. La revue administrateur signale une modification de lieu sur une période existante lorsque le schéma historique ne permet pas de trancher son origine. Les essais SQL/PostgREST sont réalisés en environnement jetable.
- D09/G04. Le carnet fictif affiche une sortie déclarée, un lieu, un défi à 1/30 et zéro point Prestige. Le ZIP embarque les bibliothèques et licences cartographiques. Depuis `apercu-hors-ligne.html`, la carte présente 175 géométries de pays Natural Earth, 16 sorties géolocalisées et une sortie en ligne dans l’agenda. Démarrage vérifié avec toutes les requêtes externes bloquées.
- Reprise. Consulter `automation/session-work.json`, vérifier les CI du SHA distant et prendre le bail. Le réveil horaire de développement a été réactivé et relu le 2 décembre. Les critères de production et le test sur iPhone physique restent ouverts.


### V66.9 — preuve isolée D01/D02/D03
Montage du laboratoire dans TodayTravelUI, reset simulé, périodes multijours et fuseaux mixtes validés sur fixtures avec Node et Chromium. D01/D02/D03 restent PROTO : enveloppe UTC à affiner par fuseau événementiel, callbacks historiques simulés, identité réelle, données et routage non validés.


### V67.0 — preuve isolée D01/D02/D03
Filtre civil événementiel et commandes historiques sur catalogue fictif, reset sur événements identité/effacement simulés. Node et Chromium validés. D01/D02/D03 restent PROTO : durcir doublons et enveloppe UTC, identité réelle, sources géographiques, routage et validation Safari à traiter.


### V67.1 — preuve D01
Catalogue intégral validé avant filtre civil, enveloppe UTC tenant compte des fuseaux événementiels; trois nouveaux tests Node réels, 15/15 ciblés. D01/D02/D03 restent PROTO. Isolation/révocation et qualification des sources géographiques à poursuivre.


### V67.2 — preuve D01/D02/D03
Révocation des recommandations du laboratoire, trois parcours Chromium et 19 tests Node réussis. Sources INSEE/IGN/IANA/TBB documentées; import normalisé synthétique. D01/D02/D03 restent PROTO : données réelles, droits de redistribution, identité réelle, routage et Safari non validés.


### V67.3 — preuve D01 import géographique
Contrôle SHA256 des exports normalisés et doublons bruts avant jointure; contrat spatial injecté validé sur fixtures, 22 tests Node et trois parcours Chromium de régression réussis. D01/D02/D03 restent PROTO : moteur spatial réel, archives officielles, chaîne de provenance, licence de redistribution et identité réelle non validés.


### V67.4 — preuve géographique D01
Jointure point représentatif/fuseau par Polygon/MultiPolygon et grille spatiale, avec rejet des frontières ambiguës à l'import et vérification SHA256. 27 tests Node ciblés réussis, 5 nouveaux, données synthétiques. D01/D02/D03 restent PROTO : topologie et volumes réels, droits de redistribution, identité et routage à valider.


### V67.5 — preuve géographique D01
Validation topologique GEOS, 31 tests Node ciblés réussis, benchmark 35000 recherches synthétiques. Protocole d'acquisition et licences documentés. D01/D02/D03 restent PROTO : archives réelles, volumes complexes, droits de redistribution, identité et routage à valider.


### V67.6 — préparation acquisition D01
Convertisseur COG CSV/ZIP et GeoJSON normalisé avec SHA256, test Python synthétique réussi et 31 tests Node réexécutés. Acquisition officielle bloquée par DNS local. 152 contrôles documentés; D01/D02/D03 restent PROTO.


### V67.7 — acquisition D01 préparée
Workflow manuel isolé, garde dépôt public, vérification SHA256, conversion GDAL prévue, optimisation validation topologique; 35 tests Node et 1 Python réussis localement. 156 contrôles documentés. Aucun lancement distant ni archive réelle; D01/D02/D03 restent PROTO.


### V67.8 — préparation D01
35 tests Node et 4 Python réussis; 159 contrôles documentés. Comparaison spatiale synthétique et liens officiels documentés. Acquisition et import réels encore bloqués; D01/D02/D03 restent PROTO.


### V67.9 — preuve D02 voyage vivant
Retrait manuel et recalcul des activités restantes, préservation des choix compatibles, budget et envies, UI Ember Noir. 38 tests Node et 4 parcours Chromium réussis, 163 contrôles documentés. D02 reste PROTO : actualisation catalogue réelle, persistance, identité réelle, routage et Safari non validés. Acquisition géographique en attente DNS.


### V68.0 — preuve D02
Réconciliation catalogue synthétique, annulation et restauration testées par Node. 41 tests Node, quatre parcours Chromium historiques; 166 contrôles documentés. Persistance IndexedDB expérimentale : nouveau test inter-onglets bloqué par restriction de navigation locale, à exécuter en environnement autorisé. D02 reste PROTO.


### V68.1 — preuve D02 carnet de voyages
Carnet multi-voyages local, duplication, suppression et historique minimal; 44 tests Node et quatre parcours Chromium historiques réussis. 169 contrôles documentés. Nouveau test IndexedDB bloqué par restriction locale, persistance réelle à valider. D02 reste PROTO.


### V68.2 — preuve D02 historique et effacement
Historique borné, restauration explicite et effacement atomique des deux enregistrements Travel locaux. 50 tests Node réexécutés avec succès, six nouveaux; 175 contrôles documentés. Simulateur transactionnel uniquement pour effacement; persistance native inter-onglets, comptes réels et révocation complète restent à valider. D02 reste PROTO.


### V68.3 — preuve D02 révocation locale
Capture transactionnelle dès activation, révocation locale et signal BroadcastChannel. Trois nouveaux tests Node sur simulateurs et un parcours de régression Chromium hors ligne réussis; 178 contrôles documentés. Test natif bloqué par restriction de navigation locale. D02 reste PROTO; validation inter-onglets, reprise de veille et autorisation serveur ouvertes.


### V68.4 — preuve D02 reprise et ordre des étapes
Revalidation au retour de veille, dates locales par activité, déplacement d'étapes et recalcul. Sept tests Node ciblés réexécutés; un nouveau parcours Chromium hors ligne précédemment réussi. 183 contrôles documentés. D02 reste PROTO : veille réelle, IndexedDB natif et identité serveur non validés.


### V68.5 — preuve D02 calendrier quotidien
Calendrier expérimental multi-activités, conflits horaires, choix verrouillés et budget/ envies. 12 tests Node ciblés et deux parcours Chromium hors ligne réussis (6 nouveaux contrôles, 189 documentés). D02 reste PROTO : calendrier séparé du programme sauvegardé, données fictives, trajets non calculés, persistance et comptes réels à valider.


### V68.6 — preuve D02 programme unifié
Calendrier normal et budget d'activités unifiés, pause configurable, remplacement individuel et créneaux libres, sous-format sauvegardable versionné. 16 tests Node ciblés et un parcours Chromium hors ligne réussis; 194 contrôles documentés. D02 reste PROTO : suggestions manuelles réellement disponibles, persistance native, migration et données réelles non validées.


### V68.7 — preuve D02 planification flexible
Modes manuel/auto, alternatives par créneau, réveil/repos/repas locaux, comparaison nombre/coût et maintien des verrous. 21 tests Node ciblés et un parcours Chromium hors ligne réussis; 200 contrôles documentés. D02 reste PROTO : persistance du rythme, tests UI de changement de corridor, données et identité réelles à valider.


### V68.8 — preuve D02 préférences et profils
Cinq profils horaires, rythmes par date, plusieurs pauses, format versionné et couverture explicable des envies. 26 tests Node ciblés réexécutés (5 nouveaux), 205 contrôles documentés. Régression Chromium conservée selon le rapport précédent. D02 reste PROTO : interface JSON provisoire, pause quotidienne individuelle, migration/persistance native et verrouillages après changement de corridor à valider.


### V68.9 — preuve D02 réglages visuels
Éditeur quotidien, pauses par date et classement par profil. 30 tests Node et deux parcours Chromium réussis selon la session précédente; 210 contrôles documentés. D02 reste PROTO : migration intégrée, IndexedDB natif et scénario navigateur de verrouillage après changement d'itinéraire à valider.


### V69.0 — preuve D02 stabilisation
Optimisation des restrictions horaires, raccord de migration et scénario de verrouillage après changement de destination. 33 tests Node et un parcours Chromium réussis selon la session précédente; 214 contrôles documentés. Mesure ponctuelle 255 ms contre 63 ms sur 30 jours synthétiques. D02 reste PROTO : migration native et intégration dans l'application principale ouvertes.


### V69.1 — preuve D02 adaptateur hôte expérimental
Deux tests Node et un parcours Chromium réellement exécutés, trois nouveaux contrôles, total documentaire 217. Réutilisation du composant historique dans le prototype; reset sur événements identité/effacement. D02 reste PROTO : copie et intégration de l'application complète, données réelles et persistance native non réalisées.


### V69.1 — preuve d'intégration Travel dans copie isolée
Copie index-v691-isolated.html complète, non déployée et sans accès à Supabase de production (URL neutralisée, service worker désactivé). Montage du composant existant desire-travel-ui.js, bouton Voyage, dialog Ember Noir, carte réutilisée et délégation aux moteurs TodayTravelV2, TodayTripBudget et TodayDestinations. Réinitialisation/fermeture sur today-c06-identity et today-c06-erased. 2 tests Node réexécutés et 1 nouveau parcours Chromium sur harnais local réussi; 218 contrôles documentés (214 historiques préservés, 3 antérieurs et 1 nouveau parcours). La copie complète index isolée n'a pas été exécutée en Chromium, les dépendances externes live ne sont pas accessibles depuis le conteneur DNS indisponible. Aucun déploiement.


### V69.2 — garde des recommandations
218 contrôles historiques documentés conservés, +4 tests Node réels et +1 parcours Chromium réel hors ligne sur harnais (390×844), total documentaire 223. Garde des révisions de session, changement de référence catalogue, catalogue vide/indisponible, consommation unique de recommandation. Les quatre sources locales ont des empreintes Git concordantes. Copie index isolée : suppression du second montage, raccord de la garde au montage historique search-v692-isolated.js et réutilisation des moteurs et filtres historiques. Ce raccord distant n'a pas été exécuté dans Chromium complet; seuls le module et le harnais ont été testés. Aucun accès production, déploiement, fusion ou dépense. Le planificateur V69.0 complet n'est pas encore intégré; tests d'identité réelle et régression intégrale ouverts.


### V69.3 — calendrier personnalisé dans le panneau historique
Base c4eef7ed9140d2fc70bcda0c1155a93af782ef04. Sept sources transférées à l'identique, empreintes git hash-object concordantes : build-calendar-v693.py b47e675a75fe7ce89075229c08b7f562083a15f6; desire-travel-ui-v693.js 8e7fae8aec42a6079686974bcf471ad222509a4a; travel-calendar-engine-v693.js c3a10187ba55a1f5a0882b3650e548d5fefb3c9b; travel-calendar-ui-v693.js 34eac767917402806f561f3bbe09b9f834fcd019; travel-calendar-v693.js 6a308951523ae79aab6240c992a14de9acbca602; travel-calendar-v693.test.mjs 6e377999b1f85f395d327fc42418429ef73d1c69; travel-v693.browser.py 2b649e497ff5d070a3d12290234a86e7f0f5c89a. Tests réexécutés en conteneur : node --test travel-calendar-v693.test.mjs 4/4 PASS, python travel-v693.browser.py <aperçu> PASS (390×844, UTC, hors ligne). Moteurs C04, catalogue et budget historiques réels, événements synthétiques; cinq profils, sélection sous budget, exclusion selon filtres, pause repas et fuseau manquant; parcours verrouillage après changement de profil et reset identité simulée. 223 contrôles historiques conservés sans réexécution intégrale; 228 documentés (+4 Node et +1 Chromium, pas de double comptage). Copie index-v691-isolated.html charge les nouveaux modules, remplace le script UI historique par sa variante V693, conserve un seul montage dans search-v692-isolated.js; l'API calendrier passe par la garde V693 (même contrôle de disponibilité, référence catalogue et révision de session). Ces trois raccords distants n'ont pas été testés dans la copie complète. Le harnais n'exerce pas cette garde réelle ni l'authentification; réglages quotidiens personnalisables, fuseaux distincts par étape, validation de coordonnées des étapes, invalidation de l'affichage sur changement de catalogue et persistance native restent à vérifier ou développer. URL Supabase neutralisée dans la copie; index.html original inchangé. Aucun Qwen, achat, fusion, déploiement ou modification de production.


### V69.4 / V69.5 — D02 : personnalisation et brouillon expérimental, 4 décembre 2026
Base ChatGPT 572a46ef12f49bec82ce28435699cb9d64ceb6f6. Codex vérifié fd8bbb8364047a0b5b0f9c1a9fd5aa3d30837988 (CI 47279306774 réussie); CI base ChatGPT 47130915448 réussie. Le bail automation/session-writer-v1 est propre à Codex et n'est pas modifié; publication ChatGPT sur sa branche dédiée par commit unique, contrôle de tête et mise à jour non forcée avec SHA attendu selon les règles de coordination des autres agents. Aucun push vers main ou Codex.
V69.4 : réglages par date (réveil, repos, pause repas), fuseau IANA par étape, conversion locale stricte (refus des heures inexistantes/ambiguës), coordonnées strictes, garde historique V693 et invalidation du panneau sur filtre/catalogue/identité. Les 16 empreintes de l'archive précédente ont été contrôlées dans le conteneur. Le patch apply-host-v694.py a été transposé à l'identique en neuf substitutions sur les deux blobs exacts bdb653435af00e131490da75c87a4064f8748a0f et 2ae79c2baa89ee800d26ea26cdedb7e870c1d8b1 via le connecteur (DNS Git bloqué); un seul montage Travel; le bloc monté est exactement celui de travel-host-v694.fixture.js, contrôlé octet pour octet. Les deux fichiers isolés sont modifiés; index.html original inchangé. Le navigateur a testé ce bloc exact avec les vrais moteurs C04/C05, catalogue, budget, voyage, destinations, calendrier et garde; les variables hôtes, carte, compte et catalogue sont synthétiques. Le navigateur n'a pas exécuté l'application complète; les dépendances externes et la navigation locale sont bloquées. Aucun accès Supabase actif.
V69.5 candidat non monté dans index : plusieurs pauses repas/repos par date, brouillon versionné validé, sauvegarde/restauration/suppression explicites d'un brouillon par identité, invalidation de session et tentative d'annulation des transactions; aucune suggestion sauvegardée, recalcul nécessaire. Store IndexedDB natif écrit mais navigation file:// et https://travel.test refusée par politique du navigateur; tests de stockage sur simulateur Node et fixture navigateur uniquement, pas de preuve native, pas de raccord à l'identité réelle, pas d'effacement inter-onglets/serveur ni de carnet multi-voyages. Aperçu V69.5 synthétique SHA256 a0e4d21edd51eb24675f7303ed70393e3daf356c57d09606fffd9e657f5d183d. WebKit absent localement.
Preuves locales effectivement exécutées : node --test travel-calendar-v693.test.mjs travel-rules-v694.test.mjs travel-draft-v695.test.mjs : 21/21 PASS (4 historiques, 11 V694, 6 V695 dont 3 simulateurs de stockage); python travel-v694.browser.py ../Today-V69.4-Travel.html PASS Chromium; python travel-host-v694.browser.py PASS Chromium (bloc exact, moteurs réels, hôte synthétique); python travel-v695.browser.py ../Today-V69.5-Travel.html PASS Chromium (fixture stockage). Régression V694 réexécutée sur aperçu V695, non recomptée. tests/travel-v695-regression.test.mjs : 21/21 PASS, wrapper pour CI existante sans modification workflow. Total documentaire ChatGPT : 228 historiques non réexécutés intégralement + 12 V694 déjà validés localement + 1 nouveau parcours hôte + 7 nouveaux V695 (6 Node et 1 Chromium) = 248 contrôles ciblés documentés; ne pas additionner Codex; 4 contrôles utilisent un simulateur de stockage. D02 reste PROTO. Prochaines priorités : CI exacte, test full app isolée avec dépendances locales, WebKit, vraie origine IndexedDB, révocation/effacement inter-onglets et identité réelle jetable, choix multiples de voyages, aucun trajet inventé. Aucune dépense, Qwen, fusion, modification de production ou déploiement.


### V69.6 — D02 carnet de voyages natif candidat, 4 décembre 2026
Base a1ff32c996bacec65cc10b6de0afb1ff520270c6; 29 blobs de l'archive V695 vérifiés localement. CI 47284887517 : regression, mobile et private-media-python réussis, disposable-sql ignoré par condition. Codex fd8bbb8364047a0b5b0f9c1a9fd5aa3d30837988 vérifié, bail Codex libéré et non modifié. Publication ChatGPT isolée par SHA attendu sans force. V696 : modèle de carnet versionné par compte (24 voyages, nom 80 caractères, création/mise à jour/suppression explicites), lecture/migration du brouillon V695 sans perte, aucun résultat de recommandation sauvegardé, validation stricte des données, transactions IndexedDB par clé de compte, génération persistante et signal BroadcastChannel de révocation, tentative d'annulation des transactions en cours, effacement des brouillons avec tombstone minimale d'identifiant/génération pour éviter la résurrection, revalidation d'identité avant résultat. Invité/identité inconnue ou coordination indisponible : refus du carnet. Ancien panneau Travel réutilisé avec calendrier V695 (pauses multiples) et carnet V696, un montage unique; deux fichiers hôtes isolés patchés sur blobs e7af7ffc7b259e3c47f223d3912f67b2ef57449b et fe4e6e00f99c2e522c1fad8c4334423c1b10e4db, bloc identique à travel-host-v696.fixture.js. Index original, main, Codex, production, Supabase et workflows inchangés.
Preuves locales : node --test travel-calendar-v693.test.mjs travel-rules-v694.test.mjs travel-draft-v695.test.mjs travel-book-v696.test.mjs, 26/26 PASS (21 précédents + 5 nouveaux tests modèle); python travel-v696.browser.py ../Today-V69.6-Travel.html PASS Chromium 390x844 : créer deux voyages, restaurer budget/pauses, recalcul réel, supprimer un voyage, isolation de comptes fictifs (fixture stockage). 254 contrôles documentés = 248 historiques + 5 Node + 1 Chromium fixture, pas de cumul Codex. Aperçu autonome synthétique SHA256 d4c5ef9db9c7bfe3b10cc7621de870a5f4d3194edd33c4d2e8af3e791ccf0fa9.
Tests natifs ajoutés à tests/travel-v696.spec.cjs (8 scénarios x 2 projets Chromium/WebKit via Playwright CI existante) : rechargement et calendrier, écritures concurrentes, révocation, effacement et voisin, transaction réelle pendant changement d'identité, migration native, génération persistante même si signal manqué, démarrage de l'application isolée avec dépendances locales et compte synthétique. Syntaxe Node contrôlée, exécution locale impossible : Page.goto http://127.0.0.1 refusée ERR_BLOCKED_BY_ADMINISTRATOR et WebKit absent. Ne compter les scénarios natifs qu'après résultat réel du SHA publié. Le stockage est un candidat isolé, non certifié : la révocation est locale au navigateur/origine, ne constitue pas une garantie d'autorisation serveur ni de révocation sur un autre appareil. Une écriture déjà commitée avant la révocation ne peut être annulée rétroactivement; effacement atomique des voyages concernés en cas de confirmation. Une ancienne page V695 expérimentale n'est pas compatible avec l'enveloppe V696; pas de déploiement V695 antérieur. D02 reste PROTO : CI native, comptes réels jetables, reprise après veille, limites de stockage, purge de tombstones et synchronisation à valider. Aucune dépense, Qwen, fusion, modification de production ou déploiement.


### V69.6 — preuve native et correction du scénario hôte
CI 47286660137 du commit b4ff2574350ca59ccbf60620cdd8134d3e0f1d26 : regression et private-media-python réussis; mobile : 63 tests réussis, 2 échoués. Les 7 scénarios IndexedDB natifs ciblés sont réussis sur Android Chromium ET iPhone WebKit (14 exécutions) : rechargement/calendrier, concurrence, révocation, effacement et voisin, interruption pendant put réel, migration et clôture par génération même sans diffusion. Deux échecs du scénario application complète : ReferenceError travelBook696 (variable privée du module IIFE, non globale). Correction limitée au test : action réelle du bouton carnet et vérification de son statut DOM en invité puis compte synthétique, sans exposer de variable privée; syntaxe vérifiée localement. Pas de modification du moteur validé. 261 contrôles documentés = 254 + 7 scénarios natifs uniques validés sur deux navigateurs (14 exécutions, comptés une seule fois); ne pas compter le scénario application complète tant que sa correction n'est pas passée. Nouveau SHA à contrôler via CI. Codex a avancé à 2221291907b139b70620377b8f1bc2308d63e8a9, sans intervention sur sa branche. D02 reste PROTO : données/identités réelles serveur et multi-appareils non validées. Aucun déploiement, fusion, Qwen ou dépense.


### V69.7 — D02 versions du carnet, duplication et reprise de session, 4 décembre 2026
Base bf3e76b587e08e9f1d2db9e51ac91b4f239d5987; CI 47287273108 entièrement réussie sur les trois jobs exécutés (disposable-sql ignoré par condition), y compris le scénario hôte corrigé sur Chromium et WebKit. Codex 2221291907b139b70620377b8f1bc2308d63e8a9 vérifié; bail Codex non modifié. Clone direct toujours bloqué DNS, archive locale V696 récupérée, empreintes des sources modifiées de base vérifiées; transfert de 13 blobs locaux concordants. Les 261 contrôles précédents restent acquis, +1 scénario hôte V696 désormais validé sur deux navigateurs (compté une fois), +9 nouveaux tests Node V697, +1 parcours Chromium local V697 sur fixture = 272 contrôles documentés, sans cumul Codex.
V697 réutilise la même base IndexedDB et le canal de révocation V696 : enveloppe version 3 migrée à la lecture depuis V695/V696, 24 voyages, nom 80 caractères, 5 anciennes versions par voyage, plafond logique de 1 Mio par écriture (ancien carnet trop volumineux lisible et suppression possible, aucune destruction automatique), duplication indépendante sans historique copié, restauration explicite créant une nouvelle version, garde de révision optimiste sur mise à jour/duplication/restauration/suppression, suppression du voyage et de son historique, effacement du compte avec tombstone minimale. Reprise de session : suspension sur visibilitychange/pagehide, invalidation des transactions, remise à zéro du panneau (saisie non enregistrée perdue), vérification de l'identité locale et getSession de l'adaptateur auth, relecture de la génération persistante avant réouverture des opérations, refus en cas d'échec et commande de revérification. getSession est une vérification de session locale, pas une preuve de révocation serveur. Aucun trajet ni recommandation sauvegardée. Panneau historique unique, deux fichiers hôtes isolés vérifiés aux blobs 3a258e5c0cbe766f8f7a994c2c2c2753029a458f et f2a5a6e1cd3611f85eedf635829c51861c51a9f5; bloc remplacé exactement par travel-host-v697.fixture.js. Index original, main, Codex, production, Supabase et workflows inchangés.
Preuves locales : node --test travel-calendar-v693.test.mjs travel-rules-v694.test.mjs travel-draft-v695.test.mjs travel-book-v696.test.mjs travel-book-v697.test.mjs : 35/35 réussis (26 anciens, 9 nouveaux); python travel-v697.browser.py ../Today-V69.7-Travel.html PASS Chromium 390x844 (stockage fixture, vrais modèle et calendrier; duplication, historique, restauration, recalcul et suppression). Aperçu autonome SHA256 df8b3265ec579ade1796e243371a3dab56cb4704363a6d226c3ae3474f36f339. Test local du quota initial insuffisamment volumineux corrigé avant résultat final. Navigation file:// bloquée ERR_BLOCKED_BY_ADMINISTRATOR, WebKit non installé dans le cache local. Cinq nouveaux scénarios natifs Playwright (10 exécutions potentielles sur les deux projets existants), syntaxe vérifiée : historique/duplication/rechargement, transactions concurrentes et révision périmée, suspension et révocation, effacement complet de l'historique avec compte voisin, injection QuotaExceededError pendant transaction native (pas saturation physique). Ancien scénario V696 conserve sa fixture historique, seule son assertion de montage hôte pointe vers le nouveau bloc. Aucun nouveau résultat natif compté avant CI exacte. D02 reste PROTO : veille physique iPhone, identité serveur jetable, coordination multi-appareils, compatibilité avec un ancien onglet V696 (refus sur enveloppe V3) et quota physique réel à valider. Aucune dépense, Qwen, fusion, modification de production ou déploiement.


### V69.7 — validation native du lot historique et reprise
CI 47291244860 du commit e1e8abcef2a1feeb42a0674c7572b239d5b944ad : regression, private-media-python et mobile réussis; disposable-sql ignoré par condition. Journal mobile 144899906049 : 75 tests réussis, 1 ignoré; étape Playwright et vérification droits photo Chromium/WebKit réussies. Les 5 scénarios V697 natifs ont donc réussi sur les deux navigateurs (10 exécutions) : historique/duplication/rechargement, concurrence de deux connexions et refus d'une révision périmée, suspension/reprise et révocation, effacement du compte avec contrôle brut de l'enveloppe et conservation du voisin, injection QuotaExceededError sans écriture partielle. 277 contrôles documentés = 272 + 5 scénarios uniques, comptés une fois, aucun cumul Codex ni recomptage des régressions. Benchmark local indicatif non compté : 24 voyages et 120 historiques synthétiques, 56 407 octets, cinq décodages Node 130/135/131/131/133 ms; performances iPhone et grandes enveloppes à mesurer. La CI prouve le cycle simulé, pas une mise en veille physique, la saturation physique du disque, une validation d'autorisation serveur ou la synchronisation multi-appareils. Prochaine priorité : reprise de brouillon explicite sans afficher de données privées avant revalidation, réduction du coût de décodage, contrôle du quota avec données limites, identité serveur jetable et tests du cycle de vie réel. D02 reste PROTO, aucun déploiement, fusion, Qwen ou dépense supplémentaire.


### V69.8 — D02 reprise de saisie volatile et décodage optimisé, 4 décembre 2026
Base 14410eebdaa79d973634e23461cf490a475573cc; CI ChatGPT 47291737225 réussie, Codex 2221291907b139b70620377b8f1bc2308d63e8a9 CI 47286789788 réussie; bail Codex non modifié. Archive V697 extraite; clone DNS toujours indisponible. Modification isolée des hôtes exacts bf0e5aac8a8af8b8b53c6c1e0dfb677e7cd86919 et ec640b2928e775ceebc5aca9e8d4275437968356, montage unique, bloc exact travel-host-v698.fixture.js. 16 blobs locaux transférés avec empreintes concordantes. index.html original, main, Codex, production, Supabase et workflows inchangés.
V698 : capture bornée (64 Kio) en mémoire volatile seulement, même compte/même epoch/génération du carnet déjà confirmée, champs partiels (nom sans ancien identifiant sélectionné, budget, étapes, recherche destination, préférences et saisie journalière non validée), remise à zéro du DOM en veille, proposition sans affichage des données après revalidation, restauration explicite avec seconde vérification identité et lecture de génération; nouvelle saisie, reset, changement de compte, effacement ou révocation détruisent le checkpoint; aucune recommandation/activité verrouillée restaurée. Échec de vérification ou absence de fence initiale : refus et abandon de récupération. Aucun stockage automatique sur disque ni conservation après rechargement/fermeture du processus, aucun mécanisme de sécurité contre un script malveillant de même origine. Le vrai hôte utilise l'adaptateur getSession historique (session locale); test synthétique HTTP intercepté via Playwright avec identité concordante ou discordante, pas d'appel à un serveur Supabase réel. Retour de veille physique iPhone et authentification distante réelle non validés. Optimisation strictement locale à un décodage, cache de 4096 couples date/fuseau exacts, conserve validation historique et refus DST; ancienne API validate non cachée et conservée, création d'un validateur neuf par décodage, pas de cache d'identité ou de données de voyage inter-comptes.
Preuves locales : node --test travel-calendar-v693.test.mjs travel-rules-v694.test.mjs travel-draft-v695.test.mjs travel-book-v696.test.mjs travel-book-v697.test.mjs travel-v698.test.mjs : 44/44 PASS (35 anciens, 9 nouveaux); python travel-v698.browser.py ../Today-V69.8-Travel.html PASS Chromium 390x844 (stockage fixture, récupération de champs partiels dont titre et heures, séparation comptes). Benchmark indicatif sur 24 voyages et 120 versions identiques : 146,8 ms vers 36,5 ms sur dernier run Node, sans seuil de temps fragile; comparaison exacte et test déterministe du nombre de conversions date/fuseau et renouvellement du cache. Aperçu autonome synthétique SHA256 a8b8abc995cd52d19680648dc55a5220d8c86c0133b918f8d150acee920a8124. Total documentaire 287 = 277 précédents + 9 Node + 1 Chromium fixture, sans cumul Codex ni recomptage des régressions. Quatre nouveaux scénarios natifs Playwright x deux projets Chromium/WebKit préparés, syntaxe vérifiée; aucune exécution native comptée avant résultat du SHA exact. Historique test V696 maintenu, assertion de montage hôte actualisée. D02 reste PROTO : performance sur appareil physique et identités serveur réelles jetables, perte de mémoire lors de terminaison du processus, reprise sans fuite et tests quota physique. Aucune dépense supplémentaire, Qwen, fusion, modification de production ou déploiement.


### V69.8 — validation native de la reprise et preuve de performance
CI 47293597483 du commit 2e08026d242b086465241472b7d153551080a83a : regression, private-media-python et mobile réussis, disposable-sql ignoré par condition. Journal mobile 144907654363 : 83 tests réussis, 1 ignoré (contre 75 précédemment). Les 4 nouveaux scénarios natifs V698 ont réussi dans les deux projets Android Chromium et iPhone WebKit (8 exécutions) : récupération explicite du formulaire incomplet après vérification, refus identité HTTP synthétique discordante et changement de compte, révocation inter-onglets, nouvelle saisie écartant l'ancien checkpoint. La CI confirme les 9 nouveaux tests Node. Benchmark CI indicatif 62,7 ms vers 11,0 ms sur carnet répétitif de 24 voyages et 120 versions; mesure locale finale 146,8 ms vers 36,5 ms. Total 291 contrôles documentés = 287 + 4 scénarios uniques validés sur deux navigateurs, sans cumul Codex ou régressions répétées. Navigation HTTP locale du conteneur refusée ERR_BLOCKED_BY_ADMINISTRATOR; tests natifs réalisés en CI, parcours local sur fixture. Le code fonctionnel n'est pas modifié dans ce commit documentaire. La copie volatile est volontairement perdue en cas d'arrêt du processus, initialisation de génération non confirmée ou vérification refusée; nouvelle interaction avec le formulaire la détruit. D02 reste PROTO : prochain lot coordination réelle des brouillons au retour de veille, vérification getUser avec adaptateur synthétique et refus si serveur indisponible, reprise après arrêt de processus seulement sur sauvegarde explicite, performance sur dates/fuseaux divers et téléphone physique. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire.


### V69.9 — D02 clôture du lot de brouillons et reprise des priorités, 4 décembre 2026
Base 524e3d17f488bd9a32b434c40e0faec24538a8f4; CI ChatGPT 47294067551 réussie, Codex 568e57e97bbb93331ce9bec4c68b6ab9581e4695 CI 47295680497 réussie; bail Codex non modifié. Archive V698 extraite. Hôtes isolés vérifiés aux blobs 938d028abbd3efc35e8f0793c24b9ad7c6e858f1 et 4fb1c37e656d58df5b61a4230e917277f65c748f, substitutions exactes, montage unique, bloc travel-host-v699.fixture.js. 13 blobs locaux concordants. Index principal, main, Codex, production, Supabase et workflows inchangés.
V699 : getUser sans fallback getSession pour reprise volatile et opérations explicites sur brouillon. Délai de 5 s, refus erreur/absence/mauvaise identité, nouvelle vérification avant rendu du brouillon, garde epoch et génération persistante, invalidation de l'action sur édition ou changement de compte. Adaptateur HTTP synthétique intercepté en CI (pas un serveur Auth de production). V4 du carnet dans la même transaction et clé de compte, migration V1/V2/V3, un brouillon explicite de 64 Kio maximum et TTL 7 jours (choix technique provisoire), quota global de 1 Mio préservé; restitution uniquement sur action, effacement à consultation après expiration ou recul d'horloge, effacement confirmé du compte atomique avec historique et brouillon, tombstone minimale. Pas d'effacement automatique garanti tant que l'app est fermée; copie conservée après fermeture seulement si écriture explicite confirmée et stockage local disponible. Pas de sauvegarde serveur ni protection contre script hostile de même origine. Un ancien onglet V698 refuse V4. Optimisation bornée des formateurs IANA par décodage (128), même échantillonnage et contrôle des transitions DST, pas de cache transversal.
Preuves locales : node --test travel-calendar-v693.test.mjs travel-rules-v694.test.mjs travel-draft-v695.test.mjs travel-book-v696.test.mjs travel-book-v697.test.mjs travel-v698.test.mjs travel-v699.test.mjs : 51/51 PASS (44 anciens, 7 nouveaux); python travel-v699.browser.py ../Today-V69.9-Travel.html PASS Chromium 390x844 avec stockage fixture et identité synthétique. Benchmark indicatif 24 voyages/120 versions, six fuseaux, dates variées : 85,8 ms vers 60,5 ms; égalité des données décodées et refus DST conservés. Aperçu SHA256 10af2b793b99183fa84d3db7c9a011d0502e35bc14ce814eadd79d744fc660eb. 299 contrôles documentés = 291 + 7 Node + 1 Chromium fixture, sans cumul Codex. Quatre nouveaux scénarios natifs x deux navigateurs prêts, non comptés avant CI exacte. D02 reste PROTO : veille iPhone physique, auth serveur réelle jetable, routage réel et synchronisation multi-appareils non validés. Geler les ajouts fonctionnels D02 après CI verte; prochaine session V70 : reprendre A06/A08 (identité/diagnostics transverses) puis B05 (doublons/annulation/report/fraîcheur), après audit des travaux Codex et des dépendances B01/B02/B04. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire.


### V69.9 — validation native et bascule V70
CI 47304575107 du commit c72a5356c577304c6904326ca5df6a8f815e0ee3 : regression, private-media-python et mobile réussis, disposable-sql ignoré par condition. Journal mobile 144944214216 : 91 tests réussis, 1 ignoré (83 précédemment), soit 4 nouveaux scénarios V699 exécutés chacun dans les projets Android Chromium et iPhone WebKit : sauvegarde/rechargement/restauration volontaire et conservation du carnet, expiration et effacement natif avec compte voisin, refus sur panne HTTP ou identité discordante, changement de compte pendant vérification. La CI confirme les 7 nouveaux tests Node. 303 contrôles documentés = 299 + 4 scénarios uniques validés sur deux navigateurs (8 exécutions), sans cumul Codex ni recomptage des régressions. Benchmark CI sur dates variées 113,9 ms vers 104,0 ms (local 85,8 vers 60,5), informatif sans garantie; navigation HTTP locale refusée ERR_BLOCKED_BY_ADMINISTRATOR, parcours local sur fixture. getUser et son contrat réseau vérifiés dans la documentation officielle https://supabase.com/docs/reference/javascript/auth-getuser ; aucun appel au Supabase actif, réponse HTTP interceptée et identité fictive uniquement. D02 reste PROTO et ses ajouts fonctionnels sont gelés : prochaines interventions Travel limitées aux défauts bloquants, intégration transversale et validation appareil/serveur/routage aux portes de sortie. Audit Codex 568e57e : C02 favoris/lieux/accessibilité en cours, A08 restauration médias/sources et séquences déjà couvertes, B01 provenance et B02 retrait terminal bloqués par leurs contrats, B04 priorité yoga à arbitrer. V70 : audit ciblé A06/A08 des frontières d'identité et diagnostics manquants sans refaire les restaurations Codex; puis B05 candidat conservateur sur fixtures (identifiants de provenance, doublons incertains gardés séparés, annulation/report et fraîcheur, aucun effacement automatique). Respecter B01/B02/B04 et valider sur deux navigateurs/SQL jetable selon besoin. Aucun déploiement, fusion, Qwen ou dépense supplémentaire. Code inchangé dans le présent commit de preuve.


### V70.0 — A06/A08 audit transversal et B05 catalogue en lecture seule
Base ee1ef5be6a8a32daaf7d2cf3cf49aba8444b70a5; CI ChatGPT 47305119710 réussie, Codex 869b3a833b900d0820da46c4e8024b4368fcebb1 CI 47304383589 réussie. Bail Codex laissé intact. Clone DNS indisponible, accès connecteur GitHub et reconstruction locale; six blobs vérifiés à l'identique avec git hash-object. Travel D02 gelé, aucun fichier Travel ni hôte principal modifié. Audit précis dans AUDIT-V700.md : réponses asynchrones socialBlock/socialForm/socialHide/groupAction/proposalSave insuffisamment clôturées par compte/epoch ou rendu d'erreurs RPC brut. Garde A06/A08 candidat isolé pour actions sociales/groupes, verrou par opération et epoch, rejet des réponses obsolètes, diagnostic à codes fixes expurgés; pas encore raccordé à l'hôte, ni preuve de contrôle d'accès serveur. Ne pas répéter les restaurations PostgreSQL et contrôles médias Codex. B01/B02 contrats source/retrait restent bloquants, B04 taxonomie yoga à arbitrer.
B05 passe à PROTO : audit V410/V411/V412 et occurrence_key V404 dépendant du début UTC. Nouveau moteur pur sur contrat d'observations normalisées issues d'un adaptateur de confiance à construire. Identité source + occurrence stable, conservation des observations valides fournies, replay exact idempotent, ordre indépendant, conflit de dernière version en revue, annulation/report explicites et plus récents, fraîcheur distinguée de date source (48h configurable, seuil provisoire), doublons similaires groupés pour examen seulement et jamais fusionnés. Absence, observation plus ancienne ou non vérifiée n'autorisent aucune suppression. Compteurs par département documenté, pas mesure de couverture réelle. Aucun mapping fournisseur ni écriture/persistance introduits; verified n'est pas une preuve autonome. Prochaine étape : staging persistant et adaptateur de provenance, revue humaine, contrôle serveur jetable; raccorder le garde A06 aux actions réelles isolées avec tests de changement de compte, sans modifier production.
Preuves locales : node --test tests/catalog-quality-v700.test.mjs : 13/13 réussis; Chromium via set_content : parcours audit 5 occurrences, groupe à examiner, annulation et fraîcheur réussi (fixture synthétique); node --check tests/catalog-quality-v700.spec.cjs réussi. Deux nouveaux scénarios Playwright prêts pour Chromium et WebKit dans CI existante, non comptés avant résultat exact. 317 contrôles documentés = 303 historiques +13 Node +1 parcours Chromium local, sans cumul Codex. Aucun test PostgreSQL spécifique B05 (moteur pur sans SQL); la CI existante vérifie ses propres tests SQL jetables indépendants. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire.


### V70.0 — validation complémentaire
CI 47308440734 sur f38ea6f0f85ccdb92c9e32d89383d21dd9692ed3 : regression et private-media-python réussis (ce dernier inclut les contrôles historiques PostgreSQL jetable), disposable-sql ignoré par condition. Les 13 nouveaux tests Node sont confirmés dans le journal 144957315344. Mobile en cours lors de la lecture; ne pas certifier WebKit.
51 anciens tests Travel réexécutés localement, tous réussis; nouveau parcours Chromium local du garde A06 (réponse tardive A, échec B expurgé) réussi. Total 318 contrôles documentés = 303 + 13 Node + 2 scénarios navigateur uniques, sans recompter leur exécution en CI ou les régressions. Benchmark indicatif Node : 20 000 observations synthétiques, 20 000 occurrences conservées, 200 groupes de revue, 282 ms. Aucun seuil de performance garanti. Pas de nouveau SQL B05 ni de stockage persistant; intégrer le garde au panneau isolé puis développer le registre transactionnel et l'adaptateur de provenance dans V70.1. D02 gelé. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire.

Validation finale V70.0 : CI de code 47308440734 entièrement réussie sur les trois jobs exécutés. Journal mobile 144957314969 : 95 tests réussis, 1 ignoré (contre 91 précédemment); les deux scénarios V700 ont passé Chromium et WebKit (4 exécutions, déjà comptées parmi les deux scénarios navigateur uniques). Total maintenu à 318. Code fonctionnel inchangé depuis f38ea6f; ce commit ne fait que consigner les preuves.


### V70.1 — A06/A08 actions sociales isolées et B05 registre transactionnel
Base acea82235a24ac59a5fe38aca983053074228845; CI ChatGPT 47308963510 réussie, Codex 869b3a833b900d0820da46c4e8024b4368fcebb1 CI 47304383589 réussie. Bail Codex laissé intact. Hôte isolé 22ed57b79398802fc97d31583ec63bac9e639313 patché sur ancres exactes; index principal et tous fichiers Travel inchangés. Huit blobs vérifiés à l'identique. Garde V700 réutilisé pour blocage/déblocage, profil communautaire, masquage, signalement communautaire et RPC groupes; verrou par famille d'action et compte/epoch, vérification fenêtre/epoch avant rendu et rechargement, diagnostics bornés par codes fixes sans message brut ni identifiant. Les lectures sociales/groupes refusent un compte non prêt et vérifient l'epoch; garde UI seulement, ne peut annuler une requête déjà envoyée, autorisation serveur encore à prouver. Proposition et reportContent325 hors périmètre du lot.
B05 : SQL candidat privé b05_stage pour PostgreSQL 17 jetable uniquement, preuve normalisée de confiance et source autorisée à origine HTTPS exacte, observation append-only par preuve, FK et trigger contrôlant même l'insertion directe, aucune fusion ni suppression, vue historique et vue dernière version avec conflit à même timestamp, annulation/report et absence conservés. Le client import n'a pas le droit de créer/modifier les preuves; le rôle writer est de confiance, pas un rôle public de production. Une preuve différente reste une observation distincte. L'adaptateur fournisseur réel et l'export vers moteur V700/fraîcheur restent à faire; aucun droit ou preuve fournisseur réelle revendiqués. Interface de revue sur fixtures avec décision conserver séparément ou demander vérification, aucune modification persistante ni action de fusion.
Preuves locales : node --test tests/account-actions-v701.test.mjs tests/catalog-quality-v700.test.mjs 17/17 (13 historiques +4 nouveaux); Chromium 390x844 set_content de l'aperçu autonome : revue et conservation des deux occurrences PASS; node --check nouveau spec, bash -n script SQL réussis. Total documentaire provisoire 323 = 318 +4 Node +1 revue Chromium; pas de cumul Codex. Deux scénarios Playwright préparés sur deux navigateurs (revue déjà comptée localement, scénario hôte non compté avant CI). PostgreSQL/Docker absents localement. Un seul step ajouté au workflow existant private-media-python du dépôt public pour test B05 PostgreSQL 17 sans port, réseau none, base jetable, SQL rôle lecture/écriture, preuves, replay, conflits, statut tardif, absence et deux sessions concurrentes. Aucune validation SQL B05 revendiquée avant résultat CI exact. Aucune dépense supplémentaire, Qwen, fusion, déploiement, accès Supabase actif ou changement de production.


V70.1 correctif de banc SQL : CI 47312108450, regression réussie, job private-media-python échoué au démarrage PostgreSQL du nouveau banc (socket disparu après pg_isready, serveur temporaire d'initialisation). Attente bornée sur TCP loopback interne 127.0.0.1, aucune publication de port ni réseau externe; diagnostic en cas d'échec de démarrage. Aucun changement de SQL métier ni du garde. 51/51 tests Travel historiques rejoués localement. Le total 323 reste provisoire jusqu'à preuve du job mobile et du banc corrigé. Ne pas compter un échec d'infrastructure comme test fonctionnel.


V70.1 seconde correction du banc SQL : CI initiale 47312108450, mobile réussie (99 tests réussis, 1 ignoré; 4 exécutions des deux nouveaux scénarios Chromium/WebKit). CI 47312486359, regression réussie, PostgreSQL démarré mais assertion de conflit échouée. L'hypothèse d'une lecture dans le même instantané que l'insertion est traitée par des instructions PL/pgSQL séparées et des assertions NULL-safe avec diagnostic de l'état lu; à confirmer sur CI. Aucun assouplissement du contrat de conflit ni changement du SQL métier. Le scénario hôte est désormais validé, +1 contrôle unique (revue déjà comptée localement), total 324; registre SQL et rejeu concurrent non comptés avant preuve. Ne pas additionner Codex ni les répétitions CI. Aucune modification du Supabase actif.


### V70.1 — preuve PostgreSQL et navigateur
CI 47312108450, code fonctionnel 68cd38d20e29703694dc3d66f3ff85c718d4a6ac : mobile 99 réussis et 1 ignoré, dont les 2 scénarios V701 exécutés sur Chromium et WebKit; regression réussie. CI 47312821808 sur 7173371f6ea3cebfa4afb68b7c94da79dbfe6dc8 : regression et private-media-python réussis. Journal 144972231465 : B05 V701 registry: proof, replay, history, late status, conflict, absence, grants PASS; B05 V701 concurrent replay PASS. Les deux correctifs ont concerné uniquement le banc (démarrage final TCP puis lectures séparées de l'écriture); code SQL métier et garde inchangés depuis 68cd38d. Nouvelle répétition mobile en cours lors de la lecture, pas de nouveau décompte. 326 contrôles documentés = 318 + 4 Node + 2 scénarios navigateur uniques + 2 scénarios SQL jetables; aucune addition Codex ou répétition. 51/51 Travel historiques rejoués, D02 gelé. A06/A08 restent candidats : garde UI et réponses tardives validés sur fixture hôte; RLS/RPC réels, propositions, signalement générique et effacement complet du DOM à l'identité restent à auditer. B05 reste PROTO : export du registre vers le moteur de fraîcheur V700, adaptateur de provenance fournisseur vérifié, décision de revue persistante et contrôle des versions concurrentes, droits administrateur et couverture réelle à développer. Aucun rapprochement automatique, suppression, fusion, déploiement, accès Supabase actif, Qwen ou dépense supplémentaire. Prochain lot V70.2 : export normalisé SQL en JSONL, parité avec le moteur Node sur données synthétiques, revue humaine persistante avec empreinte de version et refus des décisions obsolètes; compléter le garde des propositions et signalements après audit Codex. Aucun code fonctionnel modifié dans ce commit de preuve.


### V70.2 — B05 export et revue versionnée, A06/A08 propositions et signalements
Base 577d76a048cbb731a51b8d6f498976b200f7d1e9; CI ChatGPT 47313088118 et Codex d79ee4d6970c0d82b126bc0aaf73a498c128f512 CI 47323148006 réussies. Bail Codex intact, travaux C02/favoris non reproduits. Travel D02 gelé, index principal inchangé. Hôte isolé 4e50cf984aad61bbfd45b6e2ee3369b9b68f8194 patché sur lignes/ancres exactes; 13 blobs locaux concordants. A06/A08 : garde V700 prolongé sur deux actions isolées, compte/epoch et fenêtre, contrôle avant seconde écriture de proposition, UPDATE limité à propriétaire et brouillon, contrôle admin serveur avant lecture et avant décision de modération, réponses/erreurs RPC expurgées, formulaire et repère effacés à l'événement identité. Signalement générique exige compte prêt et dialogue ouvert, même epoch; aucune annulation rétroactive d'une écriture déjà envoyée, aucun changement RLS/RPC réel. Contrôle du cycle de vie des éditions et effacement complet du DOM à poursuivre.
B05 : export JSONL par vue security_invoker, projections UTC milliseconde exactes (précision sub-ms refusée), preuve et origine conservées, état courant exporté dans le même SELECT; lecture Node refuse état/provenance incohérents, préserve les IDs de preuve même si V700 dédoublonne une observation identique, fraîcheur calculée par V700 à partir de la dernière version, aucun import direct fournisseur. Revue persistante append-only privée, paire d'occurrences distinctes exactes (titre, lieu, horaires, état programmé; sous-ensemble conservateur des groupes V700), empreinte SHA256 du snapshot entier (changement même sans rapport invalide la décision), révision attendue, sérialisation par verrou transactionnel partagé avec observation, refus d'isolation non read committed pour revue; rôle de revue limité aux colonnes d'entrée, trigger impose acteur/révision/heure; propriétaire et administrateurs de preuves sont de confiance, pas d'API production ni autorisation Supabase validée. Interface de revue sur adaptateur simulé, refus et actualisation explicite, aucun rapprochement ou suppression.
Preuves locales : 25/25 Node ciblés (17 anciens +8 nouveaux), Chromium set_content 390x844 : décision obsolète refusée, actualisation puis décision simulée, deux occurrences conservées. Syntaxes Node/bash vérifiées. 335 contrôles documentés provisoires = 326 +8 Node +1 scénario Chromium. Deux scénarios Playwright préparés sur les deux navigateurs (revue déjà comptée localement); deux nouveaux scénarios SQL/Node bout en bout intégrés au même conteneur PostgreSQL 17 jetable V701 (export/parité et concurrence/revue), non comptés avant CI exacte. PostgreSQL/Docker/WebKit absents localement. Pas de preuve de fournisseur réel; provenance vérifiée seulement via registre de preuves synthétiques; rôle de revue SQL et frontière serveur à raccorder. Aucune dépense supplémentaire, Qwen, fusion, déploiement, accès Supabase actif ou changement de production.


### V70.2 — preuves finales
CI 47333415011 du commit 0d572a1113c09609c1834f1293982e60d8fcd41b : regression, private-media-python et mobile réussis; disposable-sql ignoré par condition, mais le registre B05 a réellement été exécuté dans le job private-media-python. Journal 145042582171 : B05 V702 SQL JSONL parity: status, conflict, freshness, proof IDs PASS; B05 V702 persistent review: concurrent decision, stale snapshot, history retained PASS. Journal 145042581634 confirme 8 nouveaux tests Node. Journal mobile 145042582185 : 103 réussis, 1 ignoré (99 précédemment); les deux scénarios V702 ont passé Chromium et WebKit (4 exécutions, comptés chacun une fois). 338 contrôles documentés = 326 +8 Node +2 scénarios navigateur uniques +2 scénarios SQL/Node bout en bout, sans cumul Codex ni répétition. 51/51 Travel historiques rejoués localement, D02 gelé. Archive autonome partielle de sources et preuves réextraite, 25/25 Node reproduits; 13 empreintes Git concordantes. Aucun changement fonctionnel dans ce commit de preuve. A06/A08 restent candidats : une écriture déjà envoyée n'est pas annulée, autorisation réelle RLS/RPC et cycle de vie des fenêtres/DOM privés à auditer. B05 reste PROTO : revue SQL limitée à des paires exactes et à des acteurs de fixture, empreinte globale conservatrice, adaptateur navigateur simulé. Le contrôle parité JSONL ne détecte pas la disparition cohérente de toutes les lignes d'une occurrence durant le transport; compléter avec manifeste de snapshot (compte, empreinte et contrôle de complétude), export stable et droits de lecture/revue par rôle. Prochaine V70.3 : interface/API de revue strictement isolée raccordée au SQL jetable, transport vérifié, journal et refus des réponses tardives; préparer contrat de provenance B01/B02 avec observations synthétiques explicites et audit des sources existantes, ne pas inventer de preuve fournisseur réelle. Ne pas modifier le catalogue public, fusionner ou supprimer automatiquement. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.3 — B05 HTTP/SQL et manifeste; B01/B02 audit de provenance
Base 548640a748dd77cd9d6f1d86ceddbb3da481d9ff; CI ChatGPT 47334167943 et Codex 49f1740cd021d222a174f47cf287e0bceb9924aa CI 47332377488 réussies; bail Codex libre non modifié. D02 gelé, index et hôte isolé historique inchangés. 10 blobs transférés et SHA Git vérifiés. B05 : service HTTP candidat Node lié à 127.0.0.1, accès Docker limité à un conteneur de banc nommé b05-v701-* et réseau none, aucun URL DB externe, jetons aléatoires de fixture en mémoire, rôles SQL V702 lecteur/relecteur distincts, décisions paramétrées par valeurs strictement validées, refus des autres origines et erreurs génériques. Export d'un seul instantané SQL avec version V702, comptes observations/états, octets UTF-8 et SHA256 calculé côté serveur; contrôle du manifeste et de parité Node puis digest/comptes dans navigateur. Le manifeste ne constitue pas une signature ni une preuve fournisseur; une autorité de confiance reste requise. Interface HTTP dédiée, accès lecture seule, journal et décisions append-only, rejet d'une réponse tardive après changement de session/actualisation, fermeture efface jeton et DOM. Une requête déjà envoyée peut avoir été commitée; la réponse non confirmée nécessite actualisation, pas rejeu aveugle. Pas de fusion ou suppression. Limites: jetons de fixture et acteur SQL par rôle, pas d'identité nominative/autorisation production, limite globale du snapshot et revue par paires exactes, manifeste couvre JSONL et non le journal.
B01/B02 : AUDIT-B01-B02-V703.md examine les contrats historiques OpenAgenda V582/V494 et DATAtourisme V589/V590 avec SHA, relève notamment occurrence V404 liée à date de début, droits photo distincts, terminal de pagination non prouvé et absence ne vaut pas retrait. Deux observations synthétiques .invalid, aucune preuve réelle ni mapping fournisseur revendiqués. Prochain contrat versionné et vérificateur de preuve à construire.
Preuves locales : 31/31 Node ciblés (25 précédents +6 nouveaux), dont HTTP local réel avec registre simulé, refus lecteur/identité/origine, octets Unicode, troncature et comptes, vérification navigateur exécutée sous Node. Syntaxes Node et bash vérifiées. 344 contrôles documentés =338 +6 Node, sans cumul Codex ni régression. Nouveau test HTTP/PostgreSQL dans le conteneur existant et nouveau scénario navigateur Playwright sur Chromium/WebKit avec PostgreSQL jetable propre au scénario. PostgreSQL/Docker et WebKit non installés localement; ne pas compter leur exécution avant CI exacte. Aucun déploiement, accès Supabase actif, dépense supplémentaire, Qwen ou fusion.


### V70.3 — preuves finales HTTP/SQL et navigateur
CI 47335823682 du commit e831b7d11f307199f80b5a30643e57a476108fa9 : regression, private-media-python et mobile réussis; disposable-sql ignoré par condition, mais les bancs PostgreSQL B05 ont réellement été exécutés dans private-media-python et dans le nouveau scénario navigateur. Journal 145050797246 : six nouveaux tests Node confirmés. Journal 145050797508 : V701 et V702 PASS, B05 V703 real HTTP SQL manifest, role denial, concurrent review and journal PASS. Journal 145050797380 : 105 réussis, 1 ignoré (103 précédemment), soit le nouveau scénario complet HTTP/PostgreSQL sur Chromium et WebKit, deux exécutions comptées une seule fois. 346 contrôles documentés = 338 +6 Node +1 scénario HTTP/SQL +1 scénario navigateur unique, sans cumul Codex ni répétition. 51/51 tests Travel historiques rejoués, D02 gelé. Dix empreintes de transfert concordantes. Aucun code fonctionnel modifié dans ce commit de preuve. B05 demeure PROTO : limites de taille, rôle SQL non nominatif, jetons de fixture sans authentification de production, manifeste d'intégrité et non signature de fournisseur, journal non couvert par l'empreinte JSONL, paires exactes seulement, aucune annulation d'une écriture déjà commitée. Aucune preuve fournisseur réelle. B01/B02 : prochain lot V70.4 contrat versionné de lot terminal, validation de la chaîne ordonnée de pages et empreintes sur fixtures, vérification synthétique des preuves événement distincte des droits média, audit du mapping statut et identifiant d'occurrence stable avec refus de rapprochement incertain; intégrer au staging isolé uniquement après tests, conserver tous les historiques, aucune déduction de retrait par absence. Préserver les preuves d'A06/A08, aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.4 — B01/B02 contrat terminal signé et B05 ingestion atomique synthétique
Base dc446ad1f670137bf22f645fa1c38b57abda78d6; CI ChatGPT 47336350451 et Codex 00d0ce8adb0630c3d2735ebed830cb7c28afac44 CI 47384082387 réussies; bail Codex libre non modifié. D02 gelé, index et hôte isolé inchangés. Huit blobs vérifiés par empreinte. Contrat candidat V1 exclusivement synthétique : domaine .invalid épinglé, clef Ed25519 publique de confiance injectée, manifeste signé liant source, périmètre, identifiant de lot, date, terminal explicite, nombre et SHA256 des pages. Curseurs chaînés sans boucle, index strict, counts, bornes 32 pages/1000 observations/4 Mio décodés, refus des pages tronquées ou déplacées; chaque événement porte sa propre signature et preuve de licence fictive événement seule (aucun droit photo implicite). Identifiant d'occurrence stable exigé, jamais dérivé de titre/date. Annulation/report/rétablissement requièrent signal et prédécesseur explicites; dans le registre, vérification de la dernière révision antérieure, conflit à cette révision, identité et intervalle compatibles; refus du déplacement implicite ou de la réactivation implicite. Aucune suppression par absence, même lot vide signé. SQL b05_stage.import704 et membres append-only, lot et observations atomiques, rejeu identique sans duplication, lot de même identifiant différent refusé, provenance conservée (enveloppes brutes signées et empreinte de clef; clef publique elle-même à archiver durablement ultérieurement). Rôle lecteur ne peut importer, rôle adaptateur de confiance ne peut écrire directement dans preuves; fonction SECURITY DEFINER à search_path vide, réservée à ce rôle, ne vérifie pas cryptographiquement elle-même les signatures, frontière Node de confiance indispensable. Adaptateur exécute uniquement psql dans conteneur jetable nom borné/réseau none, données via stdin et encodage base64. Aucun service Supabase actif, aucune licence réelle ou mapping fournisseur réel établi. Les anciennes preuves B05 restent intactes. Limites: pas de politique terminal fournisseur réelle, rotation/révocation de clefs et ancrage cryptographique de confiance à définir, ordre historique tardif à approfondir; observations incertaines refusées en bloc, file de revue d'import à construire. Les droits photographiques restent séparés.
Preuves locales : 38/38 tests Node ciblés (31 anciens +7 nouveaux), 51/51 Travel réexécutés; syntaxe Node/bash vérifiée. Total provisoire 353 = 346 +7 Node, sans cumul Codex ni répétition. Banc SQL Node ajouté au conteneur PostgreSQL existant, scénario Playwright ajouté sur Chromium et WebKit avec PostgreSQL jetable réel. Pas de Docker/PostgreSQL/WebKit local, leurs résultats restent à confirmer par CI du SHA exact. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.4 — preuves finales import terminal signé
CI 47509044855 du commit ad9dfd6f4f55eeafb8cc62f010ea4664faa75e5d : regression, private-media-python et mobile réussis; disposable-sql ignoré par condition, mais le banc PostgreSQL B05 a réellement exécuté le scénario V704 dans private-media-python et dans le nouveau scénario navigateur. Journal 145639830487 : sept nouveaux tests Node réussis. Journal 145639830248 : B05 V701/V702/V703 réussis et B01 B02 V704 signed terminal lot to SQL; replay, report, cancellation, absence, rollback and roles PASS. Journal 145639830486 : 107 réussis, 1 ignoré (105 précédemment), soit le nouveau scénario import signé/SQL/revue sur Chromium et WebKit, compté une seule fois. 355 contrôles documentés = 346 +7 Node +1 scénario intégration SQL/Node +1 scénario navigateur unique, sans cumul Codex ni répétition. 51/51 Travel réexécutés; D02 gelé. Archive réextraite: 38/38 tests Node ciblés et 8/8 empreintes Git concordantes. Aucun changement fonctionnel dans ce commit de preuve. B01/B02/B05 restent candidats: aucun droit ou terminal réel fournisseur démontré, signatures synthétiques avec clef éphémère, rôle d'adaptateur de confiance (SQL ne vérifie pas lui-même Ed25519), pas de politique de rotation/révocation ni archivage de la clef publique complète, rejets de lots sans file de revue, transitions tardives à approfondir. Prochaine V70.5: registre isolé des clefs de vérification, archivage de la clef publique et règles de révocation/rotation, conservation et examen privé des lots refusés avec diagnostic expurgé, reprise contrôlée et idempotente, tests de révision tardive et de conflit. Examiner les contrat et fixtures historiques de B01/B02 avant tout mapping, garder la preuve photo indépendante. Aucun accès Supabase actif, aucune dépense supplémentaire engagée, aucun Qwen, fusion ou déploiement.


### V70.5 — B01/B02 registre de confiance et revue privée (premier lot)
Base a48afc061f238f456c66a81d68ebdaa3ce36097a, CI 47509401347 réussie; Codex 00d0ce8adb0630c3d2735ebed830cb7c28afac44, CI 47384082387 réussie, travail C01 distinct, bail Codex libre non modifié. D02 gelé. Nouveau module import-trust-v705.mjs : configuration opérateur synthétique, clef publique Ed25519 SPKI canonique et empreinte, rattachement source/origine/autorité/autorisation événement, période de validité sur date d'émission signée et vérification, révocation, coexistence de clefs de rotation. Conservation de la clef publique complète dans le candidat vérifié (pas encore persistée). File de revue bornée en mémoire, motifs expurgés, dédoublonnage des refus, copie des octets originaux et reprise explicite avec politique fraîche; aucun écrit SQL par ce module. Sept tests Node réussis localement avec deux blobs V704 reconstruits et vérifiés par empreinte Git; total provisoire 362 = 355 +7, sans addition Codex. Aucun droit fournisseur réel, ancrage signé de politique, révocation durable, interface HTTP authentifiée, persistance des refus ni raccord transactionnel B05 V705 démontré. Limites: horloge et configuration opérateur de confiance; aucune garantie contre réutilisation d'une configuration obsolète; pas de reprise durable après redémarrage; succès de vérification distinct d'un commit SQL. Prochain lot : registre SQL append-only, archivage atomique de clef et lot B05, verrouillage des révisions historiques tardives, revue authentifiée et tests PostgreSQL/Chromium/WebKit sur fixtures. CI V705 à contrôler au SHA exact, aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.5 — second lot: archivage SQL et revue HTTP locale
Premier lot bbefc976868505f9d5969b8b4680261633df00c7, CI 47512346374: regression, private-media-python et mobile réussis; job disposable-sql ignoré par condition de branche (banc historique B05 exécuté par private-media-python). Nouveau candidat SQL append-only: clef SPKI et empreinte, versions monotones, révocation irréversible pour une clef, révision attendue, rôles séparés, archivage atomique du lot B05 avec politique exacte, refus conservateur des nouvelles révisions anciennes/égales ambiguës et des états en conflit. Aucun retrait par absence, aucune modification V704/D02. Banc PostgreSQL jetable ajouté au runner B05, non exécuté localement faute de Docker/PG. Prototype HTTP sur loopback uniquement, jeton aléatoire de fixture, contrôle d'origine et de taille, contenu expurgé, CSP, aucun écrit SQL par la revue; les candidats revérifiés restent privés en mémoire, non publiés. Un nouveau test HTTP réel Node réussi, 8/8 tests V705 locaux (total provisoire 363 = 355 + 8); test Playwright ajouté pour les deux moteurs, Chromium local bloqué par la politique du conteneur (ERR_BLOCKED_BY_ADMINISTRATOR), WebKit absent. Ne compter les scénarios SQL et navigateur qu'après CI exacte. Limites: pas de politique fournisseur réelle, pas d'authentification de production, pas de persistance des refus, pas de transaction de reprise HTTP vers B05, vérification cryptographique côté adaptateur Node de confiance (SQL ne la refait pas), chemin historique V704 toujours isolé. Prochaine étape: confirmer les CI du nouveau SHA et corriger, consolider la reprise durable et la révocation sous concurrence, connecter le candidat revérifié au registre B05 uniquement via adaptateur dédié, sans activer de production. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.5 — preuves et audit des contrats historiques
CI 47513013196 du SHA fonctionnel d2d673b3f2189653dc16f8bd5d4f487b61920aca: regression réussie (journal 145652342538), private-media-python réussi (journal 145652342515, scénario exact « V705 durable key archive, monotone revocation, replay and uncertain late revision refusal » PASS 1/1). PostgreSQL jetable réellement exécuté par le runner B05, job disposable-sql ignoré par condition de branche. Parcours navigateur V705 lancé, résultat non encore confirmé au moment de ce relevé; ne pas le compter. 364 contrôles documentés = 355 +8 Node +1 SQL, sans cumul Codex ni réexécutions. 15/15 tests ciblés locaux (7 V704 historiques +8 V705), trois blobs V704 reconstruits et vérifiés par SHA Git, sept nouveaux blobs V705 concordants avec le conteneur. D02 gelé.
Audit historique sans réseau fournisseur: OpenAgenda V494 (324d0a9) accepte status 1, rights.license.id et uid mais son dédoublonnage par titre/ville/date/coordonnées ne prouve pas une identité d'occurrence; V360 (937b27b) normalise licence string/object; V413 (af16cdb) confronte UID, agenda d'origine, licence, donneur, éditeur, URL canonique et updatedAt. DATAtourisme V362 (aaaa68e) utilise URI de POI, producteur, dates de mise à jour et périodes regroupées; fin de pagination d'après links.next, pas de manifeste signé ni preuve terminale stable. V591 (b3354c9) protège la transaction page/curseur et V593 (1590143) produit un diagnostic consultatif de période absente ou lieu divergent, non une annulation. Aucun de ces formats ne démontre à lui seul une identité d'occurrence stable au sens V704, ni signature Ed25519, ni droit photographique. Ne pas inventer de mapping ou de droit fournisseur: obtenir contrats et fixtures documentés, vérifier les occurrences et signaux d'annulation/report, conserver la revue lorsque preuve absente. Prochaine V70.6: reprise durable des refus, adaptateur Node/SQL à révision attendue avec politique fraîche, reprise après incident, concurrence révocation/import, validation complète navigateur si non confirmée. Aucune dépense supplémentaire engagée, aucun Qwen, fusion, déploiement ou accès Supabase actif.


### V70.6 — B01/B02/B05 reprise durable des imports synthétiques
Base c24f61c5c8e9c037d49e1e54d1ffc5d6d6b11f99. CI fonctionnelle V705 47513013196 et CI documentation 47513261550 réussies (regression, private-media-python, mobile; disposable-sql ignoré par condition, B05 exécuté par private-media-python). Mobile 109 réussis, 1 ignoré contre 107 auparavant; nouveau parcours V705 Chromium/WebKit compté une seule fois: 365 contrôles acquis. Codex 00d0ce8adb0630c3d2735ebed830cb7c28afac44 CI 47384082387 réussie, bail libre, branche non modifiée. D02 gelé.
Nouveau candidat V706: file PostgreSQL privée append-only, enveloppe brute immuable adressée par SHA256 clé+octets, 32 tickets/16 Mio, historique des tentatives borné à 100 par ticket, rôle lecteur limité aux diagnostics expurgés, rôle travailleur sans écriture directe ni accès ingest705. Snapshot de la dernière politique SQL et horloge SQL, validation Ed25519 Node V704/V705, révision attendue du ticket et de la confiance, verrou transactionnel commun B05/révocation, fraîcheur de vérification 60 s au plus et fenêtre de confiance au moment de la finalisation. Commit des observations, archive et tentative atomique; refus relationnel B05 via sous-transaction rollback, reprise d'un accusé perdu par lecture du statut durable, aucune suppression par absence. Adaptateur uniquement Docker jetable réseau none, psql stdin, erreurs expurgées. Six nouveaux tests Node réussis localement (20/20 ciblés dont 14 anciens, cinq blobs historiques vérifiés); total provisoire 371 =365+6, sans cumul Codex. Deux nouveaux scénarios PostgreSQL ajoutés au runner existant: reconstitution du travailleur, refus/commit/rejeu, rollback, droits, concurrence des travailleurs et révocation entre snapshot et finalisation. Docker/PG et WebKit absents du conteneur local: résultats nouveaux SQL à vérifier par CI exacte. Pas de nouvelle interface navigateur durable: la revue HTTP V705 reste indépendante et en mémoire. Les tests Node de reprise utilisent un double, ne prouvent pas seuls la durabilité réelle. Limites: travailleur et administrateur de confiance, pas d'ancrage fournisseur réel, pas de rétention/purge autorisée, pas de redémarrage du serveur PG ni perte réseau réelle testés, pas de synchronisation automatique ou d'authentification de production. Prochaine étape: valider CI, tests de redémarrage PostgreSQL/commit interrompu, concurrence verrouillée révocation/import, raccord revue privée durable, bornes de rétention sans destruction silencieuse. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.6 — preuves intermédiaires et interruption réelle
CI 47513977105 du SHA e6e94c7bab76ff794f3001645d0fda7c728b014d: regression réussie (journal 145655290375, six nouveaux tests V706 PASS), private-media-python réussi (journal 145655290428, deux scénarios V706 persistent refusal/atomic B05/replay et two independent workers/stale verification PASS 2/2). 373 contrôles documentés =365+6 Node+2 SQL, sans cumul Codex ni réexécutions; parcours mobile historique en cours au relevé, ne pas compter. 21/21 Node ciblés rejoués localement (15 anciens +6 nouveaux), cinq nouveaux fichiers V706 et sept fichiers historiques vérifiés par empreinte. Ajout de deux scénarios d'intégration supplémentaires: interruption d'une transaction SQL réellement en cours (pg_stat_activity PgSleep observé avant arrêt du seul backend de fixture), rollback lot/observations/tentative, redémarrage du conteneur PostgreSQL jetable et reprise du ticket conservé; chevauchement effectif d'une transaction de révocation et d'un import attendant le verrou advisory, rejet de politique obsolète. Syntaxe Node contrôlée; nouveaux scénarios à confirmer par CI au SHA exact, pas d'exécution locale Docker/PG. Aucun changement de code fonctionnel dans ce lot, D02 gelé, aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.6 — preuves finales de la reprise transactionnelle
CI 47514246121 du SHA 251a61f9e94be2b27594686c88f923dcbce36419 : regression réussie (145656109883), private-media-python réussi (145656109721). Journal SQL: 4/4 PASS, 0 échec, dont interruption du backend avant COMMIT, rollback observé, redémarrage effectif du PostgreSQL jetable, reprise du ticket conservé, et révocation concurrente gagnant le verrou commun avant l'import obsolète. mobile du second lot non encore confirmé au relevé; mobile du premier lot CI 47513977105 réussi (145655290201), second lot modifie uniquement le banc SQL et les roadmaps. Job disposable-sql ignoré par condition de branche; banc PostgreSQL B05 réellement exécuté par private-media-python. 375 contrôles documentés =365+6 Node+4 SQL, sans cumul Codex ni réexécutions. 21/21 Node ciblés rejoués, empreintes des cinq fichiers V706 et sept fichiers historiques concordantes; nouveau banc SQL 8e1c733b4716facc89977487e269385d973452fe. Aucun changement de code fonctionnel dans le lot de preuves. D02 gelé, branche Codex inchangée 00d0ce8. Limites: données synthétiques, rôle travailleur de confiance, aucune identité réelle d'opérateur, aucune authentification production, revue HTTP V705 indépendante et en mémoire, file bornée à 32 tickets/16 Mio avec conservation intégrale (pas de politique de rétention), pas de test réel de perte d'accusé après COMMIT (simulé sous Node), pas de preuve fournisseur réelle. V70.7: raccorder la revue privée à la file SQL durable via interface asynchrone, séparer jetons lecture/action, diagnostics expurgés et absence de publication, tester saturation et reprise après indisponibilité, ajouter test navigateur réel Chromium/WebKit avec PostgreSQL jetable; aucune suppression silencieuse. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.7 — B01/B02/B05 revue HTTP durable et diagnostics bornés
Base ccb70e858061a98625d0372e0f4f6e3c708594a8; CI 47514430941 et 47514246121 réussies (regression, private-media-python, mobile; disposable-sql ignoré par condition, B05 exécuté par private-media-python). 375 contrôles acquis. Codex 00d0ce8adb0630c3d2735ebed830cb7c28afac44 CI 47384082387 réussie, bail libre, branche non modifiée. D02 gelé. Nouvelle revue HTTP V707 sur loopback, jetons de fixture indépendants pour lecture et action, projection stricte des quatre champs diagnostiques, aucune donnée brute/clef/titre, contrôle de l'origine, du host et de la taille, concurrence bornée à 4 lectures/2 actions, refus d'action dupliquée en cours. Capacité affichée (32 tickets/16 Mio), aucune suppression, aucune admission par HTTP; les anciens tickets restent relançables. Adaptateur asynchrone Docker jetable réseau none, lecture par rôle diagnostique SQL (snapshot agrégé de la file et occupation), action via travailleur V706 à politique fraîche et transaction B05. État validé en staging distinct de publication; erreur 503 résultat non confirmé, actualisation explicite, pas de réessai automatique. Six nouveaux tests HTTP Node réussis localement, 27/27 ciblés (21 anciens +6 nouveaux), douze fichiers V704–706 reconstruits/rejoués et empreintes conformes; total provisoire 381=375+6. Trois scénarios réels supplémentaires préparés (client HTTP interrompu après commit SQL constaté, indisponibilité/relance PostgreSQL, saturation en octets et tickets), et un nouveau parcours Playwright Chromium/WebKit avec PostgreSQL jetable; syntaxe contrôlée, résultats à confirmer par CI au SHA exact, Docker/PG et WebKit non installés localement. Pas de preuve de perte du paquet SQL COMMIT lui-même: le scénario coupe la confirmation HTTP après commit constaté. Aucun droit photo implicite, fournisseur réel ou opérateur de production authentifié. Limites: jetons éphémères de fixture non nominatifs, concurrence HTTP locale par processus, aucune politique de rétention, pas de production; conserver les archives et refuser la saturation. Prochaine étape: confirmer les CI/corriger, renforcer le diagnostic de capacité et la fermeture de session, concevoir une politique de conservation et une authentification opérateur vérifiable sans activer de production. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.7 — preuves de la revue durable
CI 47516168700 du SHA fonctionnel 172e32eac7ee7fc25917a84ab92ac096d396f2ff: regression réussie (journal 145662085423, 459 tests réussis, zéro échec dont six nouveaux V707), private-media-python réussi (145662085187). Trois nouveaux scénarios PostgreSQL/HTTP PASS 3/3: réponse HTTP effectivement interrompue après COMMIT SQL constaté et lecture durable/rejeu sans duplication; arrêt/redémarrage réel de PostgreSQL, erreur 503 expurgée et reprise; saturation en octets dans transaction annulée et 32 tickets réels, refus d'admission sans effacement, rejeu encore autorisé. Mobile réussi (145662085351): nouveau parcours V707 sur Chromium/WebKit, compté une seule fois. Job disposable-sql ignoré par condition de branche; banc B05 exécuté par private-media-python. 385 contrôles documentés =375+6 Node+3 SQL/HTTP+1 navigateur unique, sans cumul des 459 réexécutions ni Codex. 27/27 tests ciblés locaux, 12 fichiers historiques vérifiés, six nouveaux blobs concordants, script navigateur analysé par Node VM et absence de jetons embarqués dans le HTML/JS; Chromium local bloque loopback ERR_BLOCKED_BY_ADMINISTRATOR, Docker/PG et WebKit locaux absents. Aucune preuve de perte du paquet SQL COMMIT lui-même: perte réelle de confirmation au niveau HTTP après commit constaté. Aucun changement fonctionnel dans le commit de preuves. D02 gelé; Codex inchangé 00d0ce8. Limites: jetons de fixture non nominatifs, fermeture de session efface les jetons côté navigateur mais ne révoque pas les secrets du serveur, action en vol peut finir après fermeture, concurrence bornée seulement par instance HTTP, SQL garde le verrou transactionnel. Capacité indique les octets et tickets consommés; un lot trop gros peut être refusé avant saturation exacte. Aucune purge ni rétention automatisée, aucun droit fournisseur réel, aucune production. V70.8: renforcer authentification opérateur et sessions de fixture (expiration/révocation, révisions et journal non sensible), étudier conservation contrôlée et capacité sans suppression silencieuse, test d'action en vol/fermeture et concurrence multi-instance, préserver B05/photographies et vérifier CI mobile V707 si encore non confirmée. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.8 — premier lot, sessions opérateur synthétiques et verrou de révocation
Demande V70.7 répétée: reprise depuis la tête réelle 3e2b9d586a70b4fe38920280c2acd27b980650c1 et non retour au SHA ccb70e8. CI 47516504184 et 47516168700 réussies, Codex 00d0ce8adb0630c3d2735ebed830cb7c28afac44 CI 47384082387 réussie, bail Codex libre non modifié. D02 gelé. Nouveau candidat session708: identité fictive attribuée par administrateur de confiance, jeton aléatoire 256 bits et seule empreinte SHA256 stockée, permissions lecture/action séparées, expiration par horloge SQL (1 à 900 s), révocation serveur idempotente et verrou commun avec B05. Rôles d'émission et passerelle distincts, pas de droits directs sur tables ni sur fonctions historiques par la passerelle. Revérification des droits avant finalisation V706; journal atomique lié à session et ticket, sans contenu brut, avec capacité de 4096 écritures et 128 sessions conservées. Fermeture/révocation reste possible si capacité atteinte; aucun effacement automatique. Adaptateur exclusivement Docker jetable réseau none, secrets non affichés, erreurs expurgées. Cinq nouveaux tests Node réussis (32/32 ciblés, 27 historiques réexécutés; total provisoire 390 =385+5, sans compter Codex ni réexécutions); trois scénarios SQL ajoutés avant saturation V707: deux passerelles, permissions et journal, expiration, course réelle de révocation après vérification. Vérification syntaxe Node et empreintes des fichiers locaux; Docker/PG et WebKit indisponibles localement, exécution SQL et régression navigateur via CI exacte à confirmer. Limites: identité fictive provisionnée, pas d'authentification publique; le hash est une capacité confidentielle côté passerelle de confiance; aucune liaison HTTP/UI V708 à ce stade, V707 inchangée; un commit ayant déjà gagné le verrou peut finir avant la révocation; journal des finalisations, pas de tous les refus d'accès ou relectures; bornes sans rétention ni purge; anciennes fonctions V706/V707 restent accessibles à leurs rôles historiques dans le banc jetable. Prochain lot: branchement HTTP session708 avec révocation des deux jetons à fermeture, contrôle des réponses en vol, essais Chromium/WebKit multi-instance, conservation autorisée et saturation du journal. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.


### V70.8 — preuves du premier lot de sessions opérateur
CI 47517277014 du SHA fonctionnel a8b0c400a3878e1b505e8236e6c319b0eaa6dc61: regression réussie (145665553076, 464/464 Node dont cinq nouveaux tests), private-media-python réussi (145665553141): trois scénarios V708 PASS 3/3, permissions séparées et journal atomique entre deux passerelles, expiration selon horloge PostgreSQL, révocation concurrente gagnant le verrou B05 et empêchant la finalisation d'un candidat déjà vérifié. Rejeu V707 SQL/HTTP PASS 3/3 après V708. Mobile V708 encore en cours (145665552878); V707 entièrement validée, aucun nouveau scénario navigateur V708. Job disposable-sql ignoré par condition de branche; banc B05 jetable exécuté par private-media-python. 393 contrôles documentés =385+5 Node+3 SQL, sans cumul Codex ni réexécutions. 32/32 Node ciblés exécutés localement, cinq empreintes Git nouvelles concordantes; Git réseau direct local DNS indisponible, publication via connecteur et SHA attendu sans force. D02 gelé, Codex inchangé 00d0ce8. Limites: identité fictive provisionnée par admin de confiance, pas de login réel, HTTP V707 pas encore raccordé aux sessions V708, pas de révocation groupée des deux jetons, pas de rétention automatique; verrou commun sérialise révocation et commit, une opération déjà validée avant révocation reste acquise. Prochaine étape V70.8 second lot: raccord HTTP/UI des sessions persistantes, expiration et fermeture multi-instance, test des réponses en vol et saturation du journal, politique de conservation sans effacement silencieux, Chromium/WebKit jetables. Aucun Qwen, fusion, déploiement, accès Supabase actif ou dépense supplémentaire engagée.
