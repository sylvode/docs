---
title: Installation
description: Installer Sylvode avec Docker Compose (scripts/start.sh), avec Podman, ou en compilant les binaires Rust et le frontend SvelteKit depuis les sources.
---

# Installation

Sylvode peut être installé avec Docker Compose via `scripts/start.sh`, avec Podman, ou depuis les sources. La voie compose est le moyen le plus rapide d'obtenir une instance complète.

::: tip Recommandé
`scripts/start.sh` génère la configuration, compile les binaires release et démarre tous les services (PostgreSQL, API, worker, serveur MCP, frontend) avec `docker compose`.
:::

## Prérequis {#prerequisites}

| Exigence | Nécessaire pour | Notes |
|-------------|------------|-------|
| Docker avec le plugin `docker compose`, ou Podman | Installation compose | `scripts/start.sh` appelle `docker compose` |
| Chaîne d'outils Rust | Installation compose et build depuis les sources | `scripts/start.sh` exécute `cargo build --workspace --release` sur l'hôte, et `Dockerfile.prebuilt` copie ces binaires dans les images. `rust-toolchain.toml` fixe Rust 1.97.1 |
| Python 3 avec `tomllib` (3.11+) | Installation compose | `scripts/start.sh` s'en sert pour valider les fichiers générés |
| `curl` | Installation compose | Sert à attendre que les services répondent |
| Bun | Build du frontend depuis les sources | L'image compose du frontend se construit avec Bun à l'intérieur du conteneur |
| PostgreSQL 16 | Build depuis les sources | La pile compose exécute l'image `postgres:16` |

## Méthode 1 : Docker Compose (recommandé) {#method-1-docker-compose-recommended}

Clonez le dépôt et lancez le script de démarrage :

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

À son premier lancement, le script :

1. Crée `.env` à partir de `.env.example` avec un `POSTGRES_PASSWORD` aléatoire. Ce fichier n'est lu que par `docker compose` et par l'image PostgreSQL.
2. Génère `config/sylvode.compose.toml` (lu par l'API et le worker) et `config/sylvode.compose.mcp.toml` (lu par le serveur MCP) avec des secrets d'initialisation locaux aléatoires, sans les afficher.
3. Valide les deux fichiers ainsi que `.env`.
4. Compile les binaires release et exécute `docker compose up -d --build`.
5. Attend que l'API, le serveur MCP et le frontend répondent, puis affiche leurs URL.

Les fichiers générés contiennent de vrais secrets : remplacez les valeurs d'initialisation avant toute utilisation en production et ne les commitez jamais.

Le fichier compose définit les services suivants :

| Service | Port publié | Description |
|---------|----------------|-------------|
| `postgres` | aucun (réseau compose uniquement) | PostgreSQL 16 ; base de données et rôle `openpr` |
| `api` | `8081` (port du conteneur `8080`) | API REST |
| `worker` | aucun | Pipelines en arrière-plan |
| `mcp-server` | `8090` | Serveur MCP, transport HTTP |
| `frontend` | `3000` (port du conteneur `80`) | Interface web sur nginx ; fait office de proxy de `/api` vers l'API |
| `webhook` | `9090`, uniquement avec le profil `connectors` | Récepteur [Sylvode Webhook](/fr/sylvode-webhook/) facultatif |

Les ports sont publiés sur `127.0.0.1`, sauf indication contraire de `SYLVODE_BIND_HOST` ; voir [Configuration](../configuration/#docker-compose-variables) pour les variables compose.

Vérifiez les services :

```bash
docker compose ps
```

Le script accepte également l'une des options suivantes :

| Option | Effet |
|--------|--------|
| `--check-config` | Génère les fichiers manquants, valide les fichiers de configuration et `.env`, puis quitte sans rien démarrer |
| `--pull` | Exécute `docker compose pull` avant la compilation |
| `--no-build` | Ignore `cargo build` et utilise les binaires déjà présents dans `target/release` (`api`, `worker`, `mcp-server`) |

::: warning Premier compte
L'interface web n'a pas de page d'inscription. Le premier compte est créé avec `POST /api/v1/auth/register` tant que la base de données ne contient aucun utilisateur, et il devient l'administrateur système. Faites-le avant que l'API ne soit accessible à d'autres personnes ; voir le [Démarrage rapide](./quickstart).
:::

## Méthode 2 : Podman

`scripts/start.sh` exécute `docker compose` ; sur un hôte Podman, fournissez donc une commande `docker` qui pilote Podman (par exemple le paquet de compatibilité `podman-docker`), accompagnée d'un fournisseur compose. Avec podman-compose, définir `SYLVODE_COMPOSE_STAGED=1` fait compiler le script une seule fois, puis démarrer les services un par un dans l'ordre de leurs dépendances :

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS dans le conteneur du frontend
Le nginx du frontend résout le service `api` au moment de la requête. Son résolveur est écrit au démarrage du conteneur à partir du propre `/etc/resolv.conf` du conteneur : il fonctionne donc sur les réseaux Docker comme Podman sans modifier l'image.
:::

Avec Podman en mode rootless, `scripts/start.sh` avertit lorsque `./uploads` n'appartient pas à l'uid 1000 à l'intérieur du conteneur et affiche la commande `podman unshare chown` qui corrige le problème.

## Méthode 3 : compiler depuis les sources

### Backend

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

Les binaires sont placés dans `target/release/` :

- `api` -- serveur API REST
- `worker` -- worker en arrière-plan
- `mcp-server` -- serveur MCP (et ancien nom de la CLI)
- `sylvode` -- l'outil en ligne de commande
- `list-tools` -- affiche le registre des outils MCP

### Base de données

`scripts/dev-up.sh` ne démarre que le service PostgreSQL de compose et le publie sur `127.0.0.1:5432`. Vous pouvez aussi utiliser votre propre PostgreSQL 16 avec une base de données et un rôle nommés `openpr`.

Les fichiers SQL de `migrations/` sont compilés dans le binaire de l'API, qui applique au démarrage, dans l'ordre, ceux qui manquent. Aucune étape de migration manuelle n'est nécessaire.

### Configuration

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Définissez au minimum `database.url` et `auth.jwt_secret` pour l'API et le worker, ainsi que la section `[mcp]` pour le serveur MCP. Une exécution côté hôte atteint PostgreSQL par le port publié : `database.url` doit donc désigner `localhost`, et non le nom d'hôte compose `postgres`. Voir la [Référence de configuration](../configuration/).

### Frontend

```bash
cd frontend
bun install
bun run build
```

Le résultat du build est une application monopage statique dans `frontend/build/`. Servez-la avec un serveur web qui fait aussi office de proxy de `/api` vers l'API, comme le fait le `frontend/nginx.conf` fourni.

### Démarrer les services

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` est facultatif : chaque binaire cherche `config/sylvode.toml` relativement à son répertoire de travail.

## Vérifier l'installation

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

Ouvrez ensuite `http://localhost:3000` dans votre navigateur.

## Désinstallation

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### Build depuis les sources

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## Étapes suivantes

- [Démarrage rapide](./quickstart) -- Créer le premier administrateur, espace de travail et projet
- [Déploiement Docker](../deployment/docker) -- La pile compose en détail
- [Déploiement en production](../deployment/production) -- Proxy inverse, secrets et sauvegardes
