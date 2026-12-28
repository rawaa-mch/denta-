# Denta — Gestion d'un cabinet dentaire

Application web de démonstration pour la gestion d'un cabinet dentaire. Elle propose un site vitrine et un espace de gestion pour les patients, rendez-vous, factures, stock et dossiers médicaux. Les données de démonstration sont stockées dans le navigateur.

## Prérequis

- Node.js compatible avec Vite 8
- npm

## Installation et lancement

```bash
npm install
npm run dev
```

Vite affiche l'adresse locale à ouvrir dans le navigateur.

## Vérifications et version de production

```bash
npm run lint
npm run build
npm run preview
```

Le build de production est généré dans `dist/`. Le projet ne contient pas de suite de tests automatisés ni de serveur API.

## Périmètre

- Site public : accueil, présentation, contact, inscription et connexion.
- Tableau de bord : indicateurs, gestion des patients, rendez-vous, factures, stock et dossiers médicaux.
- Interface en français, anglais et arabe.
- Persistance locale via `localStorage` ; les données ne sont pas synchronisées entre appareils.

Les comptes et données de démonstration ne remplacent pas une authentification ni un stockage sécurisés pour un cabinet réel. Ne pas saisir de données médicales réelles.

## Livrables

- `livraison/rapport-projet.pdf` : rapport de projet en français, 14 pages.
- `livraison/rapport-projet.html` : source HTML imprimable du rapport.
- `livraison/denta-livraison.zip` : archive de livraison avec les sources, le build et le rapport.

Le rapport décrit le code livré et signale les limites et vérifications effectuées. Le cahier des charges original n'étant pas présent dans le dépôt, il ne constitue pas une attestation de conformité à un document externe.
