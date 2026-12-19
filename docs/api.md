# Référence de l'API

- Base : `/api/v1` (local : `http://localhost:5051/api/v1`).
- Jeton : en-tête `Authorization: <jwt>`.

Rôles requis :

| Code | Signification |
|---|---|
| — | public |
| C | connecté (tout rôle) |
| S | staff (`admin` ou `super_admin`) |
| SA | `super_admin` |
| ★ | contrôle de propriété : un client ne voit et ne modifie que **ses propres** données |

Réponses :
- succès : `{ sucess, message, meta?, data }` ;
- erreur : `{ sucess: false, message }`.

Codes d'erreur :

| Code | Cas |
|---|---|
| 400 | données invalides |
| 401 | pas connecté ou session expirée |
| 403 | droits insuffisants |
| 404 | introuvable |
| 409 | conflit (doublon, stock insuffisant, statut figé) |
| 417 | échec de l'envoi d'image |
| 429 | trop de requêtes |

## Santé
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/health` (hors `/api/v1`) | — | `{ ok: true }`, sans accès à la base (pour le keep-alive) |

## Authentification — `auth`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| POST | `/auth/login` | — | e-mail et mot de passe → `{ accessToken, user }`. 401 avec un message unique. Limite : 10 essais / 15 min |
| POST | `/auth/google` | — | `{ credential }` Google → crée le compte client si besoin. Limite : 10 / 15 min |
| POST | `/auth/signup` | — | multipart : `data` (JSON nom, e-mail, mot de passe ≥ 6) + `file` (photo, facultatif). Limite : 5 / heure |

## Utilisateurs — `users`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/users` | S | liste paginée (`searchTerm`, `name`, `email`, `page`, `limit`, `sortBy`) |
| GET | `/users/admins` | S | membres de l'équipe |
| GET | `/users/:id` | C ★ | profil |
| PATCH | `/users/:id` | C ★ | multipart `data` + `file`. Nom, adresse, e-mail, mot de passe ; jamais le rôle. Un admin ne modifie pas un autre membre de l'équipe |
| DELETE | `/users/:id` | S | clients seulement ; jamais soi-même ni un membre de l'équipe |
| POST | `/users/team` | SA | `{ email }` → le compte devient admin |
| PATCH | `/users/team/:id/revoke` | SA | l'admin redevient client ; impossible sur soi-même ou un super admin |

## Réparations — `services`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| POST | `/services/create-service` | C | multipart `data` + `file`. Un client ne remplit que appareil, panne, description, date et photo |
| GET | `/services` | C ★ | client : ses demandes. Staff : liste paginée, recherche, filtres `status`, `isPaid`… |
| GET | `/services/:id` | C ★ | détail |
| PATCH | `/services/:id` | C ★ | client : mêmes champs qu'à la création ; staff : tout (`status`, `technician`…) |
| DELETE | `/services/:id` | C ★ | suppression |

## Factures de réparation — `order`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| POST | `/order` | S | `{ serviceId, hardware, software, technician_bill }` → total calculé, réparation passée en `payment_pending` |
| GET | `/order` | C ★ | client : ses factures ; staff : toutes |
| GET | `/order/:id` | C ★ | détail (`null` si aucune) |
| GET | `/order/service/:serviceId` | C ★ | dernière facture d'une réparation (`null` si aucune) |
| PATCH | `/order/:id/paid` | S | marque la facture **et** la réparation payées |
| DELETE | `/order/:id` | S | suppression |

## Produits — `products`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/products` | — | publiés et de catégorie active. Filtres `category`, `condition`, `minPrice`, `maxPrice`, `available`, `onSale`, `searchTerm`, `sortBy` (`createdAt`, `price`, `name`), `limit` ≤ 100 |
| GET | `/products/:slug` | — | produit publié (404 sinon) |
| GET | `/products/:slug/upgrades` | — | 2 modèles supérieurs (même marque et catégorie, en stock, jusqu'à +60 % du prix) |
| GET | `/products/admin` | S | tous les produits, y compris non publiés |
| POST | `/products` | S | multipart `data` + `images[]` |
| PATCH | `/products/:id` | S | modification partielle |
| DELETE | `/products/:id` | S | suppression |
| GET | `/products/categories` | — | catégories actives |
| GET | `/products/categories/admin` | S | toutes les catégories |
| POST / PATCH / DELETE | `/products/categories[/:id]` | S | JSON ou multipart `data` + `image`. Suppression refusée (409) s'il reste des produits |
| POST | `/products/import/duplicates` | S | `{ items[] }` → produits similaires déjà en base |
| POST | `/products/import` | S | jusqu'à 10 produits ; un résultat par produit (`created`, `duplicate` ou `failed`) |
| POST | `/products/import/images` | S | `images[]` → URLs Cloudinary |

## Panier enregistré — `shop`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/shop/me` | C | panier et favoris du compte |
| PUT | `/shop/me` | C | remplace le panier et les favoris (`{ cart[{productId, quantity}], favorites[] }`) |

## Commandes boutique — `shop-orders`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| POST | `/shop-orders` | — (invité ou connecté) | voir les règles ci-dessous. Limite : 10 / heure par adresse |
| GET | `/shop-orders/mine` | C | mes commandes (50 dernières) |
| GET | `/shop-orders` | S | liste paginée, `status`, `searchTerm` (numéro, téléphone, nom, ville) |
| GET | `/shop-orders/:id` | S | détail |
| PATCH | `/shop-orders/:id/status` | S | `{ status }`. `cancelled` remet le stock ; une commande annulée est figée (409) |

Règles de `POST /shop-orders` :
- coordonnées, gouvernorat, `acceptTerms: true` et `items[{productId, quantity ≤ 10}]` (20 lignes maximum) ;
- les prix viennent de la base ; les frais de livraison sont de 7 DT ;
- le stock est réservé (409 si insuffisant).

## Contenu
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/announcements?placement=` | — | annonces actives d'un emplacement (`slider` par défaut) |
| GET | `/announcements/admin` | S | toutes les annonces |
| POST / PATCH / DELETE | `/announcements[/:id]` | S | multipart `data` + `image`. Lien interne ou `http(s)` |
| GET | `/blog`, `/blog/:id` | — | articles (recherche et pagination) |
| POST / PATCH / DELETE | `/blog[/:id]` | S | multipart `data` (titre et texte) + `file` |
| GET | `/reviews`, `/reviews/:id` | — | avis publics |
| GET | `/reviews/my-review` | C | mes avis (staff : tous) |
| POST | `/reviews` | C | `{ title, description }` |
| PATCH / DELETE | `/reviews/:id` | C ★ | modifier ou supprimer son avis |

## Statistiques — `stats`
| Méthode | Route | Rôle | Description |
|---|---|---|---|
| GET | `/stats/dashboard` | S | chiffre d'affaires (mois, mois précédent, année, impayés), réparations, clients, stock, 6 mois, statuts, appareils |
