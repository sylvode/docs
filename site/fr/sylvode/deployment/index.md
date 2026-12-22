---
title: Deploiement
---

# Deploiement

---

## Déploiement Docker {#docker}

Sylvode fournit un `docker-compose.yml` qui exécute PostgreSQL, l'API, le worker, le serveur MCP et le frontend. `scripts/start.sh` prépare tout ce dont il a besoin, puis le démarre.

### Démarrage rapide

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

Au premier lancement, le script écrit `.env` ainsi que les deux fichiers de configuration `config/sylvode.compose.toml` et `config/sylvode.compose.mcp.toml`, les valide, compile les binaires release sur l'hôte et exécute `docker compose up -d --build`. Voir [Installation](/fr/sylvode/getting-started/installation#method-1-docker-compose-recommended) pour les détails et [Configuration](/fr/sylvode/configuration/#docker-compose-files) pour les fichiers.

### Construction des images

Les images `api`, `worker` et `mcp-server` utilisent `Dockerfile.prebuilt`, qui copie un binaire depuis `target/release` sur l'hôte (`APP_BIN`) dans une image d'exécution (`RUNTIME_BASE`, issue de `SYLVODE_RUNTIME_BASE`). L'image d'exécution doit embarquer une glibc au moins aussi récente que celle de l'hôte ; sur les hôtes Debian, `scripts/start.sh` choisit un `debian:<codename>-slim` correspondant et l'enregistre dans `.env`.

L'image `frontend` est construite à partir de `frontend/Dockerfile` avec Bun dans le conteneur de build, puis servie par nginx. `SYLVODE_FRONTEND_DOCKERFILE=Dockerfile.prebuilt` sert à la place un `frontend/build` existant.

### Architecture des services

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

### Services

#### postgres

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

#### api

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

#### worker

```yaml
worker:
  command: ["/app/worker", "--config", "/app/config/sylvode.toml"]
  volumes:
    - ${SYLVODE_APP_CONFIG_PATH:-./config/sylvode.compose.toml}:/app/config/sylvode.toml:ro
    - ./uploads:/app/uploads
```

Le worker lit le même fichier que l'API et ne publie aucun port.

#### mcp-server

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

Son fichier ne contient que `[logging]` et `[mcp]`, avec `api_url = "http://api:8080"`. Chaque requête HTTP doit porter le jeton bot propre à l'appelant ; voir [Serveur MCP](/fr/sylvode/mcp-server/#authentication).

#### frontend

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

#### webhook (facultatif) {#webhook}

Le service `webhook` exécute un récepteur Sylvode Webhook et ne démarre qu'avec le profil `connectors` :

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

Le nom d'image `ghcr.io/sylvode/sylvode-webhook` n'existe qu'à partir de la première version de Sylvode Webhook postérieure à 0.3.3. Chacune de ces versions publie aussi l'image sous l'ancien nom d'image, avec le même digest, et l'image contient à la fois `/app/sylvode-webhook` et l'ancien exécutable (voir Installation). Tant que cette version n'est pas publiée, démarrer le profil avec les valeurs par défaut échoue au téléchargement de l'image. Pour exécuter une version antérieure, définissez `SYLVODE_WEBHOOK_IMAGE` sur un tag fixé de l'ancienne image et remplacez la `command` du service par l'ancien exécutable, car les images jusqu'à 0.3.3 ne contiennent pas `/app/sylvode-webhook` ; les deux anciens noms figurent dans [Migrer depuis OpenPR](/fr/sylvode/getting-started/installation#migrating-from-openpr).

Modifiez le fichier de configuration avant de démarrer le service. Son entrée `security.webhook_secrets` est l'espace réservé `replace_with_webhook_secret` et doit être remplacée par le `secret` de l'abonnement webhook créé dans Sylvode. Sylvode Webhook refuse de démarrer avec un secret vide ou avec les espaces réservés de ses propres exemples, mais il ne reconnaît pas celui-ci : démarré sans modification, le service accepte les requêtes signées avec une valeur publiquement connue. L'exemple écoute sur `0.0.0.0:9090` avec `security.allow_unsigned = false`, comme l'exige un conteneur ; avec `allow_unsigned = true` sur cette adresse, qui n'est pas une adresse de loopback, le service refuse de démarrer sauf si `security.allow_unsigned_non_loopback = true` est aussi défini. Une configuration refusée se termine avec le code 1, `restart: unless-stopped` la relance sans cesse, et `docker compose logs webhook` affiche l'erreur. Tous les refus de démarrage figurent dans les [vérifications de mise à niveau](https://github.com/sylvode/sylvode#upgrade-checks) du webhook.

### Volumes

| Volume | Rôle |
|--------|---------|
| `pgdata` | Données PostgreSQL |
| `./uploads` | Fichiers téléversés (`[storage] dir = "/app/uploads"` dans le fichier généré) |
| `./migrations` | Migrations SQL pour la première initialisation de la base de données |
| `./config/*.toml` | Fichiers de configuration, montés en lecture seule |

Les conteneurs s'exécutent avec l'uid 1000 ; `scripts/start.sh` avertit lorsque `./uploads` ou les fichiers de configuration appartiennent à un autre uid.

### Vérifications de santé

| Service | Vérification | Intervalle |
|---------|-------|----------|
| `postgres` | `pg_isready -U openpr -d openpr` | 5s |
| `api` | `curl -f http://localhost:8080/health` | 10s |
| `mcp-server` | `curl -f http://localhost:8090/health` | 10s |
| `frontend` | `wget --spider http://127.0.0.1/health` | 30s |

### Opérations courantes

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

### Podman

`scripts/start.sh` exécute `docker compose` ; sur un hôte Podman, fournissez une commande `docker` adossée à Podman ainsi qu'un fournisseur compose. Avec podman-compose, `SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh` construit une seule fois et démarre les services dans l'ordre de leurs dépendances. Le nginx du frontend prend son résolveur DNS dans le `/etc/resolv.conf` du conteneur au démarrage : aucun réglage de résolveur propre à Podman n'est donc nécessaire. Avec Podman en mode rootless, corrigez le propriétaire de `./uploads` avec `podman unshare chown -R 1000:1000 uploads`, comme le suggère `scripts/start.sh`.

### Étapes suivantes

- [Déploiement en production](#production) -- Proxy inverse, HTTPS et sécurité
- [Configuration](/fr/sylvode/configuration/) -- Le fichier de configuration et les variables compose
- [Dépannage](/fr/sylvode/troubleshooting/) -- Problèmes courants

---

## Déploiement en production {#production}

Ce guide explique comment exécuter en production la pile compose fournie, avec HTTPS, un proxy inverse, de vrais secrets et des sauvegardes.

### Architecture

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

Le nginx du frontend sert l'interface web et fait office de proxy de `/api` vers l'API : un seul nom d'hôte public placé devant le port `3000` sert donc les deux. La pile compose publie par défaut ses ports sur `127.0.0.1`, ce qui ne les rend joignables qu'à travers le proxy inverse situé sur le même hôte.

### Prérequis

- Un hôte disposant de Docker et du plugin `docker compose` (ou de Podman), d'une chaîne d'outils Rust et de Python 3.11+, comme indiqué dans [Installation](/fr/sylvode/getting-started/installation#prerequisites)
- Un nom de domaine pointant vers l'hôte

### Étape 1 : générer et relire la configuration

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

Cette commande écrit `.env`, `config/sylvode.compose.toml` et `config/sylvode.compose.mcp.toml` avec des valeurs d'initialisation aléatoires et les valide, sans rien démarrer. Avant la mise en service :

- Relisez `config/sylvode.compose.toml` : `[auth] jwt_secret` est une valeur aléatoire de 64 caractères hexadécimaux ; remplacez-la si vous avez besoin d'une valeur précise (`openssl rand -hex 32`). La changer plus tard invalide tous les jetons émis.
- `POSTGRES_PASSWORD` dans `.env` et le mot de passe contenu dans `database.url` doivent rester identiques ; `scripts/start.sh` refuse de continuer s'ils diffèrent. L'image PostgreSQL n'applique le mot de passe que lorsqu'elle initialise un volume vide.
- `config/sylvode.compose.mcp.toml` contient des valeurs fictives pour `bot_token` et `workspace_id`, qui servent uniquement à passer la validation. Remplacez `workspace_id` par l'UUID de votre espace de travail dès qu'il existe ; le transport HTTP traite chaque requête avec le jeton bot propre à l'appelant, si bien que `bot_token` n'y est pas utilisé.
- Définissez `[logging] format = "json"` (la valeur générée par défaut) pour les outils d'expédition de journaux.

::: danger Secrets
Les fichiers générés contiennent des secrets et ne sont pas commités. Ils sont en mode `644` pour que les conteneurs puissent les lire ; restreignez plutôt l'accès au répertoire de déploiement (par exemple `chmod 750 /opt/sylvode`).
:::

### Étape 2 : démarrer la pile

```bash
bash scripts/start.sh
```

Le script compile les binaires, démarre les services et attend que l'API, le serveur MCP et le frontend répondent sur `127.0.0.1`.

### Étape 3 : configurer le proxy inverse

Avec Caddy sur l'hôte :

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy obtient et renouvelle automatiquement les certificats TLS. Avec nginx, faites pointer le nom d'hôte vers `127.0.0.1:3000` et obtenez les certificats avec votre outil habituel.

### Étape 4 : créer l'administrateur

Le premier compte est créé avec `POST /api/v1/auth/register` tant qu'aucun utilisateur n'existe ; il devient l'administrateur système. Faites-le juste après le premier démarrage, avant de partager l'URL :

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

Ensuite, l'inscription exige le jeton d'un administrateur.

### Exposer le serveur MCP

Le serveur MCP est publié sur `127.0.0.1:8090`. Si des clients IA distants en ont besoin, placez-le derrière le proxy inverse, sous son propre nom d'hôte ou chemin. Chaque requête, à l'exception de `/health`, doit porter le jeton `Authorization: Bearer opr_...` propre à l'appelant, et le serveur ne possède aucune identité propre : un appelant non authentifié n'atteint donc rien d'autre que `/health`.

Pour SSE à travers un proxy, désactivez la mise en tampon des réponses sur `/sse`, par exemple avec `flush_interval -1` dans Caddy.

### Liste de vérification de sécurité

#### Authentification

- [ ] `auth.jwt_secret` est une valeur aléatoire d'au moins 16 caractères (64 caractères hexadécimaux recommandés)
- [ ] Les durées de vie des jetons (`access_ttl_seconds`, `refresh_ttl_seconds`) correspondent à votre politique
- [ ] Le premier compte administrateur a été créé immédiatement après le déploiement
- [ ] Les jetons bot ont les permissions les plus restreintes possibles (`read`, `write`, `admin`) et la bonne surface de transport

#### Base de données

- [ ] Un `POSTGRES_PASSWORD` robuste, identique au mot de passe de `database.url`
- [ ] PostgreSQL n'est pas publié (le fichier compose se contente de l'exposer via `expose` sur le réseau compose)
- [ ] Des sauvegardes régulières (ci-dessous)

#### Réseau

- [ ] HTTPS via le proxy inverse
- [ ] `SYLVODE_BIND_HOST` laissé à `127.0.0.1`, sauf si un élément extérieur à l'hôte doit atteindre directement les ports
- [ ] Un pare-feu qui n'autorise que les ports du proxy
- [ ] `[outbound] allowed_hosts` ne liste que les récepteurs de webhooks internes dont vous avez besoin, et `allow_private` reste à `false`

#### Application

- [ ] `[logging] filter` sans directives `debug` ni `trace` en production
- [ ] Utilisation disque de `./uploads` surveillée, ou `[storage] backend = "s3"`
- [ ] Rotation des journaux des conteneurs configurée

### Sauvegardes de la base de données

`scripts/backup-db.sh` écrit un `pg_dump` compressé par gzip de la base `openpr` dans `backups/openpr_backup_<timestamp>.sql.gz` et conserve les 7 dernières sauvegardes :

```bash
bash scripts/backup-db.sh
```

Lancez-le depuis cron, par exemple tous les jours à 2 h du matin :

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh` restaure une sauvegarde : il supprime puis recrée la base `openpr`, redémarrez donc `api`, `worker` et `mcp-server` ensuite.

### Surveillance

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

### Considérations de mise à l'échelle

- **Worker** : les pipelines adossés à des files d'attente sélectionnent les lignes avec `SELECT ... FOR UPDATE SKIP LOCKED`, et le règlement de la gouvernance prend un verrou consultatif (advisory lock) de la base de données : plusieurs instances du worker peuvent donc partager une même base.
- **Serveur MCP** : il ne détient ni connexion à la base de données ni identité propre ; chaque appel est transmis à l'API.
- **PostgreSQL** : pour la haute disponibilité, utilisez la réplication PostgreSQL ou une base de données gérée, et faites pointer `database.url` vers elle.

### Mise à jour

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh` conserve les fichiers de configuration existants, recompile les binaires et recrée les conteneurs. L'API applique les nouvelles migrations à son démarrage. Pour une mise à niveau depuis une version portant le nom OpenPR, lisez d'abord [Migrer depuis OpenPR](/fr/sylvode/getting-started/installation#migrating-from-openpr).

### Étapes suivantes

- [Déploiement Docker](#docker) -- La pile compose en détail
- [Configuration](/fr/sylvode/configuration/) -- Toutes les clés de configuration
- [Dépannage](/fr/sylvode/troubleshooting/) -- Problèmes courants
