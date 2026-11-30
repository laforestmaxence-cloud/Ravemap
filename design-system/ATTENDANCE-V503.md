# Vérification des participations — proposition V50.3
- Aucun suivi GPS permanent, aucune obligation de publier une photo, aucun partage automatique de position.
- Option forte : organisateur authentifié confirme un billet utilisé ou émet un jeton de présence unique lié à l'événement canonique et au compte, à durée courte. Le serveur vérifie signature, expiration, événement, organisateur, compte et unicité atomique. Un QR commun seul ne prouve pas une présence.
- Événements libres : déclaration privée par défaut, éventuellement confirmation par organisateur; sans preuve fiable, statut déclaré sans points Prestige. Prévoir recours et accessibilité sans smartphone à l'entrée.
- Stocker seulement identifiant opaque compte/événement, état, méthode, date et référence de preuve minimale; durée de rétention à définir avant lancement. Ne pas conserver billet brut, coordonnées ou photo par défaut.
- Points calculés côté serveur après fin de sortie, déduplication intersources, révocation en cas d'annulation/fraude, journal d'audit restreint. Le client ne peut pas attribuer le statut verified.
- Limites : collusion, partage de billets et erreurs organisateur restent possibles; revue et contestation nécessaires. Aucun déploiement, aucun fournisseur payant, aucune activation Supabase.
