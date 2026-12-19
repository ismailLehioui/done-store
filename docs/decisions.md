# Décisions techniques

Journal des choix importants : pourquoi le projet est construit ainsi.
Ajoutez une entrée à chaque décision qui engage la suite.

| # | Date | Décision | Raison | Conséquences |
|---|---|---|---|---|
| 1 | 2026-12 | **Paiement à la livraison** pour la boutique ; **Stripe retiré** | Stripe ne sert pas les commerçants tunisiens ; les clients en Tunisie paient surtout à la livraison | Aucune donnée bancaire traitée. Paiement en ligne prévu avec **Konnect** (webhook signé obligatoire) |
| 2 | 2026-12 | Réparations **payées en boutique** ; l'admin clique « Marquer payée » | Le client vient récupérer son appareil ; un paiement en ligne n'apporte rien ici | `PATCH /order/:id/paid` réservé au staff |
| 3 | 2026-12 | Livraison **7 DT fixe**, sans gratuité | Simple et lisible | Modifiable avec `SHIPPING_FEE_TND` (API) et `SHIPPING_FEE` (client) : changer les deux |
| 4 | 2026-12 | **Prix et stock gérés uniquement par l'API**, réservation du stock en transaction | Le navigateur peut être modifié ; deux clients ne doivent pas acheter le dernier article | `ShopOrderItem` copie le prix d'achat |
| 5 | 2026-12 | **Rôle relu en base à chaque requête** | Un admin retiré ou un compte supprimé doit perdre l'accès immédiatement | Une requête légère de plus par appel authentifié |
| 6 | 2026-12 | `prisma db push` plutôt que des migrations | Projet géré par une seule personne, base unique | Lancer `db push` sur Render avant chaque déploiement qui change le schéma. Passer aux migrations si l'équipe grandit |
| 7 | 2026-12 | Bootstrap remplacé par un **sous-ensemble CSS** ; police **Inter** partout | Performance (environ 190 Ko → 21 Ko) et cohérence visuelle | Ajouter une classe Bootstrap demande de régénérer `styles/bootstrap-subset.css` |
| 8 | 2026-12 | **Tests HTTP avec Prisma et Cloudinary simulés** (`node:test`) ; Vitest côté client | Tests rapides, sans base ni compte réel, lancés à chaque changement | Couverture : environ 98 % (API), 99 % (logique du client). Les pages ne sont pas testées automatiquement |
| 9 | 2026-12 | Import produits : **TechAPI interrogé dans le navigateur**, images copiées dans Cloudinary | Le plan gratuit de Render ne doit pas télécharger le jeu de données ; pas de liens directs vers d'autres sites | Seules les images sous licence sont proposées par défaut |
| 10 | 2026-12 | Route `/health` sans accès à la base + ping externe | Le plan gratuit de Render met l'API en veille après 15 minutes | Voir `api/KEEP-ALIVE.md` |
