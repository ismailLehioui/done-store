# Modèle de données

La référence est `api/prisma/schema.prisma`. Ce document explique **à quoi sert** chaque table.

```mermaid
erDiagram
    User ||--o{ Service : "demande"
    User ||--o{ Reviews : "écrit"
    User ||--o{ Blogs : "publie"
    User ||--o{ CartItem : "panier"
    User ||--o{ Favorite : "favoris"
    User |o--o{ ShopOrder : "commande (ou invité)"
    Service ||--o{ Order : "facture"
    ProductCategory ||--o{ Product : "contient"
    Product ||--o{ CartItem : ""
    Product ||--o{ Favorite : ""
    Product |o--o{ ShopOrderItem : "copié dans"
    ShopOrder ||--|{ ShopOrderItem : "lignes"
```

## Deux mondes distincts

| | Réparation | Boutique |
|---|---|---|
| Demande | `Service` (appareil, panne, rendez-vous) | `ShopOrder` (adresse, articles) |
| Montant | `Order` = **facture de réparation** (entiers) | `ShopOrder.total` (Decimal, DT) |
| Paiement | en boutique ; l'admin clique « Marquer payée » | à la livraison, en espèces |

> ⚠️ Le nom `Order` est historique : c'est une **facture de réparation**, pas une commande de la boutique.

## Tables

### Comptes
| Table | Rôle | Points clés |
|---|---|---|
| `User` | compte | `role` : `customer` / `admin` / `super_admin`. `email` unique. `password` chiffré avec bcrypt, jamais renvoyé |

### Réparations
| Table | Rôle | Points clés |
|---|---|---|
| `Service` | demande de réparation (et rendez-vous via `appointment_date`) | `status` (voir ci-dessous), `isPaid`, `isReady`, `isFixed`, photo `img` |
| `Order` | facture d'une réparation | `hardware + software + technician_bill = totalAmount` (calculé par l'API), `isPaid` |

Statuts d'une réparation (`ServiceStatus`) :
- `scheduled` (par défaut), `in_progress`, `awaiting_parts`, `on_hold`, `assignToTechnican` ;
- `payment_pending` : facture créée ;
- `ready_for_pickup`, `fixed`, `completed`, `dispatched`.

Passer à `completed` met aussi `isReady` et `isFixed` à vrai.

### Boutique
| Table | Rôle | Points clés |
|---|---|---|
| `ProductCategory` | catégorie | `slug` unique ; `isActive = false` cache la catégorie et ses produits |
| `Product` | produit | `price` = prix payé ; `oldPrice` = prix barré (promo), qui doit être supérieur à `price` ; `promoEndsAt` ; `stock` ; `images` (8 maximum) ; `isPublished` |
| `CartItem`, `Favorite` | panier et favoris enregistrés d'un compte | un seul élément par couple (compte, produit) ; les produits non publiés sont ignorés |
| `ShopOrder` | commande livrée | numéro lisible `orderNumber` (affiché `DT-` + 1000 + n) ; coordonnées ; `subtotal`, `shippingFee`, `total` ; `paymentMethod = cash_on_delivery` ; `status` ; `userId` vide pour un invité |
| `ShopOrderItem` | ligne de commande | **copie** du nom, de l'image et du prix au moment de l'achat (`productId` devient vide si le produit est supprimé) |

Statuts d'une commande (`ShopOrderStatus`) :

```mermaid
stateDiagram-v2
    [*] --> pending : commande passée
    pending --> confirmed : appel au client
    confirmed --> shipped
    shipped --> delivered
    pending --> cancelled
    confirmed --> cancelled
    shipped --> cancelled
    cancelled --> [*] : stock remis en vente, statut figé
```

### Contenu
| Table | Rôle | Points clés |
|---|---|---|
| `Announcement` | bannière ou diapositive | `placement` : `slider` (carrousel d'accueil) ou bandeau de section ; `ctaLink` interne (`/…`) ou `http(s)` ; `sortOrder` |
| `Blogs` | article | auteur = compte admin qui publie |
| `Reviews` | avis client (« témoignages ») | titre (120 caractères maximum) et texte (2000 maximum) ; auteur = compte connecté |

## Règles garanties par la base ou l'API
- Le stock ne devient jamais négatif : la réservation est une mise à jour conditionnelle (`stock >= quantité`) dans une transaction.
- Un prix de commande vient toujours de `Product.price` au moment de la commande.
- Une catégorie qui contient des produits ne peut pas être supprimée (`onDelete: Restrict` et contrôle 409).
- Supprimer un compte supprime son panier et ses favoris (`Cascade`), mais garde ses commandes (`SetNull`).
- Une image Cloudinary remplacée ou supprimée est effacée seulement si plus rien ne l'utilise (`shared/imageCleanup.ts`).

## Changer le schéma
1. Modifier `api/prisma/schema.prisma`.
2. En local : `npx prisma db push` (régénère aussi le client Prisma).
3. En production : lancer la même commande depuis `api/`, avec `DATABASE_PROD_URL` pointant sur Render, **avant** de déployer le code qui utilise les nouveaux champs.
4. Mettre à jour ce document.
