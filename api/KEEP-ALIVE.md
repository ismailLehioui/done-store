# Garder l'API éveillée (Render, plan gratuit)

## Pourquoi
Sur le plan gratuit, Render met l'API en veille après 15 minutes sans visite.
Le visiteur suivant attend alors environ 15 secondes que le serveur redémarre.
Un service externe gratuit appelle `/health` toutes les 10 minutes pour l'en empêcher.

## Ce qui est en place
- Route : `GET https://done-tech-api.onrender.com/health` → `{ "ok": true }`
  - Code : `api/src/app.ts` (bloc commenté « Keep-alive ping »).
  - Elle ne touche **pas** la base de données : chaque ping ne coûte presque rien.
- Service de ping (à configurer une fois) : cron-job.org ou UptimeRobot.
  - URL : `https://done-tech-api.onrender.com/health`
  - Intervalle : 10 minutes (moins de 15).

## Limite à surveiller
Les web services gratuits de Render partagent **750 heures par mois** (24 h/24 ≈ 744 h).
Ça suffit pour **un seul** web service gratuit gardé éveillé.
La base PostgreSQL est un service Render à part : elle ne compte pas dans ces 750 heures
(vérifier aussi la date d'expiration de la base gratuite dans le tableau de bord Render).

## Si l'API passe au plan payant (Starter ou plus)
Le plan payant ne se met jamais en veille : le ping devient inutile.
1. Supprimer le moniteur sur cron-job.org / UptimeRobot.
2. Optionnel : retirer la route `/health` dans `api/src/app.ts`.
   On peut aussi la garder : elle sert de « Health Check Path » dans les réglages Render
   (Render vérifie que l'API répond avant de basculer sur un nouveau déploiement).
3. Supprimer ce fichier.

Passer seulement la **base de données** au plan payant ne change rien :
c'est l'**API** (web service) qui se met en veille, donc le ping reste nécessaire
tant que l'API est sur le plan gratuit.
