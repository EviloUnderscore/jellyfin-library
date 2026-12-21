# jellyfin-library

Catalogue privé de la médiathèque Jellyfin (library.evilo.eu) : connexion par compte Jellyfin, demandes de films et séries avec votes, soirées film avec votes.

## Stack

- `client/` : Angular 22, TypeScript 6.0
- `server/` : Node 24, Fastify 5, TypeScript 6.0
- Postgres 16
- Connexion : identifiants Jellyfin vérifiés par le serveur, session en cookie httpOnly. Le mot de passe n'est jamais stocké.

## Fonctionnement

- Le catalogue vient de `data.js` et `img/`, produits sur le NAS par `/volume1/Medias/scripts/generate_library.py` (`~/docker/library/update.sh`). Le serveur relit `data.js` dès qu'il change (vérification toutes les 60 s) et le range dans Postgres.
- Les affiches passent par `/api/images/`, réservé aux personnes connectées.
- Les demandes cherchent sur TMDB. Une demande passe à « disponible » toute seule quand le titre arrive dans le catalogue.
- Un admin crée une soirée film. Chacun y propose des titres du catalogue et vote. L'organisateur clôt le vote et le titre qui a le plus de voix gagne ; en cas d'égalité, c'est celui proposé en premier.

## Rôles

| Rôle | Qui | Droits en plus |
|------|-----|----------------|
| Membre | Tout compte Jellyfin actif | Catalogue, demandes, propositions et votes dans les soirées |
| Admin | Admins Jellyfin, ou membres nommés par un super admin | Création et gestion des soirées, état technique des fichiers, refus de demandes |
| Super admin | Noms listés dans `SUPERADMINS` (par défaut `evilo`) | Page Utilisateurs : nommer ou retirer des admins |

Un compte apparaît dans la page Utilisateurs après sa première connexion.

## Démarrer en local

```bash
cp .env.example .env
make install
make catalog-pull
make db-start
make server-start
make client-start
```

Le site tourne sur http://localhost:4200, l'API sur http://localhost:3000. Les migrations SQL de `server/migrations/` s'appliquent au démarrage du serveur. `make catalog-pull` copie le catalogue du NAS dans `.dev-catalog/`.

## Déploiement sur le NAS

Première installation :

```bash
ssh evilo-nas
git clone git@github-evilo:EviloUnderscore/jellyfin-library.git ~/docker/jellyfin-library
cd ~/docker/jellyfin-library
cp .env.prod.example .env
```

Remplir `.env` (`DB_PASSWORD`, `TMDB_API_KEY`), puis :

```bash
docker run --rm -v "$PWD/client:/app" -w /app node:24-alpine sh -c "npm ci && npx ng build"
docker compose -f ~/docker/library/docker-compose.yml down
docker compose -f docker-compose.prod.yml up -d --build
```

Le site écoute sur le port 8097, comme l'ancienne page statique : le bloc `library.evilo.eu` du Caddy principal reste inchangé. `~/docker/library/update.sh` sert toujours à régénérer `data.js` et les images ; son conteneur nginx n'est plus utilisé.

Mise à jour :

```bash
cd ~/docker/jellyfin-library
git pull
docker run --rm -v "$PWD/client:/app" -w /app node:24-alpine sh -c "npm ci && npx ng build"
docker compose -f docker-compose.prod.yml up -d --build
```
