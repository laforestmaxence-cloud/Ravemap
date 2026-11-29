# RaveMap — Cahier des charges Produit et Innovation
Version 1.0 — décisions du fondateur du 29 novembre 2026.
Référence complémentaire : [stratégie générale](roadmap.md).
Statut : exigences fonctionnelles validées ; réalisation et tests à suivre séparément.

## 1. Explore — carte intelligente
- P01. Au démarrage, événements proches et adaptés aux goûts déclarés. La localisation doit rester facultative.
- P02. Filtres : distance, date/horaire, prix/gratuité, ambiance/univers, accessibilité, animaux acceptés, intérieur/extérieur.
- P03. Zones de concentration et pins colorés par catégorie.
- P04. Modes : autour de moi, ce week-end, surprise-moi, événements populaires, pépites méconnues.
- P05. Recherche comprenant les envies du moment et suggérant des destinations. IA facultative uniquement.

## 2. Travel — voyages et itinéraires
- P06. Tous les modes de transport, avec déploiement progressif selon les capacités des fournisseurs d'itinéraires.
- P07. Construction manuelle du trajet sur la carte.
- P08. Découverte autour du trajet : nature/randonnées, marchés/artisanat, culture, festivals/concerts.
- P09. Distance quotidienne maximale et évitement des péages lorsque pertinent et pris en charge.
- P10. Itinéraire conservé en privé, partagé avec des amis ou publié volontairement dans la communauté.

## 3. Connect — rencontres et affinités
- P11. Affinités à partir des centres d'intérêt, événements favoris et envies de sorties du moment. L'utilisation sociale des favoris nécessite une activation explicite distincte ; aucun favori privé n'est exposé.
- P12. Amitiés, compagnons de voyage, groupes de sorties. Pas de service de rencontres amoureuses demandé.
- P13. Invitation à une sortie ; messages privés après accord mutuel.
- P14. Recherche d'affinités à l'échelle européenne, sans obligation de partager la position précise.
- P15. Identité vérifiée pour les comptes professionnels et l'organisation de groupes publics ; badge de confiance facultatif dans les autres cas. Méthode et fournisseur à valider.

## 4. Réseau social et souvenirs
- P16. Photos de sorties, récits de voyages, recommandations.
- P17. Fil chronologique, pas de classement algorithmique imposé.
- P18. Messages privés après accord mutuel, conversations de groupe, partage d'événements, messages vocaux.
- P19. Carnet : photos/souvenirs, carte des lieux visités, albums de voyages.
- P20. Visibilité limitée aux amis par défaut ; profil public uniquement sur activation volontaire. Proposition de sécurité : carnet et itinéraires privés tant que leur propriétaire n'a pas choisi de les partager.

## 5. Personnalisation et expérience
- P21. Préférences déclarées uniquement ; pas de profilage comportemental implicite. Les favoris et envies explicitement renseignés peuvent alimenter les affinités selon P11.
- P22. Trois thèmes : Sunset chaleureux, Minimal clair, Midnight sombre.
- P23. Suggestions quotidiennes en application selon les disponibilités, l'humeur déclarée et les prochains voyages.
- P24. Notifications : annulations importantes, messages/invitations, nouvelles suggestions, événements favoris à venir, résumé hebdomadaire facultatif. Prévoir consentement et réglages par catégorie.
- P25. Goûts modifiables et découvertes inattendues.

## 6. Priorités et amélioration
- P26. Conditions fonctionnelles de lancement : carte intelligente, itinéraires de voyage, rencontres et groupes.
- P27. Navigation organisée autour d'Explore, Travel, Connect.
- P28. Hors connexion : À DÉFINIR ; aucune nouvelle exigence validée. Conserver la PWA existante sans promettre un catalogue hors ligne.
- P29. IA facultative uniquement ; fonctionnalités fondamentales utilisables sans IA.
- P30. Questionnaires utilisateurs comme méthode d'amélioration continue.

## 7. Traduction technique proposée — non assimilable à des décisions supplémentaires
- V32.5 : terminer validation de la suppression authentifiée, modération et conformité. Pas de déploiement de nouvelles interactions sociales avant validation des protections.
- V33 : modèle pays/langues/devises/fuseaux horaires ; respecter les informations sources et leur licence.
- V34 Explore : filtres à trois états (oui/non/inconnu) lorsque les données sont partielles ; distinction gratuit/payant/inconnu ; distance/date locales ; clusters et pins ; découverte ; préférences déclarées. Popularité mesurée sur signaux agrégés à définir, jamais inventée. Pépites selon critères transparents à valider. Aucun besoin d'IA obligatoire.
- V35 Travel : modèle trajets, étapes ordonnées, modes, corridors de recherche, segments et contraintes ; routes provenant d'un fournisseur approprié, aucune distance fictive. Enregistrer privé par défaut ; publication volontaire ; ne jamais exposer une adresse privée sans choix explicite. Couverture des modes et coûts API à valider.
- V36 Connect : préférences sociales explicites ; invitations et consentement mutuel ; blocages dans les deux sens ; groupes et accès à leurs fonctions selon les statuts de vérification. Messagerie minimale si nécessaire au lancement ; voix et fil chronologique peuvent suivre. Vérification d'identité par un fournisseur adapté, pas de stockage brut de pièces d'identité dans le dépôt ni collecte avant analyse légale.
- V37 Memories : albums, photos, lieux visités ; contrôle de visibilité par objet, suppression, métadonnées de localisation retirées des photos partagées ; quotas et modération.
- V38 Pro : validation professionnelle, pages et statistiques agrégées.
- V39 : trois thèmes et réglages accessibles. Ne pas remplacer Sunset sans demande ; tester contraste, tailles de texte et navigation mobile.
- V40 : bêta publique, questionnaires et tests sur appareils ; aucune fonctionnalité annoncée comme validée sans résultat réel.
- V41 : lancement après validation des trois piliers, sécurité, conformité, signatures et boutiques.
- V42 : monétisation progressive selon la stratégie générale.

## 8. Critères d'acceptation proposés
Explore : refus de localisation n'empêche pas la recherche manuelle ; filtres ne présentent pas une donnée inconnue comme vraie ; aucun classement de popularité fictif ; recherche utilisable sans IA.
Travel : créer, réordonner et sauvegarder des étapes ; visualiser les événements réellement proches de l'itinéraire ; distinguer contraintes respectées et non prises en charge ; accès privé et partage vérifiés entre comptes.
Connect : aucun message privé sans consentement mutuel ; blocage et suspension appliqués côté serveur ; recherche européenne sans publication automatique de position précise ; vérification exigée pour organiser un groupe public, sans confondre groupes publics et groupes privés.
Transverse : isolation des données RLS, suppression du compte, modération humaine, accessibilité, performances mobile, questionnaires volontaires, test Android/iOS. Les fonctionnalités déjà présentes sont à auditer avant réutilisation.

## 9. Questions ouvertes et dépendances
- Fonctionnement hors connexion (P28).
- Définition exacte d'un groupe public et distinction des groupes privés.
- Prestataire, procédure, budget et durée de conservation de la vérification d'identité ; politique d'âge et protection des mineurs.
- Fournisseurs de routage et transports publics, licences, quotas et couverture européenne.
- Critères de popularité et de pépites méconnues, signaux agrégés compatibles avec P21.
- Canaux de notifications, fréquence, heures silencieuses, préférences.
- Taille et limites des albums et messages vocaux, stockage et modération.
- Calendrier des fonctionnalités complémentaires et budget. Pas de date de lancement garantie.
