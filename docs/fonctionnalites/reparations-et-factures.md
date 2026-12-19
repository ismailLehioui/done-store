# Réparations et factures

**Statut** : en service

## Objectif
Le client décrit sa panne et prend rendez-vous ; l'atelier suit la réparation, crée la facture et encaisse en boutique.

## Parcours
1. Le client remplit le formulaire de rendez-vous (`/get-appointment`) : appareil, panne, description, date, photo.
2. Il suit sa demande dans `customer/service-request` et `customer/dashboard`.
3. L'équipe gère la demande dans `admin/service-request` : statut, technicien, dates.
4. Réparation terminée : l'équipe clique **« Créer la facture »** (`admin/generate-payment/[id]`) avec le matériel, le logiciel et la main-d'œuvre. La réparation passe en `payment_pending`.
5. Le client voit « À régler en boutique » ; il paie sur place.
6. L'équipe clique **« Marquer payée »** (`admin/order`) : la facture et la réparation sont marquées payées.

## Pages (client)
| Page | Fichier | Qui |
|---|---|---|
| Rendez-vous | `(homepageLayout)/get-appointment` | client connecté |
| Mes réparations | `(withLayout)/customer/service-request`, `customer/dashboard`, `customer/appointments` | client |
| Mes factures | `(withLayout)/customer/order` | client |
| Demandes | `(withLayout)/admin/service-request` (+ `edit/[id]`), `admin/appointments` | staff |
| Facture | `(withLayout)/admin/generate-payment/[id]`, `admin/order` | staff |

## API
`/services/*` et `/order/*` : voir la [référence de l'API](../api.md#réparations--services).

## Données
`Service` (demande) → `Order` (facture). Statuts : voir le [modèle de données](../modele-de-donnees.md#réparations).

## Règles métier
- Un client ne remplit que appareil, panne, description, date et photo ; le statut, le prix et le paiement sont réservés à l'équipe.
- Le total de la facture est **calculé par l'API** (`hardware + software + technician_bill`, montants négatifs comptés 0).
- Passer une réparation à `completed` met aussi `isReady` et `isFixed` à vrai.
- Aucun paiement en ligne pour les réparations (Stripe a été retiré, voir les [décisions](../decisions.md)).

## Sécurité
- `assertOwnerOrStaff` : un client ne voit, ne modifie et ne supprime que ses demandes et ses factures.
- Création de facture et « Marquer payée » : staff uniquement.

## Tests
`api/test/ownership.test.cjs`, `api/test/more.test.cjs` (filtres, photos, facture, total calculé).

## Fichiers clés
- `api/src/app/modules/service/`, `api/src/app/modules/orders/`
- `client/src/redux/api/serviceApi.ts`, `serviceRequestApi.ts`, `orderApi.ts`

## Limites et pistes
- Pas de notification (SMS, WhatsApp, e-mail) quand le statut change.
- Les montants des factures sont des entiers (pas de millimes).
