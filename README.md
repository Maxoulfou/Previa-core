# Previa Core · CH-2026.2

Ce paquet autonome isole les calculs, les paramètres initiaux, le chiffrement du coffre et leurs tests. L’application privée le consomme directement.

Licence [AGPL-3.0-only](LICENSE). Pour discuter d’une licence commerciale séparée, contacter le propriétaire du dépôt. Les dépendances conservent leurs licences respectives. Ne publiez aucune donnée personnelle dans les tickets ou les contributions.

## Essayer localement

Ouvrir index.html avec calculator.js dans le même dossier pour utiliser le calculateur d’invalidité par maladie. Aucun serveur nécessaire. Pour reconstruire, utiliser Node 24 et npm.

```sh
npm install
npm test
npm run build
```

## Lecture du moteur

- src/rules.ts rassemble les hypothèses suisses de référence et les liens de vérification. Seule l’édition 2026 est incluse.
- src/model.ts définit les profils, la normalisation et le mois type. Le besoin est le budget mensuel brut restant à financer. Les rentes LPP et privées annuelles sont divisées par douze. Un capital est converti en équivalent mensuel pour cette vue uniquement.
- src/project.ts construit les intervalles de prestation, traite les versements à leur date et déduit le manque de la réserve. Chaque simulation repart de la même épargne. Les excédents ne sont pas réinvestis. Les risques alternatifs ne s’additionnent pas. Les calculs fiscaux et l’éligibilité restent à vérifier.
- src/crypto.ts et src/derive.ts définissent l’enveloppe PV2 et la dérivation des clés. Le front privé gère le cycle de vie des workers.
- Les montants saisis doivent refléter les prestations réellement cumulables. Un zéro peut aussi correspondre à une donnée absente. Les résultats sont des estimations.

## Extension 2026.2

- `swiss.ts` fournit la quotité AI, une coordination de rente illustrée, les estimations LAA et AC ainsi que le tarif ordinaire IFD. Les références figurent dans `rules.ts` et `tax26.json`.
- `ne.ts` applique les tranches du revenu ordinaire et les coefficients du canton et des communes NE de 2026. Le droit au splitting dépend de la situation à confirmer. Les revenus imposables cantonal et fédéral sont distincts. Les retenues à la source ne sont pas calculées.
- Les tests de `tests/swiss.test.ts` couvrent les paliers, quelques tarifs et les plafonds. Ils ne valent pas validation métier.
