# RaveMap — idées validées à planifier

- Illustrations de catégorie : remplacer le marquage intrusif par « Visuel d’illustration », expliquer l’origine IA dans les informations et conserver une distinction honnête avec les photos réelles. Vérifier les obligations de transparence applicables avant publication.
- Événements proposés : photos personnelles multiples, couverture, galerie, compression, droits, modération, stockage sécurisé.
- Profil : photo personnelle, avatar par défaut, visibilité et suppression, stockage sécurisé.
- Carnet et badges : niveaux Bronze, Argent, Or, Platine selon sorties effectuées. Seuils 5/20/50/100 proposés uniquement, à valider. Badges par univers, progression, distinction participation déclarée/vérifiée.
- Robot : incohérence Arras/Lille sur Cliktature - cie Racines Carrées (Hip Open Dance 2027), vérifier source, ville, adresse, GPS, classification et description.

Ces points sont à planifier, pas implémentés. Préserver les corrections V49.1. Aucun changement de production ou Supabase pour cette note.

## Précision future : rangs d'explorateur
Souhait utilisateur : plusieurs sous-rangs par métal, esthétique premium inspirée de la progression compétitive de Counter-Strike mais insignes originaux RaveMap. Proposition non validée : Bronze I–III, Argent I–III, Or I–III, Platine I–III, Diamant I–III, Maître I–II, Légendaire (18 rangs). Étudier XP, défis, classements facultatifs entre amis, progression par diversité, badges rares, prévention des abus et distinction sorties déclarées/vérifiées. Concevoir les visuels ultérieurement. Ne pas implémenter maintenant.

## V49.2 — décisions complémentaires
- Aucun cartouche visible sur les visuels génériques, information générale accessible dans le profil et texte alternatif explicite. Transparence réglementaire à vérifier avant publication.
- Rangs compétitifs inspirés du prestige des jeux de classement, sans reprendre leurs graphismes : Bronze I–III, Argent I–III, Or I–III, Platine I–III à titre de piste. Seuils et design à valider ultérieurement. Pas de classement public obligatoire.
- Photos événementielles et profils personnels reportés, sans activation du stockage à ce stade.

## V49.3 — première session autonome
Audit lecture seule de 7801 lieux terminé; module de détection conservateur ajouté et 9/9 cas fictifs réussis. Voir AUDIT-V493.md. Prochaine tâche : vérifier les candidats réels (Seclin notamment), identifier l'import fautif, préparer un garde de publication hors production. Aucune modification Supabase ni déploiement. V49.2 reste à publier après validation.

## Autonomie — phase 2
Moteur et workflow GitHub Actions préparés sur design/v45-5; état isolé automation/state-v1; 16 tests Node réussis et 4 cycles de file sur fixtures. Contrôles sur code réel et 16 WebP confirmés. Voir automation/AUDIT-PHASE2.md et automation/README.md. Exécution du runner GitHub encore non confirmée. Pas de cron indépendant sur branche non par défaut; reprise au prochain push. Agent IA gratuit désactivé jusqu'à validation d'un fournisseur et de son isolation. Prochaine tâche : vérifier exécution distante puis préparer adaptateur gratuit. V49.4 robot reste prochaine tâche métier.
