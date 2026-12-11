# V81.0 — paquet de test physique, sans déploiement
Entrée mobile : `beta-v810.html`. Elle ouvre le même moteur et les mêmes retours locaux que V803, sans simulation supplémentaire. Les six étapes sont des consignes, non des résultats.
 
## Paquet
Depuis la révision Git exacte et un répertoire de travail de confiance, exécuter `python3 automation/preview-archive.py build /tmp/ravemap-v810.zip --revision SHA_CANDIDAT`, puis `python3 automation/preview-archive.py verify /tmp/ravemap-v810.zip --revision SHA_CANDIDAT`. La CI candidate doit aussi construire et vérifier l'archive, et conserve le ZIP de sources publiques pendant un jour si elle est réussie. Ne pas confondre l'archive avec un site hébergé.
 
## Essai gratuit sur le même réseau
Télécharger l'artefact GitHub après validation, extraire l'archive intérieure dans un dossier vide sur un ordinateur. Depuis ce dossier uniquement, lancer `python3 -m http.server 4173 --bind ADRESSE_IP_LAN` en remplaçant le paramètre par l'adresse privée de l'ordinateur sur un réseau de confiance. Sur l'iPhone connecté au même réseau, ouvrir `http://ADRESSE_IP_LAN:4173/beta-v810.html` dans Safari. Autoriser seulement l'accès local dans le pare-feu, aucune redirection de port ni tunnel public. Arrêter le serveur après l'essai. Ce mode HTTP local ne valide ni géolocalisation sécurisée ni HTTPS ni accès distant. Il nécessite un ordinateur ; ne pas présenter cette voie comme un lien Internet autonome.
 
## Option Render, décision fondateur requise
Lecture seule le 11 décembre 2026 : service statique srv-dcapn2qvcj2c73aqh59g, URL https://today-ravemap-preview-yzto.onrender.com, dernier déploiement live dep-dcb6ffojo6nc73djs4p0, SHA 18ef38b5e23ec1b7ccbb4e01984c8de4ae993006 (V75.0). Branche chatgpt/v664-travel, autoDeploy checksPass, accès public (0.0.0.0/0). Aucun changement effectué. Un noindex n'est pas une restriction d'accès. Avant toute réutilisation, obtenir accord distinct sur la visibilité publique du démonstrateur fictif ou choisir une solution privée réellement contrôlée, vérifier les conditions de gratuité, le SHA et la possibilité de retour arrière. Ne pas déplacer la branche surveillée ni déclencher de déploiement automatiquement. Les tests OSM et géolocalisation en HTTPS restent à faire après autorisation.
 
## Critères
CI candidate verte (Node, Chromium/WebKit, archive comparée à Git), parcours physique déclaré séparément, retour manuel avec reproduction P1/P2 ; pas de fournisseur ni de compte réel. Ne pas appeler le paquet une bêta privée distante. Aucune dépense, activation, fusion, modification de Supabase actif ou déploiement.
