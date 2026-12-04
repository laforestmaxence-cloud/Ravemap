# B01/B02 — frontière de provenance (V70.3)

Périmètre : audit de code historique, aucune requête fournisseur, aucun accès au Supabase actif. Les jeux v702/v703 utilisent exclusivement des domaines `.invalid` et des preuves créées par le banc de test. `verified:true` signifie seulement que la ligne provient de la table de preuves du banc; ce n'est pas une attestation de droit de réutilisation.

| Contrat examiné (blob Git) | Acquis | Condition avant connexion au registre B05 |
|---|---|---|
| `transverse-http-v582.mjs` `e2a5069cc733c32c90c84461526529da0cd317e9` | Job borné, curseur, HTTP 200, taille et décodage UTF-8 contrôlés; diagnostics à codes fixes. Filtre current/upcoming. | Conserver le corps/empreinte et UID/agenda d'origine, date source/observation; prouver le terminal de pagination. Une sortie absente d'une fenêtre ne vaut pas retrait. |
| `openagenda-offline-v494.ts` `324d0a921eb8471e927a7392cfe15fbee9261ddf` | Extraction hors ligne de la classification historique et garde géographique. | Ne pas dériver un ID stable d'un titre, d'une date ou de la classification; occurrence historique V404 dérivée du début UTC peut changer lors d'un report. Exiger une référence stable ou placer le rapprochement en revue. |
| `datatourisme-current-v589.sql` `de0c3b14164051576fd18ef70fecad96044acfdb` | Sélection par URI POI, date source puis ID d'observation; accès service_role. | L'URI POI n'est pas un identifiant d'occurrence. Distinguer POI, période et correction; conflit à date égale à examiner, ne pas déduire une annulation. |
| `datatourisme-finish-v590.sql` `3e99a70c3327c324c032363a4bd0d62585cc3cb9` | Jeton de worker, page et échéance vérifiés, service_role seulement. | Fin d'une page ≠ preuve de complétude du flux; contrat terminal versionné et signal explicite du retrait requis. |

## Contrat candidat à établir avec preuves réelles
- Preuve brute immuable: identifiant fournisseur + occurrence stable, version source, instant UTC de capture, origine autorisée, empreinte du document reçu, preuve de licence et périmètre, identifiant de vérification serveur. Conserver les liens et crédits. La preuve média est distincte de la preuve événement.
- Vérificateur serveur de confiance: droits d'écriture sur preuves distincts des lecteurs/relecteurs; refuser origine divergente, identifiant non établi, date future, licence absente/expirée, signal de statut non explicite. Les fixtures ne prétendent pas démontrer les licences ni mapper les statuts fournisseurs.
- Un lot complet nécessite périmètre, curseurs ordonnés et fin explicite, compte/empreinte des pages et preuve d'absence de rupture. Même un lot complet n'autorise pas une suppression automatique. Tout signal de retrait ambigu reste en revue; historique append-only.
- Priorité suivante: contrat terminal B02 et vérificateur de preuve B01 sur réponses synthétiques documentées; confirmer la source et le mapping réel avant tout accès autorisé. Respecter les blocages Codex B01/B02; aucune modification de classification B04.
