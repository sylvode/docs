---
title: Serveur MCP
description: "Le serveur MCP de Sylvode expose 140 outils, 4 ressources statiques et 22 modèles de ressources sur HTTP, stdio et SSE. Chaque requête HTTP et SSE agit en tant que bot de l'espace de travail de l'appelant."
---
# Serveur MCP

Sylvode inclut un **serveur MCP (Model Context Protocol)** intégré qui permet aux assistants IA de travailler avec les projets, problèmes, sprints, étiquettes, commentaires, propositions, formulaires, plugins, objets Flow, et plus encore. Il expose **140 outils** ; ce nombre ainsi qu'un hachage des noms d'outils triés sont figés dans `apps/mcp-server/tool-registry-baseline.json` et vérifiés par rapport au registre réel.

Le serveur est le binaire `mcp-server`, lancé avec `serve`. Il ne détient ni connexion à la base de données ni clé de signature : il transmet chaque appel à l'API Sylvode.

## Transports

| Transport | Commande | Points de terminaison |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | JSON-RPC sur stdin/stdout |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- pas de `/mcp/rpc` |

Le transport et l'adresse d'écoute proviennent de `mcp.transport` (par défaut `stdio`) et de `mcp.bind_addr` (par défaut `127.0.0.1:8090`) dans le fichier de configuration, ou de `--transport` et `--bind-addr`, qui ont priorité sur le fichier. Seul le transport HTTP sert tous les points de terminaison sur un même port. La pile compose fournie exécute `serve --transport http --bind-addr 0.0.0.0:8090` et publie le port `8090`.

## Authentification {#authentication}

**Une requête HTTP ou SSE est effectuée en tant que son propre appelant.** `/mcp/rpc`, `/sse` et `/messages` exigent `Authorization: Bearer <opr_ bot token>` et répondent `401` à toute autre requête ; seul `/health` est ouvert, afin que les vérifications de santé continuent de fonctionner. Le serveur transmet tel quel à l'API le jeton présenté par la requête, et c'est l'API qui l'authentifie : chaque appel est donc effectué par un bot nommé, et la piste d'audit enregistre ce bot. Il n'existe aucun secret entrant partagé ni aucun paramètre permettant d'assouplir cette règle.

Le transport stdio et la CLI n'ont pas d'en-tête par requête ; ils agissent donc en tant que `mcp.bot_token` défini dans le fichier de configuration.

Un jeton bot appartient à un seul espace de travail, porte le préfixe `opr_` et dispose de permissions : `read` (méthodes HTTP sûres), `write` (ajoute les méthodes non sûres) et `admin` (compte également comme administrateur de l'espace de travail). Il est aussi lié à une seule surface de transport, et l'API le refuse sur toute autre : utilisez `mcp_stdio` pour un client stdio, `mcp_http` ou `mcp_sse` pour un client d'un serveur HTTP ou SSE partagé. Les jetons créés dans l'interface web utilisent la surface `rest` ; créez donc les jetons MCP avec `POST /api/v1/workspaces/{workspace_id}/bots` et un `transport_surface` ; voir [Jetons bot](/fr/sylvode/workspace/#bot-tokens). Le jeton brut n'est affiché qu'une seule fois, à sa création.

## Configuration

Le serveur lit la section `[mcp]` d'un fichier de configuration Sylvode et aucune variable d'environnement :

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

Consultez la [Référence de configuration](/fr/sylvode/configuration/) pour le fichier complet. `--api-url`, `--bot-token`, `--workspace-id`, `--transport` et `--bind-addr` ont priorité sur le fichier ; conservez le jeton dans le fichier, car une valeur passée dans `argv` est lisible par les autres processus locaux.

### Claude Desktop / Cursor / Codex (stdio)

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

Il n'y a pas de bloc `env`. Utilisez un chemin `--config` absolu : la valeur par défaut `config/sylvode.toml` est relative au répertoire de travail, quel qu'il soit, dans lequel le client MCP lance le processus.

### Clients HTTP

Un seul serveur partagé dessert de nombreux appelants, et chaque client envoie **son propre** jeton bot :

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### Mode HTTP

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Passer `params.project_id` à `tools/list` renvoie l'ensemble des outils filtré selon les capacités de ce projet.

### Mode SSE

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

Le fichier `docker-compose.yml` fourni définit le service ainsi :

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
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
```

Son fichier de configuration ne contient que `[logging]` et `[mcp]`, sans URL de base de données ni clé de signature.

## Outils (140)

Nombre d'outils du registre par domaine :

| Domaine | Nombre | Exemples d'outils |
|--------|------:|---------------|
| Flow : objets, Collections, enregistrements, collaboration, livraisons, feature flag | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| Formulaires universels (formulaires, enregistrements, vues, permissions, versions de schéma, pièces jointes) | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| Éléments de travail | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| Outils de scénario | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| Projets | 5 | `projects.list`, `projects.create` |
| Étiquettes | 5 | `labels.create`, `labels.list_by_project` |
| Plugins | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| Propositions et résultats de vérification | 5 | `proposals.create`, `check_results.create` |
| Types et ressources de projet | 6 | `project_types.get`, `project_resources.create` |
| Import de pages héritées | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| Sprints | 4 | `sprints.create`, `sprints.update` |
| Commentaires | 3 | `comments.create`, `comments.list`, `comments.delete` |
| Contexte | 3 | `context.get_project`, `context.get_agent_policy` |
| Modèles de scénario | 3 | `scenario_templates.list`, `scenario_templates.install` |
| Outils isolés | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

La liste complète, avec les schémas de paramètres exacts, est générée à partir du code ; ne vous fiez pas à une transcription. Obtenez-la avec le binaire `list-tools` (aucune API en cours d'exécution n'est nécessaire) ou par un appel `tools/list` :

```bash
cargo run --bin list-tools
```

### Outils couramment utilisés

| Outil | Paramètres requis | Description |
|------|---------------------|-------------|
| `projects.list` | -- | Lister les projets de l'espace de travail du bot |
| `projects.create` | `key`, `name` | Créer un projet ; la clé ne peut contenir que des lettres majuscules et des chiffres |
| `work_items.list` | `project_id` | Lister les éléments de travail avec des filtres optionnels, avec pagination |
| `work_items.get` | `work_item_id` | Obtenir un élément de travail |
| `work_items.get_by_identifier` | `identifier` | Obtenir un élément de travail par son identifiant, par exemple `API-42` |
| `work_items.create` | `project_id`, `title` | Créer un élément de travail ; `state`, `priority`, `description`, `assignee_id`, `sprint_id`, `due_at`, `attachments` optionnels |
| `work_items.update` | `work_item_id` | Mettre à jour un élément de travail |
| `work_items.search` | `query` | Rechercher des éléments de travail dans les projets auxquels l'appelant a accès |
| `comments.create` | `work_item_id`, `content` | Créer un commentaire ; les `@mentions` du contenu sont résolues |
| `labels.create` | `name` | Créer une étiquette d'espace de travail ; `color` est optionnel |
| `sprints.create` | `project_id`, `name` | Créer un sprint |
| `proposals.create` | `title`, `content`, `project_id` | Créer une proposition de gouvernance à l'état de brouillon |
| `files.upload` | `filename`, `content_base64` | Téléverser un fichier (50 MB au maximum) et renvoyer son URL |
| `members.list` | -- | Lister les membres de l'espace de travail et leurs rôles |
| `search.all` | `query` | Rechercher dans les projets, éléments de travail et commentaires |

Les plugins n'ajoutent pas d'entrées à `tools/list` ; la logique des plugins est accessible via `plugins.invoke`.

## Ressources

`resources/list` renvoie quatre ressources statiques :

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` renvoie 22 modèles de ressources, dont des ressources de projet, de formulaire, d'enregistrement, de modèle de scénario et de problème, ainsi que les ressources Flow `sylvode://objects/{object_id}`, son historique et son schéma, les enregistrements de Collection et le navigateur de l'espace de travail.

`resources/read` accepte aussi la forme héritée `openpr://` de chaque URI. Il renvoie le même corps avec `_meta.canonical_uri` défini sur l'URI `sylvode://` et, pour une lecture `openpr://`, `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`. Les points de terminaison de liste ne renvoient que des URI `sylvode://`.

## En-têtes d'attribution

Lorsque le serveur MCP ou la CLI appelle l'API, il envoie `X-Sylvode-MCP-Tool` et `X-Sylvode-MCP-Surface`, ainsi que les en-têtes hérités `X-OpenPR-MCP-Tool` et `X-OpenPR-MCP-Surface` avec les mêmes valeurs. L'API accepte l'un ou l'autre jeu ; si les valeurs d'un même champ divergent, la requête est refusée avec le code d'enveloppe `401`.

## Intégration des agents

Pour les agents de codage, le dépôt fournit :

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- patterns de workflow et exemples d'outils.
- **Package Skill** (`skills/openpr-mcp/SKILL.md`) -- un skill gouverné avec des modèles de workflow, également servi comme ressource `sylvode://skills/openpr-mcp`.

Workflow recommandé :

1. Lire `AGENTS.md` ou la ressource skill pour la sémantique des outils.
2. Appeler `tools/list` à l'exécution pour obtenir les outils et schémas actuels.
3. Suivre les patterns de workflow : rechercher, créer, étiqueter, commenter.

## Étapes suivantes

- [CLI](/fr/sylvode/cli/) -- commandes d'espace de travail `sylvode` et `tools call`
- [Vue d'ensemble de l'API](/fr/sylvode/api/) -- API REST
- [Membres & Permissions](/fr/sylvode/workspace/#members) -- Jetons bot
- [Configuration](/fr/sylvode/configuration/) -- La section `[mcp]`
