# Référence de configuration

Sylvode Webhook utilise un seul fichier de configuration TOML. Par défaut, il lit `config.toml` dans le répertoire de travail courant ; pour utiliser un autre chemin, passez-le comme unique argument de la ligne de commande. Le fichier n'est lu qu'une seule fois au démarrage : redémarrez donc le service après l'avoir modifié.

## Schéma complet

```toml
# ─── Server ───────────────────────────────────────────────
[server]
listen = "0.0.0.0:9090"               # Required. Bind address and port

# ─── Security (section required) ──────────────────────────
[security]
webhook_secrets = ["secret1", "secret2"]  # HMAC-SHA256 secrets, tried in order (default: [])
allow_unsigned = false                     # Skip signature verification (default: false)

# ─── Feature Flags ────────────────────────────────────────
[features]
tunnel_enabled = false                 # Enable the WSS tunnel subsystem (default: false)
cli_enabled = false                    # Enable the cli agent type (default: false)
callback_enabled = false               # Enable cli callbacks (default: false)

# ─── Runtime Tuning ───────────────────────────────────────
[runtime]
cli_max_concurrency = 1                # Max concurrent cli tasks from the tunnel (default: 1)
http_timeout_secs = 15                 # Outbound HTTP timeout (default: 15)
tunnel_reconnect_backoff_max_secs = 60 # Max tunnel reconnect backoff (default: 60)

# ─── WSS Tunnel (optional) ────────────────────────────────
[tunnel]
enabled = false                        # Enable this tunnel instance (default: false)
url = "wss://control.example.com/ws"   # ws:// or wss:// URL
agent_id = "my-agent"                  # Required when enabled; no default
auth_token = "bearer-token"            # Required when enabled; sent as Authorization: Bearer
reconnect_secs = 3                     # Base reconnect interval (default: 3, at least 1 is used)
heartbeat_secs = 20                    # Heartbeat interval (default: 20, at least 3 is used)
hmac_secret = "envelope-signing-key"   # Optional envelope HMAC secret
require_inbound_sig = false            # Reject inbound envelopes without sig (default: false)

# ─── Agents ───────────────────────────────────────────────

# --- OpenClaw Agent ---
[[agents]]
id = "notify-signal"
name = "Signal Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "signal"
target = "+1234567890"

# --- Sylvode Agent (HTTP API mode) ---
[[agents]]
id = "sylvode-signal"
name = "Sylvode Signal"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
signal_api = "http://127.0.0.1:8686"
account = "+1234567890"
target = "+0987654321"

# --- Sylvode Agent (CLI mode) ---
[[agents]]
id = "sylvode-cli"
name = "Sylvode CLI"
agent_type = "sylvode"
message_template = "[{project}] {event}: {key} {title}"

[agents.sylvode]
command = "/usr/local/bin/sylvode-send"  # A single executable, see the Executor Reference
channel = "signal"
target = "+0987654321"

# --- Webhook Agent ---
[[agents]]
id = "forward-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
secret = "outbound-hmac-secret"        # Optional: sign outbound requests

# Optional route constraints for this agent; empty or omitted lists mean "no constraint"
[agents.route]
bot_agent_types = ["webhook"]
events = ["issue.assigned", "comment.created"]

# --- Custom Agent ---
[[agents]]
id = "custom-script"
name = "Custom Script"
agent_type = "custom"
message_template = "{event}|{key}|{title}"

[agents.custom]
command = "/usr/local/bin/handle-event.sh"
args = ["--format", "text"]            # The rendered message is appended as the last argument

# --- CLI Agent ---
[[agents]]
id = "ai-coder"
name = "AI Coder"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 900
max_output_chars = 12000
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
update_state_on_start = "in_progress"
update_state_on_success = "done"
update_state_on_fail = "todo"
callback = "mcp"
callback_url = "http://127.0.0.1:8090/mcp/rpc"
callback_token = "opr_xxx"
skip_callback_state = false               # Set true when the AI manages state via MCP
# mcp_instructions = "..."               # Custom MCP instructions (overrides default)
# mcp_config_path = "/path/to/mcp.json"  # claude-code --mcp-config path

# [agents.cli.env_vars]                   # Extra environment variables for the executor
# HTTPS_PROXY = "http://proxy.internal:3128"
```

## Référence des sections

### `[server]`

| Champ | Type | Requis | Défaut | Description |
|-------|------|----------|---------|-------------|
| `listen` | Chaîne | Oui | -- | Adresse TCP d'écoute au format `host:port` |

### `[security]`

La section elle-même est obligatoire, même si les deux champs conservent leurs valeurs par défaut.

| Champ | Type | Requis | Défaut | Description |
|-------|------|----------|---------|-------------|
| `webhook_secrets` | Tableau de chaînes | Non | `[]` | Secrets HMAC-SHA256 valides pour la vérification entrante. Chacun est essayé dans l'ordre jusqu'à ce que l'un corresponde ; vous pouvez donc en configurer plusieurs pendant une rotation de clés. |
| `allow_unsigned` | Booléen | Non | `false` | Lorsque la valeur est `true`, les en-têtes de signature ne sont pas lus du tout et toutes les requêtes sont acceptées. **Développement uniquement.** |

**Vérification de signature.** La signature est un HMAC-SHA256 du corps brut de la requête, envoyé sous la forme `sha256=<hex>` (le préfixe `sha256=` est facultatif). Elle est acceptée dans n'importe lequel des en-têtes suivants :

| En-tête | Statut |
|--------|--------|
| `X-Sylvode-Signature` | Canonique |
| `X-Webhook-Signature` | Canonique ; c'est l'en-tête envoyé par l'API Sylvode |
| `X-OpenPR-Signature` | Ancien nom ; accepté avec un avertissement de dépréciation sur stderr, ne sera pas supprimé avant la v2.0 |

Il n'existe aucune priorité entre eux : tous les en-têtes de signature présents sont lus, et toutes les valeurs doivent être identiques une fois le préfixe `sha256=` retiré. Si elles diffèrent (ou si un même en-tête est répété avec des valeurs différentes), ou si une valeur n'est pas composée d'ASCII visible, la requête est refusée avec `401`, même si l'une des valeurs est valide. Une requête sans aucun en-tête de signature est refusée avec `401`, sauf si `allow_unsigned = true`.

### `[features]`

Tous les flags de fonctionnalité valent `false` par défaut : les chemins les plus risqués doivent donc être activés explicitement.

| Champ | Type | Défaut | Description |
|-------|------|---------|-------------|
| `tunnel_enabled` | Booléen | `false` | Active le sous-système tunnel WSS (nécessite aussi `[tunnel] enabled = true`) |
| `cli_enabled` | Booléen | `false` | Active le type d'agent `cli` ; sinon, celui-ci renvoie `cli disabled by feature flag or safe mode` |
| `callback_enabled` | Booléen | `false` | Active les callbacks de démarrage et de résultat des agents `cli` |

Les autres types d'agents (`openclaw`, `sylvode`, `webhook`, `custom`) ne dépendent d'aucun flag.

### `[runtime]`

| Champ | Type | Défaut | Description |
|-------|------|---------|-------------|
| `cli_max_concurrency` | Entier | `1` | Nombre maximum de tâches `cli` que le tunnel exécute simultanément (au moins 1 est utilisé). Les tâches arrivant par `POST /webhook` ne sont pas limitées par ce paramètre. |
| `http_timeout_secs` | Entier | `15` | Délai d'expiration des requêtes HTTP sortantes (transfert webhook, API Signal, callbacks). Les sous-processus des agents `openclaw`, `sylvode` et `custom` expirent après cette valeur ou après 60 secondes, selon la plus grande des deux. |
| `tunnel_reconnect_backoff_max_secs` | Entier | `60` | Limite supérieure du backoff de reconnexion du tunnel (jamais inférieure à `reconnect_secs`) |

### `[tunnel]`

Voir [Tunnel WSS](../tunnel/index.md) pour la documentation détaillée.

### `[[agents]]`

Voir [Types d'agents](../agents/index.md) et la [Référence des exécuteurs](../agents/executors.md) pour la documentation détaillée.

## Variables d'environnement

| Variable | Description |
|----------|-------------|
| `SYLVODE_WEBHOOK_SAFE_MODE` | `1`, `true`, `yes` ou `on` (quelle que soit la casse) désactive de force les chemins tunnel, CLI et callback, indépendamment de la configuration. Toute autre valeur laisse le mode sécurisé désactivé. |
| `OPENPR_WEBHOOK_SAFE_MODE` | Ancien nom de `SYLVODE_WEBHOOK_SAFE_MODE` ; toujours lu, avec un avertissement de dépréciation sur stderr. Si les deux sont définies et se contredisent, le service refuse de démarrer. |
| `RUST_LOG` | Filtre de journalisation. La cible de ce service est `sylvode_webhook` ; la valeur par défaut est `sylvode_webhook=info`. Exemples : `sylvode_webhook=debug`, `sylvode_webhook=trace`. Les directives visant l'ancienne cible `openpr_webhook` sont réécrites en `sylvode_webhook`, avec un avertissement de dépréciation. |

Les journaux sont écrits sur stdout ; les avertissements de dépréciation vont sur stderr, chacun au plus une fois par processus.

### Variables d'environnement par agent

Les agents CLI peuvent transmettre des variables d'environnement supplémentaires au sous-processus de leur exécuteur via `[agents.cli.env_vars]`, par exemple un proxy :

```toml
[agents.cli.env_vars]
HTTPS_PROXY = "http://proxy.internal:3128"
```

Le serveur MCP Sylvode ne lit pas de variables d'environnement ; son URL d'API, son bot token et son espace de travail proviennent de son propre fichier de configuration. Voir la [configuration MCP](../agents/executors.md#mcp-closed-loop-automation). Notez qu'une table `env_vars` non vide active également les instructions MCP par défaut dans le prompt.

## Mode sécurisé

Définir `SYLVODE_WEBHOOK_SAFE_MODE=1` désactive :

- L'exécution des agents CLI (`cli_enabled` traité comme `false`)
- L'envoi des callbacks (`callback_enabled` traité comme `false`)
- Le tunnel WSS (`tunnel_enabled` traité comme `false`)

Les autres types d'agents (`openclaw`, `sylvode`, `webhook`, `custom`) continuent de fonctionner. Le service est ainsi limité à un comportement purement webhook, sans modifier le fichier de configuration.

```bash
SYLVODE_WEBHOOK_SAFE_MODE=1 ./sylvode-webhook config.toml
```

Si les deux variables sont définies avec des significations différentes, le démarrage échoue avec :

```
ERROR sylvode_webhook::app: SYLVODE_WEBHOOK_SAFE_MODE="1" and the legacy OPENPR_WEBHOOK_SAFE_MODE="0" disagree; set only SYLVODE_WEBHOOK_SAFE_MODE
```

## Configuration minimale

La plus petite configuration valide :

```toml
[server]
listen = "127.0.0.1:9090"

[security]
allow_unsigned = true
```

Cela démarre le service sans agent ni vérification de signature : chaque tâche de bot reçoit donc la réponse `no_agent`. Utile uniquement pour le développement.

## Liste de vérification pour la production

- [ ] Définir au moins une entrée dans `webhook_secrets`
- [ ] Conserver `allow_unsigned = false`
- [ ] Configurer au moins un agent et définir explicitement `message_template` / `prompt_template`
- [ ] Si vous utilisez des agents CLI : définir `cli_enabled = true` et vérifier la liste blanche des exécuteurs
- [ ] Si vous utilisez le tunnel : utiliser `wss://` (et non `ws://`) et définir `hmac_secret`
- [ ] Conserver `RUST_LOG=sylvode_webhook=info` (`debug`/`trace` sont verbeux)
- [ ] Envisager de démarrer avec `SYLVODE_WEBHOOK_SAFE_MODE=1` pour vérifier d'abord les chemins non-CLI
