# Tableau de bord

**Statut** : en service

## Objectif
Donner à l'équipe une vue rapide de l'activité.

## Contenu (`admin/dashboard`)
- **Chiffre d'affaires** des factures payées : mois en cours, mois précédent, année ; montant et nombre de factures impayées.
- **Réparations** : terminées (`completed`, `fixed`, `dispatched`), en cours, nouvelles ce mois-ci, 5 dernières.
- **Clients** : total et nouveaux ce mois-ci.
- **Produits** : publiés, en rupture.
- **6 derniers mois** : chiffre d'affaires et nombre de réparations par mois (les mois vides apparaissent à 0).
- **Répartition** par statut et par appareil : les 4 principaux + « Autres », sans distinction de majuscules.

## API
`GET /stats/dashboard` (staff). Code : `api/src/app/modules/stats/stats.service.ts`.

## Tests
`api/test/content.test.cjs` (« dashboard… »).

## Limites et pistes
- Les ventes de la boutique (`ShopOrder`) ne sont pas encore dans le chiffre d'affaires : à ajouter (commandes livrées).
