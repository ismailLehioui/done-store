# Catalogue et panier

**Statut** : en service

## Objectif
Présenter les téléphones et accessoires avec des filtres utiles, et garder un panier et des favoris, même sans compte.

## Parcours
1. `/products` : filtres (catégorie, neuf ou occasion, prix, disponibilité, promotions), tri et pagination.
2. `/products/[slug]` : photos, prix (prix barré si promotion), stock, bouton **« Acheter maintenant »** ou **« Ajouter au panier »**, suggestions de modèles supérieurs.
3. Le panier s'ouvre dans un tiroir (en-tête) : quantités, suppression, accessoires suggérés, bouton **« Passer la commande »** vers [`/checkout`](commande-et-livraison.md).
4. Favoris : cœur sur chaque produit.

## Pages (client)
| Page | Fichier |
|---|---|
| Liste | `client/src/app/(homepageLayout)/products/page.tsx` |
| Fiche | `client/src/app/(homepageLayout)/products/[slug]/page.tsx` |
| Tiroir panier et favoris | `client/src/components/UI/MobileShop.tsx` |
| Boutons | `client/src/components/homepageUI/ShopButtons.tsx` (`AddToCartButton`, `BuyNowButton`, `FavoriteButton`) |

## API
`GET /products`, `/products/:slug`, `/products/:slug/upgrades`, `/products/categories`, `/shop/me` : voir la [référence de l'API](../api.md#produits--products).

## Règles métier
- Seuls les produits **publiés** d'une **catégorie active** sont visibles.
- Promotion : affichée seulement si `oldPrice > price` et si `promoEndsAt` n'est pas passé (`client/src/utils/productPricing.ts`). Le prix payé est toujours `price`.
- Quantité dans le panier : au moins 1, au plus le stock, au plus **10** par produit (même limite que l'API).
- Panier et favoris :
  - gardés dans `localStorage` (`donetech-shop`) ;
  - synchronisés avec le compte via `/shop/me` quand le client est connecté ;
  - les produits dépubliés disparaissent.
- Suggestions « version supérieure » :
  - même marque et même catégorie, en stock ;
  - prix entre +0 et +60 % ;
  - même modèle en priorité ; 2 au maximum.

## Sécurité
- Le prix affiché par le navigateur n'est jamais utilisé pour facturer : l'API relit les prix à la commande.
- `/shop/me` n'écrit que dans le panier du compte connecté.

## Tests
- `client/src/__tests__/shopSlice.test.ts`, `productPricing.test.ts`.
- `api/test/catalog.test.cjs`, `api/test/content.test.cjs` (filtres, suggestions), `api/test/more.test.cjs` (panier enregistré).

## Fichiers clés
- `client/src/redux/slice/shopSlice.ts`, `client/src/redux/api/productsApi.ts`, `shopApi.ts`
- `api/src/app/modules/products/products.service.ts`, `api/src/app/modules/shop/`
