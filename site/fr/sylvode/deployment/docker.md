---
title: Déploiement Docker
description: "Déployer Sylvode avec Docker Compose ou Podman : services, fichiers de configuration, ports, volumes, vérifications de santé et opérations courantes du docker-compose.yml fourni."
---

# Déploiement Docker

Sylvode fournit un `docker-compose.yml` qui exécute PostgreSQL, l'API, le worker, le serveur MCP et le frontend. `scripts/start.sh` prépare tout ce dont il a besoin, puis le démarre.

## Démarrage rapide

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

Au premier lancement, le script écrit `.env` ainsi que les deux fichiers de configuration `config/sylvode.compose.toml` et `config/sylvode.compose.mcp.toml`, les valide, compile les binaires release sur l'hôte et exécute `docker compose up -d --build`. Voir [Installation](../getting-started/installation#method-1-docker-compose-recommended) pour les détails et [Configuration](../configuration/#docker-compose-files) pour les fichiers.

## Construction des images

Les images `api`, `worker` et `mcp-server` utilisent `Dockerfile.prebuilt`, qui copie un binaire depuis `target/release` sur l'hôte (`APP_BIN`) dans une image d'exécution (`RUNTIME_BASE`, issue de `SYLVODE_RUNTIME_BASE`). L'image d'exécution doit embarquer une glibc au moins aussi récente que celle de l'hôte ; sur les hôtes Debian, `scripts/start.sh` choisit un `debian:<codename>-slim` correspondant et l'enregistre dans `.env`.

L'image `frontend` est construite à partir de `frontend/Dockerfile` avec Bun dans le conteneur de build, puis servie par nginx. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` sert à la place un `frontend/build` existant.

## Architecture des services

```mermaid
graph LR
    subgraph Docker["Compose network openpr-network"]
        PG["postgres<br/>:5432"]
        API["api<br/>:8080"]
        WORKER["worker"]
        MCP["mcp-server<br/>:8090"]
        FE["frontend<br/>nginx :80"]
    end

    API --> PG
    WORKER --> PG
    MCP --> API
    FE -->|"/api"| API

    USER["Browser"] -->|"host :3000"| FE
    AIBOT["AI assistants"] -->|"host :8090"| MCP
    CLIENT["API clients"] -->|"host :8081"| API
```

Les ports indiqués dans les cases sont les ports des conteneurs. Les ports de l'hôte sont publiés sur `${SYLVODE_BIND_HOST:-127.0.0.1}` ; PostgreSQL n'est pas publié.

## Services

### postgres

```yaml
postgres:
  image: postgres:16
  environment:
    POSTGRES_DB: openpr
    POSTGRES_USER: openpr
    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD for PostgreSQL}
  expose:
    - "5432"
  volumes:
    - pgdata:/var/lib/postgresql/data
    - ./migrations:/docker-entrypoint-initdb.d
```

Au premier démarrage d'un volume `pgdata` vide, l'image PostgreSQL initialise la base de données et exécute les fichiers de `migrations/`. L'API applique également toute migration manquante à son démarrage.

### api

```yaml
api:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      RUNTIME_BASE: ${SYLVODE_RUNTIME_BASE:-debian:bookworm-slim}
      APP_BIN: api
  command: ["/app/api", "--config", "/app/config/sylvode.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_API_PORT:-8081}:8080"
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
  depends_on:
    postgres:
      condition: service_healthy
```

Le fichier généré `config/sylvode.compose.toml` définit `bind_addr = "0.0.0.0:8080"`, car le nginx du frontend fait office de proxy vers `api:8080`.

### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Le worker lit le même fichier que l'API et ne publie aucun port.

### mcp-server

```yaml
mcp-server:
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
  depends_on:
    api:
      condition: service_healthy
```

Son fichier ne contient que `[logging]` et `[mcp]`, avec `api_url = "http://api:8080"`. Chaque requête HTTP doit porter le jeton bot propre à l'appelant ; voir [Serveur MCP](../mcp-server/#authentication).

### frontend

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: ${SYLVODE_FRONTEND_DOCKERFILE:-Dockerfile}
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_FRONTEND_PORT:-3000}:80"
  depends_on:
    api:
      condition: service_healthy
```

### webhook (facultatif) {#webhook}

Le service `webhook` exécute un récepteur [Sylvode Webhook](/fr/sylvode-webhook/) et ne démarre qu'avec le profil `connectors` :

```bash
docker compose --profile connectors up -d webhook
```

La définition du service dans `docker-compose.yml` :

```yaml
webhook:
  profiles:
    - connectors
  image: ${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}
  volumes:
    - ${SYLVODE_WEBHOOK_CONFIG:-./config/sylvode-webhook.example.toml}:/etc/sylvode-webhook/config.toml:ro
  command: ["/app/sylvode-webhook", "/etc/sylvode-webhook/config.toml"]
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}:9090"
  restart: unless-stopped
```

`SYLVODE_WEBHOOK_IMAGE` et `SYLVODE_WEBHOOK_CONFIG` remplacent l'image et le fichier de configuration ; `scripts/start.sh` reporte aussi sur elles les anciennes variables `OPENPR_WEBHOOK_IMAGE` et `OPENPR_WEBHOOK_CONFIG`, avec un avertissement de dépréciation.

Le nom d'image `ghcr.io/sylvode/sylvode-webhook` n'existe qu'à partir de la première version de Sylvode Webhook postérieure à 0.3.3. Chacune de ces versions publie aussi l'image sous l'ancien nom d'image, avec le même digest, et l'image contient à la fois `/app/sylvode-webhook` et l'ancien exécutable (voir [Installation](/fr/sylvode-webhook/getting-started/installation)). Tant que cette version n'est pas publiée, démarrer le profil avec les valeurs par défaut échoue au téléchargement de l'image. Pour exécuter une version antérieure, définissez `SYLVODE_WEBHOOK_IMAGE` sur un tag fixé de l'ancienne image et remplacez la `command` du service par l'ancien exécutable, car les images jusqu'à 0.3.3 ne contiennent pas `/app/sylvode-webhook` ; les deux anciens noms figurent dans [Migrer depuis OpenPR](../getting-started/migrating-from-openpr).

Modifiez le fichier de configuration avant de démarrer le service. Son entrée `security.webhook_secrets` est l'espace réservé `replace_with_webhook_secret` et doit être remplacée par le `secret` de l'abonnement webhook créé dans Sylvode. Sylvode Webhook refuse de démarrer avec un secret vide ou avec les espaces réservés de ses propres exemples, mais il ne reconnaît pas celui-ci : démarré sans modification, le service accepte les requêtes signées avec une valeur publiquement connue. L'exemple écoute sur `0.0.0.0:9090` avec `security.allow_unsigned = false`, comme l'exige un conteneur ; avec `allow_unsigned = true` sur cette adresse, qui n'est pas une adresse de loopback, le service refuse de démarrer sauf si `security.allow_unsigned_non_loopback = true` est aussi défini. Une configuration refusée se termine avec le code 1, `restart: unless-stopped` la relance sans cesse, et `docker compose logs webhook` affiche l'erreur. Tous les refus de démarrage figurent dans les [vérifications de mise à niveau](https://github.com/sylvode/sylvode#upgrade-checks) du webhook.

## Volumes

| Volume | Rôle |
|--------|---------|
| `pgdata` | Données PostgreSQL |
| `./uploads` | Fichiers téléversés (`[storage] dir = "/app/uploads"` dans le fichier généré) |
| `./migrations` | Migrations SQL pour la première initialisation de la base de données |
| `./config/*.toml` | Fichiers de configuration, montés en lecture seule |

Les conteneurs s'exécutent avec l'uid 1000 ; `scripts/start.sh` avertit lorsque `./uploads` ou les fichiers de configuration appartiennent à un autre uid.

## Vérifications de santé

| Service | Vérification | Intervalle |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

## Opérations courantes

```bash
# View logs
docker compose logs -f api
docker compose logs -f mcp-server

# Restart a service
docker compose restart api

# Rebuild the binaries and restart
cargo build --workspace --release
docker compose up -d --build api

# Stop all services
docker compose down

# Stop and remove volumes (WARNING: deletes the database)
docker compose down -v

# Open psql in the database container
docker compose exec postgres psql -U openpr -d openpr

# Validate the configuration files without starting anything
bash scripts/start.sh --check-config
```

## Podman

`scripts/start.sh` exécute `docker compose` ; sur un hôte Podman, fournissez une commande `docker` adossée à Podman ainsi qu'un fournisseur compose. Avec podman-compose, `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` construit une seule fois et démarre les services dans l'ordre de leurs dépendances. Le nginx du frontend prend son résolveur DNS dans le `/etc/resolv.conf` du conteneur au démarrage : aucun réglage de résolveur propre à Podman n'est donc nécessaire. Avec Podman en mode rootless, corrigez le propriétaire de `./uploads` avec `podman unshare chown -R 1000:1000 uploads`, comme le suggère `scripts/start.sh`.

## Étapes suivantes

- [Déploiement en production](./production) -- Proxy inverse, HTTPS et sécurité
- [Configuration](../configuration/) -- Le fichier de configuration et les variables compose
- [Dépannage](../troubleshooting/) -- Problèmes courants
