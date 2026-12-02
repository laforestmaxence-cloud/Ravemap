# A07 — raccordement distribué à préparer (revue locale)

Le point d'entrée secure_server est une fixture Python sur loopback, avec identités synthétiques. Ne pas le déployer. Le registre SQLite et flock ne sont pas un verrou distribué. La racine privée doit être réservée à des écrivains coopérants; les contrôles d'alias sont au démarrage et ne protègent pas d'un processus hostile du même UID.

## Réutilisation des candidats existants

- private-media-v602.integration.sh (blob 869e0cc7036b80caca0eeb740f1c393a36a9f95a) : PostgreSQL 17, Storage API 1.25.7 épinglée, réseau isolé, JWT synthétiques, reprise après arrêt.
- private-quota.sql (blob 0732af1609d02ebb3986b114c07561a6eeb2b1a2) : réservation sous verrou de compte et reçu persistant. La taille seule ne suffit pas pour identifier un rejeu: lier le digest au reçu, préserver le tombstone.
- private-media-retire-v618.sql et private-media-object-files-v619.mjs : reprendre les preuves existantes de retrait et de suppression par objet, sans inventer une garantie de suppression sur un autre backend.

## Critères d'intégration

1. Cloner le scénario jetable et utiliser seulement les images déjà disponibles, sans accès au Supabase actif. Arrêter si les prérequis locaux manquent.
2. Dériver le compte du JWT signé côté serveur, refuser le rôle client pour toute écriture directe dans Storage; la clé d'écrivain reste côté serveur.
3. Normaliser avant de réserver les octets réels et leur SHA256. Un identifiant déjà réservé avec contenu différent doit être refusé.
4. Persister les états réservé, prêt, incertain et retiré; ne jamais restituer le quota sur simple absence HTTP ou erreur réseau. Tester les interruptions entre les opérations indépendantes.
5. Tester deux processus écrivains distincts, suppression concurrente, redémarrage Storage, isolation intercomptes, objet voisin préservé et reprise idempotente. Une seule restitution après preuve du retrait durable et de l'absence physique selon le backend testé.

Statut : plan d'intégration, non implémenté et non exécuté dans le runtime distribué. Docker et psql absents dans le conteneur de cette session.
