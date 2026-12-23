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
| Chaîne d'outils Rust | Installation compose et build depuis les sources | `scripts/start.sh` exécute `cargo build --workspace --release` sur l'hôte, et `Dockerfile.prebuilt` copie ces binaires dans les images. `rust-toolchain.toml` fixe Rust 1.100.1 |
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
| `webhook` | `9090`, uniquement avec le profil `connectors` | Récepteur Sylvode Webhook facultatif |

Les ports sont publiés sur `127.0.0.1`, sauf indication contraire de `SYLVODE_BIND_HOST` ; voir [Configuration](/fr/sylvode/configuration/#docker-compose-variables) pour les variables compose.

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
L'interface web n'a pas de page d'inscription. Le premier compte est créé avec `POST /api/v1/auth/register` tant que la base de données ne contient aucun utilisateur, et il devient l'administrateur système. Faites-le avant que l'API ne soit accessible à d'autres personnes ; voir le [Démarrage rapide](#quickstart).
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

Définissez au minimum `database.url` et `auth.jwt_secret` pour l'API et le worker, ainsi que la section `[mcp]` pour le serveur MCP. Une exécution côté hôte atteint PostgreSQL par le port publié : `database.url` doit donc désigner `localhost`, et non le nom d'hôte compose `postgres`. Voir la [Référence de configuration](/fr/sylvode/configuration/).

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

- [Démarrage rapide](#quickstart) -- Créer le premier administrateur, espace de travail et projet
- [Déploiement Docker](/fr/sylvode/deployment/#docker) -- La pile compose en détail
- [Déploiement en production](/fr/sylvode/deployment/#production) -- Proxy inverse, secrets et sauvegardes

---

## Démarrage rapide {#quickstart}

Ce guide vous accompagne dans le démarrage de Sylvode et la création de votre premier espace de travail, projet et problèmes. Il suppose que vous avez effectué l'[installation](/fr/sylvode/getting-started/installation) avec Docker Compose, de sorte que l'API est publiée sur `http://localhost:8081` et l'interface web sur `http://localhost:3000`.

### Étape 1 : Démarrer Sylvode

Depuis le répertoire du dépôt :

```bash
bash scripts/start.sh
```

Le script attend que l'API, le serveur MCP et le frontend répondent, puis affiche les URL des services et la sortie de `docker compose ps`. Vous pouvez revérifier les services à tout moment :

```bash
docker compose ps
```

### Étape 2 : Créer le premier administrateur

L'interface web dispose d'une page de connexion mais pas de page d'inscription. Tant que la base de données ne contient aucun utilisateur, `POST /api/v1/auth/register` crée le premier compte sans authentification et lui attribue le rôle système `admin` :

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`, `name` et `password` sont obligatoires, et le mot de passe doit comporter au moins 8 caractères.

::: warning Seul le premier compte est ouvert
Dès qu'un utilisateur existe, le même point de terminaison exige le jeton bearer d'un administrateur système et crée des comptes `user` ordinaires. Créez le premier compte avant que l'API ne soit accessible à qui que ce soit d'autre. Les administrateurs créent les comptes suivants dans l'interface web, sous **Admin → Users**.
:::

Pour disposer plutôt d'une démo pré-remplie, `scripts/bootstrap-restaurant-demo.sh` crée un compte de démonstration, un espace de travail, un projet `restaurant_ordering_default` avec des enregistrements d'exemple, et un jeton bot d'espace de travail. Il refuse les URL d'API non locales sauf si `OPENPR_DEMO_ALLOW_REMOTE=1` est défini.

### Étape 3 : Se connecter et créer un espace de travail

Ouvrez `http://localhost:3000`, connectez-vous avec le compte de l'étape 2 et créez un espace de travail :

1. Ouvrez **Workspace** et choisissez de créer un espace de travail.
2. Saisissez un nom. Le slug est généré à partir du nom et peut être modifié.
3. Confirmez.

Un espace de travail est le conteneur de niveau supérieur pour les projets, les membres, les étiquettes et les jetons bot. L'utilisateur qui le crée en devient le **propriétaire**.

### Étape 4 : Créer un projet

Dans l'espace de travail, créez un projet :

1. Saisissez un nom et une clé de projet (par exemple `API`). La clé ne peut contenir que des lettres majuscules et des chiffres.
2. Choisissez un type de projet.
3. Confirmez.

Les identifiants de problèmes combinent la clé du projet et un numéro de séquence propre au projet, par exemple `API-1`, `API-2`.

### Étape 5 : Créer des problèmes

Ouvrez le projet et créez un problème avec un titre et, en option, une description, un état, une priorité, un responsable et une date d'échéance. Les problèmes peuvent aussi être créés via l'API REST :

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

L'`access_token` est renvoyé par `POST /api/v1/auth/login` (voir [Authentification](/fr/sylvode/api/#authentication)). Si `state` est omis, l'état par défaut du projet est utilisé ; si `priority` est omis, la priorité vaut `medium`.

### Étape 6 : Utiliser le tableau kanban

Ouvrez la vue **Board** du projet. Les problèmes sont répartis en une colonne par état du workflow. Avec le workflow intégré, ce sont :

| Colonne | État |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

Les projets peuvent utiliser un workflow personnalisé à la place ; voir [États du workflow](/fr/sylvode/issues/#workflow).

### Étape 7 : Ajouter des membres de l'équipe

Les membres sont des comptes utilisateur existants. Ouvrez **Workspace → Members**, recherchez un utilisateur, choisissez un rôle et ajoutez-le.

| Rôle | Mode d'attribution |
|------|--------------|
| `owner` | Le créateur de l'espace de travail. Le rôle du propriétaire ne peut pas être modifié. |
| `admin` | Choisi lors de l'ajout ou de la modification d'un membre. Les admins gèrent les membres et les paramètres de l'espace de travail. |
| `member` | Choisi lors de l'ajout ou de la modification d'un membre. |

Voir [Membres et permissions](/fr/sylvode/workspace/#members) pour les règles exactes.

### Étape 8 : Connecter un assistant IA (optionnel)

1. Créez un jeton bot pour le transport MCP stdio. Un jeton bot est lié au transport par lequel il est utilisé, et les jetons créés dans l'interface web sont destinés à un usage REST direct ; créez donc celui-ci avec l'API, en tant que propriétaire ou admin de l'espace de travail :

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   La réponse contient le `token` brut une seule fois ; copiez-le.
2. Placez le jeton et l'ID de l'espace de travail dans la section `[mcp]` d'un fichier de configuration Sylvode :

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. Pointez votre client MCP vers le binaire `mcp-server` avec ce fichier. Pour Claude Desktop :

   ```json
   {
     "mcpServers": {
       "sylvode": {
         "command": "/path/to/mcp-server",
         "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
       }
     }
   }
   ```

Le binaire `mcp-server` ne lit aucune variable d'environnement, il n'y a donc pas de bloc `env` ; utilisez un chemin absolu, car c'est le client qui décide du répertoire de travail. L'assistant peut alors lister les projets, créer des problèmes, gérer les sprints et appeler les autres outils MCP. Voir [Serveur MCP](/fr/sylvode/mcp-server/) pour les transports HTTP et SSE.

### Et ensuite ?

- [Gestion des espaces de travail](/fr/sylvode/workspace/) -- Espaces de travail, projets et membres
- [Problèmes et workflow](/fr/sylvode/issues/) -- Champs et états des problèmes
- [Planification de sprints](/fr/sylvode/issues/#sprints) -- Sprints
- [Centre de gouvernance](/fr/sylvode/governance/) -- Propositions, vote et scores de confiance
- [Référence API](/fr/sylvode/api/) -- API REST
- [Serveur MCP](/fr/sylvode/mcp-server/) -- Transports et outils MCP
- [CLI](/fr/sylvode/cli/) -- L'outil en ligne de commande `sylvode`

---

## Migrer depuis OpenPR {#migrating-from-openpr}

Sylvode s'appelait auparavant **OpenPR**. Le produit, son outil en ligne de commande, ses fichiers de configuration, ses variables compose, ses URI de ressources MCP, ses archives de version, ses en-têtes de protocole et le service webhook associé portent désormais le nom Sylvode. Vos données ne bougent pas : l'API REST, les noms des outils MCP, les objets de base de données et l'ABI des plugins conservent leurs identifiants actuels, et aucun renommage de base de données ni de répertoire de données n'est nécessaire.

### Période de compatibilité

- Chaque ancien nom listé ci-dessous **continue de fonctionner pendant toute la série 1.x** et emprunte le même chemin de code que son nouveau nom.
- À partir de la **v1.0**, l'utilisation d'un ancien nom produit un **avertissement de dépréciation** qui indique l'ancien nom, son remplaçant et la version de suppression la plus précoce.
- Les anciens noms seront supprimés **au plus tôt en v2.0**, et seulement après une décision de suppression distincte et acceptée. La v1.0 ne supprime rien.

Où l'avertissement apparaît :

| Ancien nom utilisé | Où | Texte de l'avertissement |
|---|---|---|
| `mcp-server <command>` pour toute commande sauf `serve` | stderr, une fois par processus | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | nulle part | Le nom de l'exécutable du serveur est un libellé de service stable et n'émet aucun avertissement, quel que soit le transport. |
| `config/openpr.toml` trouvé par la découverte par défaut | une ligne de log `warn` par processus dans `api`, `worker`, `mcp-server` et `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` ou `config/openpr.compose.mcp.toml` sélectionné par `scripts/start.sh` | stderr, une fois par fichier et par exécution | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| Variable compose `OPENPR_*` ou `MCP_SERVER_PORT` lue par `scripts/start.sh` | stderr, une fois par variable et par exécution | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| URI de ressource MCP `openpr://` | le résultat de `resources/read` | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` à côté de `_meta.canonical_uri`, sur tous les transports |

Les textes d'exemple montrent une seule commande, un seul fichier ou une seule variable ; la ligne réelle nomme celui ou celle que vous avez utilisé. Seuls les noms de sous-commandes apparaissent dans l'avertissement CLI, jamais les valeurs d'arguments. Un `--config config/openpr.toml` explicite n'émet pas d'avertissement. Une lecture `sylvode://` ne porte aucun `_meta.deprecation`, le corps de la ressource est inchangé, et les points de terminaison de liste ne renvoient que des URI `sylvode://`.

Un avertissement ne modifie jamais la sortie standard ni le code de sortie, et l'échec de l'affichage d'un avertissement ne fait jamais échouer la commande.

### Ce qui a été renommé

#### Points d'entrée du produit

| Ancien nom | Nouveau nom |
|---|---|
| `mcp-server` utilisé comme CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` avec les mêmes commandes ; la sortie standard et les codes de sortie sont identiques sous les deux noms |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (découverte par défaut) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (variables compose) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| URI de ressources MCP `openpr://` | `sylvode://` |
| Archives de version `openpr-<target>` | `sylvode-<target>` (l'archive `openpr-<target>` contient les mêmes binaires) |
| Dépôt `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode` ; GitHub redirige l'ancienne URL pour les clones, les fetch et les liens web, donc les clones existants continuent de fonctionner. Exécutez `git remote set-url origin https://github.com/sylvode/sylvode.git` pour faire pointer un clone vers la nouvelle URL |

Les variables compose ci-dessus ne sont lues que par `docker compose` et `scripts/start.sh` : `api`, `worker` et `mcp-server` ne lisent aucune variable d'environnement et tirent tous leurs réglages du fichier de configuration TOML. Les réglages applicatifs que les anciennes versions lisaient dans des variables d'environnement, comme l'URL de la base de données, le secret JWT, ainsi que l'URL de l'API, le jeton bot et l'espace de travail du serveur MCP, sont désormais des clés de ce fichier ; voir la [Référence de configuration](/fr/sylvode/configuration/).

Les commandes Flow (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) n'existent que sous `sylvode`, et `serve` n'existe que sous `mcp-server`.

#### Service webhook

| Ancien nom | Nouveau nom |
|---|---|
| Nom d'affichage OpenPR Webhook | Sylvode Webhook |
| Exécutable `openpr-webhook` | `sylvode-webhook` |
| Image `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (même digest) |
| Archive `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| En-tête de signature entrant `X-OpenPR-Signature` | `X-Sylvode-Signature` (ou `X-Webhook-Signature`) |
| Variable d'environnement `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| Cible `RUST_LOG` `openpr_webhook` | `sylvode_webhook` |
| Service `openpr-webhook.service` / agent de lancement `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Chaque ancien nom du webhook écrit une ligne de dépréciation sur stderr par processus lorsqu'il est utilisé. Voir Sylvode Webhook pour les détails.

#### En-têtes de protocole

| Surface | Nouvel identifiant | Compatibilité |
|---|---|---|
| En-têtes d'attribution MCP vers API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` envoie aussi `X-OpenPR-MCP-Tool` et `X-OpenPR-MCP-Surface` avec les mêmes valeurs pendant toute la série 1.x, de sorte qu'un `mcp-server` récent attribue correctement face à une API plus ancienne ; l'API accepte l'un ou l'autre jeu seul. |
| En-têtes de téléchargement des paquets de pièces jointes | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | L'API renvoie aussi `X-OpenPR-Attachment-Count` et `X-OpenPR-Attachment-File-Count` avec les mêmes valeurs. |
| `User-Agent` des webhooks sortants | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | L'ancien jeton reste dans la partie commentaire. Voir [le changement de comportement](#user-agent) ci-dessous. |

### Ce qui ne change pas

Ce sont des identifiants stables. Ils ne sont pas renommés et leur suppression n'est pas prévue :

- Le préfixe de l'API REST `/api/v1` et ses identifiants de schéma
- Les noms des outils MCP et leurs schémas d'entrée et de sortie
- Les noms de base de données, de rôle, de table et de colonne ainsi que l'historique des migrations, par exemple la base de données et le rôle `openpr`
- L'ABI des plugins : `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` et `openpr-plugin-v1.wit`
- Le préfixe des jetons bot `opr_`
- Les libellés de services compose `api`, `worker`, `mcp-server` et `frontend`, et le nom du réseau compose `openpr-network`
- L'exécutable de service `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`, une variable de développement et de CI
- Le dépôt du webhook `https://github.com/sylvode/sylvode`

### Règles de conflit

Lorsque les anciennes et les nouvelles entrées divergent, Sylvode refuse de deviner :

- **Les deux fichiers de configuration sont présents.** Si `config/sylvode.toml` et `config/openpr.toml` existent tous les deux, le démarrage échoue. Passez `--config <path>` pour en sélectionner un explicitement tant que vous conservez les deux.
- **Variables compose en conflit.** Si une variable `SYLVODE_*` et son ancienne équivalente sont toutes deux définies avec des valeurs différentes, `scripts/start.sh` s'arrête avec une erreur. Des valeurs égales sont acceptées.
- **En-têtes d'attribution en conflit.** Si l'en-tête canonique et l'en-tête hérité d'un même champ, ou des occurrences répétées de l'un ou de l'autre, portent des valeurs différentes, l'API refuse la requête avec le code d'enveloppe `401` au lieu d'en choisir un.
- **En-têtes de signature webhook en conflit.** Sylvode Webhook refuse une requête avec `401` lorsque ses en-têtes de signature portent des signatures différentes, même si l'une d'elles est valide.
- **Variables de mode sûr en conflit.** Sylvode Webhook refuse de démarrer lorsque `SYLVODE_WEBHOOK_SAFE_MODE` et `OPENPR_WEBHOOK_SAFE_MODE` divergent.

### Changement de comportement : User-Agent des webhooks {#user-agent}

L'en-tête `User-Agent` ne peut porter qu'une seule valeur ; il ne peut donc pas être envoyé sous les deux noms. Les webhooks sortants envoient désormais :

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

Les `request_headers` enregistrés avec chaque enregistrement de livraison portent la même valeur.

- Les récepteurs qui recherchent `OpenPR-Webhook/1.0` **n'importe où** dans l'en-tête continuent de fonctionner.
- Les récepteurs qui comparent l'en-tête **exactement** à `OpenPR-Webhook/1.0`, ou qui vérifient qu'il **commence par** `OpenPR-Webhook/`, ne correspondent plus. Mettez-les à jour pour accepter `Sylvode-Webhook/` avant de mettre à niveau l'émetteur.

### Procédure de mise à niveau

1. Sauvegardez la base de données et la configuration existante.
2. Installez les nouveaux binaires. Les invocations existantes de `mcp-server` et l'ancien fichier de configuration continuent de fonctionner ; ils affichent désormais les avertissements de dépréciation ci-dessus.
3. Remplacez `mcp-server <command>` par `sylvode <command>` dans vos scripts. La sortie et les codes de sortie sont identiques.
4. Copiez l'ancienne configuration sous le nom de fichier Sylvode (par exemple `config/openpr.toml` vers `config/sylvode.toml`), comparez les deux, puis supprimez ou archivez l'ancien fichier avant de vous appuyer sur la découverte par défaut.
5. Déplacez les variables compose vers leurs noms `SYLVODE_*` sans définir de valeurs en conflit. Aucun renommage de répertoire de données ni de base de données n'est nécessaire.
6. Mettez à jour les récepteurs de webhooks qui comparent le `User-Agent` exactement ou par préfixe.
7. Lisez les ressources MCP via des URI `sylvode://`.

Revenir à la version précédente est sans risque : elle conserve tous les anciens noms et ignore les nouveaux en-têtes, les avertissements et `_meta.deprecation`.
