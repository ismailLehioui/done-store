# DONE TECH

Site de **DONE TECH**, atelier de réparation de téléphones et boutique à Sahloul (Sousse, Tunisie).

- **Réparations** : le client dépose une demande, suit l'avancement et consulte sa facture. Il paie en boutique.
- **Boutique en ligne** : catalogue de smartphones et d'accessoires, panier, favoris, commande en ligne **payée à la livraison** (7 DT, toute la Tunisie).
- **Tableau de bord** pour l'équipe : réparations, factures, commandes boutique, produits, blog, annonces, clients et statistiques.

| | Adresse |
|---|---|
| Site | https://done-tech.vercel.app |
| API | https://done-tech-api.onrender.com/api/v1 |

> 📘 **Documentation technique** : [docs/](docs/README.md). Vous y trouverez l'architecture, le modèle de données, la référence de l'API, une fiche par fonctionnalité et la marche à suivre pour en ajouter une.

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Technologies](#technologies)
- [Structure du projet](#structure-du-projet)
- [Installation en local](#installation-en-local)
- [Variables d'environnement](#variables-denvironnement)
- [Tests](#tests)
- [Sécurité](#sécurité)
- [Déploiement](#déploiement)

---

## Fonctionnalités

### Visiteurs et clients
- Accueil avec carrousel d'annonces, services, avis clients et contact (carte, WhatsApp, téléphone).
- **Boutique** :
  - filtres (catégorie, état neuf/occasion, prix, disponibilité, promotions) ;
  - fiche produit avec suggestions de modèles supérieurs ;
  - panier et favoris, gardés dans le navigateur et synchronisés avec le compte.
- **Commande** (`/checkout`) :
  - coordonnées et gouvernorat (24 au choix) ;
  - livraison à 7 DT et paiement à la livraison ;
  - acceptation des [CGV](client/src/app/(homepageLayout)/cgv/page.tsx) (`/cgv`) ;
  - numéro de commande `DT-1001`… affiché à la fin, et appel de confirmation avant l'envoi.
- Compte : inscription, connexion par e-mail ou Google, profil avec photo.
- Réparations : demande avec photo, suivi du statut, facture (à régler en boutique), avis.

### Équipe (admin)
- Tableau de bord : chiffre d'affaires, réparations, clients, stock, 6 derniers mois.
- Réparations : statut, technicien, création de la facture, bouton « Marquer payée ».
- **Commandes boutique** : liste, recherche et changement de statut (Nouvelle → Confirmée → Expédiée → Livrée / Annulée). Une annulation remet le stock en vente.
- Produits et catégories (8 images maximum par produit, promotions avec date de fin).
- Import de produits en masse depuis TechAPI ou un fichier CSV, avec détection des doublons.
- Blog, annonces (carrousel), clients.

### Super admin
- Page **Équipe** : donner ou retirer les droits d'admin à un compte existant.

---

## Technologies

| Partie | Outils |
|---|---|
| Client (`client/`) | Next.js 13.5 (App Router), TypeScript, Redux Toolkit / RTK Query, Ant Design, CSS Modules |
| API (`api/`) | Node.js 20, Express 4, TypeScript, Prisma 5, Zod, JWT, Multer, Helmet, express-rate-limit |
| Base de données | PostgreSQL |
| Images | Cloudinary |
| Tests | `node:test` (API), Vitest (client) |
| Hébergement | Vercel (client), Render (API et base) |

---

## Structure du projet

Il n'y a pas d'espace de travail npm à la racine : chaque partie s'installe et se lance dans son propre dossier.

```
client/                      site Next.js (port 3000)
  src/app/(homepageLayout)/  pages publiques (accueil, boutique, CGV…)
  src/app/(withLayout)/      tableaux de bord admin et client
  src/app/checkout/          page de commande
  src/redux/api/             appels à l'API (RTK Query)
  src/__tests__/             tests Vitest

api/                         API Express (port 5051, préfixe /api/v1)
  prisma/schema.prisma       schéma de la base (référence)
  src/app/routes/index.ts    liste des routes
  src/app/modules/<module>/  route, contrôleur, service et validation de chaque module
  src/app/middlewares/       authentification, limites de requêtes
  test/                      tests de l'API
```

---

## Installation en local

Il faut **Node.js 20** et **PostgreSQL**.

```bash
git clone https://github.com/ismailLehioui/done-store.git
cd done-store
```

### API
```bash
cd api
npm install            # lance aussi `prisma generate`
# créer api/.env (voir « Variables d'environnement »)
npx prisma db push     # crée les tables dans la base locale
npm run dev            # http://localhost:5051/api/v1
```

### Client
```bash
cd client
npm install
# créer client/.env.local (voir ci-dessous)
npm run dev            # http://localhost:3000
```

---

## Variables d'environnement

Ne commitez jamais les fichiers `.env` : ils sont dans `.gitignore`.

### `api/.env`

| Variable | Rôle |
|---|---|
| `NODE_ENV` | `development` en local, `production` sur Render |
| `PORT` | port de l'API (5051 en local) |
| `DATABASE_URL` | base PostgreSQL utilisée en développement |
| `DATABASE_PROD_URL` | base PostgreSQL utilisée en production et par Prisma CLI |
| `JWT_SECRET` | secret de signature des jetons (long et aléatoire) |
| `JWT_EXPIRED_IN` | durée de validité des jetons, par exemple `7d` |
| `JWT_SECRET_SALT_ROUND` | coût bcrypt |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | stockage des images |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | connexion avec Google |
| `CORS_ORIGINS` | *(facultatif)* autres sites autorisés, séparés par des virgules |
| `SHIPPING_FEE_TND` | *(facultatif)* frais de livraison, 7 par défaut |
| `PRISMA_CONNECTION_LIMIT`, `PRISMA_POOL_TIMEOUT` | *(facultatif)* pool de connexions (5 et 20 par défaut) |

### `client/.env.local`

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | adresse de l'API, par exemple `http://localhost:5051/api/v1` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | bouton « Se connecter avec Google » |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` | *(facultatif)* carte Google Maps officielle |

---

## Tests

```bash
cd api
npm test                 # 213 tests
npm run test:coverage    # avec couverture (environ 98 % des lignes)

cd ../client
npm test                 # 40 tests (Vitest)
npm run test:coverage    # couverture de la logique (environ 99 %)
npm run lint
```

Les tests de l'API lancent la vraie application Express. La base de données et Cloudinary y sont **simulés** : les tests ne touchent jamais à des données réelles.

Ils vérifient notamment :
- les droits d'accès de chaque route (401 sans connexion, 403 pour un rôle insuffisant) ;
- qu'un client ne peut ni voir ni modifier les données d'un autre ;
- la connexion (limite de tentatives, message identique pour un e-mail inconnu ou un mauvais mot de passe) ;
- que le prix d'une commande est calculé par le serveur, la réservation du stock et la remise en stock à l'annulation ;
- la validation de tous les formulaires et des fichiers envoyés.

---

## Sécurité

- L'API vérifie les droits de chaque requête, pas seulement l'interface. Le rôle est relu en base à chaque appel, donc un admin retiré perd l'accès tout de suite.
- Les prix, totaux et frais de livraison sont calculés par le serveur. Le stock est réservé de façon atomique.
- Limites de requêtes :
  - connexion : 10 essais par 15 minutes ;
  - inscription : 5 par heure ;
  - commandes : 10 par heure et par adresse.
- Images uniquement (JPEG, PNG, WebP, GIF, AVIF), 5 Mo maximum ; liens d'images en `http(s)` seulement.
- En-têtes de sécurité :
  - côté API : Helmet ;
  - côté client : CSP, HSTS et `X-Frame-Options`.
- CORS limité aux adresses du site.
- Les mots de passe sont chiffrés avec bcrypt et ne sont jamais renvoyés par l'API.

---

## Déploiement

| Partie | Service | Remarques |
|---|---|---|
| Client | Vercel | dossier racine `client`, définir `NEXT_PUBLIC_API_BASE_URL` |
| API | Render | build `npm install && npm run build`, start `npm start` |
| Base | Render PostgreSQL | après un changement de schéma, lancer `npx prisma db push` depuis `api/` |

Sur le plan gratuit, Render met l'API en veille. La route `/health` permet à un service de ping de la garder éveillée : voir [api/KEEP-ALIVE.md](api/KEEP-ALIVE.md).

Paiement en ligne : prévu plus tard avec **Konnect** (cartes tunisiennes, e-DINAR, Flouci), une fois le compte marchand ouvert.
