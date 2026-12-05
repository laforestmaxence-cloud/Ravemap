# Conservation de la revue B05 — V70.8 (candidat synthétique)

## Comportement actuellement testé

| Ressource | Limite de fixture | À la limite |
|---|---:|---|
| Sessions individuelles V708 | 128 | Refuser une nouvelle émission; une paire consomme deux places dans une même transaction. |
| Journal des finalisations V708 | 4 096 lignes | Refuser une nouvelle finalisation avant écriture du lot; ne supprimer aucune ligne. |
| File V706 | 32 tickets et 16 Mio | Refuser une nouvelle admission; conserver les tickets existants. |
| Tentatives V706 | 100 par ticket | Refuser une nouvelle tentative; conserver l'historique. |

Une session révoquée ou expirée continue à compter dans la capacité. La fermeture d'une paire reste autorisée quand le journal est plein. La consultation n'est pas conditionnée à la place disponible pour une nouvelle écriture, mais exige une session de lecture valide. Un résultat déjà commis reste acquis; sa relecture ne constitue pas une nouvelle finalisation dans la passerelle paire V708. La perte d'une réponse ou la révocation ne justifient pas de supprimer une preuve.

## Politique proposée, non activée

Les plafonds sont des limites de sécurité de laboratoire, pas des objectifs de dimensionnement pour la production. Ne pas les augmenter pour contourner une saturation. Prévoir des alertes de capacité par ressource avant le plafond, une procédure de diagnostic privée et une autorisation explicite avant toute opération d'archivage ou de retrait. Ne pas afficher les secrets, leurs empreintes ni les lots bruts aux lecteurs de la revue.

Une future archive devra être vérifiée par empreinte, restaurable dans un environnement isolé, reliée aux identifiants de preuve et couverte par un journal d'autorisation. Le contrôle doit inclure les dépendances entre opérateurs, sessions, tentatives, lots et droits de preuve. Un échec ou une ambiguïté interdit toute suppression. Les droits photographiques demeurent distincts. Aucune durée légale ou opérationnelle de rétention n'est présumée: elle devra être définie pour chaque catégorie de données et validée avant activation. Aucune purge, export de données réelles ou migration de production n'est fournie dans cette version.
