# Communes françaises utilisées dans RaveWish

Les 34 969 couples code INSEE et nom proviennent de l’API Découpage administratif de l’État. L’extraction du 2 décembre 2026 conserve aussi les homonymes et les codes corses. Le code pays FR identifie le périmètre de cet export. Le choix reste manuel. [Documentation officielle](https://geo.api.gouv.fr/decoupage-administratif/communes) · [Extraction](https://geo.api.gouv.fr/communes?fields=nom,code&format=json)

Empreinte SHA-256 du JSON reçu (octets décompressés) `4a99423240cff4f9c81de6c05365765ced49108e76de1bcb729b4d38bfa91184`. Le module embarqué reprend chaque nom et son code, triés par code, sans coordonnées ni donnée utilisateur.
