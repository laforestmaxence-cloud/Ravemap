# RaveMap V45.5 — Contrat de conception

Branche isolée design/v45-5. Ne pas importer dans index.html sans validation. Les maquettes V45.4 sont des intentions visuelles, pas une liste de fonctionnalités opérationnelles.

## Fondations
- Palette EMBER × ATLAS : trois thèmes, mêmes composants; tokens.json est la référence de conception. CSS généré manuellement à partir de ces valeurs, à garder synchronisé.
- Georgia pour titres éditoriaux; police système pour interface. Échelle 12–40 px; espacements 4–48 px; rayon 8/12/16/24/pill; cible tactile 44 px.
- Mouvement 120/220 ms, désactivé si préférence de mouvement réduit. Focus visible, libellés accessibles, boutons natifs.
- Le logo des maquettes V45.4 (montagne et repère) reste une proposition non validée; la galerie utilise un mot-symbole texte. Aucun nouvel actif de marque imposé.

## Contrat fonctionnel avant intégration
| Écran | Comportement à conserver | À exclure tant que non implémenté |
|---|---|---|
| Carte | Carte réelle Leaflet, clusters, géolocalisation volontaire, recherche zone, aperçu 12 sorties, mode voyage | Carte décorative comme source géographique, photos sur tous les marqueurs sans mesure de performance |
| Découvrir | Suggestions issues du catalogue, filtres, disponibilités, pépites documentées, gratuit confirmé | Notes, popularité ou proximité inventées |
| Envies | 16 envies, sélection multiple, recherche libre et surprise; état distinct des intérêts/favoris | Liste de souhaits confondue avec favoris |
| Fiche | Dates, lieu, tarifs, source, réservation si lien réel, accessibilité/animaux inconnus si absents | Galerie, suivi organisateur, badges de vérification ou compteurs non disponibles |
| Favoris | Favoris invités locaux et compte synchronisé séparés, catégories automatiques | Collections personnalisées, favoris lieux/artistes non implémentés |
| Profil | Pseudo, intérêts, portrait, carnet, badges réels, réglages | Localisation publique par défaut, avatar ou statistiques fictives en production |
| Communauté | Consentement volontaire, alias, groupes, blocage et signalements selon fonctions existantes | Fil social, réactions et notifications non implémentés |
| Ajouter | Proposition et brouillon, consentement et modération | Publication immédiate non validée |
| Administration | Contrôles d'autorisation existants, robot, signalements, suppression du compte | Exposition de données privées ou statistiques inventées |

## Règles des composants
- Navigation : Carte / Découvrir / Ajouter / Favoris / Profil. Communauté accessible depuis Profil. Un seul onglet courant.
- Media : URL HTTPS source ou illustration WebP locale avec mention explicite; échec d'image géré. Les illustrations ne représentent pas nécessairement l'événement.
- Tarif : gratuit uniquement min et max explicitement 0; tarif inconnu distinct; devise issue des données, EUR par défaut comme code existant.
- Données booléennes : oui / non / non renseigné. Pas d'inférence de disponibilité, fréquentation ni popularité.
- Les composants prennent des callbacks; ils ne gèrent ni authentification, ni requêtes Supabase, ni persistance. L'appelant reste responsable des droits, de la validation, de la synchronisation et de l'état.
- Intégration future : conserver les fonctions métiers existantes; adapter les données et callbacks écran par écran. Vérifier la régression sur Safari, petits écrans, clavier, lecteur d'écran, contrastes et performance de carte avant fusion.

## Fichiers
- tokens.json : fondations
- ravemap-455.css : styles isolés sous .rm455
- ravemap-455.js : composants DOM et fonctions pures
- index.html : galerie indépendante

## Limites
Galerie illustrative, pas une application complète. Les écrans secondaires et la carte réelle nécessitent encore une intégration contrôlée. Pas de test navigateur réel effectué à la création.
