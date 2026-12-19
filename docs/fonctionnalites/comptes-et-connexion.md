# Comptes et connexion

**Statut** : en service

## Objectif
Permettre aux clients de créer un compte pour suivre leurs réparations et commandes, et donner à l'équipe un accès protégé au tableau de bord.

## Parcours
1. **Inscription** (`/signup`) : nom, e-mail, mot de passe d'au moins 6 caractères, photo facultative. Le compte est toujours créé comme client.
2. **Connexion** (`/login`) par e-mail et mot de passe, ou avec **Google** (le compte est créé à la première connexion).
3. Le jeton est gardé dans le navigateur. Le menu du compte (en-tête) ouvre le tableau de bord du rôle (`/admin/...` ou `/customer/...`).
4. **Profil** : `view-profile`, avec la modification du nom, de l'adresse, de l'e-mail, du mot de passe et de la photo.
5. **Équipe** (super admin, `/admin/team`) : promouvoir un compte client existant (par e-mail) ou retirer les droits.

## Pages (client)
| Page | Fichier | Qui |
|---|---|---|
| Connexion | `client/src/app/login/page.tsx` | tous |
| Inscription | `client/src/app/signup/page.tsx` | tous |
| Profil | `(withLayout)/customer/view-profile`, `(withLayout)/admin/view-profile` | connecté |
| Clients | `(withLayout)/admin/customers` | staff |
| Équipe | `(withLayout)/admin/team`, `team/new` | super admin |

## API
`/auth/login`, `/auth/google`, `/auth/signup`, `/users/*` : voir la [référence de l'API](../api.md#authentification--auth).

## Règles métier
- E-mail sans distinction de majuscules à la connexion ; enregistré en minuscules à l'inscription.
- Un e-mail inconnu et un mauvais mot de passe donnent **le même message** (401) : on ne révèle pas si un compte existe.
- Un admin ne supprime que des clients, jamais lui-même ni un membre de l'équipe. Un super admin ne peut pas être rétrogradé depuis l'application.

## Sécurité
- Middleware `auth` : relit le rôle **en base** à chaque requête (`api/src/app/middlewares/auth.ts`).
- Mots de passe chiffrés avec bcrypt ; le rôle n'est jamais modifiable par le profil.
- Limites de requêtes sur la connexion et l'inscription (`rateLimit.ts`).
- Le jeton Google est vérifié côté serveur (`google-auth-library`) ; un jeton invalide donne 401.

## Tests
- `api/test/auth.test.cjs` : connexion, messages identiques, limite de tentatives, inscription.
- `api/test/access.test.cjs` : 401 et 403 sur chaque route ; jetons faux, expirés ou `alg: none`.
- `api/test/ownership.test.cjs` : profil, équipe, suppression.
- `api/test/more.test.cjs` : Google.
- `client/src/__tests__/session.test.ts` : lecture du jeton côté client.

## Fichiers clés
- `api/src/app/modules/auth/`, `api/src/app/modules/users/`, `api/src/app/middlewares/auth.ts`
- `client/src/service/auth.service.ts`, `client/src/constants/sidebarItems.tsx`

## Limites et pistes
- Pas de « mot de passe oublié » par e-mail : l'adresse e-mail de la boutique et un service d'envoi sont à prévoir.
- Le jeton est dans `localStorage` ; un cookie `HttpOnly` serait plus robuste face au XSS.
