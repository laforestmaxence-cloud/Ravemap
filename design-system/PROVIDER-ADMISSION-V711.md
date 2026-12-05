# Dossiers d'admission V71.1 — état au 5 décembre 2026

Documentation publique consultée uniquement. Aucune requête d'import, clé créée, inscription, contact fournisseur ou accès Supabase. Les URL sont des références documentaires, non des preuves cryptographiques des données. Aucun fournisseur admis. B01/B02 EN COURS, B05 PROTO.

## OpenAgenda — API v2

| Porte | Champ / documentation | Règle Today et condition restante |
|---|---|---|
| Licence | rights.license.id, rights.licensor, rights.publisher, canonicalUrl, updatedAt [OA1, OA2] | Vérifier chaque événement, conserver attribution du concédant et URL/date, refuser droits inconnus. La Licence Ouverte 2.0 est documentée, pas présumée pour tout événement. |
| Origine | agendaUID, uid, canonicalUrl, originAgenda [OA1, OA3] | Conserver agenda consulté et origine; résoudre divergences avant import. |
| Identité | timings[].id et sourceRef [OA4] | UID événement + identifiant de séance candidat. Identifiant sur six caractères, potentiellement absent sur anciens événements; sourceRef permet de conserver la séance lors d'une modification. Ne jamais fabriquer une clé depuis date/titre. Confirmer périmètre et disponibilité sur le flux effectivement autorisé. |
| Temps | timings.begin/end, timezone [OA1, OA3] | Conserver décalage et zone IANA; comparer à l'instant UTC; rejeter contradictions et date invalide. |
| Pagination | total, after, filtres, updatedAt[gte], removed [OA3, OA5] | Capture bornée par périmètre et filtre; cursor et total à contrôler, pas de garantie d'instantané immuable établie. Retrait du flux distinct d'annulation. |
| Transitions | status : 1 programmé, 2 reprogrammé, 3 en ligne, 4 report sans nouvelle date, 5 complet, 6 annulé ; state : modération, 2 publié [OA1] | Ne pas confondre status/state. Statut événement ≠ signal par séance; 4 sans nouvelles dates ne peut pas satisfaire le contrat V704 de changement de dates. 3/5 ne valent pas annulation. Tous les cas incertains en revue, aucune suppression. |
| Quotas | 1000 appels/minute et 500 Mo/jour par compte, 429/Retry-After [OA5] | Limites documentées, accès et enveloppe réelle à confirmer, aucun dépassement automatique ni inscription. |
| Conservation | Licence et attribution [OA2] | Conditions de capture brute, durée et suppression légitime à valider avant activation. |

Références : [OA1] https://developers.openagenda.com/evenements/structure/ ; [OA2] https://developers.openagenda.com/licence/ ; [OA3] https://developers.openagenda.com/10-lecture/ ; [OA4] https://developers.openagenda.com/evolutions/billetterie/ ; [OA5] https://developers.openagenda.com/limites-et-erreurs/ ; images https://doc.openagenda.com/fr/article/guide-dutilisation-des-images-sur-openagenda-1t8zlc4/ .

## DATAtourisme — API v1 et ancien CSV distincts

| Porte | Champ / documentation | Règle Today et condition restante |
|---|---|---|
| Licence | Licence Ouverte 2.0, conditions d'utilisation, attribution créateur et mise à jour [DT1, DT2] | Réutilisation commerciale documentée sous conditions. Ne pas présumer droits sur un fichier arbitraire ou tous médias. |
| Origine | uuid, uri, hasBeenCreatedBy, lastUpdate, lastUpdateDatatourisme [DT3] | Conserver identité du producteur, distinguer mise à jour source/plateforme, origine API et endpoint autorisé. |
| Identité | UUID identifie POI, pas séance [DT3] | Aucun identifiant stable par occurrence établi par cet audit. Ancien CSV URI_ID_du_POI / Periodes_regroupees ne constitue pas un tel identifiant. Revue, pas de rapprochement automatique. |
| Temps | dates événement, ontologie des périodes, champs sélectionnables [DT2, DT3, DT4] | Pas de garantie générale de fuseau ni d'heure exacte pour chaque période. Conserver précision civile; ne pas créer minuit ou horaire fictif. |
| Pagination | objects, meta.total/page/page_size/total_pages/next/previous [DT3] | Nouveau JSON distinct de data/links.next du CSV historique. Ne pas suivre URL next arbitraire ni enregistrer api_key; contrôler paramètres/host et bornes. Aucun instantané immuable prouvé. |
| Transitions | mises à jour producteur [DT2] | Signal fiable d'annulation par séance non établi. Absence, 404, changement de période ou mise à jour ne prouvent pas annulation. |
| Quotas | API gratuite sur inscription, limitation selon documentation [DT1] | Quota effectif de la clé non établi ici. Aucun formulaire soumis. |
| Conservation | conditions générales et attribution [DT1] | Conditions exactes du flux et durée de conservation des captures à valider. |

Références : [DT1] https://www.datatourisme.fr/utiliser-les-donnees/ ; [DT2] https://www.datatourisme.fr/faq/ ; [DT3] https://api.datatourisme.fr/v1/docs?lang=fr ; [DT4] https://www.datatourisme.fr/ontology/core/doc/index-fr.html ; https://www.datatourisme.fr/ressources-juridiques/ .

## Garde et attestations

Les huit portes rights/origin/identity/time/pagination/transitions/quota/retention restent non validées opérationnellement pour les deux fournisseurs. La documentation n'est pas une preuve d'exécution ou une autorisation spécifique. La garde V711 refuse explicitement les deux fournisseurs réels même avec dossier complet. Seuls domaines .invalid et dossier de fixture dont l'empreinte est approuvée hors lot sont acceptés. Une signature Ed25519 interne atteste l'intégrité des octets et du contexte par une clé de confiance du banc; elle ne prouve ni transport réel, ni signature fournisseur, ni droits commerciaux. Le reçu privé ne permet aucune publication. Les valeurs d'empreinte des fixtures sont fictives. Les preuves photo restent une chaîne indépendante, contrôlée image par image; même lorsque la documentation DATAtourisme prévoit des images ouvertes, ne pas déduire une autorisation du seul POI. Aucun droit photo n'est accordé par ce module.

Prochaine étape : machine de correspondance de champs sur fixtures, gestion des identités manquantes et états sans date, journal des pages et preuve de périmètre; validation humaine des conditions de raccordement avant toute requête réelle.

## Projection de revue V711

Le module provider-review-v711.mjs applique à des fixtures non personnelles uniquement une projection sans publication : UID + agenda d'origine + identifiant de séance OpenAgenda, contrôle du décalage explicite par rapport à la zone IANA, refus des séances non identifiées, dates et états ambigus. Les états 2, 3, 5, 6 restent en revue et le report 4 sans date n'est jamais transformé en annulation. Le wrapper removed-record est un format de fixture interne, pas une affirmation de schéma fournisseur. DATAtourisme : l'ontologie documente takesPlaceAt vers les périodes, startDate/endDate et startTime/endTime (https://www.datatourisme.fr/ontology/core/doc/index-fr.html). La projection conservatrice retient seulement les dates civiles explicites et ne fabrique ni identifiant de séance ni fuseau. Elle ne modélise pas encore récurrence ni heures locales; aucune ligne n'est admise dans B05. OpenAgenda documente la gratuité de l'API avec authentification et la licence commerciale sous attribution pour les événements et licences concernés (OA2). Aucune inscription et aucun droit individuel vérifié.
