# Comptes sociaux V50.7 — architecture proposée, non déployée
- Identité authentifiée côté serveur : identifiant opaque lié au compte Auth, aucun mot de passe dans le profil ni le client.
- Profil public minimal : pseudo normalisé unique, avatar autorisé, niveau Prestige calculé côté serveur. Email et identité privée jamais inclus dans la recherche publique.
- Relations : demande orientée, acceptation par destinataire seulement, relation unique par paire, blocage prioritaire dans les deux sens. Aucun client ne peut accepter une demande à la place du destinataire.
- Préférences : propriétaire seul peut lire/modifier ses préférences de notifications et de partage; valeur privée par défaut pour nouveaux souvenirs.
- Publications, sorties et lieux : propriétaire, amis acceptés ou public authentifié selon choix; blocage exclut les autres utilisateurs, filtrage avant compteur.
- Notifications : créées par serveur, destinataire seul peut lire et marquer comme lu; vérifier encore l'autorisation au moment de consulter, révoquer après blocage/retrait.
- Protection : RLS restrictive, rôles minimaux, aucune clé service dans frontend, limites de recherche et demandes, tests de deux utilisateurs et attaquant anonyme, suppression/export de compte et rétention à définir.
- Prestige : aucune attribution par client; confirmations signées et unicité transactionnelle; politique de recours et révision.
- Avant déploiement : revue des schémas existants et migrations sur environnement jetable, tests RLS et consentement explicite. Aucun changement Supabase dans cette version.
