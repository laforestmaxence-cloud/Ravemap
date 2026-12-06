# V72.9 — Mode opératoire de capture géographique

Source publique : [API Découpage administratif](https://geo.api.gouv.fr/decoupage-administratif/communes), [fiche data.gouv.fr](https://www.data.gouv.fr/dataservices/api-decoupage-administratif-api-geo). Les champs nom, code, centre et codesPostaux sont demandés explicitement. Les conditions de réutilisation et l'attribution du jeu de données devront être consignées avec la capture réelle avant admission. L'outil ne récupère aucune donnée utilisateur.

Depuis la racine du dépôt, sur Node 22 et une connexion autorisée :

```sh
node geo-import-v729.mjs capture /tmp/ravemap-geo-neuf
sha256sum assets/ravewish-communes-fr.mjs
cat /tmp/ravemap-geo-neuf/capture.json
node geo-import-v729.mjs validate assets/ravewish-communes-fr.mjs SHA256_REFERENCE /tmp/ravemap-geo-neuf/communes.json SHA256_SOURCE /tmp/ravemap-geo-neuf/rapport.json
```

Remplacer les deux placeholders SHA256 par les valeurs calculées et conservées lors de la capture. L'outil refuse d'écraser les fichiers existants. Un code de sortie 2 signifie rapport incomplet ou contradictions, 1 signifie erreur technique ou intégrité invalide, 0 signifie couverture complète du référentiel selon le contrat syntaxique et d'identité. Le rapport contient les lignes candidates, les refus et les codes absents ; il ne modifie pas l'annuaire actif. Ne pas importer automatiquement le rapport, même complet : revue des écarts, de la licence, du millésime et des positions nécessaire. Les empreintes SHA-256 ne sont pas des signatures fournisseur. La validation des coordonnées contrôle leur structure et leurs bornes, pas leur appartenance au polygone communal.

Les centres de communes de l'API sont distincts des points de mairie V727/V728. Les homonymes ne sont jamais rapprochés sur le nom seul. Le référentiel local conserve les 34 969 codes INSEE de son millésime. Les noms divergents et codes nouveaux sont signalés et ne remplacent pas automatiquement une identité existante. Les codes postaux peuvent être partagés et conservent leurs zéros initiaux. Aucun code manquant ne prouve l'inexistence d'une commune.

Le 6 décembre 2026 : capture réelle échouée (DNS et passerelle), tests uniquement sur données synthétiques. Aucun rapport national réel n'a été publié. Tests locaux : `node --test tests/geo-import-v729.test.mjs tests/coverage-v729.test.mjs`.
