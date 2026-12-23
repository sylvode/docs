---
title: MCP-Server
description: "Der Sylvode-MCP-Server stellt 189 Tools, 4 statische Ressourcen und 22 Ressourcenvorlagen über HTTP, stdio und SSE bereit. Jede HTTP- und SSE-Anfrage handelt als der eigene Arbeitsbereichs-Bot des Aufrufers."
---
# MCP-Server

Sylvode enthält einen integrierten **MCP-Server (Model Context Protocol)**, mit dem KI-Assistenten mit Projekten, Issues, Sprints, Labels, Kommentaren, Vorschlägen, Formularen, Plugins, Flow-Objekten und mehr arbeiten können. Er stellt **189 Tools** bereit; die Anzahl und ein Hash der sortierten Tool-Namen sind in `apps/mcp-server/tool-registry-baseline.json` festgeschrieben und werden gegen die laufende Registry geprüft.

Der Server ist das Binary `mcp-server`, gestartet mit `serve`. Er hält weder eine Datenbankverbindung noch einen Signaturschlüssel: Jeden Aufruf leitet er an die Sylvode-API weiter.

## Transporte

| Transport | Befehl | Endpunkte |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | JSON-RPC über stdin/stdout |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- kein `/mcp/rpc` |

Transport und Listen-Adresse stammen aus `mcp.transport` (Standard `stdio`) und `mcp.bind_addr` (Standard `127.0.0.1:8090`) in der Konfigurationsdatei oder aus `--transport` und `--bind-addr`, die die Datei überschreiben. Nur der HTTP-Transport bedient alle Endpunkte auf einem Port. Der mitgelieferte Compose-Stack führt `serve --transport http --bind-addr 0.0.0.0:8090` aus und veröffentlicht Port `8090`.

## Authentifizierung {#authentication}

**Eine HTTP- oder SSE-Anfrage wird als ihr eigener Aufrufer ausgeführt.** `/mcp/rpc`, `/sse` und `/messages` verlangen `Authorization: Bearer <opr_ bot token>` und beantworten alles andere mit `401`; nur `/health` ist offen, damit Health-Checks weiter funktionieren. Der Server leitet das von der Anfrage vorgelegte Token unverändert an die API weiter, und die API authentifiziert es; jeder Aufruf erfolgt also durch einen benannten Bot, und das Audit-Protokoll zeichnet diesen Bot auf. Es gibt kein gemeinsames Eingangsgeheimnis und keine Einstellung, die dies lockert.

Der stdio-Transport und die CLI haben keinen Header pro Anfrage und handeln daher als `mcp.bot_token` aus der Konfigurationsdatei.

Ein Bot-Token gehört zu einem Arbeitsbereich, hat das Präfix `opr_` und trägt Berechtigungen: `read` (sichere HTTP-Methoden), `write` (ergänzt die unsicheren Methoden) und `admin` (gilt zusätzlich als Arbeitsbereichsadministrator). Es ist außerdem an eine Transportschnittstelle gebunden, und die API lehnt es auf jeder anderen ab: Verwenden Sie `mcp_stdio` für einen stdio-Client, `mcp_http` oder `mcp_sse` für einen Client eines gemeinsam genutzten HTTP- oder SSE-Servers. In der Web-UI angelegte Tokens verwenden die Schnittstelle `rest`; legen Sie MCP-Tokens daher mit `POST /api/v1/workspaces/{workspace_id}/bots` und einer `transport_surface` an; siehe [Bot-Tokens](/de/sylvode/workspace/#bot-tokens). Das unverschlüsselte Token wird genau einmal angezeigt, beim Anlegen.

## Konfiguration

Der Server liest den Abschnitt `[mcp]` einer Sylvode-Konfigurationsdatei und keine Umgebungsvariablen:

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

Die vollständige Datei beschreibt die [Konfigurationsreferenz](/de/sylvode/configuration/). `--api-url`, `--bot-token`, `--workspace-id`, `--transport` und `--bind-addr` überschreiben die Datei; bewahren Sie das Token in der Datei auf, denn ein Wert in `argv` ist für andere lokale Prozesse lesbar.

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

Es gibt keinen `env`-Block. Verwenden Sie einen absoluten `--config`-Pfad: Der Standard `config/sylvode.toml` ist relativ zu dem Arbeitsverzeichnis, in dem der MCP-Client den Prozess startet.

### HTTP-Clients

Ein gemeinsam genutzter Server bedient viele Aufrufer, und jeder Client sendet **sein eigenes** Bot-Token:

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

### HTTP-Modus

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

Wird `params.project_id` an `tools/list` übergeben, liefert der Aufruf die nach den Fähigkeiten dieses Projekts gefilterte Tool-Menge.

### SSE-Modus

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

Die mitgelieferte `docker-compose.yml` definiert den Dienst so:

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

Seine Konfigurationsdatei enthält nur `[logging]` und `[mcp]`, ohne Datenbank-URL und ohne Signaturschlüssel.

## Tools (189)

Anzahl pro Domäne in der Registry:

| Domäne | Anzahl | Beispiel-Tools |
|--------|------:|---------------|
| Flow: Objekte, Collections, Datensätze, Zusammenarbeit, Zustellungen, Feature-Flag | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| Universelle Formulare (Formulare, Datensätze, Ansichten, Berechtigungen, Schemaversionen, Anhänge) | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| Work Items | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| Szenario-Tools | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| Projekte | 5 | `projects.list`, `projects.create` |
| Labels | 5 | `labels.create`, `labels.list_by_project` |
| Plugins | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| Vorschläge und Prüfergebnisse | 5 | `proposals.create`, `check_results.create` |
| Projekttypen und Ressourcen | 6 | `project_types.get`, `project_resources.create` |
| Import alter Seiten | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| Sprints | 4 | `sprints.create`, `sprints.update` |
| Kommentare | 3 | `comments.create`, `comments.list`, `comments.delete` |
| Kontext | 3 | `context.get_project`, `context.get_agent_policy` |
| Szenariovorlagen | 3 | `scenario_templates.list`, `scenario_templates.install` |
| Einzelne Tools | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

Die vollständige Liste mit exakten Parameterschemata wird aus dem Code erzeugt; verlassen Sie sich nicht auf eine Abschrift. Sie erhalten sie mit dem Binary `list-tools` (keine laufende API nötig) oder mit einem Aufruf von `tools/list`:

```bash
cargo run --bin list-tools
```

### Häufig verwendete Tools

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `projects.list` | -- | Projekte des Arbeitsbereichs des Bots auflisten |
| `projects.create` | `key`, `name` | Projekt anlegen; der Schlüssel darf nur Großbuchstaben und Ziffern enthalten |
| `work_items.list` | `project_id` | Work Items mit optionalen Filtern auflisten, paginiert |
| `work_items.get` | `work_item_id` | Work Item abrufen |
| `work_items.get_by_identifier` | `identifier` | Work Item per Bezeichner abrufen, zum Beispiel `API-42` |
| `work_items.create` | `project_id`, `title` | Work Item anlegen; optional `state`, `priority`, `description`, `assignee_id`, `sprint_id`, `due_at`, `attachments` |
| `work_items.update` | `work_item_id` | Work Item aktualisieren |
| `work_items.search` | `query` | Work Items in allen Projekten durchsuchen, auf die der Aufrufer zugreifen kann |
| `comments.create` | `work_item_id`, `content` | Kommentar anlegen; `@mentions` im Inhalt werden aufgelöst |
| `labels.create` | `name` | Label des Arbeitsbereichs anlegen; `color` ist optional |
| `sprints.create` | `project_id`, `name` | Sprint anlegen |
| `proposals.create` | `title`, `content`, `project_id` | Governance-Vorschlag im Entwurfszustand anlegen |
| `files.upload` | `filename`, `content_base64` | Datei hochladen (höchstens 50 MB) und ihre URL zurückgeben |
| `members.list` | -- | Mitglieder des Arbeitsbereichs und ihre Rollen auflisten |
| `search.all` | `query` | Projekte, Work Items und Kommentare durchsuchen |

Plugins fügen `tools/list` keine Einträge hinzu; Plugin-Logik wird über `plugins.invoke` erreicht.

## Ressourcen

`resources/list` liefert vier statische Ressourcen:

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list` liefert 22 Ressourcenvorlagen, darunter Projekt-, Formular-, Datensatz-, Szenariovorlagen- und Issue-Ressourcen sowie die Flow-Ressourcen `sylvode://objects/{object_id}`, deren Historie und Schema, Collection-Datensätze und den Navigator des Arbeitsbereichs.

`resources/read` akzeptiert außerdem die alte `openpr://`-Form jeder URI. Es liefert denselben Inhalt, wobei `_meta.canonical_uri` auf die `sylvode://`-URI gesetzt ist und bei einem Lesevorgang über `openpr://` zusätzlich `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`. Listen-Endpunkte liefern nur `sylvode://`-URIs.

## Zuordnungs-Header

Wenn der MCP-Server oder die CLI die API aufruft, sendet er `X-Sylvode-MCP-Tool` und `X-Sylvode-MCP-Surface` sowie die alten `X-OpenPR-MCP-Tool` und `X-OpenPR-MCP-Surface` mit denselben Werten. Die API akzeptiert jeden der beiden Sätze; widersprechen sich die Werte eines Feldes, wird die Anfrage mit dem Envelope-Code `401` abgelehnt.

## Agenten-Integration

Für Coding-Agenten stellt das Repository bereit:

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- Workflow-Muster und Tool-Beispiele.
- **Skill-Paket** (`skills/openpr-mcp/SKILL.md`) -- ein gesteuertes Skill mit Workflow-Vorlagen, auch als Ressource `sylvode://skills/openpr-mcp` verfügbar.

Empfohlener Ablauf:

1. Lesen Sie `AGENTS.md` oder die Skill-Ressource, um die Semantik der Tools zu verstehen.
2. Rufen Sie zur Laufzeit `tools/list` auf, um die aktuellen Tools und Schemata zu erhalten.
3. Folgen Sie den Workflow-Mustern: suchen, anlegen, labeln, kommentieren.

## Nächste Schritte

- [CLI](/de/sylvode/cli/) -- `sylvode`-Arbeitsbereichsbefehle und `tools call`
- [API-Überblick](/de/sylvode/api/) -- REST-API
- [Mitglieder & Berechtigungen](/de/sylvode/workspace/#members) -- Bot-Tokens
- [Konfiguration](/de/sylvode/configuration/) -- Der Abschnitt `[mcp]`
