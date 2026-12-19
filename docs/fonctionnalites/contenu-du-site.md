# Contenu du site

**Statut** : en service

## Objectif
Permettre à l'équipe de faire vivre la page d'accueil et le blog sans toucher au code, et aux clients de laisser un avis.

## Annonces (carrousel et bandeaux)
- Page admin : `(withLayout)/admin/announcements`.
- Emplacements (`placement`) :
  - `slider` : carrousel d'accueil, chargé côté serveur pour un affichage rapide (`client/src/lib/serverApi.ts`, cache de 60 s) ;
  - bandeaux de section : `weekly-offers`, `flash-sale`, `new-arrivals`.
- Champs : titre, sous-titre, badge, image (obligatoire), texte et lien du bouton, ordre, activation.
- Le lien du bouton doit commencer par `/` ou `http(s)://`.
- API : `/announcements` ([référence](../api.md#contenu)). Code : `api/src/app/modules/announcements/`.

## Blog
- Pages : `(homepageLayout)/blog`, `blog/[id]` ; admin : `(withLayout)/admin/blog` (`create`, `edit/[id]`).
- Seuls le titre, le texte et la photo viennent du formulaire ; l'auteur est l'admin connecté.
- Code : `api/src/app/modules/blog/`.

## Avis clients (« témoignages »)
- Client : `(withLayout)/customer/testimonials` (créer, modifier, supprimer ses avis).
- Admin : `(withLayout)/admin/testimonials`.
- Affichés sur l'accueil.
- Règles :
  - titre de 120 caractères au maximum, texte de 2000 ;
  - l'auteur est le compte connecté ;
  - un client ne modifie que ses propres avis.
- Code : `api/src/app/modules/reviews/`.

## Pages d'information
`/home`, `/about`, `/contact` (carte, téléphone, WhatsApp), `/cgv`.
Les coordonnées viennent de `client/src/constants/store.ts` et `client/src/constants/shop.ts`.

## Tests
- `api/test/content.test.cjs` : annonces, liens `javascript:` refusés, nettoyage des images, blog.
- `api/test/more.test.cjs` : avis, photos.
