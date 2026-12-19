# Gestion des produits

**Statut** : en service

## Objectif
Permettre à l'équipe d'ajouter et de mettre à jour le catalogue rapidement, y compris en masse.

## Parcours
1. **Catégories et produits** (`admin/products`) : nom, description, marque, modèle, prix, prix barré et date de fin de promotion, état, stock, images (8 maximum), publication.
2. **Import en masse** (`admin/product-importer`) :
   1. Recherche dans **TechAPI** (fiches techniques, dans le navigateur) ou chargement d'un **CSV** de noms.
   2. L'API signale les produits **similaires** déjà présents.
   3. L'admin relit les fiches générées (description en français, images sous licence), règle prix, stock et catégorie.
   4. Enregistrement par lots de 10 ; un résultat par produit (`créé`, `doublon` ou `échec`).

## Pages (client)
| Page | Fichier |
|---|---|
| Produits et catégories | `client/src/app/(withLayout)/admin/products/page.tsx` |
| Import | `client/src/app/(withLayout)/admin/product-importer/page.tsx` |

## API
`/products`, `/products/categories`, `/products/import*` : voir la [référence de l'API](../api.md#produits--products).

## Règles métier
- `slug` généré depuis le nom (sans accents ni ponctuation) ; un doublon donne 409.
- `oldPrice` doit être supérieur à `price` ; retirer `oldPrice` termine la promotion.
- La catégorie doit exister et être active.
- Images :
  - fichiers : JPEG, PNG, WebP, GIF ou AVIF, 5 Mo maximum ;
  - liens : `http(s)` seulement (les liens `javascript:` et `data:` sont refusés) ;
  - les images distantes de l'import sont **copiées** dans Cloudinary, jamais liées directement ;
  - une image remplacée ou supprimée est effacée de Cloudinary seulement si elle n'est plus utilisée nulle part.
- Doublons à l'import : même nom normalisé, même slug, ou même marque et modèle. « Autoriser quand même » est possible.

## Sécurité
Toutes ces routes sont réservées au staff. Cloudinary n'efface que les fichiers du compte DONE TECH.

## Tests
- `api/test/content.test.cjs`, `api/test/uploads.test.cjs` (import, doublons, images, catégories).
- `client/src/__tests__/techApi.test.ts` (recherche, CSV, fiche générée).

## Fichiers clés
- `api/src/app/modules/products/` (`products.service.ts`, `products.import.ts`, `products.validation.ts`)
- `api/src/helpers/uploadHelper.ts`, `api/src/shared/imageCleanup.ts`
- `client/src/utils/techApi.ts`

## Limites et pistes
- Pas de variantes (couleur, capacité) : chaque variante est un produit.
- Pas d'historique des changements de prix ou de stock.
