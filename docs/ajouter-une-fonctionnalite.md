# Ajouter une fonctionnalité

Marche à suivre pour que le projet reste propre en grandissant.
Exemple : une page « Mes commandes » pour les clients.

## 1. Écrire la fiche d'abord
Copiez [`fonctionnalites/_modele.md`](fonctionnalites/_modele.md) et décrivez :
- l'objectif ;
- le parcours ;
- les règles métier ;
- qui a le droit de faire quoi.

Cela prend 10 minutes et évite la plupart des oublis.

## 2. Base de données (si besoin)
1. Modifier `api/prisma/schema.prisma` : relations, index, `onDelete`.
2. Lancer `npx prisma db push` en local.
3. Mettre à jour [modele-de-donnees.md](modele-de-donnees.md).

## 3. API : un module
Dans `api/src/app/modules/<module>/` :

| Fichier | À faire |
|---|---|
| `<module>.validation.ts` | schéma Zod de **tout** ce qui vient du client : types, longueurs, valeurs autorisées |
| `<module>.service.ts` | règles métier. Ne jamais reprendre tel quel le corps de la requête : choisir les champs. Transaction si plusieurs écritures |
| `<module>.controller.ts` | valider, appeler le service, répondre avec `sendResponse` |
| `<module>.route.ts` | `auth(...)` sur chaque route protégée ; `assertOwnerOrStaff` dans le service pour les données d'un client |
| `api/src/app/routes/index.ts` | enregistrer le module |

## 4. Tests de l'API
Ajouter `api/test/<module>.test.cjs`, avec les outils de `test/helpers/http.cjs` (`call`, `stub`, `useAccounts`) :
- [ ] 401 sans connexion, 403 avec un rôle trop bas : ajouter les routes dans `access.test.cjs` ;
- [ ] un client ne touche pas aux données d'un autre ;
- [ ] données invalides → 400, jamais 500 ;
- [ ] les règles métier (calculs, statuts, limites).

## 5. Client
1. Endpoint RTK Query dans `client/src/redux/api/<module>Api.ts` ; nouveau tag dans `redux/tag-types.ts`.
2. Page dans `app/(homepageLayout)/` (publique) ou `app/(withLayout)/admin|customer/` (tableau de bord).
3. Lien de menu dans `constants/sidebarItems.tsx` si besoin.
4. Textes en français. Afficher `error.data.message` en cas d'erreur.
5. Logique pure (calculs, formats) dans `utils/` ou `constants/`, avec un test dans `src/__tests__/`.

## 6. Vérifier avant le commit

```bash
cd api && npm test                     # tous les tests de l'API
cd client && npm test && npm run lint  # tests et lint du client
```

- Tester le parcours dans le navigateur en local.
- Mettre à jour la fiche, [api.md](api.md) et le README si besoin.
- Message de commit en anglais : `feat(module): …`, `fix(module): …`, `test: …`, `docs: …`.

## 7. Mise en production
1. Changement de schéma : `npx prisma db push` sur la base Render **avant** de déployer l'API.
2. Nouvelle variable d'environnement : l'ajouter sur Render ou Vercel **et** dans le tableau du README.
3. Après le déploiement : tester le parcours sur le vrai site. Un succès en local ne garantit pas la production : distinguer un 401 (session) d'un 404 (route absente ou API pas encore déployée).
