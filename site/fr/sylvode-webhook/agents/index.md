# Types d'agents

Les agents sont les unités de dispatch de Sylvode Webhook. Chaque agent définit la manière de traiter une tâche de bot. Vous pouvez configurer plusieurs agents dans un même déploiement ; chaque tâche de bot est dispatchée vers un seul d'entre eux, choisi à partir du `bot_context` (ou de l'enveloppe de tâche IA du worker) contenu dans le payload et des contraintes de routage facultatives des agents.

## Aperçu

| Type | Cas d'utilisation | Nécessite un flag de fonctionnalité |
|------|----------|----------------------|
| `openclaw` | Envoyer des notifications via le CLI OpenClaw (par exemple Signal ou Telegram) | Non |
| `sylvode` | Envoyer des messages via un démon ou un CLI de l'API Signal Sylvode | Non |
| `webhook` | Transférer les événements vers un point de terminaison HTTP | Non |
| `custom` | Exécuter une commande en lui passant le message rendu comme dernier argument | Non |
| `cli` | Exécuter des agents de code IA (`codex`, `claude-code`, `opencode`) | Oui (`cli_enabled`) |

## Structure de configuration d'un agent

Chaque agent possède ces champs communs :

```toml
[[agents]]
id = "unique-id"              # Matched exactly against the bot key
name = "Human-Readable Name"  # Matched against the bot key ignoring ASCII case; also used in logs
agent_type = "openclaw"       # One of: openclaw, sylvode, webhook, custom, cli
message_template = "..."      # Optional: message format for openclaw, sylvode and custom
```

Ensuite, selon l'`agent_type`, vous fournissez le bloc de configuration propre au type :

- `[agents.openclaw]` pour les agents openclaw
- `[agents.sylvode]` pour les agents sylvode
- `[agents.webhook]` pour les agents webhook
- `[agents.custom]` pour les agents custom
- `[agents.cli]` pour les agents cli

Si ce bloc est absent, le résultat du dispatch est `missing <type> config`. Un `agent_type` inconnu n'est pas rejeté au démarrage ; un dispatch vers cet agent renvoie `unknown agent type: <type>`.

Un agent peut également disposer d'une table `[agents.route]` facultative ; voir [Contraintes de routage](#route-constraints).

## Modèles de messages {#message-templates}

`message_template` est utilisé par les agents `openclaw`, `sylvode` et `custom`. L'agent `webhook` transfère le payload lui-même et l'ignore ; l'agent `cli` utilise `prompt_template` à la place (voir la [Référence des exécuteurs](executors.md#cli)).

Les espaces réservés sont remplacés par des valeurs issues du payload. La première source contenant une valeur non vide est retenue ; le tableau indique en premier la source principale pour une livraison webhook Sylvode :

| Espace réservé | Source | Si absent | Exemple |
|-------------|--------|------------|---------|
| `{event}` | `event`, puis `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type`, `task_type` | `unknown` | `issue.updated` |
| `{title}` | `data.issue.title`, puis `payload.issue_title`, `issue_title`, `title` | `untitled` | `Fix login bug` |
| `{key}` | `data.issue.key`, puis `payload.issue_key`, `issue_key` | vide | `PROJ-42` |
| `{issue_id}` | `data.issue.id`, puis `payload.issue_id`, `issue_id`, ou `reference_id` lorsque `reference_type` vaut `work_item` | vide | `42` |
| `{reason}` | `bot_context.trigger_reason`, puis `trigger_kind`, `payload.trigger`, `task_type` | `unknown` | `assigned` |
| `{actor}` | `actor.name` | `unknown` | `alice` |
| `{project}` | `project.name` | vide | `backend` |
| `{project_id}` | `project_id`, `payload.project_id`, `payload.envelope.project_id` (ou son `metadata` / `payload`), puis `project.id` | vide | `0b6c...` |
| `{workspace}` | `workspace.name` | vide | `Acme` |
| `{state}` | `data.issue.state`, puis `payload.issue_state`, `issue_state` | vide | `todo` |
| `{priority}` | `data.issue.priority`, puis `payload.issue_priority`, `issue_priority` | vide | `high` |
| `{form_id}`, `{form_key}`, `{record_id}` | `form_id` / `form_key` / `record_id` au niveau racine, sous `payload`, `metadata` ou `payload.envelope` | vide | `order` |
| `{url}` | dérivé : `issue/` suivi de l'identifiant de l'issue | `issue/` | `issue/42` |

L'API Sylvode envoie les valeurs de `trigger_reason` suivantes : `created`, `status_changed`, `mentioned`, `completed`, `failed` et `assigned`.

**Définissez toujours `message_template`.** S'il est omis, le modèle par défaut intégré à la version actuelle est le texte littéral ci-dessous, dont les marqueurs ne sont pas remplacés par les valeurs du payload :

```
[TPL_PROJECT] TPL_EVENT: TPL_KEY TPL_TITLE
TPL_ACTOR | Trigger: TPL_REASON
```

Un modèle équivalent au comportement par défaut prévu est :

```toml
message_template = "[{project}] {event}: {key} {title}\n{actor} | Trigger: {reason}"
```

Avec la livraison d'issue utilisée dans le [Démarrage rapide](../getting-started/quickstart.md), ce modèle produit :

```
[backend] issue.updated: PROJ-42 Fix login bug
alice | Trigger: unknown
```

## Logique de correspondance des agents {#agent-matching-logic}

Une requête est une tâche de bot dans l'un des cas suivants :

- `bot_context.is_bot_task` vaut `true` et `bot_context` contient un `bot_name` ou un `bot_id` non vide -- la **clé de bot** est `bot_name`, ou `bot_id` en l'absence de nom ; ou
- le payload est une enveloppe de tâche IA du worker avec un `task_id` et un `ai_participant_id` non vides -- la clé de bot (et l'identifiant du bot) est `ai_participant_id`, et le type d'agent provient de `agent_type`, `ai_participant_agent_type`, `payload.bot_agent_type` ou `payload.agent_type`.

Toute autre requête reçoit la réponse `{"status":"ignored","reason":"not_bot_task"}`.

Le service sélectionne ensuite le premier agent, dans l'ordre de la configuration, qui correspond selon la séquence suivante :

1. **Par identité** -- `id` est exactement égal à la clé de bot, ou `name` lui est égal sans tenir compte de la casse ASCII
2. **Par type** -- `agent_type` est exactement égal au type d'agent du bot (`bot_context.bot_agent_type`)
3. **Par route** -- l'agent possède une table `[agents.route]`

À chaque étape, un agent doté d'une table `[agents.route]` n'est éligible que si sa route correspond ; un agent qui n'en a pas n'est jamais exclu par le routage. Si rien ne correspond, la réponse est :

```json
{"bot_key":"Unknown Bot","route":{"agent_type":"cli","bot_id":null,"bot_key":"Unknown Bot","bot_name":"Unknown Bot","event":"issue.assigned","form_key":null,"project_type":null,"trigger_kind":null},"status":"no_agent"}
```

Pour une livraison provenant de l'API Sylvode, la clé de bot est le nom de l'utilisateur bot et le type d'agent du bot est le type d'agent de cet utilisateur (`custom` s'il n'est pas défini). La configuration la plus simple consiste donc en un agent dont le `name` est le nom de l'utilisateur bot.

## Contraintes de routage {#route-constraints}

`[agents.route]` restreint les cas où un agent peut être sélectionné. Chaque liste est facultative ; une liste vide ou omise signifie qu'aucune contrainte ne s'applique sur cette dimension. Une liste non vide correspond lorsque la valeur lue dans le payload est présente et égale à l'une des entrées, sans tenir compte de la casse ASCII ni des espaces en début et en fin.

| Clé | Correspond à |
|-----|---------|
| `bot_names` | Le nom du bot (ou la clé de bot en l'absence de nom) |
| `bot_ids` | L'identifiant du bot (ou la clé de bot en l'absence d'identifiant) |
| `bot_agent_types` | `bot_context.bot_agent_type` (ou le type d'agent de l'enveloppe) |
| `project_types` | `bot_context.project_type`, puis `project_type` / `type_key` au niveau racine, sous `payload` ou `payload.envelope`, sous `project` ou sous `data.project` |
| `trigger_kinds` | `bot_context.trigger_kind`, puis `bot_context.trigger_reason`, puis `trigger_kind`, `payload.trigger_kind`, `payload.trigger`, `task_type` |
| `events` | `event`, puis `event_type`, `payload.event`, `payload.event_type`, `payload.envelope.event_type` |
| `form_keys` | `form_key` au niveau racine, sous `payload`, `metadata` ou `payload.envelope`, ou la partie qui suit `form.` dans `payload.envelope.aggregate.type` |

`bot_names` et `bot_ids` agissent ensemble : lorsque l'une des deux listes est définie, l'agent correspond si le nom figure dans `bot_names` **ou** si l'identifiant figure dans `bot_ids`. Toutes les autres dimensions doivent correspondre simultanément.

Pour une livraison webhook Sylvode, `trigger_kinds` correspond aux valeurs de `trigger_reason` listées ci-dessus, et `events` correspond au nom de l'événement souscrit. L'objet `project` de la livraison ne contient que `id`, `name` et `key` ; `project_types` et `form_keys` ne correspondent donc qu'aux payloads qui contiennent ces champs.

L'objet `route` de chaque réponse `dispatched` et `no_agent` indique les valeurs qui ont été lues, ce qui aide à rédiger les contraintes.

## Exemple multi-agents

```toml
# Agent 1: notification through OpenClaw
[[agents]]
id = "notify-tg"
name = "Telegram Notifier"
agent_type = "openclaw"
message_template = "[{project}] {event}: {key} {title}"

[agents.openclaw]
command = "/usr/local/bin/openclaw"
channel = "telegram"
target = "@my-channel"

# Agent 2: forward comment mentions of any webhook-type bot
[[agents]]
id = "notify-hook"
name = "Hook Forwarder"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"

[agents.route]
bot_agent_types = ["webhook"]
trigger_kinds = ["mentioned"]

# Agent 3: AI coding agent, selected by the bot user name "Code Agent"
# (needs cli_enabled = true under [features])
[[agents]]
id = "coder"
name = "Code Agent"
agent_type = "cli"

[agents.cli]
executor = "claude-code"
workdir = "/opt/projects/backend"
timeout_secs = 600
prompt_template = "Fix issue {issue_id}: {title}\nContext: {reason}"
mcp_config_path = "/etc/sylvode-webhook/mcp-config.json"
skip_callback_state = true  # The AI updates state via MCP directly
```

Dans cette configuration, Sylvode achemine une tâche vers un agent par l'intermédiaire de l'utilisateur bot qu'elle cible : le nom de l'utilisateur bot sélectionne l'agent par identité, tandis que le type d'agent de l'utilisateur bot et le déclencheur le sélectionnent par type ou par route.

## Étapes suivantes

- [Référence des exécuteurs](executors.md) -- documentation détaillée de chaque type d'exécuteur
- [Référence de configuration](../configuration/index.md) -- schéma TOML complet
