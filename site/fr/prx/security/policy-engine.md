---
title: Moteur de politiques
description: Declarative security moteur de politiques for controlling agent tool access and data flow in PRX.
---
# Moteur de politiques

The moteur de politiques is a declarative rule system qui controle what tools an agent can use, what files it can access, et what network requests it can make. Policies are evaluated before every appel d'outil.

## Apercu

Policies sont definis as rules with conditions and actions:

- **Allow rules** -- explicitly permit specific operations
- **Deny rules** -- explicitly block specific operations
- **Defaut action** -- applied when no rule matches (deny par defaut)

## Policy Format

```toml
[security.policy]
default_action = "deny"

[[security.policy.rules]]
name = "allow-read-workspace"
action = "allow"
tools = ["fs_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-dirs"
action = "deny"
tools = ["fs_read", "fs_write"]
paths = ["/etc/**", "/root/**", "**/.ssh/**"]

[[security.policy.rules]]
name = "allow-http-approved-domains"
action = "allow"
tools = ["http_request"]
domains = ["api.github.com", "api.openai.com"]
```

## Rule Evaluation

Rules are evaluated in order. The first matching rule determine the action. Si aucun rule matches, la valeur par defaut action is applied.

## Built-in Policies

PRX ships with sensible default policies that:

- Block access to system directories and sensitive files
- Require explicit approval for destructive operations
- Rate-limit network requests
- Log all execution d'outils for audit

## Voir aussi Pages

- [Security Overview](/fr/prx/security/)
- [Sandbox](/fr/prx/security/#sandbox)
- [Threat Model](/fr/prx/security/#threat-model)

---

## Device Pairing {#pairing}

PRX utilise a device pairing model to authenticate agent instances et establish trust between nodes. Pairing garantit that uniquement authorized devices can connect to et control l'agent.

### Apercu

The pairing process:

1. Generate a unique device identity (Ed25519 keypair)
2. Exchange public keys between the controller and agent
3. Verify identity via un challenge-response protocol
4. Establish an encrypted communication channel

### Pairing Flow

```
Controller                    Agent
    │                           │
    │──── Pairing Request ─────►│
    │                           │
    │◄─── Challenge ───────────│
    │                           │
    │──── Signed Response ─────►│
    │                           │
    │◄─── Pairing Confirmed ───│
```

### Configuration

```toml
[security.pairing]
require_pairing = true
max_paired_devices = 5
challenge_timeout_secs = 30
```

### Managing Paired Devices

```bash
prx pair list          # List paired devices
prx pair add           # Start pairing flow
prx pair remove <id>   # Remove a paired device
prx pair revoke-all    # Revoke all pairings
```

### Voir aussi Pages

- [Security Overview](/fr/prx/security/)
- [Nondes](/fr/prx/nodes/)
- [Secrets Management](/fr/prx/security/#secrets)

---

## Approval Workflow {#approval}

Lorsque la politique de securite d'un outil est definie a `"supervised"`, PRX met en pause execution et attend for approbation humaine before running l'outil call. This provides a critical safety layer for high-risk operations -- shell commands, file writes, network requests, ou any action that could have irreversible consequences.

### Apercu

Le flux d'approbation se situe entre la boucle de l'agent et l'execution d'outil:

```
Agent Loop
    │
    ├── LLM emits tool call: shell("rm -rf /tmp/data")
    │
    ▼
┌───────────────────────────────────┐
│        Policy Engine              │
│                                   │
│  Tool: "shell"                    │
│  Policy: "supervised"             │
│  Action: REQUIRE APPROVAL         │
└───────────────┬───────────────────┘
                │
                ▼
┌───────────────────────────────────┐
│      Approval Request             │
│                                   │
│  Pending...                       │
│  ├── Notify supervisor            │
│  ├── Wait for response            │
│  └── Timeout after N seconds      │
└───────────────┬───────────────────┘
                │
         ┌──────┴──────┐
         │             │
    ┌────▼────┐   ┌────▼────┐
    │ Approved│   │ Denied  │
    │         │   │         │
    │ Execute │   │ Return  │
    │ tool    │   │ error   │
    └─────────┘   └─────────┘
```

### Configuration

#### Setting Tool Policies

Configure which tools require approval in `config.toml`:

```toml
[security.tool_policy]
# Default policy for all tools.
# "allow" -- execute immediately
# "deny" -- block execution entirely
# "supervised" -- require approval before execution
default = "allow"

# Per-tool policy overrides.
[security.tool_policy.tools]
shell = "supervised"
file_write = "supervised"
http_request = "supervised"
git_operations = "allow"
memory_store = "allow"
browser = "deny"

# Group-level policies.
[security.tool_policy.groups]
sessions = "allow"
automation = "supervised"
```

#### Approval Settings

```toml
[security.approval]
# How long to wait for a response before timing out (seconds).
timeout_secs = 300

# Action when approval times out: "deny" or "allow".
# "deny" is the safe default -- unanswered requests are rejected.
on_timeout = "deny"

# Notification channel for approval requests.
# The supervisor is notified through this channel.
notify_channel = "telegram"

# Supervisor user ID or identifier.
# Only this user can approve or deny requests.
supervisor_id = "admin"

# Auto-approve patterns: tool calls matching these patterns
# are approved automatically without human intervention.
# Use with caution.
[[security.approval.auto_approve]]
tool = "shell"
command_pattern = "^(ls|cat|head|tail|wc|grep|find|echo) "

[[security.approval.auto_approve]]
tool = "file_write"
path_pattern = "^/tmp/"
```

### Approval Flow

#### Step 1: Policy Check

When l'agent emet a appel d'outil, the moteur de politiques evaluates it:

1. Check per-tool policy (`security.tool_policy.tools.<name>`)
2. Si aucun per-tool policy, check group policy (`security.tool_policy.groups.<group>`)
3. Si aucun group policy, use la valeur par defaut policy (`security.tool_policy.default`)

Si le resolved policy is `"supervised"`, le flux d'approbation est declenche.

#### Step 2: Auto-Approve Check

Before notifying the supervisor, PRX verifie if la requete matches any `auto_approve` pattern. Auto-approve rules use regex patterns to match tool arguments:

| Champ | Description |
|-------|-------------|
| `tool` | Tool name that the rule applies to |
| `command_pattern` | Regex pattern matched against the shell command (for `shell` tool) |
| `path_pattern` | Regex pattern matched against file paths (for `file_write`, `file_read`) |
| `url_pattern` | Regex pattern matched against URLs (for `http_request`) |
| `args_pattern` | Regex pattern matched against the full JSON arguments |

Si un match is found, la requete is auto-approved et execution proceeds immediately. This est utile pour safe, read-only commands that would create excessive approval fatigue.

#### Step 3: Nontification

Si aucun auto-approve rule matches, PRX cree an approval request and notifies the supervisor:

```
[APPROVAL REQUIRED]

Tool: shell
Arguments: {"command": "rm -rf /tmp/data"}
Session: abc-123
Agent: default
Time: 2026-03-21 14:30:22 UTC

Reply with:
  /approve -- execute the tool call
  /deny -- reject the tool call
  /deny reason: <explanation> -- reject with reason
```

The notification is sent via le configured `notify_channel`. Supported channels:

| Channel | Nontification Method |
|---------|-------------------|
| Telegram | Message to supervisor's chat |
| Discord | DM to supervisor |
| Slack | DM to supervisor |
| CLI | Terminal prompt (stdin) |
| Email | Email pour configurerd address |
| Webhook | HTTP POST pour configurerd URL |

#### Step 4: Wait

L'boucle de l'agent met en pause tandis que waiting pour le supervisor's response. During this time:

- L'agent ne peut pas execute any tools (the current appel d'outil blocks)
- Other sessions continue to operate independently
- The approval request hcomme un unique ID for tracking

#### Step 5: Resolution

The supervisor responds with one of:

| Response | Effect |
|----------|--------|
| **Approve** | L'outil call executes normally and le resultat is retournes to l'agent |
| **Deny** | L'outil call est rejete and an error message is retournes to l'agent |
| **Deny with reason** | Same as deny, mais le reason is inclus dans l'erreur message so l'agent can adapt |
| **Timeout** | The `on_timeout` action is applied (par defaut : deny) |

### Request Lifecycle

Each approval request transitions via lese states:

```
PENDING → APPROVED → EXECUTED
       → DENIED
       → TIMED_OUT
       → CANCELLED (if the session ends before resolution)
```

| State | Description |
|-------|-------------|
| `PENDING` | Waiting for supervisor response |
| `APPROVED` | Supervisor approved, tool executing |
| `EXECUTED` | Tool execution completed after approval |
| `DENIED` | Supervisor explicitly denied la requete |
| `TIMED_OUT` | Non response within `timeout_secs` |
| `CANCELLED` | Session terminated before resolution |

### Approval Interfaces

In CLI mode, approval requests appear as interactive terminal prompts with tool name, arguments, and risk level. For programmatic access, PRX expose a REST API:

```bash
# List pending requests / approve / deny
curl http://localhost:8080/api/approvals?status=pending
curl -X POST http://localhost:8080/api/approvals/{id}/approve
curl -X POST http://localhost:8080/api/approvals/{id}/deny \
  -d '{"reason": "Not permitted"}'
```

### Audit Trail

All approval decisions sont enregistres dans le activity log with fields: `request_id`, `tool`, `arguments`, `session_id`, `decision`, `decided_by`, `decided_at`, `reason`, et `execution_result`. Access via `prx audit approvals --last 50` ou export with `--format json`.

### Securite Nontes

- **Defaut deny on timeout** -- always set `on_timeout = "deny"` in production. Allowing unanswered requests to proceed defeats the purpose of supervision.
- **Auto-approve carefully** -- overly broad auto-approve patterns can bypass the approval workflow. Use specific regex patterns and review them regularly.
- **Supervisor authentication** -- ensure the `notify_channel` authenticates the supervisor. A compromised notification channel could allow unauthorized approvals.
- **Rate limiting** -- if an agent repeatedly triggers approval requests pour le same operation, envisagez updating la politique to `"deny"` for that tool or adding a more specific auto-approve rule.
- **Multi-supervisor** -- in team deployments, envisagez configuring multiple supervisors. Any one of them can approve or deny.

### Voir aussi Pages

- [Security Overview](/fr/prx/security/)
- [Moteur de politiques](/fr/prx/security/policy-engine)
- [Sandbox](/fr/prx/security/#sandbox)
- [Journalisation d'audit](#audit)
- [Tools Overview](/fr/prx/tools/)

---

## Journalisation d'audit {#audit}

PRX inclut un systeme de journalisation d'audit integre qui enregistre toutes les operations pertinentes pour la securite. The `AuditLogger` tracks who did what, when, and whether it succeeded -- providing a tamper-evident trail for compliance, incident response, and forensic analysis.

### Apercu

The audit system captures structured events for every security-sensitive action:

- Authentication attempts (success and failure)
- Authorization decisions (allow and deny)
- Configuration changes
- Tool executions and sandbox events
- Memory access and modification
- Channel connections and disconnections
- Evolution proposals and applications
- Plugin lifecycle events

Chaque evenement d'audit inclut un horodatage, l'identite de l'acteur, la description de l'action, la ressource cible et le resultat.

### Audit Event Structure

Each audit event est un enregistrement structure avec les elements suivants fields:

| Champ | Type | Description |
|-------|------|-------------|
| `timestamp` | `DateTime<Utc>` | When l'evenement occurred (UTC, nanosecond precision) |
| `event_id` | `String` | Unique identifier for l'evenement (UUIDv7, time-ordered) |
| `actor` | `Actor` | Who performed the action (user, agent, system, or plugin) |
| `action` | `String` | What was done (e.g., `auth.login`, `tool.execute`, `config.update`) |
| `target` | `String` | The resource acted upon (e.g., session ID, config key, file path) |
| `outcome` | `Outcome` | Result: `success`, `failure`, or `denied` |
| `metadata` | `Map<String, Valeur>` | Additional context (IP address, reason for denial, etc.) |
| `session_id` | `Option<String>` | Associated session d'agent, if any |
| `severity` | `Severity` | Event severity: `info`, `warning`, `critical` |

#### Actor Types

| Actor Type | Description | Example |
|-----------|-------------|---------|
| `user` | A human user identified by channel or API auth | `user:telegram:123456789` |
| `agent` | The PRX agent itself | `agent:default` |
| `system` | Internal system processes (cron, evolution) | `system:evolution` |
| `plugin` | A WASM plugin | `plugin:my-plugin:v1.2.0` |

#### Action Categories

Actions follow a dot-separated namespace convention:

| Category | Actions | Severity |
|----------|---------|----------|
| `auth.*` | `auth.login`, `auth.logout`, `auth.token_refresh`, `auth.pairing` | info / warning |
| `authz.*` | `authz.allow`, `authz.deny`, `authz.policy_check` | info / warning |
| `config.*` | `config.update`, `config.reload`, `config.hot_reload` | warning |
| `tool.*` | `tool.execute`, `tool.sandbox_escape_attempt`, `tool.timeout` | info / critical |
| `memory.*` | `memory.store`, `memory.recall`, `memory.delete`, `memory.compact` | info |
| `channel.*` | `channel.connect`, `channel.disconnect`, `channel.error` | info / warning |
| `evolution.*` | `evolution.propose`, `evolution.apply`, `evolution.rollback` | warning / critical |
| `plugin.*` | `plugin.load`, `plugin.unload`, `plugin.error`, `plugin.permission_denied` | info / warning |
| `session.*` | `session.create`, `session.terminate`, `session.timeout` | info |

### Configuration

```toml
[security.audit]
enabled = true
min_severity = "info"           # minimum severity to log: "info", "warning", "critical"

[security.audit.file]
enabled = true
path = "~/.local/share/prx/audit.log"
format = "jsonl"                # "jsonl" or "csv"
max_size_mb = 100               # rotate when file exceeds this size
max_files = 10                  # keep up to 10 rotated files
compress_rotated = true         # gzip rotated files

[security.audit.database]
enabled = false
backend = "sqlite"              # "sqlite" or "postgres"
path = "~/.local/share/prx/audit.db"
retention_days = 90             # auto-delete events older than 90 days
```

### Configuration Reference

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `enabled` | `bool` | `true` | Enable or disable journalisation d'audit globally |
| `min_severity` | `String` | `"info"` | Minimum severity level to record |
| `file.enabled` | `bool` | `true` | Write audit events vers un log file |
| `file.path` | `String` | `"~/.local/share/prx/audit.log"` | Path vers le journal d'audit file |
| `file.format` | `String` | `"jsonl"` | Log format: `"jsonl"` (one JSON object per line) or `"csv"` |
| `file.max_size_mb` | `u64` | `100` | Maximum file size before rotation (MB) |
| `file.max_files` | `u32` | `10` | Number of rotated files to retain |
| `file.compress_rotated` | `bool` | `true` | Compress rotated log files with gzip |
| `database.enabled` | `bool` | `false` | Write audit events vers un database |
| `database.backend` | `String` | `"sqlite"` | Database backend: `"sqlite"` or `"postgres"` |
| `database.path` | `String` | `""` | Database path (SQLite) or connection URL (PostgreSQL) |
| `database.retention_days` | `u64` | `90` | Auto-delete events older than N days. 0 = keep forever |

### Storage Backends

#### File (JSONL)

La valeur par defaut backend ecrit un objet JSON par ligne dans un fichier journal. Ce format est compatible avec standard log analysis tools (jq, grep, Elasticsearch ingest).

Example log entry:

```json
{
  "timestamp": "2026-03-21T10:15:30.123456789Z",
  "event_id": "019520a8-1234-7000-8000-000000000001",
  "actor": {"type": "user", "id": "user:telegram:123456789"},
  "action": "tool.execute",
  "target": "shell:ls -la /tmp",
  "outcome": "success",
  "metadata": {"sandbox": "bubblewrap", "duration_ms": 45},
  "session_id": "sess_abc123",
  "severity": "info"
}
```

#### Database (SQLite / PostgreSQL)

Le backend base de donnees stocke les evenements dans une table structuree avec des index sur `timestamp`, `actor`, `action`, and `severity` for efficient querying.

### Querying Audit Trails

#### CLI Queries

```bash
# View recent audit events
prx audit log --tail 50

# Filter by action category
prx audit log --action "auth.*" --last 24h

# Filter by severity
prx audit log --severity critical --last 7d

# Filter by actor
prx audit log --actor "user:telegram:123456789"

# Export to JSON
prx audit log --last 30d --format json > audit_export.json
```

#### Database Queries

When en utilisant le database backend, you can query directly with SQL:

```sql
-- Failed authentication attempts in the last 24 hours
SELECT * FROM audit_events
WHERE action LIKE 'auth.%'
  AND outcome = 'failure'
  AND timestamp > datetime('now', '-24 hours')
ORDER BY timestamp DESC;

-- Tool execution by a specific user
SELECT action, target, outcome, timestamp
FROM audit_events
WHERE actor_id = 'user:telegram:123456789'
  AND action LIKE 'tool.%'
ORDER BY timestamp DESC
LIMIT 100;

-- Critical events summary
SELECT action, COUNT(*) as count
FROM audit_events
WHERE severity = 'critical'
  AND timestamp > datetime('now', '-7 days')
GROUP BY action
ORDER BY count DESC;
```

### Compliance

The journalisation d'audit system is designed to support compliance requirements:

- **Immutability** -- log files are append-only; rotated files peut etre integrity-checked with checksums
- **Completeness** -- all security-relevant operations sont journalises par defaut au `info` level
- **Retention** -- configurable retention periods avec unutomatic rotation and deletion
- **Nonn-repudiation** -- every event includes an actor identity and timestamp
- **Availability** -- dual output (file + database) garantit events are not lost if one backend fails

#### Recommended Settings for Compliance

```toml
[security.audit]
enabled = true
min_severity = "info"

[security.audit.file]
enabled = true
format = "jsonl"
max_size_mb = 500
max_files = 50
compress_rotated = true

[security.audit.database]
enabled = true
backend = "postgres"
path = "postgresql://audit_user:password@localhost/prx_audit"
retention_days = 365
```

### Performance

The journal d'auditger est concu pour minimal overhead:

- Events are written asynchronously via a bounded channel (default capacity: 10,000 events)
- File writes are buffered and flushed periodically (every 1 second or every 100 events)
- Database writes are batched (default batch size: 50 events)
- If l'evenement channel is full, events are dropped avec un warning counter (never bloque the main boucle de l'agent)

### Limiteations

- Le fichier backend ne fait pas provide built-in tamper detection (envisagez external integrity monitoring for high-security deployments)
- Audit events from plugin code sont journalises by l'hote; plugins ne peut pas bypass the audit system
- The CSV format ne fait pas support nested metadata fields (use JSONL for full fidelity)
- Database retention cleanup runs once per hour; events may persist slightly beyond the configured retention period

### Voir aussi Pages

- [Security Overview](/fr/prx/security/)
- [Moteur de politiques](/fr/prx/security/policy-engine) -- authorization decisions that generate audit events
- [Sandbox](/fr/prx/security/#sandbox) -- execution d'outil isolation
- [Threat Model](/fr/prx/security/#threat-model) -- security architecture and trust boundaries
