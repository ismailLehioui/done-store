# Design : tokens CSS

Les couleurs, rayons et ombres du site sont centralisés dans des **variables CSS** (tokens).
Pour changer l'apparence du site, on modifie la valeur d'un token, pas les fichiers des composants.

## Où sont-ils ?
| Fichier | Rôle |
|---|---|
| `client/src/app/globals.css` (bloc `:root`) | source de vérité, utilisée par tous les `*.module.css` et les styles inline |
| `client/src/styles/theme.ts` | copie des valeurs pour le JavaScript (thème Ant Design du dashboard), qui ne peut pas lire les variables CSS |

Les deux fichiers doivent rester synchronisés.

## Couleurs
| Token | Valeur | Usage |
|---|---|---|
| `--color-primary` | `#ffc400` | accent or : badges, surlignages |
| `--color-primary-hover` | `#ffd84d` | survol de l'accent |
| `--color-primary-active` | `#d7a900` | accent appuyé / plus foncé |
| `--color-primary-text` | `#947000` | or lisible sur fond clair (liens, libellés) |
| `--color-primary-text-strong` | `#705500` | or foncé |
| `--color-primary-soft` | `#fff6d6` | fond or clair |
| `--color-primary-softer` | `#fffbeb` | fond or très clair, survol de ligne |
| `--color-primary-light` | `#ffe9a8` | remplissage or clair, badges |
| `--color-primary-border` | `#d7bd56` | bordure or |
| `--color-text` | `#171717` | texte principal, boutons noirs |
| `--color-text-strong` | `#111111` | noir le plus profond |
| `--color-text-secondary` | `#4a4740` | texte secondaire |
| `--color-text-muted` | `#6b685f` | texte atténué |
| `--color-text-subtle` | `#8a8780` | aides, légendes, icônes |
| `--color-on-dark` | `#ffffff` | texte sur fond sombre |
| `--color-surface` | `#ffffff` | cartes, panneaux, champs |
| `--color-bg` | `#f8f7f4` | fond de page |
| `--color-bg-alt` | `#f4f3ef` | fond alternatif, survol |
| `--color-border` | `#e4e0d7` | bordure par défaut |
| `--color-border-soft` | `#ece8de` | bordure légère |
| `--color-border-subtle` | `#efede6` | bordure très légère, séparateurs |
| `--color-border-neutral` | `#d9d9d9` | bordure grise des champs |
| `--color-divider` | `#eeeeee` | séparateur gris neutre |
| `--color-header-bg` | `rgba(255, 255, 255, 0.97)` | fond du header |
| `--color-footer-bg` | `#f7f6f2` | fond du footer |
| `--color-success` | `#2f7d4b` | succès |
| `--color-success-border` | `#b7eb8f` | bordure succès |
| `--color-error` | `#d6332a` | erreur, action destructive |
| `--color-error-soft` | `#fff5f4` | fond d'erreur |
| `--color-error-border` | `#f3c2c2` | bordure d'erreur |
| `--color-warning` | `#c99b00` | avertissement |
| `--color-info` | `#1d3557` | info, accent bleu foncé |
| `--color-danger` | `#c83341` | rouge fort (carte d'alerte du dashboard) |
| `--color-danger-light` | `#e95a64` | rouge clair (début de dégradé) |
| `--color-banner-bg` | `#3f4152` | fond sombre des bannières de section |

## Rayons et ombres
| Token | Valeur |
|---|---|
| `--radius-sm` / `--radius-md` / `--radius-lg` / `--radius-xl` / `--radius-pill` | 8px / 10px / 14px / 18px / 999px |
| `--shadow-sm` | `0 1px 6px rgb(0 0 0 / 10%)` |
| `--shadow-md` | `0 2px 10px rgb(0 0 0 / 12%)` |
| `--focus-ring` | `0 0 0 3px rgb(23 23 23 / 8%)` |

## Règles
- Dans un nouveau style, utiliser `var(--token)` ; ne pas écrire de couleur en dur si un token convient.
- Nommer un nouveau token par son **rôle** (`--color-…-bg`), jamais par sa couleur (`--gold`).
- Ajouter le token dans `:root`, et dans `theme.ts` s'il sert à Ant Design.

## Encore en dur (volontairement)
Les nuances proches d'un token ont été fusionnées dans ce token (écart de teinte faible, peu visible) pour garder une seule palette.
Aucune couleur hexadécimale ne reste en dur dans les `*.module.css`. Restent en dur :
- les `rgba(...)` de transparence (ombres, voiles), qui dépendent de leur contexte ;
- `client/src/styles/bootstrap-subset.css` : extrait de Bootstrap, non modifié ;
- les graphiques (`BarChart.tsx`, `PieChart.tsx`), dessinés dans un `canvas` qui ne lit pas les variables CSS, et la barre de progression de l'import produits (`strokeColor`).
