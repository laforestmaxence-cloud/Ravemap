# V48.6 — performances

Mesures Date.now dans moteur JavaScript isolé du connecteur, pas Chromium ni Safari. Classification réelle, catalogue synthétique, cache WeakMap existant. Filtrage: fonctions réelles extraites, critères date/zone/prix simulés, comparaison prototype de parcours unique, médiane 3 essais. Recherche: convertResult réel, 100 résultats, médiane 5 essais, index inclus. Temps ms, zéro signifie inférieur à la résolution de mesure.

| N | Classification froide | Chaude | Filtres avant | Après | Recherche avant | Après |
|---:|---:|---:|---:|---:|---:|---:|
|100|5|0|12|4|0|0|
|1000|30|1|93|32|8|0|
|5000|130|1|466|180|39|1|
|10000|311|3|941|352|77|2|
|25000|689|7|2227|881|219|9|

Égalité des résultats sur les cinq volumes pour les deux benchmarks. Fonction finale filterSnapshot486 relue depuis GitHub, 36/36 scénarios comparatifs isolés (vues, catégories, genres, doublons de genres, événements en ligne, critères simulés). Identique dans index et laboratoire. Aucun benchmark DOM, mémoire, Leaflet, réseau ou iPhone. Pas de modification du moteur de classification. Main SHA vérifiée: ac5da67cb14c809a16d06fd446e628157f60b294. Aucun accès Supabase. Les temps ne prédisent pas la latence réelle de l'application.
