---
title: Référence de configuration
description: "Sylvode lit tous ses paramètres dans un seul fichier TOML (config/sylvode.toml) et aucune variable d'environnement. Référence de chaque section, des fichiers compose, des variables compose et de la journalisation."
---
# Référence de configuration

**Un seul fichier TOML, aucune variable d'environnement.** Les binaires `api`, `worker`, `mcp-server` et `sylvode` lisent tous leurs paramètres dans un fichier de configuration unique, et aucune variable d'environnement.

- Le chemin est donné par `--config <PATH>` et vaut par défaut `config/sylvode.toml`, relatif au répertoire de travail du processus.
- Un ancien `config/openpr.toml` est utilisé lorsque le nouveau fichier est absent, avec un avertissement de dépréciation. Si les deux existent, le démarrage échoue tant que `--config` n'en désigne pas un.
- Un fichier manquant est une erreur de démarrage. Les binaires n'inventent jamais d'URL de base de données ni de clé de signature.
- Les clés inconnues sont rejetées : un paramètre mal orthographié fait échouer le démarrage au lieu d'être ignoré.
- Chaque valeur présente voit sa forme vérifiée au démarrage ; c'est le binaire qui en a besoin qui décide si une valeur obligatoire doit être présente. Un déploiement limité au serveur MCP n'a donc besoin ni de section `[database]` ni de section `[auth]`. La validation signale tous les problèmes en une seule erreur.

`config/sylvode.example.toml` dans le dépôt est la référence commentée :

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Les valeurs qui contiennent encore `replace_with_`, les chaînes vides et les modèles `${...}` non développés sont rejetés.

## Sections

| Section | Lue par | Clés (valeurs par défaut entre parenthèses) |
|---------|---------|--------------------------------|
| `[server]` | api, worker | `app_name` (le nom du binaire), `bind_addr` (valeur par défaut propre à chaque binaire ; l'API écoute sur `0.0.0.0:8081`) |
| `[database]` | api, worker | `url` (**obligatoire** ; URL complète incluant le mot de passe, jamais journalisée), `max_connections` (`20`), `min_connections` (`2`), `connect_timeout_seconds` (`5`), `idle_timeout_seconds` (`30`), `acquire_timeout_seconds` (`5`) |
| `[auth]` | api, worker | `jwt_secret` (**obligatoire** ; au moins 16 caractères, 64 caractères hexadécimaux recommandés), `access_ttl_seconds` (`1296000`, 15 jours), `refresh_ttl_seconds` (`1728000`, 20 jours), `default_author_id` (facultatif ; un UUID d'utilisateur réel et non nul), `allow_insecure_cookies` (`false` ; accepté uniquement lorsque `server.bind_addr` est une adresse de bouclage) |
| `[logging]` | tous | `filter` (directives `tracing` ; par défaut `<service>=info,tower_http=info`), `format` -- `json` ou `text` (`json`), `output` -- `stderr` ou `stdout` (`stderr`) |
| `[storage]` | api, worker | `backend` -- `local` ou `s3` (`local`), `dir` (`./uploads`) ; `[storage.s3]` avec `endpoint`, `bucket`, `region` (`us-east-1`), `access_key_id`, `secret_access_key`, `session_token`, requis uniquement lorsque `backend = "s3"` |
| `[audit]` | worker | `operation_log_retention_days` (`30`, plage de `1` à `3650`) |
| `[migrations]` | api | `replay` (`false`), `continue_on_error` (`false`) ; échappatoires de l'exécuteur de migrations, à activer délibérément puis à désactiver |
| `[outbound]` | api, worker | `allowed_hosts` -- tableau de chaînes `"host"` ou `"host:port"` (`[]`), `allow_private` (`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts` (`10`), `collab_allowed_origins` -- tableau d'origines `scheme://host[:port]` autorisées à ouvrir une session de collaboration en temps réel (`[]`) |
| `[mcp]` | mcp-server, sylvode | `api_url` (`http://localhost:8081`), `bot_token` (préfixe `opr_` ; **obligatoire** pour le transport stdio et la CLI, inutilisé par `http` et `sse`), `workspace_id` (**obligatoire** ; un UUID réel et non nul), `transport` -- `stdio`, `http` ou `sse` (`stdio`), `bind_addr` (`127.0.0.1:8090`) |

Générez une clé de signature avec :

```bash
openssl rand -hex 32
```

Changer `auth.jwt_secret` invalide tous les jetons d'accès et de rafraîchissement déjà émis.

::: warning Clé retirée
`mcp.auth_token`, l'ancien secret entrant partagé du serveur MCP, a été supprimé. Un fichier qui le contient encore est refusé au démarrage : supprimez la ligne. Les appelants HTTP et SSE s'authentifient désormais avec leur propre jeton bot (voir [Serveur MCP](/fr/sylvode/mcp-server/#authentication)).
:::

### Exemple : API et worker

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### Exemple : serveur MCP seul

Une configuration complète limitée au serveur MCP tient en trois lignes :

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` doit être joignable depuis l'endroit où tourne le serveur MCP : `http://localhost:8081` depuis l'hôte, `http://api:8080` depuis l'intérieur du réseau compose.

### Requêtes sortantes {#outbound-requests}

Les livraisons de webhooks et de tâches IA sont validées lorsqu'un point de terminaison est configuré, puis à nouveau avant chaque livraison. Un point de terminaison dont l'hôte se résout en une adresse de bouclage, privée, link-local ou autrement interne est refusé, et les redirections ne sont pas suivies. `outbound.allowed_hosts` liste les exemptions, comparées littéralement et sans tenir compte de la casse ; les jokers, les URL et les chemins sont rejetés au démarrage. `outbound.allow_private = true` désactive la vérification et n'est destiné qu'à un réseau fermé que vous contrôlez.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## Surcharges en ligne de commande

Le fichier de configuration est la seule source de paramètres, mais quelques options de ligne de commande le surchargent :

| Binaire | Options |
|--------|-------|
| `api` | `--config`, `--build-info` (affiche la provenance du build en JSON puis quitte) |
| `worker` | `--config`, `--concurrency` (par défaut `4` ; multiplicateur de taille de lot par interrogation) |
| `mcp-server` | `--config`, `--api-url`, `--bot-token`, `--workspace-id`, `--format` ; `serve` ajoute `--transport`, `--bind-addr` |
| `sylvode` | `--config`, `--api-url`, `--bot-token`, `--format` ; les commandes d'espace de travail ajoutent `--workspace-id` |

Un jeton passé en ligne de commande est lisible par les autres processus locaux ; gardez les secrets dans le fichier.

## Fichiers Docker Compose {#docker-compose-files}

`scripts/start.sh` génère deux fichiers de configuration pour la pile compose et monte chacun en lecture seule sur `/app/config/sylvode.toml` dans ses conteneurs :

| Fichier | Monté dans | Contenu |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`, `[database]` pointant vers le service `postgres`, un `[auth] jwt_secret` aléatoire, `[logging]`, `[storage] dir = "/app/uploads"`, `[migrations]`, `[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | `[logging]` et `[mcp]` uniquement, avec `api_url = "http://api:8080"` ; ni URL de base de données ni clé de signature |

Les deux fichiers contiennent des secrets générés. Ils sont écrits avec le mode `644` pour que l'utilisateur du conteneur puisse les lire ; protégez plutôt le répertoire de déploiement, et ne les commitez jamais.

Le fichier compose lance le serveur MCP avec `--transport http --bind-addr 0.0.0.0:8090`, qui surchargent le fichier.

`scripts/start.sh` valide les deux fichiers par rapport aux clés qu'il connaît avant de démarrer la pile (`bash scripts/start.sh --check-config` n'exécute que la validation). Sa vérification n'accepte pas encore la section `[flow]` ni `auth.allow_insecure_cookies` : un fichier compose qui les utilise échoue donc à cette vérification, alors même que les binaires les acceptent.

## Variables Docker Compose {#docker-compose-variables}

`.env` est lu uniquement par `docker compose` et par l'image PostgreSQL. Ce n'est pas de la configuration applicative.

| Variable | Défaut | Rôle |
|---------|---------|---------|
| `POSTGRES_PASSWORD` | généré par `scripts/start.sh` | Mot de passe d'initialisation de PostgreSQL ; doit correspondre au mot de passe de `database.url` |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | Interface de l'hôte sur laquelle les ports sont publiés |
| `SYLVODE_API_PORT` | `8081` | Port publié de l'API (port du conteneur `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | Port publié du frontend (port du conteneur `80`) |
| `SYLVODE_MCP_PORT` | `8090` | Port publié du serveur MCP |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim` ; `scripts/start.sh` l'aligne sur un hôte Debian | Image de base d'exécution de `Dockerfile.prebuilt` ; doit embarquer une glibc au moins aussi récente que celle de l'hôte |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` sert un `frontend/build` existant au lieu de le construire |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | Fichiers de configuration à monter ; `scripts/start.sh` les définit |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | Service `webhook` facultatif du profil `connectors` ; le nom d'image existe à partir de la première version de Sylvode Webhook postérieure à 0.3.3, voir [Déploiement Docker](/fr/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1` fait démarrer les services un par un par `scripts/start.sh` (pour podman-compose) |

Les anciens noms `OPENPR_*` et `MCP_SERVER_PORT` sont toujours lus par `scripts/start.sh`, avec un avertissement de dépréciation ; voir [Migrer depuis OpenPR](/fr/sylvode/getting-started/installation#migrating-from-openpr).

## Journalisation

`[logging]` remplace `RUST_LOG` : le niveau fait partie du fichier de configuration, et non du shell environnant.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` accepte des directives `tracing-subscriber` et est validé au démarrage. Le transport stdio du serveur MCP utilise stdout pour JSON-RPC : il journalise donc toujours sur stderr et signale `output = "stdout"` comme surchargé.

## Étapes suivantes

- [Déploiement Docker](/fr/sylvode/deployment/#docker) -- La pile compose
- [Déploiement en production](/fr/sylvode/deployment/#production) -- Proxy inverse, secrets et sauvegardes
- [Installation](/fr/sylvode/getting-started/installation) -- Démarrage
