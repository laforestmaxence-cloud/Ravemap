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
| B05 | J2 | À FAIRE | Dédoublonnage conservateur, état annulé/reporté, liens, dates, renouvellement; mesure de couverture et fraîcheur par département. |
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
| D02 | J4 | À FAIRE | Voyage vivant : itinéraire ajustable selon envies, budget, temps, événements, météo si source fiable; pas de réservation implicite. |
| D03 | J4 | À FAIRE | Voyage mystère, destinations selon envies, itinéraires partageables; contrôles budget/distance, confidentialité et révocation du lien. |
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

## V62.8 — reprise des lots isolés

A08 conserve les identifiants déjà attribués même si leur proposition a disparu. Les cinq tests de restauration couvrent le retrait d’une confirmation, la perte du seuil opérateur et un deuxième cycle de sauvegarde puis de restauration. D09 empêche un double partage du même bilan et ignore une réponse tardive après déconnexion. B01 revalide les droits et le crédit au retour sur une carte dont la preuve a changé.

B02 ajoute un parcours de revue administrateur paginé par POI et lié à la révision des preuves. L’ancien RPC reste disponible. Le banc SQL local a rencontré la limite du disque VFS au démarrage de PostgREST. La première CI mono-conteneur a confirmé que le binaire manquait dans le tmpfs. Le correctif c53bb79 le copie par l’entrée standard dans le montage actif et vérifie sa version sous le rôle système postgres avant les tests HTTP. Les parcours mobiles locaux utilisent des données synthétiques, y compris le partage natif simulé. Le SHA c53bb79 a passé les 400 tests Node locaux et les trois parcours Chromium de revue. L’étape SQL/PostgREST a réussi dans le [job GitHub 143608707383](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/46922752431/job/143608707383).

## V62.9 — carnet partiel et reprise

D09 conserve les souvenirs datés lorsque la déclaration voisine a perdu son événement associé. Une sortie sans coordonnées reste dans les souvenirs et seule une position documentée figure sur la carte. Les 401 tests Node et les trois parcours Chromium du carnet sont passés. La prochaine vérification porte sur le fichier exporté depuis un bilan partiel.

G03 sélectionne les CI du SHA distant exact. Le diagnostic signale une liste de CI vide et poursuit la lecture de la file. Essais avec les trois CI réussies de d29da4c et une réponse GitHub vide simulée.

D09 export. Le contrôle des liens de la démo interceptait aussi le téléchargement local. Après correction, le navigateur enregistre le JSON annuel. La lecture du fichier confirme deux souvenirs déclarés, le marqueur de bilan partiel et aucun identifiant de compte ni coordonnées. Test mobile du carnet reproduit en échec puis réussi (3/3 sous Chromium).

## Carnet annuel et contrôle de reprise du 2 décembre

D09. Deux exports consécutifs isolent les années UTC, y compris une sortie du 31 décembre déclarée en janvier. Après un échec simulé de création du fichier, la démo affiche un message puis permet un nouvel export. Les quatre scénarios de tests/d09-carnet.spec.cjs passent sur Chromium mobile et la suite Node passe 401/401.

G03. La liste des workflows renvoyait un tableau vide pour ea784e3 alors que neuf contrôles existaient. La reprise lit désormais les contrôles du commit avec pagination compatible avec le CLI Cloud. Huit contrôles réussis et un ignoré sur ce SHA.

## Reprise du carnet privé et diagnostic CI

D09 : cinq scénarios Chromium mobile réussis. Après déconnexion, une référence conservée au bouton d’export ne peut plus créer de fichier. Le double clic sur Réessayer déclenche une seule nouvelle lecture (624348f). La suite Node passe 401/401. G03 : un contrôle terminé en échec est signalé avec son lien et la file reste consultable. Vérifié en simulant un délai dépassé dans bash automation/resume.sh (2b23bce).

## Diagnostic des contrôles GitHub et preuves du coordinateur

G03. Les contrôles de plusieurs pages restent associés au SHA demandé ; une interruption ou un SHA étranger invalide la lecture entière. Quatre tests hors ligne dans tests/resume-ci.test.mjs. Au commit 8ada91c, huit contrôles GitHub réussis et un ignoré, 406 tests Node réussis localement.

G02. Le diagnostic consigne les pauses et les baux récupérés. Une exécution revendiquée sans fichier de résultat échoue désormais au contrôle final. Une décision inconnue ne peut pas écraser le dernier rapport. Après 62ce887, 29 tests ciblés réussis avec node --test automation/{run,queue,resume-queue}.test.mjs tests/resume-ci.test.mjs. La suite porte sur une interruption entre les deux écritures de finalisation.

## G02 — interruption de finalisation

Une écriture bloquée de latest.json après mise à jour de state.json a reproduit la perte du rapport. Le registre conserve désormais le rapport du contrôle terminé. La répétition de finish préserve le registre octet pour octet. Le claim suivant peut rétablir le rapport sans les fichiers temporaires du premier processus. Une ancienne décision de pause est refusée après une nouvelle revendication. Les commandes sont couvertes par automation/run.test.mjs. Le jeu ciblé du coordinateur comprend 30 tests. Prochaine vérification : délai de reprise après un contrôle en échec.

## G02 — reprise après un contrôle en échec

Le rejeu de la finalisation après interruption conserve la première tentative, son échéance de reprise et son échec. Chaque nouvelle revendication exige son propre résultat, y compris à propriétaire et SHA identiques. Le statut vérifie aussi que le résultat temporaire correspond au rapport enregistré. Les 32 tests ciblés du coordinateur et les 409 tests Node de régression passent au commit d6b0c70. Prochain lot applicatif : export annuel depuis le ZIP autonome.

## D09 — carnet dans l’archive autonome

La page d’entrée indique le parcours du compte fictif au carnet. Depuis le ZIP extrait de a062706 (100 fichiers), Chromium mobile a enregistré le JSON annuel contenant uniquement la balade déclarée attendue. Aucune requête externe ni erreur navigateur ou HTTP observée. Le test tests/offline-carnet-export.cjs est raccordé à la CI mobile. Prochaine vérification : téléchargement WebKit dans les mêmes conditions.

## D09 — téléchargement sous WebKit

Le contrôle mobile du ZIP extrait a réussi avec Chromium puis WebKit dans le [job GitHub 143920894320](https://github.com/laforestmaxence-cloud/Ravemap/actions/runs/47008780614/job/143920894320). Chaque moteur a téléchargé le fichier annuel, vérifié son contenu et contrôlé les requêtes externes. Le bilan partagé et la carte accordent maintenant le nombre de sorties en français. Les cinq parcours Chromium du carnet et les 409 tests Node ont réussi au lot f15124a.

## C03 — saisie au clavier et filtre mobile

Dans la démo, une recherche Festival après la suggestion Yoga et son effacement conserve le filtre gratuit. La touche Entrée pendant la composition japonaise ne lance plus de requête prématurée. Le test envoie uniquement 東京 après validation. Une recherche vide ou en échec permet de revenir au champ. Les 30 parcours Chromium et les 25 tests Node de recherche passent ; le parcours de retour au champ a également été rejoué après 4bd3b15.

## C03 — réponses tardives et retour au clavier

Le test Chromium retarde un succès Yoga après la recherche poterie, puis une erreur jazz après fermeture du panneau. Les anciens résultats ne remplacent pas les nouveaux. Depuis les résultats, Échap rend le focus au champ sans relancer de requête. Une recherche par distance sans centre conserve une action de sortie au clavier. Trois parcours de saisie et le scénario de réponse tardive passent localement. Prochaine étape : sélection des résultats géolocalisés sur la carte.

## C03 — résultats sur la carte et dans l’agenda

La recherche « Atelier » propose l’atelier de poterie sur la carte et les deux ateliers dans l’agenda. Revenir à l’agenda depuis la carte retrouve la sortie en ligne. Réinitialiser les filtres restitue les 17 sorties fictives, dont 16 géolocalisées. Trois parcours Chromium Android et les 409 tests Node ont réussi. Prochaine vérification : consulter la fiche d’un résultat après les dix premières suggestions.

## C03 — recherche longue et navigation clavier

La recherche fictive TEST indique dix aperçus sur dix-sept résultats. L’agenda permet d’ouvrir la fiche Repas collectif, onzième sortie. Quand une recherche ouvre la carte ou l’agenda, le titre de la vue reçoit le focus. Sept parcours Chromium Android et 409 tests Node ont réussi. La prochaine vérification concerne le retour à la liste après fermeture de la fiche.

## C03 — retour depuis une fiche

Dans l’agenda filtré, fermer la onzième fiche ramène au bouton Atelier en ligne. La requête TEST, le tarif payant et les onze titres dans leur ordre sont conservés. Depuis un aperçu éphémère, le focus revient au champ Atelier. Quatre parcours Chromium d’agenda, le parcours dédié à l’aperçu et 409 tests Node ont réussi. Le prochain lot couvre le retour à la carte depuis la fiche d’un marqueur.

## C02 — retour à la carte au clavier

Entrée sur l’épingle de poterie place le focus sur Voir la fiche. Échap depuis la fiche restitue ce bouton sans changer le centre ni le zoom. Fermer ensuite les aperçus ramène le focus à l’épingle initiale. Trois parcours Chromium mobile et 409 tests Node ont réussi. Prochain contrôle : déplacer la carte avec un aperçu ouvert.

## C01 — déplacement de la carte avec aperçu ouvert

Deux parcours Chromium vérifient le retour depuis la fiche et le déplacement de la carte. La sortie de cache d’une épingle voisine conserve l’aperçu ; celle de l’épingle sélectionnée le ferme (0407ae5). Le contrôle média du coordinateur a été réparé après reproduction d’une erreur getAttribute du simulateur. La commande node automation/run.mjs ci passe sur 7 scripts, 9 cas géographiques, 6 cas média et 16 fichiers WebP (840a3c2). La prochaine vérification porte sur la navigation parmi les aperçus voisins après déplacement.

## C01 — aperçus voisins après déplacement

Après déplacement, le carrousel conservait le marché sorti de la zone. Il actualise désormais ses voisins en gardant la sortie sélectionnée et son focus. Les quatre parcours Chromium de carte et les 409 tests Node passent. C03 : le test de la onzième fiche cible le titre dans la liste des résultats quand une recommandation du même nom est aussi présente (7afd818).

## C01 — dernier voisin et focus de la carte

Au zoom, la disparition du dernier voisin conserve la sélection et place le focus sur Fermer les aperçus si Suivant était actif. La fermeture volontaire rend le focus à l’épingle. Si le déplacement retire l’épingle sélectionnée pendant que le focus est dans son aperçu, le focus revient à la carte. Quatre parcours Chromium ciblés et 409 tests Node réussis. Prochain cas : épingle en cache mais hors du cadre visible.

## C01 — épingle en cache hors écran

Fermer l’aperçu rend le focus à la carte si l’épingle initiale reste chargée mais a quitté le cadre. Le centre est conservé. Quatre parcours Chromium réussis. Le scénario d’éviction attend désormais le zoom de recherche et vérifie la sortie effective du cache après un déplacement déterministe.

## C01 — retour de l’épingle dans le cadre

Après un aller-retour de la carte, fermer l’aperçu restitue le focus à l’épingle redevenue visible, avec le même centre. Les cinq parcours Chromium de tests/offline-preview.spec.cjs passent. La CI précédente échouait en attendant un cache entièrement vide ; le scénario vérifie désormais l’éviction de la sélection indépendamment des autres épingles.

## C02 — sorties sans horaire précis

Depuis l’agenda mobile, la fiche affiche la date locale ou les deux bornes de la période dans son en-tête et sa rubrique « Quand ». Elle omet la fin technique. Sa fermeture rend le focus au titre initial. Six parcours Chromium dans tests/search-agenda.spec.cjs et 17 tests Node dans tests/v321-reliability.test.cjs réussis sur données locales.

## C02 — période incomplète dans la fiche

Si la source fournit une seule borne, la fiche affiche « Période inconnue ». Pour toute période, elle invite à vérifier les jours et les horaires. Les huit parcours Chromium de tests/search-agenda.spec.cjs et les 17 contrôles de node --test tests/v321-reliability.test.cjs passent sur fixtures locales. Prochaine vérification mobile : horaire précis avec fuseau du lieu invalide.

## C02 — fuseau du lieu non confirmé

L’agenda et la fiche affichent le repère UTC si le fuseau manque ou est invalide. Si le jour diffère sur l’appareil, ils ajoutent son jour et son heure. Test à Tokyo : le 1er mai à 23 h 15 UTC devient le 2 mai à 8 h 15. Dix parcours Chromium dans tests/search-agenda.spec.cjs et 17 tests Node dans tests/v321-reliability.test.cjs réussis. Prochain cas : passage au mois précédent dans l’aperçu carte.

## C02 — changement de mois et disponibilité

Le 1er mai à 01 h 30 UTC correspond au 30 avril à 18 h 30 en Californie. L’agenda et l’aperçu carte affichent les deux repères si le fuseau du lieu manque. Les filtres de disponibilité et d’agenda écartent les sorties dont la fin précède le début. Quatre parcours Chromium sur les deux interfaces et 17 tests Node de fiabilité réussis. Suite : sortie ponctuelle sans fin autour de minuit.

## C02 — disponibilité autour de minuit

Les filtres Aujourd’hui et Demain écartent les sorties dont la fin manque ou est déjà atteinte. Une sortie qui finit exactement à minuit appartient à la veille ; une sortie ponctuelle annoncée pour minuit figure dans le jour qui commence. Six parcours Chromium et 22 tests Node de cycle de vie et de fiabilité réussis. Suite : vérifier la sélection des favoris disponibles.

## C02 — favoris et disponibilité

Mes sorties utilise la disponibilité de l’agenda. Un favori annulé, terminé ou sans date de fin fiable reste enregistré. Une fin corrigée le rend à nouveau visible. Six parcours Chromium sur les deux interfaces et 22 tests Node de cycle de vie et de fiabilité réussis. Suite : recherche active dans les favoris lors d’une actualisation.

## C02 — actualisation des favoris filtrés

Mes sorties conserve la recherche et la catégorie sélectionnée quand les disponibilités changent. Une catégorie devenue vide reste sélectionnée avec un compteur à zéro. Effacer les filtres rétablit tous les univers. Deux parcours Chromium sur les deux interfaces et 285 tests Node réussis. Suite : focus après effacement des filtres.

## C02 — navigation clavier dans les favoris

Effacer les filtres replace le curseur dans la recherche. Une actualisation conserve le focus sur le bouton de catégorie, même si son compteur passe à zéro. Deux parcours Chromium dans tests/mobile-pwa.spec.cjs et 285 tests Node réussis. Suite : retour à un favori après fermeture de sa fiche.

## C02 — retour de fiche dans les favoris

Fermer la fiche restitue le focus au titre du favori même après reconstruction de la liste. Si la sortie disparaît des résultats, le focus revient à la recherche et le texte saisi est conservé. Deux parcours Chromium dans tests/mobile-pwa.spec.cjs réussis. Suite : retrait depuis le cœur de la fiche.

## C02 — retrait du dernier favori

Retirer le dernier favori depuis sa fiche vide Mes sorties et remet le compteur à zéro. À la fermeture, le focus revient à la recherche. Découvrir des sorties ouvre ensuite l’agenda et place le focus sur son onglet actif. Quatre parcours Chromium dans tests/mobile-pwa.spec.cjs et 285 tests Node réussis. Suite : rétablissement du favori avant fermeture de la fiche.

## C02 — rétablissement d’un favori

Retirer puis rétablir un favori dans sa fiche conserve une seule carte. À la fermeture, le titre récupère le focus. Le retrait direct au clavier dans Mes sorties rend le focus à la recherche. Quatre parcours Chromium dans tests/mobile-pwa.spec.cjs et 285 tests Node réussis. Suite : favoris portant le même titre.

## C02 — favoris homonymes

Les boutons de titre et de favori exposent la date et le lieu comme description accessible. Deux concerts de même nom à Lille et Lyon sont distingués lors du retour de fiche et du retrait après actualisation. Six parcours Chromium et 285 tests Node réussis. Suite : sortie en ligne portant le même titre qu’une sortie physique.

## C02 — recherche des favoris en ligne

Dans Mes sorties, « concert en ligne » retrouve le concert à distance. « concert lille » retrouve la sortie sur place, même si la fiche fournisseur de la sortie en ligne mentionne aussi Lille. Les descriptions accessibles et les informations pratiques distinguent les trois concerts homonymes. Six parcours Chromium et 285 tests Node réussis. Suite : lieu physique avec salle renseignée et ville absente.

## C02 — salle connue sans ville

Une ville vide ou composée d’espaces laisse place au nom de la salle dans le favori, sa description accessible, la fiche, l’agenda et l’aperçu carte. Six parcours Chromium dans tests/mobile-pwa.spec.cjs et 285 tests Node réussis. Suite : sortie dont seule l’adresse est renseignée.

## C02 — adresse seule

Le favori et la fiche affichent l’adresse fournie quand ville et salle manquent. La recherche « concert 12 ecoles » retrouve le concert au 12 rue des Écoles, même si son homonyme en ligne mentionne la même adresse. Quatre parcours Chromium et 285 tests Node réussis. Suite : disponibilité des actions carte en l’absence de coordonnées.

## C02 — action carte et coordonnées

La fiche conserve l’adresse quand les coordonnées manquent. Le bouton Voir sur la carte requiert deux coordonnées valides : un booléen ou un tableau reçu du fournisseur ne peut plus créer de point. Une latitude « 0 » reste valide. Quatre parcours Chromium et 285 tests Node réussis. Suite : ouverture de la carte depuis un favori géolocalisé.

## C02 — carte depuis un favori

Voir sur la carte centre la carte sur les coordonnées du favori, affiche son aperçu et place le focus sur Voir la fiche. Entrée rouvre la fiche ; sa fermeture restitue le focus au même bouton. Quatre parcours Chromium et 285 tests Node réussis. Suite : retour à la liste des favoris filtrée.

## C02 — retour de carte aux favoris filtrés

Mes sorties conserve la recherche lors du retour depuis la carte. Si la sortie consultée figure dans les résultats, le focus revient à son titre par identifiant. Quatre parcours Chromium et 285 tests Node réussis. Suite : retour après retrait depuis l’aperçu carte.

## C02 — retour après retrait depuis la carte

Après retrait du favori depuis l’aperçu carte, Mes sorties conserve le texte recherché et place le focus dans la recherche si la sortie est absente des résultats. Le compteur reflète le favori restant et effacer les filtres le rend visible. Quatre parcours Chromium et 285 tests Node réussis. Suite : ajout depuis la carte.

## C02 — ajout depuis la carte et description des actions

Le favori ajouté depuis la carte est retrouvé par identifiant dans Mes sorties. Les boutons de fiche et de favori exposent le titre, le lieu et la date de l’aperçu courant, y compris lors du passage au voisin suivant. Quatre parcours Chromium ciblés dans mobile-pwa.spec.cjs, trois dans map-detail-return.spec.cjs et 285 tests Node réussis. Suite : ajout du voisin depuis l’épingle initiale.

## C02 — favori depuis un aperçu voisin

Le parcours au clavier vérifie que seul le voisin affiché est ajouté, avec son identifiant dans Mes sorties. Les commandes précédente et suivante exposent le titre, le lieu et la date de leur destination quand elle existe. Huit parcours Chromium et 285 tests Node réussis. Suite : remplacement des voisins lors du déplacement de la carte.
