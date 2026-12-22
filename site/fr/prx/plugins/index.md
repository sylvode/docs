---
title: Systeme de plugins
description: Apercu du systeme de plugins WASM de PRX pour etendre les capacites de l'agent.
---
# Systeme de plugins

PRX prend en charge un systeme de plugins WebAssembly (WASM) qui permet d'etendre les capacites de l'agent sans modifier le code source principal. Les plugins s'executent dans un runtime WASM sandboxe avec un acces controle aux fonctions hote.

## Apercu

Le systeme de plugins fournit :

- **Execution sandboxee** -- les plugins s'executent en WASM avec isolation memoire
- **API de fonctions hote** -- acces controle aux requetes HTTP, au systeme de fichiers et a l'etat de l'agent
- **Rechargement a chaud** -- charger et decharger des plugins sans redemarrer le daemon
- **Support multi-langage** -- ecrivez des plugins en Rust, Go, C ou tout langage compilant vers WASM

## Types de plugins

| Type | Description | Exemple |
|------|-------------|---------|
| **Plugins d'outils** | Ajouter de nouveaux outils a l'agent | Integrations d'API personnalisees |
| **Plugins de canaux** | Ajouter de nouveaux canaux de messagerie | Plateforme de chat personnalisee |
| **Plugins de filtres** | Pre/post-traitement des messages | Moderation de contenu |
| **Plugins de fournisseurs** | Ajouter de nouveaux fournisseurs LLM | Endpoints de modeles personnalises |

## Demarrage rapide

```bash
# Install a plugin from a URL
prx plugin install https://example.com/my-plugin.wasm

# List installed plugins
prx plugin list

# Enable/disable a plugin
prx plugin enable my-plugin
prx plugin disable my-plugin
```

## Configuration

```toml
[plugins]
enabled = true
directory = "~/.local/share/prx/plugins"
max_memory_mb = 64
max_execution_time_ms = 5000

[[plugins.registry]]
name = "my-plugin"
path = "~/.local/share/prx/plugins/my-plugin.wasm"
enabled = true
```

## Pages associees

- [Architecture](#architecture)
- [Guide du developpeur](/fr/prx/plugins/developer-guide)
- [Fonctions hote](/fr/prx/plugins/developer-guide#host-functions)
- [PDK (Kit de developpement de plugins)](/fr/prx/plugins/developer-guide#pdk)
- [Exemples](/fr/prx/plugins/developer-guide#examples)

---

## Plugin Architecture {#architecture}

Le systeme de plugins PRX est construit sur un runtime WASM qui fournit un environnement d'execution securise et portable for third-party code. Cette page decrit the technical architecture.

### Runtime

PRX utilise le runtime Wasmtime pour executer les plugins WASM. Chaque plugin instance s'execute dans its own WASM store with isolated linear memory.

```
┌──────────────────────────────┐
│         PRX Host             │
│                              │
│  ┌────────────────────────┐  │
│  │    WASM Runtime         │  │
│  │  ┌──────┐  ┌──────┐   │  │
│  │  │Plugin│  │Plugin│   │  │
│  │  │  A   │  │  B   │   │  │
│  │  └──┬───┘  └──┬───┘   │  │
│  │     │         │        │  │
│  │  Host Functions API    │  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```

### Host-Guest Boundary

Plugins communicate with l'hote via un defined set of host functions. La frontiere impose :

- **Type safety** -- all function parameters are valide
- **Resource limits** -- memory and CPU usage are capped
- **Permission checks** -- each host function call is authorized against le plugin's permission manifest

### Memory Model

Chaque plugin has its own linear memory space (default 64 MB). Data is exchanged between host et guest through shared memory buffers with explicit serialization.

### Plugin Lifecycle

1. **Load** -- WASM binary is loaded and valide
2. **Initialize** -- plugin's `init()` function est appele avec configuration
3. **Ready** -- plugin registers its capabilities (tools, channels, etc.)
4. **Execute** -- host invokes plugin functions as needed
5. **Shutdown** -- plugin's `shutdown()` function is called for cleanup

### Voir aussi Pages

- [Plugin System Overview](/fr/prx/plugins/)
- [Host Functions](/fr/prx/plugins/developer-guide#host-functions)
- [Developer Guide](/fr/prx/plugins/developer-guide)

---

## Event Bus {#event-bus}

The PRX event bus permet la communication entre les plugins et le systeme hote via un topic-based publish/subscribe mechanism. Plugins can publish events, subscribe to topics, et react to lifecycle events -- all without direct coupling between components.

### Apercu

L'evenement bus provides:

- **Topic-based routing** -- events are published to hierarchical topics and delivered to matching subscribers
- **Wildcard subscriptions** -- subscribe to entire topic subtrees with glob-style patterns
- **Payload limits** -- maximum 64 KB per event payload pour empecher resource abuse
- **Recursion protection** -- maximum 8 levels of event-triggered-event depth pour empecher infinite loops
- **At-most-once delivery** -- events are delivered to subscribers without persistence or retry

### Topic Structure

Topics follow a hierarchical dot-separated naming convention under the `prx.` namespace:

```
prx.<category>.<event>
```

#### Built-in Topics

| Topic | Published By | Description |
|-------|-------------|-------------|
| `prx.lifecycle.started` | Host | PRX has started et tous les composants are initialized |
| `prx.lifecycle.stopping` | Host | PRX is shutting down; plugins should clean up |
| `prx.lifecycle.config_reloaded` | Host | Configuration was hot-reloaded |
| `prx.session.created` | Host | A new session d'agent was created |
| `prx.session.terminated` | Host | An session d'agent was terminated |
| `prx.session.message` | Host | A message was sent or received in a session |
| `prx.channel.connected` | Host | A channel established a connection |
| `prx.channel.disconnected` | Host | A channel lost its connection |
| `prx.channel.error` | Host | A channel encountered an error |
| `prx.tool.before_execute` | Host | A tool is about to be executed (peut etre intercepted) |
| `prx.tool.after_execute` | Host | A execution d'outil completed |
| `prx.plugin.loaded` | Host | A plugin was loaded |
| `prx.plugin.unloaded` | Host | A plugin was unloaded |
| `prx.evolution.proposed` | Host | A self-evolution proposal was generated |
| `prx.evolution.applied` | Host | A self-evolution change wcomme unpplied |
| `prx.evolution.rolled_back` | Host | A self-evolution change was rolled back |
| `prx.memory.stored` | Host | A memory entry was stored |
| `prx.memory.recalled` | Host | Memories were recalled for context |
| `prx.cron.tick` | Host | A cron heartbeat occurred |

#### Custom Topics

Plugins can publish to custom topics under their own namespace:

```
prx.plugin.<plugin_name>.<event>
```

Par exemple, a weather plugin might publish:

```
prx.plugin.weather.forecast_updated
prx.plugin.weather.alert_issued
```

### Subscription Patterns

#### Exact Match

Subscribe to un seul specific topic:

```rust
event_bus.subscribe("prx.session.created", handler);
```

#### Wildcard Match

Subscribe to all topics under a subtree using `*` (single level) or `**` (multi-level):

```rust
// All session events
event_bus.subscribe("prx.session.*", handler);

// All lifecycle events
event_bus.subscribe("prx.lifecycle.*", handler);

// All events from a specific plugin
event_bus.subscribe("prx.plugin.weather.*", handler);

// All events (use sparingly)
event_bus.subscribe("prx.**", handler);
```

| Modele | Correspondance | Does Nont Match |
|---------|---------|---------------|
| `prx.session.*` | `prx.session.created`, `prx.session.terminated` | `prx.session.message.sent` |
| `prx.session.**` | `prx.session.created`, `prx.session.message.sent` | `prx.channel.connected` |
| `prx.*.connected` | `prx.channel.connected` | `prx.channel.error` |
| `prx.**` | Everything under `prx.` | Topics outside the `prx.` namespace |

### Event Structure

Chaque evenement contains:

| Champ | Type | Description |
|-------|------|-------------|
| `topic` | `String` | The full topic path (e.g., `prx.session.created`) |
| `payload` | `Vec<u8>` | Serialized event data (JSON by convention, max 64 KB) |
| `source` | `String` | The publisher's identity (e.g., `host`, `plugin:weather`) |
| `timestamp` | `u64` | Unix timestamp in milliseconds |
| `correlation_id` | `Option<String>` | Optionnel ID for tracing related events |

#### Payload Format

Payloads are serialized as JSON by convention. Each topic defines its own payload schema. Par exemple:

**`prx.session.created`:**

```json
{
  "session_id": "sess_abc123",
  "channel": "telegram",
  "user_id": "user:telegram:123456789"
}
```

**`prx.tool.after_execute`:**

```json
{
  "session_id": "sess_abc123",
  "tool_name": "shell",
  "command": "ls -la /tmp",
  "duration_ms": 45,
  "success": true
}
```

### Configuration

```toml
[plugins.event_bus]
enabled = true
max_payload_bytes = 65536           # 64 KB
max_recursion_depth = 8             # prevent infinite event loops
max_subscribers_per_topic = 64      # limit subscribers per topic
channel_capacity = 1024             # internal event queue capacity
delivery_timeout_ms = 5000          # timeout for slow subscribers
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable l'evenement bus |
| `max_payload_bytes` | `usize` | `65536` | Maximum event payload size (64 KB) |
| `max_recursion_depth` | `u8` | `8` | Maximum depth of event-triggered-event chains |
| `max_subscribers_per_topic` | `usize` | `64` | Maximum subscribers per exact topic |
| `channel_capacity` | `usize` | `1024` | Bounded channel capacity for l'evenement queue |
| `delivery_timeout_ms` | `u64` | `5000` | Maximum time to wait pour un subscriber to process an event |

### Using the Event Bus in Plugins

#### PDK (Plugin Development Kit)

The PRX PDK provides helper functions for event bus interaction within WASM plugins:

```rust
use prx_pdk::event_bus;

// Subscribe to events
event_bus::subscribe("prx.session.created", |event| {
    let payload: SessionCreated = serde_json::from_slice(&event.payload)?;
    log::info!("New session: {}", payload.session_id);
    Ok(())
})?;

// Publish an event
let payload = serde_json::to_vec(&MyEvent { data: "hello" })?;
event_bus::publish("prx.plugin.my_plugin.my_event", &payload)?;
```

#### Subscribing in Plugin Manifest

Plugins declare their subscriptions in the manifest file:

```toml
# plugin.toml
[plugin]
name = "my-plugin"
version = "1.0.0"

[permissions]
event_bus_subscribe = [
    "prx.session.*",
    "prx.tool.after_execute",
]
event_bus_publish = [
    "prx.plugin.my_plugin.*",
]
```

L'hote applique these permission declarations. A plugin ne peut pas subscribe to or publish topics outside its declared permissions.

### Delivery Guarantees

L'evenement bus provides **at-most-once** delivery:

- Events are dispatched to all matching subscribers asynchronously
- Si un subscriber est lent ou ne repond pas, l'evenement est supprime after `delivery_timeout_ms`
- Si le internal event queue is full (`channel_capacity` reached), new events are dropped avec un warning
- There is no persistence, retry, or acknowledgement mechanism

For cas d'utilisations requiring guaranteed delivery, envisagez en utilisant le webhook system or an external message queue.

### Recursion Protection

When an event handler publishes another event, it creates a chain. Le bus d'evenements suit la profondeur de recursion and applique `max_recursion_depth`:

```
prx.session.created           ← depth 0
  → handler publishes prx.plugin.audit.session_log    ← depth 1
    → handler publishes prx.plugin.metrics.counter     ← depth 2
      → ...
```

Si le depth exceeds the limit, l'evenement est supprime and a warning est journalise:

```
WARN event_bus: Recursion depth 8 exceeded for topic prx.plugin.metrics.counter, event dropped
```

### Intercepting Tool Execution

The `prx.tool.before_execute` event supports interception. Les abonnes peuvent modifier ou annuler un appel d'outil before it runs:

```rust
event_bus::subscribe("prx.tool.before_execute", |event| {
    let mut payload: ToolBeforeExecute = serde_json::from_slice(&event.payload)?;

    // Block dangerous commands
    if payload.tool_name == "shell" && payload.args.contains("rm -rf") {
        return Err(EventBusError::Rejected("Dangerous command blocked".into()));
    }

    Ok(())
})?;
```

When any subscriber retours an error, l'outil execution is cancelled et l'erreur is reported to l'agent.

### Monitoring

#### CLI

```bash
# View recent event bus activity
prx events --tail 50

# Filter by topic pattern
prx events --topic "prx.session.*"

# Show event payloads
prx events --verbose

# View subscriber counts
prx events stats
```

#### Metrics

L'evenement bus expose Prometheus metrics:

| Metric | Type | Description |
|--------|------|-------------|
| `prx_event_bus_published_total` | Counter | Total events published by topic |
| `prx_event_bus_delivered_total` | Counter | Total events delivered to subscribers |
| `prx_event_bus_dropped_total` | Counter | Events dropped (queue full, timeout, recursion) |
| `prx_event_bus_delivery_duration_seconds` | Histogram | Time to deliver events to subscribers |
| `prx_event_bus_subscribers` | Gauge | Current subscriber count by topic |

### Limiteations

- At-most-once delivery means events peut etre lost si le queue is full or subscribers are slow
- L'evenement bus is local vers le PRX process; events are not distributed across nodes
- Payload size is capped at 64 KB; large data devrait etre referenced by ID plutot que embedded
- Wildcard subscriptions (especially `prx.**`) can generate significant load; use sparingly
- Plugin event handlers run in the WASM sandbox and ne peut pcomme unccess le fichiersystem or network directly
- Event ordering is best-effort; subscribers may receive events sur order under high load

### Voir aussi Pages

- [Plugin System Overview](/fr/prx/plugins/)
- [Plugin Architecture](#architecture) -- WASM runtime and host-guest boundary
- [Developer Guide](/fr/prx/plugins/developer-guide) -- building plugins avec le PDK
- [Host Functions](/fr/prx/plugins/developer-guide#host-functions) -- host functions available to plugins
- [Webhooks](/fr/prx/gateway/#webhooks) -- for guaranteed delivery to external systems
