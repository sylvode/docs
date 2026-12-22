---
title: Issues & Tracking
description: "Sylvode-Issues (Work Items) sind die zentrale Arbeitseinheit. Verfolgen Sie Aufgaben, Fehler und Funktionen mit Zuständen, Prioritäten, Bearbeitern, Sprints, Labels und Kommentaren."
---
# Issues & Tracking

Issues, auch Work Items genannt, sind die zentrale Arbeitseinheit in Sylvode. Sie stehen für Aufgaben, Fehler, Funktionen oder jedes andere verfolgbare Arbeitspaket innerhalb eines Projekts.

## Issue-Felder

| Feld | API-Name | Erforderlich | Beschreibung |
|-------|----------|----------|-------------|
| Titel | `title` | Ja | Kurze Beschreibung der Arbeit |
| Beschreibung | `description` | Nein | Ausführlichere Beschreibung |
| Zustand | `state` | Nein | Ein Zustand des wirksamen Workflows des Projekts (siehe [Workflow](#workflow)); Standard ist der Standardzustand des Projekts |
| Priorität | `priority` | Nein | `low`, `medium`, `high` oder `urgent`; Standard ist `medium` |
| Bearbeiter | `assignee_id` | Nein | Für das Issue verantwortlicher Benutzer, Mensch oder Bot |
| Sprint | `sprint_id` | Nein | Sprint, zu dem das Issue gehört |
| Fälligkeitsdatum | `due_at` | Nein | Angestrebtes Abschlussdatum |
| Labels | -- | Nein | Werden über die Label-Endpunkte hinzugefügt (siehe [Labels](#labels)) |

## Issue-Bezeichner

Jedes Issue hat einen menschenlesbaren Bezeichner aus dem Projektschlüssel und einer fortlaufenden Nummer pro Projekt:

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` und das MCP-Tool `work_items.get_by_identifier` suchen ein Issue anhand seines Bezeichners.

## Issues anlegen

### Über die Web-UI

1. Öffnen Sie die Ansicht **Issues** Ihres Projekts.
2. Legen Sie ein Issue an und füllen Sie den Titel und optionale Felder aus.
3. Speichern Sie.

### Über die REST-API

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Implement user settings page",
    "description": "Add a settings page where users can update their profile.",
    "state": "todo",
    "priority": "medium",
    "assignee_id": "<user_uuid>"
  }'
```

### Über MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Implement user settings page",
      "state": "todo",
      "priority": "medium"
    }
  }
}
```

### Über die CLI

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## Kommentare

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

Kommentare können `mentions` (Benutzer-UUIDs) enthalten. Sie sind außerdem über die MCP-Tools `comments.create`, `comments.list` und `comments.delete` sowie über `sylvode comments list|create` verfügbar.

## Aktivitätsfeed

Änderungen werden in Aktivitätsfeeds aufgezeichnet, die pro Issue, pro Projekt und pro Arbeitsbereich lesbar sind:

| Endpunkt | Umfang |
|----------|-------|
| `GET /api/v1/issues/{issue_id}/activities` | Ein Issue |
| `GET /api/v1/projects/{project_id}/activities` | Ein Projekt |
| `GET /api/v1/workspaces/{workspace_id}/activities` | Ein Arbeitsbereich |

## Datei-Uploads

`POST /api/v1/upload` akzeptiert `multipart/form-data` mit einem Feld `file`, bis zu 50 MB:

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

Oder über MCP, mit base64-codiertem Inhalt:

```json
{
  "method": "tools/call",
  "params": {
    "name": "files.upload",
    "arguments": {
      "filename": "screenshot.png",
      "content_base64": "<base64_encoded_content>"
    }
  }
}
```

Zulässige Endungen: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`. Die MCP-Tools `work_items.create`, `work_items.update` und `comments.create` akzeptieren ein Argument `attachments`.

## Suche

`GET /api/v1/search` findet Issues (Titel und Beschreibung), Projekte (Name, Schlüssel und Beschreibung) und Kommentare per Teilstringvergleich ohne Beachtung der Groß-/Kleinschreibung:

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` ist `issue`, `project` oder `comment` (alle drei, wenn weggelassen), und `limit` ist standardmäßig 50 bei einem Maximum von 100. Das MCP-Tool `search.all` und `sylvode search <QUERY>` verwenden dieselbe Suche; `work_items.search` durchsucht Work Items in allen Projekten, auf die der Aufrufer zugreifen kann.

## MCP-Tools

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `work_items.list` | `project_id` | Issues eines Projekts auflisten, mit Filtern und Paginierung |
| `work_items.get` | `work_item_id` | Issue per UUID abrufen |
| `work_items.get_by_identifier` | `identifier` | Issue per Bezeichner abrufen (zum Beispiel `API-42`) |
| `work_items.create` | `project_id`, `title` | Issue anlegen |
| `work_items.update` | `work_item_id` | Issue aktualisieren |
| `work_items.delete` | `work_item_id` | Issue löschen |
| `work_items.search` | `query` | Issues durchsuchen |
| `comments.create` | `work_item_id`, `content` | Kommentar hinzufügen |
| `comments.list` | `work_item_id` | Kommentare auflisten |
| `comments.delete` | `comment_id` | Kommentar löschen |
| `files.upload` | `filename`, `content_base64` | Datei hochladen |

## Nächste Schritte

- [Workflow-Zustände](#workflow) -- Der Lebenszyklus eines Issues
- [Sprint-Planung](#sprints) -- Issues in Sprints organisieren
- [Labels](#labels) -- Issues kategorisieren

---

## Workflow-Zustände {#workflow}

Jedes Issue in Sylvode hat einen **Zustand**, der seine Position in einem Workflow angibt. Das Kanban-Board zeigt eine Spalte pro Zustand.

Sylvode bringt einen eingebauten System-Workflow mit vier Zuständen mit und unterstützt eigene Workflows. Der Workflow, der für ein Projekt gilt -- sein **wirksamer Workflow** --, wird zuerst beim Projekt, dann beim Arbeitsbereich und zuletzt beim Systemstandard gesucht.

### Eingebaute Zustände

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| Zustand | Schlüssel | Kategorie | Anfangszustand | Endzustand |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `active` | ja | nein |
| Todo | `todo` | `active` | nein | nein |
| In Progress | `in_progress` | `active` | nein | nein |
| Done | `done` | `done` | nein | ja |

Der Standard-Workflow des Systems kann nicht geändert werden. Legen Sie einen eigenen Workflow an, um Zustände zu ändern. Seine Kategorie `done` wird von der Migration gesetzt, die ihn anlegt; selbst angelegte Zustände wählen aus den unter [Eigene Workflows](#custom-workflows) aufgeführten Kategorien.

### Zustandsänderungen

Die API prüft nur, ob der neue Zustand zum wirksamen Workflow des Projekts gehört; sie schränkt nicht ein, welcher Zustand auf welchen folgen darf. Jeder Zustand kann von jedem anderen aus gesetzt werden.

Wird ein Zustand gesendet, der nicht zum wirksamen Workflow gehört, wird die Anfrage mit einem Fehlerumschlag abgelehnt, dessen `code` `400` ist und dessen Meldung die zulässigen Zustände aufzählt (`state must be one of: ...`).

### Eigene Workflows {#custom-workflows}

Der wirksame Workflow eines Projekts wird in dieser Reihenfolge ermittelt:

```
Project workflow  >  Workspace workflow  >  System default
```

Workflows werden pro Arbeitsbereich angelegt und Projekten zugewiesen; die REST-API hat keinen Endpunkt, der einem ganzen Arbeitsbereich einen Workflow zuweist. Eigene Workflows werden in den Tabellen `workflows` und `workflow_states` gespeichert (Migration `0024_workflow_config.sql`).

Jeder Zustand hat diese Eigenschaften:

| Feld | Typ | Beschreibung |
|-------|------|-------------|
| `key` | string | Maschinenlesbarer Bezeichner (zum Beispiel `in_review`), eindeutig innerhalb des Workflows |
| `display_name` | string | Menschenlesbarer Name (zum Beispiel „In Review“) |
| `category` | string | `unstarted`, `active`, `completed` oder `cancelled` (Standard `active`) |
| `position` | integer | Anzeigereihenfolge, eindeutig innerhalb des Workflows |
| `color` | string | Farbe des Zustandsabzeichens |
| `is_initial` | boolean | Ob dies der Standardzustand für neue Issues ist |
| `is_terminal` | boolean | Ob dieser Zustand den Abschluss darstellt |

#### Eigenen Workflow über die API anlegen

**Schritt 1 -- Workflow im Arbeitsbereich anlegen:**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**Schritt 2 -- Zustände zum Workflow hinzufügen:**

```bash
curl -X POST http://localhost:8081/api/v1/workflows/<workflow_id>/states \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "key": "in_review",
    "display_name": "In Review",
    "category": "active",
    "position": 4,
    "color": "#f59e0b",
    "is_initial": false,
    "is_terminal": false
  }'
```

**Schritt 3 -- Workflow einem Projekt zuweisen:**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

Mit `"workflow_id": null` wird der projekteigene Workflow entfernt, sodass wieder der Workflow des Arbeitsbereichs oder des Systems gilt.

#### Workflow-Endpunkte

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | Workflow anlegen (`name`, optional `description`) |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | Workflows auflisten |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | Workflow lesen, aktualisieren oder löschen |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | Zustände auflisten oder hinzufügen |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Zustände neu anordnen (`state_ids`) |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | Zustand aktualisieren oder löschen |
| PUT | `/api/v1/projects/{project_id}/workflow` | Einem Projekt einen Workflow zuweisen (`workflow_id`) |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Den wirksamen Workflow des Projekts lesen |

Die Web-UI verwaltet Workflows unter **Workspace → Workflows**.

#### Beispiel: Engineering-Workflow mit 6 Zuständen

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| Zustand | Schlüssel | Kategorie | Anfangszustand | Endzustand |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `unstarted` | ja | nein |
| Todo | `todo` | `unstarted` | nein | nein |
| In Progress | `in_progress` | `active` | nein | nein |
| In Review | `in_review` | `active` | nein | nein |
| QA | `qa` | `active` | nein | nein |
| Done | `done` | `completed` | nein | ja |

### Kanban-Board

Die Ansicht **Board** des Projekts zeigt die Issues als Karten in einer Spalte pro Zustand des wirksamen Workflows, in der Reihenfolge der Zustände. `GET /api/v1/projects/{project_id}/board` liefert die Board-Daten.

### Zustand über die API ändern

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### Zustand über MCP ändern

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.update",
    "arguments": {
      "work_item_id": "<issue_uuid>",
      "state": "in_progress"
    }
  }
}
```

### Prioritätsstufen

| Priorität | Wert |
|----------|-------|
| Niedrig | `low` |
| Mittel | `medium` (Standard) |
| Hoch | `high` |
| Dringend | `urgent` |

### Nächste Schritte

- [Sprint-Planung](#sprints) -- Issues in Sprints organisieren
- [Labels](#labels) -- Issues kategorisieren
- [Issues-Überblick](/de/sylvode/issues/) -- Issue-Felder

---

## Sprint-Verwaltung {#sprints}

Sprints sind zeitlich begrenzte Iterationen, um Arbeit zu organisieren und zu verfolgen. Jeder Sprint gehört zu einem Projekt und hat einen Namen, optionale Daten und einen Status. In der Web-UI werden Sprints in der Ansicht **Cycles** des Projekts verwaltet.

### Sprint anlegen

#### Über die API

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/sprints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Sprint 1",
    "start_date": "2026-03-24",
    "end_date": "2026-04-07"
  }'
```

#### Über MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "sprints.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "name": "Sprint 1",
      "start_date": "2026-03-24",
      "end_date": "2026-04-07"
    }
  }
}
```

### Sprint-Felder

| Feld | API-Name | Erforderlich | Beschreibung |
|-------|----------|----------|-------------|
| Name | `name` | Ja | Name des Sprints (zum Beispiel „Sprint 1“) |
| Beschreibung | `description` | Nein | Sprint-Ziel oder Notizen |
| Startdatum | `start_date` | Nein | Startdatum des Sprints |
| Enddatum | `end_date` | Nein | Enddatum des Sprints |
| Status | `status` | Nein | `planned` (Standard), `active`, `completed` oder `cancelled` |

Der Status wird beim Anlegen oder Aktualisieren eines Sprints ausdrücklich gesetzt. Wechselt der Status eines Sprints zu `active`, wird das Webhook-Ereignis `sprint.started` ausgelöst, ein Wechsel zu `completed` löst `sprint.completed` aus.

### Issues Sprints zuweisen

Setzen Sie die `sprint_id` des Issues:

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

Die MCP-Tools `work_items.create` und `work_items.update` akzeptieren ebenfalls `sprint_id`.

### Sprint-Endpunkte

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | Sprint anlegen |
| GET | `/api/v1/projects/{project_id}/sprints` | Sprints des Projekts auflisten |
| PUT | `/api/v1/sprints/{id}` | Sprint aktualisieren, einschließlich seines Status |
| DELETE | `/api/v1/sprints/{id}` | Sprint löschen |

### Ablauf der Sprint-Planung

Ein typischer Zyklus:

1. **Sprint anlegen** mit Start- und Enddatum; er beginnt als `planned`.
2. **Backlog prüfen** und bei den aufzunehmenden Issues `sprint_id` setzen.
3. **Prioritäten und Bearbeiter festlegen** für die Issues des Sprints.
4. **Sprint starten**, indem Sie seinen Status auf `active` setzen.
5. **Fortschritt verfolgen** auf dem Board.
6. **Sprint abschließen**, indem Sie seinen Status auf `completed` setzen.

### MCP-Tools

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `sprints.list` | `project_id` | Sprints eines Projekts auflisten |
| `sprints.create` | `project_id`, `name` | Sprint anlegen; optional `description`, `start_date`, `end_date`, `status` |
| `sprints.update` | `sprint_id` | Name, Daten oder Status aktualisieren |
| `sprints.delete` | `sprint_id` | Sprint löschen |

Die CLI bietet `sylvode sprints list --project <PROJECT>`.

### Nächste Schritte

- [Workflow-Zustände](#workflow) -- Issue-Zustände
- [Labels](#labels) -- Issues kategorisieren
- [Issues-Überblick](/de/sylvode/issues/) -- Issue-Felder

---

## Labels {#labels}

Labels kategorisieren und filtern Issues. Jedes Label hat einen Namen, eine Farbe und eine optionale Beschreibung. Labels gehören zu einem **Arbeitsbereich**: Jedes Projekt des Arbeitsbereichs kann sie verwenden, und das Auflisten der Labels eines Projekts liefert die Labels seines Arbeitsbereichs.

### Labels anlegen

#### Über die API

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/labels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "bug",
    "color": "#ef4444",
    "description": "Something is not working"
  }'
```

`name` ist erforderlich; `color` und `description` sind optional.

#### Über MCP

```json
{
  "method": "tools/call",
  "params": {
    "name": "labels.create",
    "arguments": {
      "name": "bug",
      "color": "#ef4444"
    }
  }
}
```

### Beispielhafte Label-Schemata

Dies sind Vorschläge; Sylvode legt keine Labels für Sie an.

#### Nach Typ

| Label | Farbe | Beschreibung |
|-------|-------|-------------|
| `bug` | `#ef4444` (rot) | Etwas ist defekt |
| `feature` | `#3b82f6` (blau) | Wunsch nach einer neuen Funktion |
| `enhancement` | `#8b5cf6` (lila) | Verbesserung einer bestehenden Funktion |
| `documentation` | `#06b6d4` (cyan) | Aktualisierungen der Dokumentation |
| `refactor` | `#f59e0b` (bernstein) | Code-Refactoring |

#### Nach Priorität

| Label | Farbe | Beschreibung |
|-------|-------|-------------|
| `P0-critical` | `#dc2626` (rot) | Produktion ausgefallen |
| `P1-high` | `#ea580c` (orange) | Wichtige Funktion defekt |
| `P2-medium` | `#eab308` (gelb) | Unkritisches Problem |
| `P3-low` | `#22c55e` (grün) | Wäre schön |

### Labels zu Issues hinzufügen

#### Über die API

```bash
# Add one label to an issue
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/<label_id> \
  -H "Authorization: Bearer <token>"

# Add several labels at once
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"label_ids": ["<label_uuid>", "<label_uuid>"]}'
```

#### Über MCP

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `work_items.add_label` | `work_item_id`, `label_id` | Ein Label hinzufügen |
| `work_items.add_labels` | `work_item_id`, `label_ids` | Mehrere Labels hinzufügen |
| `work_items.remove_label` | `work_item_id`, `label_id` | Ein Label entfernen |
| `work_items.list_labels` | `work_item_id` | Die Labels eines Issues auflisten |

### Label-Endpunkte

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Label anlegen |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Labels des Arbeitsbereichs auflisten |
| GET | `/api/v1/projects/{project_id}/labels` | Die für ein Projekt verfügbaren Labels auflisten |
| PUT | `/api/v1/labels/{id}` | Label aktualisieren |
| DELETE | `/api/v1/labels/{id}` | Label löschen |
| GET | `/api/v1/issues/{issue_id}/labels` | Labels eines Issues auflisten |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Label zu einem Issue hinzufügen |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Mehrere Labels hinzufügen (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Label von einem Issue entfernen |

### MCP-Tools zur Label-Verwaltung

| Tool | Erforderliche Parameter | Beschreibung |
|------|---------------------|-------------|
| `labels.list` | -- | Labels des Arbeitsbereichs auflisten |
| `labels.list_by_project` | `project_id` | Die für ein Projekt verfügbaren Labels auflisten |
| `labels.create` | `name` | Label anlegen; `color` ist optional |
| `labels.update` | `label_id` | Name, Farbe oder Beschreibung aktualisieren |
| `labels.delete` | `label_id` | Label löschen |

Die CLI bietet `sylvode labels list [--project <PROJECT>]`.

### Nächste Schritte

- [Issues-Überblick](/de/sylvode/issues/) -- Issue-Felder
- [Workflow-Zustände](#workflow) -- Lebenszyklus eines Issues
- [Sprint-Planung](#sprints) -- Gelabelte Issues in Sprints organisieren
