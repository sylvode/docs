# Référence des exécuteurs

Cette page documente en détail les 5 types d'exécuteurs, avec leurs champs de configuration, leur comportement et des exemples.

Aucun exécuteur ne passe par un shell : chaque commande est lancée directement avec ses arguments. `command` doit donc désigner un seul exécutable (un chemin, ou un nom présent dans le `PATH` du service) et ne peut contenir ni arguments supplémentaires ni syntaxe shell.

## openclaw

Envoie des notifications sur des plateformes de messagerie (par exemple Signal ou Telegram) via la CLI OpenClaw.

**Fonctionnement :** exécute `{command} --channel {channel} --target {target} --message {message}`, où `{message}` est le [`message_template`](index.md#message-templates) rendu. Le sous-processus expire au bout de `runtime.http_timeout_secs` ou de 60 secondes, selon la valeur la plus grande.

**Configuration :**

```toml
[[agents]]
id = "my-openclaw"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {key}: {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"   # The OpenClaw executable
channel = "signal"                     # Passed as --channel
target = "+1234567890"                 # Passed as --target
```

**Champs :**

| Champ | Requis | Description |
|-------|----------|-------------|
| `command` | Oui | L'exécutable OpenClaw |
| `channel` | Oui | Valeur de `--channel`, transmise telle quelle |
| `target` | Oui | Valeur de `--target` (numéro de téléphone, ID de groupe, etc.) |

**Résultat :** `ok: <stdout>` avec le code de sortie 0, `error: <stderr>` avec un code de sortie non nul, `exec_error: <reason>` lorsque le processus n'a pas pu être lancé ou a expiré.

---

## sylvode

Envoie des messages via l'infrastructure de messagerie Sylvode. Deux modes sont pris en charge : API HTTP (démon Signal) ou commande CLI. Lorsque `signal_api` est défini, c'est lui qui est utilisé et `command` est ignoré.

**Mode 1 : API Signal**

Envoie un POST JSON à l'API HTTP d'un démon Signal :

```toml
[[agents]]
id = "my-sylvode"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"  # Signal daemon HTTP API base URL
account = "+1234567890"                 # Sender account, part of the URL path
target = "+0987654321"                  # Recipient phone number or UUID
```

La requête HTTP envoyée à l'API Signal (délai d'expiration `runtime.http_timeout_secs`) :

```
POST {signal_api}/api/v1/send/{account}
Content-Type: application/json

{
  "recipients": ["{target}"],
  "message": "..."
}
```

Un `/` final dans `signal_api` est supprimé ; si `account` est absent, ce segment du chemin reste vide.

**Mode 2 : commande CLI**

Utilisé lorsque `signal_api` n'est pas défini. Exécute `{command} --channel {channel} --target {target} --message {message}`, avec la même règle de délai d'expiration que `openclaw` :

```toml
[agents.sylvode]
command = "/usr/local/bin/sylvode-send"
channel = "signal"
target = "+0987654321"
```

**Champs :**

| Champ | Requis | Description |
|-------|----------|-------------|
| `signal_api` | Non | URL de base de l'API HTTP du démon Signal |
| `account` | Non | Compte expéditeur (utilisé avec `signal_api`) |
| `target` | Oui | Numéro de téléphone ou UUID du destinataire |
| `channel` | Non | Valeur de `--channel` en mode CLI (défaut : `signal`) |
| `command` | Non | Exécutable utilisé lorsque `signal_api` n'est pas défini |

Si ni `signal_api` ni `command` n'est défini, le résultat de la distribution est `sylvode config needs either signal_api or command`.

**Résultat :** `ok` en cas de succès ; `error: <status> <body>` pour une réponse de l'API hors 2xx, `error: <reason>` pour une requête échouée ou un code de sortie non nul ; `exec_error: <reason>` lorsque la commande n'a pas pu être lancée ou a expiré.

---

## webhook

Transfère le payload du webhook vers un point de terminaison HTTP. Utile pour chaîner vers un autre récepteur de webhooks ou une API personnalisée.

**Fonctionnement :** envoie un `POST` JSON à l'URL configurée, avec le payload analysé comme corps (délai d'expiration `runtime.http_timeout_secs`). Le corps est resérialisé : il contient le même JSON, mais pas forcément les mêmes octets que la livraison reçue (les clés des objets sortent dans l'ordre alphabétique). `message_template` n'est pas utilisé. Les requêtes ne sont pas réessayées.

```toml
[[agents]]
id = "hook-forward"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-signing-secret"  # Optional: sign outbound requests
```

**Champs :**

| Champ | Requis | Description |
|-------|----------|-------------|
| `url` | Oui | URL de destination |
| `secret` | Non | Secret HMAC-SHA256 pour la signature sortante |

Lorsque `secret` est défini, la requête porte `X-Webhook-Signature: sha256=<hex>`, un HMAC-SHA256 calculé sur le corps exact envoyé, afin que le destinataire puisse le vérifier.

**Résultat :** `webhook: <status>` avec le statut HTTP de la cible, par exemple `webhook: 200 OK` (tout statut, y compris `4xx` et `5xx`, est rapporté ainsi), ou `webhook_error: <reason>` lorsque la requête n'a pas pu être envoyée.

---

## custom

Exécute une commande en lui passant le message rendu comme dernier argument. Utile pour des intégrations personnalisées, la journalisation ou le déclenchement de scripts externes.

**Fonctionnement :** exécute `{command} {args...} {message}`, où `{message}` est le [`message_template`](index.md#message-templates) rendu, passé comme un seul argument, sans aucun guillemet ni échappement shell. Les entrées de `args` sont transmises littéralement ; les espaces réservés qu'elles contiennent ne sont pas remplacés. La règle de délai d'expiration est la même que pour `openclaw`.

```toml
[[agents]]
id = "custom-logger"
name = "Log to File"
agent_type = "custom"
message_template = "{event} | {key} | {title}"

[agents.custom]
command = "/usr/local/bin/log-event.sh"
args = ["--format", "text"]  # Optional arguments placed before the message
```

**Champs :**

| Champ | Requis | Description |
|-------|----------|-------------|
| `command` | Oui | L'exécutable à lancer |
| `args` | Non | Arguments placés avant le message |

**Résultat :** la sortie stdout de la commande, quel que soit son code de sortie ; `custom_error: <reason>` lorsqu'elle n'a pas pu être lancée ou a expiré.

**Note de sécurité :** la commande s'exécute avec les privilèges du service et reçoit en argument du texte issu du payload. Assurez-vous que l'exécutable est fiable et traite cette entrée de façon sûre.

---

## cli {#cli}

Exécute un agent de code IA sur le ticket. C'est le type d'exécuteur le plus puissant, conçu pour les modifications de code automatisées et la résolution de tickets.

**Nécessite :** `features.cli_enabled = true`. Bloqué lorsque `SYLVODE_WEBHOOK_SAFE_MODE` est actif ; le résultat est alors `cli disabled by feature flag or safe mode`.

**Exécuteurs pris en charge (liste blanche) :**

| Exécuteur | Binaire | Commande |
|----------|--------|---------|
| `codex` | `codex` | `codex exec --dangerously-bypass-approvals-and-sandbox --skip-git-repo-check <prompt>` |
| `claude-code` | `claude` | `claude -p <prompt> --permission-mode bypassPermissions [--mcp-config <mcp_config_path>]` |
| `opencode` | `opencode` | `opencode run <prompt>` |

Tout autre exécuteur est rejeté avec `executor not allowed: <name>`. Le prompt est passé comme un seul argument. Le processus s'exécute avec stdin fermé, dans `workdir` (ou le répertoire de travail du service), avec les `env_vars` ajoutées et `CLAUDECODE` / `CLAUDE_CODE_ENTRYPOINT` retirées de son environnement. Ces commandes contournent les demandes d'approbation et les bacs à sable propres aux agents : exécutez donc le service sous un compte autorisé à modifier `workdir`.

**Exécution :** pour une livraison vers `POST /webhook`, l'agent est lancé en arrière-plan et la réponse HTTP revient immédiatement avec un résultat tel que :

```
cli agent spawned in background run_id=run-1791211547677 issue_id=42 executor=codex
```

L'exécution se termine en `success` (code de sortie 0), `failed` (code de sortie non nul, ou processus impossible à lancer) ou `timeout` (toujours en cours après `timeout_secs` ; le processus est tué). Le résultat est journalisé sous la forme `CLI agent completed` ou `CLI agent failed` et, si activé, rapporté via le callback. `runtime.cli_max_concurrency` ne limite que les tâches qui arrivent par le [tunnel](../tunnel/index.md).

**Configuration :**

```toml
[features]
cli_enabled = true
callback_enabled = true  # Required for callbacks and state transitions

[[agents]]
id = "my-coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"               # One of: codex, claude-code, opencode
workdir = "/opt/projects/backend"      # Working directory for the CLI tool
timeout_secs = 900                     # Timeout in seconds (default: 900)
max_output_chars = 12000               # Characters kept from the end of stdout/stderr (default: 12000)
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"

# State transitions (requires callback_enabled and callback_url)
update_state_on_start = "in_progress"  # Set issue state when the task starts
update_state_on_success = "done"       # Set issue state on success (see the lifecycle below)
update_state_on_fail = "todo"          # Set issue state on failure or timeout

# Callback configuration
callback = "mcp"                       # Callback mode: "mcp" (default) or "api"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"             # Sent as Authorization: Bearer <token>

# MCP closed loop
skip_callback_state = false            # true: callbacks never set the issue state
# mcp_instructions = "..."            # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# Extra environment variables for the executor subprocess
# [agents.cli.env_vars]
# HTTPS_PROXY = "http://proxy.internal:3128"
```

**Champs :**

| Champ | Requis | Défaut | Description |
|-------|----------|---------|-------------|
| `executor` | Oui | -- | `codex`, `claude-code` ou `opencode` |
| `workdir` | Non | répertoire de travail du service | Répertoire de travail du processus |
| `timeout_secs` | Non | `900` | Délai d'expiration du processus, en secondes |
| `max_output_chars` | Non | `12000` | Caractères conservés à la fin de stdout et de stderr |
| `prompt_template` | Non | voir ci-dessous | Prompt transmis à l'outil CLI |
| `update_state_on_start` | Non | -- | État du ticket envoyé avec le callback de démarrage |
| `update_state_on_success` | Non | -- | État du ticket envoyé avec un callback de succès |
| `update_state_on_fail` | Non | -- | État du ticket envoyé avec un callback d'échec ou d'expiration |
| `callback` | Non | `mcp` | Mode de callback (`mcp` ou `api`) |
| `callback_url` | Non | -- | URL du callback ; sans elle, aucun callback n'est envoyé |
| `callback_token` | Non | -- | Jeton Bearer pour le callback |
| `skip_callback_state` | Non | `false` | Ne jamais envoyer d'état avec les callbacks (l'IA gère l'état via MCP) |
| `mcp_instructions` | Non | intégré | Instructions MCP ajoutées au prompt |
| `mcp_config_path` | Non | -- | Fichier de configuration MCP passé à `claude-code` via `--mcp-config` |
| `env_vars` | Non | `{}` | Variables d'environnement supplémentaires pour le sous-processus de l'exécuteur |

**Espaces réservés du modèle de prompt :**

| Espace réservé | Source | Si absent |
|-------------|--------|------------|
| `{issue_id}` | `data.issue.id`, puis `payload.issue_id`, `issue_id`, ou `reference_id` lorsque `reference_type` vaut `work_item` | `unknown` |
| `{title}` | `data.issue.title`, puis `payload.issue_title`, `issue_title`, `title` | `untitled` |
| `{reason}` | `bot_context.trigger_reason`, puis `trigger_kind`, `payload.trigger`, `task_type` | `unknown` |
| `{event}` | `event`, puis les autres sources d'événement listées sous [Modèles de message](index.md#message-templates) | `unknown` |
| `{project_id}` | sources de `project_id`, puis `project.id` | `<project_id>` |
| `{form_id}`, `{form_key}`, `{record_id}` | champs de formulaire du payload | `<form_id>`, `<form_key>`, `<record_id>` |

Les autres espaces réservés de message, comme `{key}` ou `{actor}`, ne sont pas remplacés dans les prompts. **Définissez toujours `prompt_template` :** s'il est omis, la valeur par défaut intégrée de la version actuelle est le texte littéral `Fix issue ISSUE_ID: TITLE` / `Context: REASON`, dont les marqueurs ne sont pas remplacés.

**Callbacks :**

Un callback n'est envoyé que si `features.callback_enabled = true` et que `callback_url` est défini ; sinon, il est ignoré silencieusement. Un callback échoué est journalisé (`start callback failed: ...` ou `final callback failed: ...`) et n'affecte pas l'exécution. Les requêtes utilisent `runtime.http_timeout_secs`.

Lorsque `callback = "mcp"`, chaque callback consiste en une ou plusieurs requêtes JSON-RPC 2.0 `tools/call` envoyées à `callback_url` avec `Authorization: Bearer <callback_token>` :

- **Démarrage :** `work_items.update` avec `work_item_id` et `state` (uniquement si un état de démarrage est défini)
- **Résultat :** `comments.create` avec `work_item_id` et un rapport d'exécution comme `content`, puis `work_items.update` lorsqu'un état s'applique

Un callback de démarrage capturé lors d'une exécution réelle :

```json
{"id":1,"jsonrpc":"2.0","method":"tools/call","params":{"arguments":{"state":"in_progress","work_item_id":"42"},"name":"work_items.update"}}
```

Le contenu du commentaire ressemble à ceci :

```
**Agent Execution Report**
- Executor: codex
- Status: failed
- Duration: 1ms
- Exit code: 1

**Output:**
<stdout tail>

**Stderr:**
<stderr tail>
```

Une réponse hors 2xx, une `error` JSON-RPC ou un résultat d'outil avec `isError: true` compte comme un callback échoué (les corps de réponse JSON et SSE `data:` sont tous deux lus).

Lorsque `callback = "api"`, le service envoie un objet JSON à `callback_url` avec `Authorization: Bearer <callback_token>` et les en-têtes `X-Sylvode-MCP-Surface: cli` et `X-OpenPR-MCP-Surface: cli` (l'en-tête historique, envoyé avec la même valeur pendant toute la série 1.x). Un callback de résultat réel :

```json
{"issue_id":"42","run_id":"run-1791211547677","executor":"codex","status":"failed","summary":"cli execution failed","exit_code":1,"duration_ms":2,"stdout_tail":"fake codex stdout\n","stderr_tail":"fake codex stderr\n","state":"todo"}
```

Un callback de démarrage contient `"status":"started"`, `"summary":"task started"`, `exit_code` à `null` et des fins de sortie vides. Un corps de réponse de la forme `{"code": <non-zero>, "message": ...}` compte comme un callback échoué.

**Cycle de vie des transitions d'état :**

Pour une tâche qui arrive par `POST /webhook` :

```
Event received
    |
    v
[update_state_on_start] --> start callback, issue state = "in_progress"
    |
    v
CLI tool runs in the background (up to timeout_secs)
    |
    +-- success --> no callback
    |
    +-- failure --> [update_state_on_fail] --> result callback, issue state = "todo"
    |
    +-- timeout --> [update_state_on_fail] --> result callback, issue state = "todo"
```

Sur ce chemin, une exécution réussie n'envoie aucun callback, donc `update_state_on_success` n'est pas appliqué ; l'agent est censé signaler lui-même le succès, par exemple via MCP. Pour une tâche qui arrive par le [tunnel](../tunnel/index.md), un callback de résultat est envoyé quel que soit le résultat, avec `update_state_on_success` en cas de succès.

Lorsque `skip_callback_state = true`, aucun callback ne porte d'état : le callback de démarrage n'est pas envoyé, une exécution sur le chemin webhook n'envoie aucun callback de résultat, et une exécution via le tunnel envoie toujours son callback de résultat, mais sans état.

---

### Automatisation en boucle fermée MCP {#mcp-closed-loop-automation}

Lorsque l'agent IA dispose des outils MCP Sylvode, il peut lire le contexte complet du ticket, corriger le problème et écrire lui-même les résultats, ce qui forme une boucle fermée.

**Fonctionnement :**

1. sylvode-webhook reçoit un événement webhook de tâche bot
2. Il construit le prompt à partir de `prompt_template` et y ajoute les instructions MCP (par défaut ou personnalisées)
3. L'exécuteur CLI s'exécute avec sa propre configuration de client MCP (pour `claude-code`, éventuellement `mcp_config_path`)
4. L'agent IA utilise les outils MCP pour lire les détails du ticket, modifier le code, publier des commentaires et mettre à jour l'état
5. Avec `skip_callback_state = true`, les callbacks ne définissent jamais l'état du ticket et n'entrent donc pas en concurrence avec l'agent

**Quand les instructions sont ajoutées :** lorsque `mcp_instructions`, `mcp_config_path` ou un `env_vars` non vide est configuré. Les instructions par défaut sont :

```
## MCP Integration

You have Sylvode MCP tools available. Use them to get full issue context before working:

1. Call `work_items.get` with work_item_id="{issue_id}" to read full issue details (title, description, state, priority, assignee)
2. Call `comments.list` with work_item_id="{issue_id}" to read all comments and discussion
3. Call `work_items.list_labels` with work_item_id="{issue_id}" to read labels

After completing your work:

4. Call `comments.create` with work_item_id="{issue_id}" to post a summary of what you did
5. Call `work_items.update` with work_item_id="{issue_id}" and state="done" if the fix is complete
```

Pour un événement de formulaire (un payload avec une clé ou un id de formulaire, ou un événement commençant par `form.` ou `print_job.`), une version par défaut orientée formulaires, qui utilise `forms.get`, `form_records.get` et `events.tail`, est utilisée à la place, et une section « Universal Form Context » est ajoutée. Lorsque le payload contient un id de projet (une livraison Sylvode porte toujours `project.id`), une section « Project MCP Context » est ajoutée, qui demande à l'agent d'appeler d'abord `context.get_project`.

Vous pouvez remplacer la version par défaut par `mcp_instructions` ; dans ce texte, `{issue_id}`, `{project_id}`, `{form_id}`, `{form_key}`, `{record_id}` et `{event}` sont remplacés.

**Configuration MCP :**

Le serveur MCP Sylvode lit son URL d'API, son jeton bot et son espace de travail dans la section `[mcp]` de son propre fichier de configuration (`api_url`, `bot_token`, `workspace_id`, `transport`, `bind_addr`), et non dans des variables d'environnement. Faites pointer le client MCP de l'agent vers ce fichier avec un chemin absolu ; voir `config/sylvode.example.toml` dans le [dépôt Sylvode](https://github.com/sylvode/sylvode).

Pour **Codex**, ajoutez à `~/.codex/config.toml` :

```toml
[mcp_servers.sylvode]
type = "stdio"
command = "/path/to/mcp-server"
args = ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
```

Pour **Claude Code**, ajoutez à `~/.claude.json` :

```json
"sylvode": {
  "type": "stdio",
  "command": "/path/to/mcp-server",
  "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
}
```

**Chemin de configuration MCP** (`mcp_config_path`) :

Pour l'exécuteur `claude-code`, une configuration MCP non globale peut être fournie par agent :

```toml
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
```

Cela ajoute `--mcp-config /etc/sylvode-webhook/mcp-config.json` à la commande `claude`. Pour `codex` et `opencode`, cela active seulement les instructions MCP.

**Callbacks MCP :** `callback = "mcp"` nécessite le transport HTTP du serveur MCP (`transport = "http"`) ; son point de terminaison JSON-RPC est `POST /mcp/rpc` sur `bind_addr` (défaut `127.0.0.1:8090`). Chaque requête sur ce transport doit porter le jeton bot propre à l'appelant : définissez donc `callback_token` avec un jeton bot d'espace de travail (`opr_...`).

**Variables d'environnement** (`env_vars`) :

Variables supplémentaires pour le sous-processus de l'exécuteur, par exemple un proxy. Elles ne servent pas à configurer le serveur MCP Sylvode.

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```
