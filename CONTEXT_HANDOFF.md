# Context Handoff

## 1. Stack technique & outils

- Frontend : TypeScript, Next.js 13.5.4 App Router, React 18, Redux Toolkit/RTK Query, Ant Design 5, CSS Modules ; quelques classes Bootstrap historiques, pas de Tailwind.
- API : Node.js, Express 4, TypeScript ; PostgreSQL via Prisma 5 ; Zod, JWT, bcrypt, Cloudinary/Multer, Stripe 14, Google OAuth.
- Dev local : frontend `http://localhost:3000` ; API `http://localhost:5051/api/v1` (`client/src/helpers/config/envConfig.ts`).
- Next.js : dev output séparé dans `client/.next-dev/`, production dans `client/.next/` pour éviter leur collision.
- Déploiement : Vercel référencé dans README et URLs de repli héritées ; hébergement réel non confirmé. Pas de CMS identifié.
- Variables principales : `DATABASE_URL`, `DATABASE_PROD_URL`, `PORT`, `JWT_SECRET`, `JWT_EXPIRED_IN`, `CLOUDINARY_*`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `GOOGLE_CLIENT_*`, `NEXT_PUBLIC_API_BASE_URL`. Ne jamais copier de secrets dans ce document.

## 2. Architecture des fichiers

- `client/src/app/page.tsx` : entrée et métadonnées de l’accueil ; layouts publics dans `app/(homepageLayout)` ; interfaces admin/client dans `app/(withLayout)`.
- `client/src/components/UI/HomepageHeader.tsx` + `.module.css` : header public, navigation, menu Boutique dynamique et responsive.
- `client/src/app/(homepageLayout)/home/page.tsx` : ordre accueil — Hero, FeaturedProducts, catégories, témoignages, présentation, services, contact, blog.
- `client/src/components/homepageUI/` : sections accueil ; `HeroSection.*`, `FeaturedProducts.*`, `ShopByCategory.*` et composants témoignage/services/contact/blog.
- `client/src/app/(homepageLayout)/products/page.tsx` + `products.module.css` : catalogue, recherche, filtres, tri et pagination ; `[slug]/page.tsx` : fiche produit.
- `client/src/redux/api/baseApi.ts`, `productsApi.ts`, `orderApi.ts`, `payment.ts` : accès API RTK Query ; types produits dans `client/src/types/products.ts`.
- `api/src/server.ts` et `api/src/app/modules/*` : serveur Express et modules métier ; `api/prisma/schema.prisma` : modèles PostgreSQL.
- Modèles catalogue : `Product`, `ProductCategory`; réparations/facturation : `Service`, `Order`. `Order` est lié à `Service`.
- Panier e-commerce : aucune implémentation panier/commande produit repérée ; les commandes existantes concernent les réparations.

## 3. État actuel (fait et vérifié)

- Header public : logo DONE TECH conservé vers l’accueil ; lien « Actualités » vers `/blog` ; navigation Boutique et catégories issues de l’API.
- Accueil : hero raccourci avec CTA catalogue/smartphones ; image cachée sur mobile ; téléphone et réparation restent accessibles.
- `FeaturedProducts` sous le hero : 4 produits récents en stock, toutes catégories, données API ; cartes avec prix, état, stock et lien direct ; CTA vers le catalogue.
- Catégories d’accueil chargées dynamiquement avec liste de repli ; aucun pictogramme/descriptif codé par slug.
- Catalogue : fil d’Ariane et grand hero retirés ; filtres repliés par défaut sous 900 px et accessibles via « Filtrer ».
- Pages réparation et contact simplifiées/homogénéisées ; formulaire contact conserve son parcours WhatsApp.
- ESLint ciblé, `npx tsc --noEmit`, `git diff --check` et vérifications navigateur desktop/mobile réussis pour les derniers changements UI.
- Worktree non commité ; préserver les modifications existantes. Fichiers modifiés : header, accueil, contact, rendez-vous et catalogue ; nouveaux composants `FeaturedProducts.*` et `ShopByCategory.*`.

## 4. Reste à faire / problèmes connus

- Remplacer/compléter les données de démonstration et ajouter de vraies images produit ; plusieurs fiches affichent actuellement « Image à venir ».
- Nettoyer les catégories de données : une catégorie inattendue (`eazezae`) a été renvoyée par l’API et affichée à l’accueil.
- Vérifier le détail d’article : le lien `/blog/82e677a7-4576-4c69-b17c-9681eecfb211` a affiché une page 404 alors que l’article est visible dans les listes.
- Si vente en ligne demandée : concevoir panier et commandes produits ; le modèle `Order` actuel ne convient pas (lié aux réparations).
- Stripe checkout utilise actuellement USD et des URLs Vercel codées en dur ; le catalogue affiche des prix TND. Harmoniser devise/URLs avant paiement produit.
- Avertissements console observés : `Spin.tip` Ant Design hors pattern imbriqué ; images Next `fill` dans certains parents statiques de la section services.

## 5. Conventions & règles strictes

- Composants React en PascalCase ; variables/fonctions en camelCase ; routes Next en `page.tsx` ; styles locaux en `.module.css`.
- Réutiliser Redux Toolkit Query et les types `client/src/types/*` pour les données API ; ne pas coder les produits réels en dur.
- Catégories dynamiques ; slug principal smartphone : `smartphones`. Produit : URL `/products/{slug}` ; conditions `new`/`used` ; monnaie d’affichage TND avec 3 décimales.
- `available: "true"` correspond aux produits en stock pour la sélection d’accueil.
- Conserver les parcours existants (navigation, filtres, fiche produit, contact WhatsApp, rendez-vous) lors des retouches UX.
- Secrets uniquement dans les fichiers d’environnement locaux ; ne pas les commiter. Frontend : `npm run dev`, `npx eslint <fichiers>`, `npx tsc --noEmit` ; API : `npm run dev`, `npm test`.
