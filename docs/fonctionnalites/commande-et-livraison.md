# Commande et livraison

**Statut** : en service (paiement à la livraison) · paiement en ligne prévu plus tard (Konnect)

## Objectif
Permettre de commander en ligne, avec ou sans compte, et de payer en espèces à la livraison partout en Tunisie.

## Parcours
```mermaid
flowchart LR
    P[Panier] --> C[/checkout/]
    C -->|Confirmer la commande| A[API : prix + stock]
    A -->|201| OK[Confirmation DT-1001]
    A -->|400 / 409| E[Message d'erreur sur la page]
    OK --> T[L'équipe appelle le client]
    T --> S[Statut : Confirmée → Expédiée → Livrée]
```

1. `/checkout` (mise en page minimale, sans menu) :
   - **Contact** : téléphone obligatoire, e-mail facultatif (pré-rempli si connecté) ;
   - **Livraison** : prénom, nom, adresse, ville, gouvernorat (24), code postal ;
   - **Expédition** : livraison à domicile, 7 DT ;
   - **Paiement** : à la livraison ; aucune donnée bancaire demandée ;
   - note facultative, case **CGV** obligatoire.
2. Le récapitulatif (à droite, ou replié sur mobile) montre les articles, le sous-total, la livraison et le total.
3. Après validation : le panier est vidé et la page affiche le numéro de commande, le récapitulatif et l'adresse.
4. L'équipe traite la commande dans **Admin → Commandes boutique** : appel, puis changement de statut.

## Pages (client)
| Page | Fichier | Qui |
|---|---|---|
| Commande | `client/src/app/checkout/page.tsx` (+ `checkout.module.css`, `layout.tsx`) | tous |
| CGV | `client/src/app/(homepageLayout)/cgv/page.tsx` | tous |
| Commandes boutique | `client/src/app/(withLayout)/admin/shop-orders/page.tsx` | staff |

## API
`/shop-orders/*` : voir la [référence de l'API](../api.md#commandes-boutique--shop-orders).

## Données
`ShopOrder` et `ShopOrderItem` : voir le [modèle de données](../modele-de-donnees.md#boutique).

## Règles métier
- **Prix** : relus en base (`Product.price`) ; tout prix ou total envoyé par le navigateur est ignoré.
- **Livraison** : 7 DT par commande, sans seuil de gratuité (`SHIPPING_FEE_TND`, `client/src/constants/shop.ts`).
- **Stock** : réservé dans la même transaction que la commande (409 « Stock insuffisant… il en reste N »). Deux lignes du même produit sont fusionnées.
- **Téléphone** : tunisien à 8 chiffres ; `+216`, `00216` et les espaces sont acceptés puis retirés.
- **Limites** : 20 lignes, 10 exemplaires par ligne, 10 commandes par heure et par adresse IP.
- **Annulation** : remet le stock en vente ; une commande annulée ne peut plus changer de statut.
- **Historique** : chaque ligne copie le nom, l'image et le prix ; supprimer un produit plus tard ne modifie pas la commande.

## Sécurité
- Commande possible en invité (`optionalAuth`) ; si connecté, la commande est liée au compte (un `userId` envoyé par le navigateur est ignoré).
- Liste, détail et changement de statut : staff uniquement.

## Tests
- `api/test/shopOrders.test.cjs` (29 tests) : prix venant de la base, stock, fusion des lignes, 15 cas de formulaire invalide, limite de requêtes, annulation.
- `client/src/__tests__/shopConstants.test.ts`.

## Fichiers clés
- `api/src/app/modules/shopOrders/` (`constant`, `validation`, `service`, `controller`, `route`)
- `client/src/redux/api/shopOrdersApi.ts`, `client/src/constants/shop.ts`

## Limites et pistes
- **Paiement en ligne** : Konnect (cartes tunisiennes, e-DINAR, Flouci), une fois le compte marchand ouvert.
  - Ajouter `paymentMethod = konnect` et un statut `paid`.
  - Valider le paiement par webhook signé, jamais par la page de retour.
- Pas encore de confirmation par SMS ou e-mail, ni de page « Mes commandes » côté client (`GET /shop-orders/mine` est prêt).
- Les CGV sont un modèle : à faire valider (droit de rétractation, garantie).
