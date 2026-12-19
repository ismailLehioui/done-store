# Architecture

## Vue d'ensemble

```mermaid
flowchart LR
    V[Navigateur] -->|pages| C[Client Next.js<br/>Vercel]
    C -->|HTTPS JSON<br/>jeton JWT| A[API Express<br/>Render]
    A -->|Prisma| D[(PostgreSQL<br/>Render)]
    A -->|images| K[Cloudinary]
    C -->|connexion| G[Google Identity]
    A -->|vérifie le jeton Google| G
    C -->|fiches techniques<br/>import admin| T[TechAPI<br/>GitHub Pages]
```

| Partie | Dossier | Hébergement | Rôle |
|---|---|---|---|
| Client | `client/` | Vercel | pages publiques, boutique, tableaux de bord |
| API | `api/` | Render | règles métier, droits d'accès, base de données |
| Base | `api/prisma/schema.prisma` | Render PostgreSQL | données ; le schéma est la référence |
| Images | — | Cloudinary | photos (produits, réparations, profils, annonces, blog) |

**Toute règle importante est appliquée par l'API** : droits d'accès, prix, stock, validation.
Le client ne fait qu'afficher et aider l'utilisateur ; il n'est jamais cru sur parole.

## Chemin d'une requête

Exemple : un client valide sa commande.

```mermaid
sequenceDiagram
    participant P as Page /checkout
    participant R as RTK Query (shopOrdersApi)
    participant X as axiosInstance
    participant M as Middlewares (limite, optionalAuth)
    participant Ct as Contrôleur
    participant S as Service
    participant DB as Prisma / PostgreSQL
    P->>R: createShopOrder(formulaire + panier)
    R->>X: POST /shop-orders
    X->>M: + en-tête Authorization (si connecté)
    M->>Ct: requête acceptée
    Ct->>Ct: validation Zod (400 si invalide)
    Ct->>S: create(données, userId)
    S->>DB: transaction : prix en base, réserve le stock, crée la commande
    DB-->>S: commande
    S-->>Ct: commande
    Ct-->>X: 201 { data }
    X-->>R: { data, meta }
    R-->>P: commande → page de confirmation
```

### Côté client
- **Pages** : `client/src/app/` (App Router).
  - `(homepageLayout)/` : pages publiques avec en-tête et pied de page.
  - `(withLayout)/` : tableaux de bord `admin/` et `customer/`, avec menu latéral.
  - `checkout/`, `login/`, `signup/` : pages à mise en page minimale.
- **Appels API** : `client/src/redux/api/*.ts`, injectés dans `baseApi.ts`.
  - Une réponse réussie devient `{ data, meta }` (`helpers/axios/axiosInstance.ts`).
  - Une erreur devient `{ status, data }` ; le message est dans `error.data.message`.
- **État local** : `redux/slice/shopSlice.ts` (panier et favoris, gardés dans `localStorage`).
- **Session** : jeton JWT dans `localStorage` (`accessToken`), lu par `service/auth.service.ts`.
- **Menu des tableaux de bord** : `constants/sidebarItems.tsx`, selon le rôle.

### Côté API
- Entrée : `api/src/server.ts` → `app.ts`. Toutes les routes sont sous `/api/v1` (`app/routes/index.ts`).
- Chaque fonctionnalité est un **module** : `api/src/app/modules/<module>/`.

| Fichier | Rôle |
|---|---|
| `<module>.route.ts` | URL, middlewares de droits (`auth(...)`), envoi de fichiers |
| `<module>.controller.ts` | lit la requête, valide, appelle le service, répond avec `sendResponse` |
| `<module>.service.ts` | règles métier et accès à la base (Prisma) |
| `<module>.validation.ts` | schémas Zod |
| `<module>.constant.ts` | constantes (champs filtrables, limites) |

- Erreurs : lancer `new ApiError(statut, message)`. Le gestionnaire global de `app.ts` répond :

| Erreur | Réponse |
|---|---|
| `ApiError` | son statut et son message |
| fichier refusé (Multer) | 400 |
| élément introuvable (Prisma P2025) | 404 |
| valeur déjà utilisée (Prisma P2002) | 409 |
| toute autre erreur | 500, sans détail en production |

## Authentification et rôles

| Rôle | Peut |
|---|---|
| visiteur | voir le site, commander en invité |
| `customer` | ses réparations, factures, avis, commandes, panier |
| `admin` | gérer réparations, factures, commandes, produits, contenu, clients |
| `super_admin` | tout, plus la page Équipe (donner / retirer les droits admin) |

1. La connexion (`/auth/login` ou `/auth/google`) renvoie un JWT `{ id, role, email }`.
2. Le client l'envoie dans l'en-tête `Authorization` à chaque appel.
3. Le middleware `auth(...rôles)` (`app/middlewares/auth.ts`) :
   - vérifie la signature et l'expiration du jeton (sinon 401) ;
   - **relit le compte en base** (compte supprimé → 401) ;
   - compare le rôle **en base** aux rôles autorisés (sinon 403).

   Un admin retiré perd donc l'accès immédiatement, même avec un ancien jeton.
4. `optionalAuth` (commande en invité) : identifie l'utilisateur si un jeton valide est présent, sinon continue.
5. Propriété des données : `shared/access.ts` → `assertOwnerOrStaff(user, ownerId)`. Un client n'accède qu'à ses propres données (403 sinon).

## Sécurité transversale

| Mesure | Où |
|---|---|
| En-têtes (Helmet), CORS limité au site | `api/src/app.ts` |
| CSP, HSTS, X-Frame-Options | `client/next.config.js` |
| Limites de requêtes | `api/src/app/middlewares/rateLimit.ts` |
| Fichiers : images seulement, 5 Mo, 8 maximum | `api/src/helpers/uploadHelper.ts` |
| Liens d'images en `http(s)` seulement | `api/src/shared/httpUrl.ts` |
| Mots de passe chiffrés avec bcrypt, jamais renvoyés | services `auth` et `users` |

Limites de requêtes :
- connexion : 10 essais par 15 minutes ;
- inscription : 5 par heure ;
- commandes : 10 par heure et par adresse.

## Conventions

- Textes visibles par l'utilisateur : **en français**. Code et commentaires : en anglais.
- Montants :
  - boutique : `Decimal(10,3)` en dinars, affichés avec `formatPrice` ;
  - factures de réparation : nombres entiers.
- Identifiants : UUID. Les produits et catégories ont aussi un `slug` (URL lisible).
- Schéma de base : modifier `schema.prisma`, puis lancer `npx prisma db push` (pas de migrations).
- Tests :

| Partie | Dossier | Lancer avec |
|---|---|---|
| API | `api/test/*.test.cjs` | `npm test` |
| Client | `client/src/__tests__/` | `npm test` |
