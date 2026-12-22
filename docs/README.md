# Documentation technique — DONE TECH

Cette documentation explique **comment le site fonctionne**, sans avoir à parcourir tout le code.
Commencez par l'architecture, puis ouvrez la fiche de la fonctionnalité qui vous intéresse.

| Document | Contenu |
|---|---|
| [Architecture](architecture.md) | vue d'ensemble, chemin d'une requête, authentification, conventions |
| [Design](design.md) | tokens CSS : couleurs, rayons, ombres |
| [Modèle de données](modele-de-donnees.md) | tables, relations, statuts, règles stockées en base |
| [Référence de l'API](api.md) | toutes les routes, le rôle requis et ce qu'elles font |
| [Fonctionnalités](fonctionnalites/) | une fiche par fonctionnalité (parcours, pages, API, règles, tests) |
| [Ajouter une fonctionnalité](ajouter-une-fonctionnalite.md) | marche à suivre et liste de contrôle |
| [Décisions](decisions.md) | choix techniques importants et leurs raisons |

## Fiches fonctionnelles

| Fiche | En une phrase |
|---|---|
| [Comptes et connexion](fonctionnalites/comptes-et-connexion.md) | inscription, connexion e-mail ou Google, rôles, équipe |
| [Réparations et factures](fonctionnalites/reparations-et-factures.md) | demande de réparation, suivi, facture payée en boutique |
| [Catalogue et panier](fonctionnalites/catalogue-et-panier.md) | boutique, filtres, promotions, panier et favoris |
| [Commande et livraison](fonctionnalites/commande-et-livraison.md) | `/checkout`, paiement à la livraison, suivi admin, CGV |
| [Gestion des produits](fonctionnalites/gestion-des-produits.md) | produits, catégories, images, import TechAPI / CSV |
| [Contenu du site](fonctionnalites/contenu-du-site.md) | annonces, blog, avis clients, contact |
| [Tableau de bord](fonctionnalites/tableau-de-bord.md) | statistiques de l'équipe |

## Règle d'or

Quand une fonctionnalité change, mettez à jour **sa fiche dans le même commit**.
Une documentation fausse est pire qu'une documentation absente.
