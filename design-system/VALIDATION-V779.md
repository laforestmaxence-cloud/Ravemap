# V77.9 — Validation générale du catalogue normalisé fictif

## Périmètre et preuves attendues

- Catalogue hors ligne uniquement : 18 séances, 12 événements distincts, 14 séances localisables avant simulation, 16 séances découvrables et 12 localisables après simulation.
- Identités d'occurrences et favoris inchangés ; les deux séances indisponibles restent consultables en favoris.
- Recherche géographique, sélection de séance, simulation des mises à jour, lecture des alertes et bilan utilisateur déclaratif testés de bout en bout.
- Aucun fournisseur réel, aucune admission de données ou de photos, aucun accès au Supabase actif, aucune publication de production.
- V77.5 promue au SHA 57362b9b8948cea667b7f8165f454e84885f1998. V77.6 correctif 068e10b12e8fce5624715acaeef86dbe4a2b7a41 ; V77.7 reprise 651ab6e0eeba2d7011926a1f47b0d964c8c05136 ; V77.8 reprise e1125127ae5b565c92f29e6416c2fe204c6bf540. Chaque promotion reste conditionnée à sa propre CI verte, en ordre et sans force.
- CI V77.9 requise : Node, archive comparée à Git, Chromium et WebKit, contrôle private-media-python. Un contrôle ignoré par condition ne constitue pas un test réussi. Aucun essai physique ni utilisateur réel déclaré comme réalisé.

## Proposition V78 — à approuver par le fondateur

Objectif envisagé : réduire les risques entre le laboratoire fictif et une éventuelle intégration réelle future, sans l'activer.

1. Définir les critères explicites d'acceptation et de rejet des fournisseurs (identité, licence, droits photo, fraîcheur, horaires, retrait).
2. Préparer des jeux d'essai hors ligne reproductibles, avec cas ambigus, erreurs et changements de statut.
3. Relier ces jeux d'essai au registre de revue en lecture seule, sans écrit réel ni admission.
4. Préparer un bilan de qualité et les critères de passage à un essai utilisateur, sans modifier la navigation principale.
5. Décision séparée du fondateur avant toute activation, import réel, communication commerciale, changement de stratégie, production ou Supabase.

Ce document est une proposition technique, pas un programme V78 approuvé ni un feu vert de publication.
