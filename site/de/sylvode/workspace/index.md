---
title: Arbeitsbereichsverwaltung
description: "Arbeitsbereiche sind die oberste Organisationseinheit in Sylvode. Erfahren Sie, wie Sie Arbeitsbereiche anlegen, konfigurieren und verwalten."
---
# Arbeitsbereichsverwaltung

Ein **Arbeitsbereich** ist die oberste Organisationseinheit in Sylvode. Jeder Arbeitsbereich hat eigene Projekte, Mitglieder, Labels, Bot-Tokens, Webhooks und Workflows, und Benutzer können mehreren Arbeitsbereichen angehören.

## Arbeitsbereich anlegen

Öffnen Sie nach der Anmeldung **Workspace** und legen Sie einen Arbeitsbereich mit folgenden Angaben an:

| Feld | Erforderlich | Beschreibung |
|-------|----------|-------------|
| Name | Ja | Anzeigename (zum Beispiel „Engineering Team“) |
| Slug | Ja | URL-freundlicher Bezeichner; die Web-UI erzeugt ihn aus dem Namen |

Der anlegende Benutzer wird **Owner** des Arbeitsbereichs.

## Aufbau eines Arbeitsbereichs

```mermaid
graph TB
    WS["Workspace"]
    WS --> P1["Project A<br/>(key: PROJ)"]
    WS --> P2["Project B<br/>(key: API)"]
    WS --> M["Members<br/>owner · admin · member"]
    WS --> BOT["Bot tokens<br/>(opr_ prefix)"]
    WS --> WH["Webhooks"]
    WS --> WF["Workflows"]
    WS --> LB["Labels"]

    P1 --> I1["Issues"]
    P1 --> S1["Sprints"]
    P2 --> I2["Issues"]
    P2 --> S2["Sprints"]
```

Labels werden pro Arbeitsbereich angelegt; siehe [Labels](/de/sylvode/issues/#labels).

## Seiten des Arbeitsbereichs

Die Web-UI gliedert die Verwaltung eines Arbeitsbereichs in diese Seiten:

- **Projects** -- die Projekte des Arbeitsbereichs. Siehe [Projekte](#projects).
- **Members** -- bestehende Benutzer hinzufügen, Rollen ändern, Mitglieder entfernen und Bot-Tokens verwalten. Siehe [Mitglieder](#members).
- **Webhooks** -- ausgehende Webhook-Endpunkte für externe Integrationen.
- **Workflows** -- eigene Workflow-Zustände. Siehe [Workflow-Zustände](/de/sylvode/issues/#workflow).
- **Connections** -- die Operationsprotokolle (nur Metadaten) der Bots des Arbeitsbereichs.
- **Flow** -- die Flow-Seiten, Navigatoren und Collections des Arbeitsbereichs.
- **Settings** -- den Arbeitsbereich umbenennen (der Slug wird schreibgeschützt angezeigt) oder löschen.

## API-Zugriff

```bash
# List workspaces
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces

# Get workspace details
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>
```

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| POST | `/api/v1/workspaces` | Arbeitsbereich anlegen (`slug`, `name`) |
| GET | `/api/v1/workspaces` | Arbeitsbereiche auflisten |
| GET | `/api/v1/workspaces/{id}` | Arbeitsbereich abrufen |
| PUT | `/api/v1/workspaces/{id}` | `name` oder `slug` aktualisieren |
| DELETE | `/api/v1/workspaces/{id}` | Arbeitsbereich löschen |

## Webhooks {#webhooks}

Webhooks des Arbeitsbereichs stellen Ereignisse an einen HTTP-Endpunkt zu, signiert mit HMAC-SHA256 in `X-Webhook-Signature: sha256=<hex>`. Sie werden unter `/api/v1/workspaces/{workspace_id}/webhooks` verwaltet.

Ein Webhook kann genau diese 14 Ereignisse abonnieren; jeden anderen Ereignisnamen lehnt die API beim Anlegen oder Aktualisieren eines Webhooks ab:

| Bereich | Ereignisse |
|------|--------|
| Issues | `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed` |
| Kommentare | `comment.created`, `comment.updated`, `comment.deleted` |
| Labels | `label.added`, `label.removed` |
| Sprints | `sprint.started`, `sprint.completed` |
| KI-Aufgaben | `ai.task_completed`, `ai.task_failed` |

Die Seite **Webhooks** der Web-UI bietet `issue.created`, `issue.updated` und `comment.created` an; die übrigen abonnieren Sie über die API. Jede Zustellung wird einmal gesendet und mit ihren Anfrage-Headern, dem Antwortstatus und dem Body aufgezeichnet; eine automatische Wiederholung gibt es nicht. Zustellungsdatensätze werden unter `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` aufgelistet.

Jede Zustellung trägt die Header `Content-Type: application/json`, `User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)`, `X-Webhook-Signature`, `X-Webhook-Event` und `X-Webhook-Delivery`. Endpunkte, die zu privaten oder internen Adressen aufgelöst werden, werden abgelehnt, sofern sie nicht in [`[outbound]`](../configuration/#outbound-requests) aufgeführt sind. Sylvode Webhook ist ein Empfänger, der diese Zustellungen an Agenten weiterleitet.

## MCP-Zugriff

Der MCP-Server und die `sylvode`-CLI handeln innerhalb des Arbeitsbereichs, den `mcp.workspace_id` in der Konfigurationsdatei festlegt, und ein Bot-Token funktioniert nur in seinem eigenen Arbeitsbereich. MCP-Tools wie `projects.list` arbeiten auf diesem Arbeitsbereich; er lässt sich nicht pro Aufruf wählen.

## Nächste Schritte

- [Projekte](#projects) -- Projekte in einem Arbeitsbereich anlegen und verwalten
- [Mitglieder & Berechtigungen](#members) -- Mitglieder, Rollen und Bot-Tokens

---

## Projektverwaltung {#projects}

Ein **Projekt** liegt innerhalb eines Arbeitsbereichs und enthält Issues, Sprints, Formulare, Ressourcen und Governance-Vorschläge. Jedes Projekt hat einen **Schlüssel** (zum Beispiel `API`, `FRONT`, `OPS2`), der seinen Issue-Bezeichnern vorangestellt wird.

### Projekt anlegen

Öffnen Sie in Ihrem Arbeitsbereich **Projects** und legen Sie ein Projekt an:

| Feld | Erforderlich | Beschreibung | Beispiel |
|-------|----------|-------------|---------|
| Name | Ja | Anzeigename | „Backend API“ |
| Schlüssel | Ja | Nur Großbuchstaben und Ziffern | „API“ |
| Projekttyp | Nein | Szenariotyp wie `code_project` | `code_project` |
| Beschreibung | Nein | Projektzusammenfassung | „REST-API und Geschäftslogik“ |

Issue-Bezeichner setzen sich aus dem Schlüssel und einer fortlaufenden Nummer pro Projekt zusammen: `API-1`, `API-2` und so weiter.

Ein Projekt lässt sich auch aus einer Szenariovorlage (`scenario_template_key`) anlegen, die ihren Workflow, ihre Formulare und Ressourcen installiert; `GET /api/v1/scenario-templates` listet sie auf.

### Projektansichten

Die Web-UI bietet pro Projekt diese Ansichten:

- **Issues** -- Listenansicht mit Filtern und Suche.
- **Board** -- Kanban-Ansicht mit einer Spalte pro Workflow-Zustand.
- **Cycles** -- Sprint-Planung. Siehe [Sprints](/de/sylvode/issues/#sprints).
- **Forms** -- universelle Geschäftsformulare und ihre Datensätze.

### API-Referenz

```bash
# List projects in a workspace
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects

# Create a project
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"name": "Backend API", "key": "API"}'

# Get a project
curl -H "Authorization: Bearer <token>" \
  http://localhost:8081/api/v1/projects/<project_id>
```

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Projekt anlegen (`key`, `name`; optional `description`, `type_key`, `type_settings`, `scenario_template_key`) |
| GET | `/api/v1/workspaces/{workspace_id}/projects` | Projekte auflisten |
| GET | `/api/v1/projects/{id}` | Projekt abrufen |
| PUT | `/api/v1/projects/{id}` | Projekt aktualisieren |
| DELETE | `/api/v1/projects/{id}` | Projekt löschen |
| GET | `/api/v1/export/project/{id}` | Projekt exportieren |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Projekt importieren |

### MCP-Tools

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `projects.list` | -- | Projekte des Arbeitsbereichs des Bots auflisten |
| `projects.get` | `project_id` | Projektdetails abrufen |
| `projects.create` | `key`, `name` | Projekt anlegen |
| `projects.update` | `project_id` | Name, Schlüssel, Beschreibung oder Typ aktualisieren |
| `projects.delete` | `project_id` | Projekt löschen |

Die `sylvode`-CLI bietet `projects list`, `projects get <ID>` und `projects create --key <KEY> --name <NAME>`; siehe [CLI](/de/sylvode/cli/).

### Nächste Schritte

- [Issues](/de/sylvode/issues/) -- Issues in Projekten anlegen und verwalten
- [Mitglieder](#members) -- Arbeitsbereichsrollen

---

## Mitglieder & Berechtigungen {#members}

Sylvode kennt zwei Ebenen von Rollen:

- **Systemrollen** am Benutzerkonto: `admin` oder `user`. Das erste angelegte Konto wird `admin`; Systemadministratoren verwalten Benutzerkonten unter **Admin → Users**.
- **Arbeitsbereichsrollen** an jeder Mitgliedschaft: `owner`, `admin` oder `member`.

### Arbeitsbereichsrollen

| Rolle | Wie sie vergeben wird | Was sie darf |
|------|--------------------|----------------|
| **owner** | Der Benutzer, der den Arbeitsbereich angelegt hat | Alles, was ein Admin darf, sowie `admin`-Rollen vergeben oder ändern. Die Rolle des Owners kann nicht geändert und der Owner nicht entfernt werden. |
| **admin** | Beim Hinzufügen oder Bearbeiten eines Mitglieds gewählt | Mitglieder hinzufügen und entfernen, `member`-Rollen ändern, Bot-Tokens anlegen und widerrufen, Einstellungen des Arbeitsbereichs aktualisieren. Ein Admin kann die Rolle `admin` nicht vergeben und keinen anderen Admin ändern. |
| **member** | Beim Hinzufügen oder Bearbeiten eines Mitglieds gewählt | In den Projekten des Arbeitsbereichs arbeiten. Members können keine Mitglieder hinzufügen oder entfernen. |

### Mitglieder hinzufügen

Mitglieder sind bestehende Benutzerkonten; die Web-UI hat keine Einladung per E-Mail. Öffnen Sie **Workspace → Members**, suchen Sie einen Benutzer nach Name oder E-Mail, wählen Sie `admin` oder `member` und fügen Sie ihn hinzu. Ein Benutzer ohne Konto muss zuerst von einem Systemadministrator unter **Admin → Users** angelegt werden.

### Mitglieder verwalten

In der Mitgliederliste können Sie die Rolle eines Mitglieds zwischen `admin` und `member` wechseln (gemäß den obigen Regeln) und ein Mitglied entfernen.

### Benutzertypen

Benutzerkonten haben einen Entitätstyp:

| Typ | Beschreibung | Angelegt durch |
|------|-------------|------------|
| `human` | Eine Person, die sich mit E-Mail und Passwort anmeldet | Die erste Registrierung oder einen Systemadministrator |
| `bot` | Die Identität hinter einem Bot-Token | Das Anlegen eines Bot-Tokens |

Das Anlegen eines Bot-Tokens legt zugleich einen Bot-Benutzer mit dem Anzeigenamen des Tokens an. Er erscheint in Aktivitätsfeeds und Audit-Logs, und Bot-Benutzer können sich nicht mit einem Passwort anmelden.

### Bot-Tokens {#bot-tokens}

Mit Bot-Tokens können KI-Assistenten, der MCP-Server, die `sylvode`-CLI und andere Werkzeuge die API aufrufen. Jedes Token:

- hat das Präfix `opr_` und wird nur einmal angezeigt, beim Anlegen;
- gehört zu einem Arbeitsbereich;
- trägt **Berechtigungen**: `read` (sichere HTTP-Methoden), `write` (ergänzt die unsicheren Methoden) oder `admin` (gilt zusätzlich als Arbeitsbereichsadministrator); jede schließt die vorherigen ein, Standard ist `read`;
- ist an eine **Transportschnittstelle** gebunden: `rest` (der Standard), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` oder `cli_tools_call`. Die API lehnt ein Token ab, das über einen anderen Transport vorgelegt wird als den, für den es angelegt wurde;
- kann einen Ablaufzeitpunkt haben.

Nur Owner und Admins eines Arbeitsbereichs können Bot-Tokens anlegen oder widerrufen.

#### Bot-Token anlegen

In der Web-UI legt **Workspace → Members** Tokens mit Anzeigename und Berechtigungen an. Diese Tokens verwenden die Standardschnittstelle `rest` und sind daher für direkte Aufrufe der REST-API gedacht.

Für den MCP-Server oder die CLI legen Sie das Token über die API an und wählen die Schnittstelle, mit der es verwendet wird -- `mcp_stdio` für einen stdio-MCP-Client, `mcp_http` oder `mcp_sse` für einen Client eines gemeinsam genutzten MCP-Servers, `cli` für die `sylvode`-CLI:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token of a workspace owner or admin>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
```

Die Antwort enthält das unverschlüsselte `token` genau einmal. Kopieren Sie es sofort.

#### Bot-Tokens verwenden

Ein Token für den MCP-stdio-Transport oder die CLI gehört in den Abschnitt `[mcp]` der Konfigurationsdatei:

```toml
[mcp]
bot_token = "opr_your_token_here"
workspace_id = "your-workspace-uuid"
```

Ein Client eines gemeinsam genutzten HTTP- oder SSE-MCP-Servers sendet sein eigenes Token in `Authorization: Bearer opr_...`. Ein `rest`-Token wird direkt gegen die API verwendet:

```bash
curl -H "Authorization: Bearer opr_your_token_here" \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

### API-Referenz

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | Mitglieder auflisten |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Mitglied hinzufügen (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Rolle eines Mitglieds ändern (`role`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Mitglied entfernen |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Hinzuzufügende Benutzer suchen (`search`, `limit`) |
| GET | `/api/v1/workspaces/{workspace_id}/bots` | Bot-Tokens auflisten |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Bot-Token anlegen (`name`; optional `permissions`, `transport_surface`, `expires_at`) |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Bot-Token widerrufen |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Bot-Operationsprotokolle (nur Metadaten) auflisten |

### MCP-Tools

| Tool | Beschreibung |
|------|-------------|
| `members.list` | Mitglieder des Arbeitsbereichs und ihre Rollen auflisten |
| `bot_operation_logs.list` | Bot-Operationsprotokolle (nur Metadaten) auflisten |

### Nächste Schritte

- [Arbeitsbereichsverwaltung](/de/sylvode/workspace/) -- Konfiguration des Arbeitsbereichs
- [MCP-Server](/de/sylvode/mcp-server/) -- Bot-Tokens mit KI-Assistenten verwenden
