# V48.4 — tests ciblés exécutés

Chromium 144.0.7559.96, Python Playwright, viewport 414×896, DOM minimal, réseau bloqué. Extraits des fonctions du dépôt transcrits dans les bancs de test.

- accountFavorite: avant 3/4, après 4/4. Ajout normal, erreur session courante, succès tardif après changement de compte, erreur tardive après changement de compte. Le dernier cas échouait avant correction. Aucun mélange de favoris observé. DB simulée.
- toggleFavorite: 4/4. Ajout/retrait invité, délégation compte sans écriture invitée, authentification inconnue bloque opération. Stockage simulé en mémoire (navigation vers origine de test refusée par environnement Chromium).
- rmMapTheme470: 4/4. Atlas, Ember Noir, Sunset, absence de recréation de couche identique. Leaflet simulé, pas de validation graphique.
- Total après correction: 12/12 contrôles ciblés. La recherche intelligente et la confidentialité de bout en bout n'ont pas été exécutées dans un navigateur. Aucun test de serveur ou RLS. Pas de preuve d'absence de fuite globale.
- Correction identique dans index.html et demo-v475.html, relue depuis GitHub. Syntaxe vérifiée. Main inchangée. Aucun accès Supabase.
