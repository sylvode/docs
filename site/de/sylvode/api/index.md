---
title: REST-API-Überblick
description: "Sylvode stellt unter /api/v1 eine REST-API für Arbeitsbereiche, Projekte, Issues, Governance, Formulare, Flow und mehr bereit. Antwort-Umschlag, Fehlercodes, Paginierung und Health-Checks."
---
# REST-API-Überblick

Sylvode bietet eine mit **Rust** und **Axum** gebaute REST-API. Jede Route liegt unter `/api/v1`, dazu kommen die unversionierten `/health` und `/ready`. Anfragen und Antworten sind JSON, und Anfragen authentifizieren sich mit einem JWT-Access-Token oder einem Bot-Token des Arbeitsbereichs.

## Basis-URL

```
http://localhost:8081/api/v1
```

`8081` ist der API-Port, den der mitgelieferte Compose-Stack veröffentlicht, und zugleich der Standard-Listen-Port der API selbst. Das nginx des Frontends leitet `/api` an die API weiter, sodass dieselbe API hinter dem Frontend unter `http://localhost:3000/api/v1` erreichbar ist; Produktionsbereitstellungen stellen sie meist über die URL des Frontends bereit.

## Antwortformat

Antworten verwenden einen einheitlichen JSON-Umschlag.

### Erfolg

```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

### Fehler

```json
{
  "code": 400,
  "message": "Detailed error description"
}
```

::: warning HTTP-Status
Fehler werden im Umschlag gemeldet. Der HTTP-Status einer API-Antwort ist sowohl bei Erfolg als auch bei Fehlern `200`; prüfen Sie daher `code` statt des HTTP-Status.
:::

Fehlercodes im Umschlag:

| Code | Bedeutung |
|------|---------|
| 400 | Ungültige Anfrage (Validierungsfehler) |
| 401 | Nicht autorisiert (Token fehlt oder ist ungültig) |
| 403 | Verboten (unzureichende Berechtigungen) |
| 404 | Nicht gefunden |
| 409 | Konflikt (zum Beispiel eine bereits registrierte E-Mail-Adresse) |
| 500 | Interner oder Datenbankfehler |

Flow und andere neuere Endpunkte ergänzen den Fehlerumschlag um eine stabile Zeichenkette `error_code` und, wo sinnvoll, ein Objekt `details`.

## API-Kategorien

Alle Pfade sind relativ zu `/api/v1`:

| Kategorie | Pfade | Beschreibung |
|----------|-------|-------------|
| [Authentifizierung](#authentication) | `/auth/*` | Registrierung, Anmeldung, Refresh, Abmeldung, aktueller Benutzer |
| Admin | `/admin/*` | Benutzerverwaltung und Statistiken (Systemadministratoren) |
| Arbeitsbereiche und Mitglieder | `/workspaces`, `/workspaces/{id}/members`, `/workspaces/{id}/users` | Arbeitsbereiche, Mitglieder, Benutzersuche |
| Bot-Tokens | `/workspaces/{id}/bots`, `/workspaces/{id}/bot-operation-logs` | Verwaltung von Bot-Tokens und Operationsprotokolle |
| Projekte | `/workspaces/{id}/projects`, `/projects/{id}` | Projekt-CRUD, Ressourcen, Kontext, Plugins |
| Issues | `/projects/{id}/issues`, `/issues/{id}`, `/issues/by-identifier/{identifier}` | Issue-CRUD, Kommentare, Labels, Aktivitäten |
| Board | `/projects/{id}/board` | Daten des Kanban-Boards |
| Workflows | `/workspaces/{id}/workflows`, `/workflows/*`, `/workflow-states/*` | Eigene Workflows |
| Sprints | `/projects/{id}/sprints`, `/sprints/{id}` | Sprint-CRUD |
| Labels | `/workspaces/{id}/labels`, `/labels/{id}` | Label-CRUD |
| Suche | `/search` | Teilstringsuche über Issues, Projekte und Kommentare |
| Governance | `/proposals/*`, `/decisions/*`, `/governance/*`, `/trust-scores/*`, `/vetoers`, `/impact-reviews/*`, `/proposal-templates/*` | Governance-Center |
| KI | `/projects/{id}/ai-participants/*`, `/projects/{id}/ai/tasks`, `/ai/callbacks/*` | KI-Teilnehmer, Aufgaben und Callbacks |
| Formulare | `/forms/*`, `/form-records/*`, `/form-views/*`, `/form-attachments/*` | Universelle Formulare |
| Flow | `/workspaces/{id}/features/flow`, `/flow/*`, `/collab/*` | Flow-Objekte und Zusammenarbeit |
| Dateien | `/upload`, `/uploads/*` | Hoch- und Herunterladen von Dateien |
| Webhooks | `/workspaces/{id}/webhooks/*` | Webhook-CRUD und Zustellungsdatensätze |
| Benachrichtigungen | `/notifications/*` | Benachrichtigungen in der Anwendung |

Die Endpunkte der Kernmodule finden Sie in der [Endpunkt-Referenz](#endpoints).

## Content-Type

`POST`-, `PUT`- und `PATCH`-Anfragen senden `Content-Type: application/json`, mit Ausnahme von Datei-Uploads, die `multipart/form-data` verwenden.

## Paginierung

Paginierte Listen-Endpunkte nehmen `page` und `per_page` entgegen:

```bash
curl "http://localhost:8081/api/v1/projects/<id>/issues?page=1&per_page=20" \
  -H "Authorization: Bearer <token>"
```

Bei Issues ist `per_page` standardmäßig 15 und auf 100 begrenzt.

## Suche

Der Such-Endpunkt findet Issues, Projekte und Kommentare per Teilstringvergleich ohne Beachtung der Groß-/Kleinschreibung:

```bash
curl "http://localhost:8081/api/v1/search?q=authentication" \
  -H "Authorization: Bearer <token>"
```

## Health-Checks

Zwei Endpunkte benötigen keine Authentifizierung:

```bash
# Liveness: {"code":0,"message":"success","data":{"status":"ok","service":"api"}}
curl http://localhost:8081/health

# Readiness: pings the database
curl http://localhost:8081/ready
```

## Nächste Schritte

- [Authentifizierung](#authentication) -- JWT-Authentifizierung und Bot-Tokens
- [Endpunkt-Referenz](#endpoints) -- Liste der Endpunkte
- [MCP-Server](/de/sylvode/mcp-server/) -- KI-freundliche Schnittstelle mit 140 Tools

---

## Authentifizierung {#authentication}

Sylvode verwendet **JWT-Access- und Refresh-Tokens** für Benutzer und **Bot-Tokens** für KI-Assistenten, den MCP-Server, die `sylvode`-CLI und andere Automatisierung.

### Benutzerauthentifizierung (JWT)

#### Registrierung

`POST /api/v1/auth/register` nimmt `email`, `name` und `password` (mindestens 8 Zeichen) entgegen:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Jane Doe",
    "password": "SecurePassword123"
  }'
```

Antwort:

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Jane Doe",
      "role": "admin"
    },
    "tokens": {
      "access_token": "eyJ...",
      "refresh_token": "eyJ...",
      "token_type": "Bearer",
      "access_expires_in": 1296000,
      "refresh_expires_in": 1728000
    }
  }
}
```

Die Antwort setzt das Access- und das Refresh-Token außerdem als Cookies.

::: tip Wer sich registrieren kann
Solange die Datenbank keine Benutzer enthält, ist die Registrierung offen, und das neue Konto erhält die Systemrolle `admin`. Danach muss die Anfrage das Access-Token eines Systemadministrators tragen, und das neue Konto erhält die Rolle `user`. Die Web-UI hat keine Registrierungsseite; Administratoren legen Konten unter **Admin → Users** an.
:::

#### Anmeldung

```bash
curl -X POST http://localhost:8081/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123"
  }'
```

Die Antwort hat dieselbe Form wie die Registrierungsantwort: `user` mit seiner `role` sowie `tokens`. Bot-Benutzer können sich nicht anmelden.

#### Access-Token verwenden

Senden Sie das Access-Token im Header `Authorization`:

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/workspaces
```

#### Token-Refresh

Läuft das Access-Token ab, verwenden Sie das Refresh-Token, um ein neues Paar zu erhalten. Das Refresh-Token kann im Body oder, aus einem Browser, als Cookie `refresh_token` gesendet werden:

```bash
curl -X POST http://localhost:8081/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "eyJ..."}'
```

#### Aktueller Benutzer

```bash
curl -H "Authorization: Bearer eyJ..." \
  http://localhost:8081/api/v1/auth/me
```

Liefert den aktuellen Benutzer einschließlich `role` (`admin` oder `user`).

### Token-Konfiguration

Token-Signierung und -Lebensdauern werden im Abschnitt `[auth]` der Konfigurationsdatei festgelegt, nicht in Umgebungsvariablen:

| Schlüssel | Standard | Beschreibung |
|-----|---------|-------------|
| `jwt_secret` | keiner; **erforderlich** | Signiert jedes Access- und Refresh-Token. Mindestens 16 Zeichen; 64 Hex-Zeichen empfohlen |
| `access_ttl_seconds` | `1296000` (15 Tage) | Lebensdauer des Access-Tokens |
| `refresh_ttl_seconds` | `1728000` (20 Tage) | Lebensdauer des Refresh-Tokens |

```toml
[auth]
jwt_secret = "<output of openssl rand -hex 32>"
access_ttl_seconds = 86400
refresh_ttl_seconds = 1728000
```

::: danger Sicherheit in der Produktion
Erzeugen Sie `jwt_secret` mit `openssl rand -hex 32` und halten Sie es geheim. Eine Rotation macht jedes ausgestellte Token ungültig. Platzhalterwerte werden beim Start abgelehnt.
:::

### Authentifizierung mit Bot-Tokens

Bot-Tokens authentifizieren KI-Assistenten und automatisierte Werkzeuge. Sie gehören zu einem Arbeitsbereich und verwenden das Präfix `opr_`.

#### Bot-Tokens anlegen

Owner und Admins eines Arbeitsbereichs legen Bot-Tokens in der Web-UI (**Workspace → Members**) oder über die API an:

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "rest"}'
```

Die Antwort enthält das unverschlüsselte `token` genau einmal.

#### Bot-Tokens verwenden

Bot-Tokens werden wie Access-Tokens gesendet:

```bash
curl -H "Authorization: Bearer opr_abc123..." \
  http://localhost:8081/api/v1/workspaces/<workspace_id>/projects
```

#### Eigenschaften von Bot-Tokens

| Eigenschaft | Beschreibung |
|----------|-------------|
| Präfix | `opr_` |
| Geltungsbereich | Ein Arbeitsbereich |
| Berechtigungen | `read` (sichere HTTP-Methoden; der Standard), `write` (ergänzt unsichere Methoden), `admin` (gilt zusätzlich als Arbeitsbereichsadministrator) |
| Transportschnittstelle | `rest` (Standard), `mcp_http`, `mcp_sse`, `mcp_stdio`, `cli` oder `cli_tools_call`; auf jedem anderen Transport wird das Token abgelehnt |
| Ablauf | Optionales `expires_at` |
| Identität | Legt einen Bot-Benutzer an; Aktionen werden unter diesem Bot aufgezeichnet |

In der Web-UI angelegte Tokens verwenden die Schnittstelle `rest`. Für den MCP-Server und die CLI siehe [Bot-Tokens](/de/sylvode/workspace/#bot-tokens).

### Übersicht der Auth-Endpunkte

| Endpunkt | Methode | Beschreibung |
|----------|--------|-------------|
| `/api/v1/auth/register` | POST | Konto anlegen; offen, solange kein Benutzer existiert, danach ist das Token eines Systemadministrators erforderlich |
| `/api/v1/auth/login` | POST | Anmelden und Tokens erhalten |
| `/api/v1/auth/refresh` | POST | Token-Paar erneuern |
| `/api/v1/auth/logout` | POST | Abmelden |
| `/api/v1/auth/me` | GET | Aktueller Benutzer |
| `/api/v1/auth/me/profile` | PUT | Name, E-Mail und Avatar aktualisieren |
| `/api/v1/auth/me/password` | PUT | Passwort ändern |
| `/api/v1/auth/me/preferences` | GET, PUT | Benachrichtigungseinstellungen |

### Nächste Schritte

- [Endpunkt-Referenz](#endpoints) -- Liste der Endpunkte
- [MCP-Server](/de/sylvode/mcp-server/) -- Bot-Tokens mit MCP
- [Mitglieder & Berechtigungen](/de/sylvode/workspace/#members) -- Rollen

---

## Endpunkt-Referenz der API {#endpoints}

Diese Seite listet die Endpunkte der Kernmodule auf. Sofern nicht anders angegeben, liegen alle Pfade unter `/api/v1`, und alle erfordern eine Authentifizierung, außer wo vermerkt. Formulare, Flow, Plugins, Projekttypen und Szenariovorlagen haben weitere Endpunkte, die hier nicht aufgeführt sind; `apps/api/src/main.rs` registriert jede Route.

Pfadparameter werden als `{name}` geschrieben.

### Authentifizierung

| Methode | Endpunkt | Beschreibung | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/auth/register` | Konto anlegen; nur offen, solange kein Benutzer existiert | Admin-Token nach dem ersten Konto |
| POST | `/api/v1/auth/login` | Anmelden und Tokens erhalten | Nein |
| POST | `/api/v1/auth/refresh` | Token-Paar erneuern | Nein (Refresh-Token) |
| POST | `/api/v1/auth/logout` | Abmelden | -- |
| GET | `/api/v1/auth/me` | Aktueller Benutzer | Ja |
| PUT | `/api/v1/auth/me/profile` | Profil aktualisieren | Ja |
| PUT | `/api/v1/auth/me/password` | Passwort ändern | Ja |
| GET, PUT | `/api/v1/auth/me/preferences` | Benachrichtigungseinstellungen | Ja |

### Arbeitsbereiche

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/workspaces` | Arbeitsbereiche des Benutzers auflisten |
| POST | `/api/v1/workspaces` | Arbeitsbereich anlegen (`slug`, `name`) |
| GET | `/api/v1/workspaces/{id}` | Arbeitsbereich abrufen |
| PUT | `/api/v1/workspaces/{id}` | Arbeitsbereich aktualisieren |
| DELETE | `/api/v1/workspaces/{id}` | Arbeitsbereich löschen |
| GET | `/api/v1/workspaces/{workspace_id}/activities` | Aktivitätsfeed des Arbeitsbereichs |

### Arbeitsbereichsmitglieder

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/members` | Mitglieder auflisten |
| POST | `/api/v1/workspaces/{workspace_id}/members` | Mitglied hinzufügen (`user_id`, `role`) |
| PATCH | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Rolle eines Mitglieds ändern |
| DELETE | `/api/v1/workspaces/{workspace_id}/members/{user_id}` | Mitglied entfernen |
| GET | `/api/v1/workspaces/{workspace_id}/users` | Hinzuzufügende Benutzer suchen |

### Bot-Tokens

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/bots` | Bot-Tokens auflisten |
| POST | `/api/v1/workspaces/{workspace_id}/bots` | Bot-Token anlegen |
| DELETE | `/api/v1/workspaces/{workspace_id}/bots/{bot_id}` | Bot-Token widerrufen |
| GET | `/api/v1/workspaces/{workspace_id}/bot-operation-logs` | Bot-Operationsprotokolle |

### Projekte

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/projects` | Projekte auflisten |
| POST | `/api/v1/workspaces/{workspace_id}/projects` | Projekt anlegen |
| GET | `/api/v1/projects/{id}` | Projekt abrufen |
| PUT | `/api/v1/projects/{id}` | Projekt aktualisieren |
| DELETE | `/api/v1/projects/{id}` | Projekt löschen |
| GET | `/api/v1/projects/{project_id}/activities` | Aktivitätsfeed des Projekts |
| GET | `/api/v1/projects/{project_id}/board` | Daten des Kanban-Boards |
| GET | `/api/v1/export/project/{id}` | Projekt exportieren |
| POST | `/api/v1/workspaces/{workspace_id}/import/project` | Projekt importieren |

### Issues (Work Items)

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/issues` | Issues auflisten (`page`, `per_page`, `state`, `assignee_id`, `priority`, `label_ids`, `sort_by`, `sort_order`) |
| POST | `/api/v1/projects/{project_id}/issues` | Issue anlegen |
| GET | `/api/v1/issues/{id}` | Issue per UUID abrufen |
| GET | `/api/v1/issues/by-identifier/{identifier}` | Issue per Bezeichner abrufen, zum Beispiel `API-42` |
| PUT | `/api/v1/issues/{id}` | Issue aktualisieren |
| DELETE | `/api/v1/issues/{id}` | Issue löschen |
| GET | `/api/v1/issues/{issue_id}/activities` | Aktivitätsfeed des Issues |
| GET | `/api/v1/my/issues` | Issues des aktuellen Benutzers |

#### Issue-Felder (Anlegen/Aktualisieren)

```json
{
  "title": "string (required on create)",
  "description": "string",
  "state": "a state key of the project's effective workflow",
  "priority": "low | medium | high | urgent",
  "assignee_id": "uuid",
  "sprint_id": "uuid",
  "due_at": "date-time"
}
```

### Kommentare

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/issues/{issue_id}/comments` | Kommentare zu einem Issue auflisten |
| POST | `/api/v1/issues/{issue_id}/comments` | Kommentar anlegen (`content`, optional `mentions`) |
| PUT | `/api/v1/comments/{id}` | Kommentar aktualisieren |
| DELETE | `/api/v1/comments/{id}` | Kommentar löschen |

### Labels

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/labels` | Labels des Arbeitsbereichs auflisten |
| POST | `/api/v1/workspaces/{workspace_id}/labels` | Label anlegen |
| GET | `/api/v1/projects/{project_id}/labels` | Für ein Projekt verfügbare Labels |
| PUT | `/api/v1/labels/{id}` | Label aktualisieren |
| DELETE | `/api/v1/labels/{id}` | Label löschen |
| GET | `/api/v1/issues/{issue_id}/labels` | Labels eines Issues auflisten |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | Label zu einem Issue hinzufügen |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | Mehrere Labels hinzufügen (`label_ids`) |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | Label von einem Issue entfernen |

### Sprints

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/projects/{project_id}/sprints` | Sprints auflisten |
| POST | `/api/v1/projects/{project_id}/sprints` | Sprint anlegen |
| PUT | `/api/v1/sprints/{id}` | Sprint aktualisieren |
| DELETE | `/api/v1/sprints/{id}` | Sprint löschen |

### Workflows

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET, POST | `/api/v1/workspaces/{workspace_id}/workflows` | Workflows auflisten oder anlegen |
| GET, PUT, DELETE | `/api/v1/workflows/{workflow_id}` | Workflow lesen, aktualisieren oder löschen |
| GET, POST | `/api/v1/workflows/{workflow_id}/states` | Zustände auflisten oder hinzufügen |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | Zustände neu anordnen |
| PUT, DELETE | `/api/v1/workflow-states/{state_id}` | Zustand aktualisieren oder löschen |
| PUT | `/api/v1/projects/{project_id}/workflow` | Einem Projekt einen Workflow zuweisen |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | Der wirksame Workflow des Projekts |

### Vorschläge

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/proposals` | Vorschläge auflisten (`status`, `proposal_type`, `domain`, `page`, `per_page`, `sort`) |
| POST | `/api/v1/proposals` | Vorschlag anlegen |
| GET, PATCH, DELETE | `/api/v1/proposals/{id}` | Vorschlag lesen, aktualisieren oder löschen (Aktualisieren und Löschen nur im Status `draft`) |
| POST | `/api/v1/proposals/{id}/submit` | Entwurf einreichen (Autor) |
| POST | `/api/v1/proposals/{id}/start-voting` | Abstimmung starten (Autor) |
| POST | `/api/v1/proposals/{id}/archive` | Archivieren (Autor oder Admin) |
| GET, POST | `/api/v1/proposals/{id}/votes` | Stimmen auflisten oder eine Stimme abgeben (`choice`, `reason`) |
| DELETE | `/api/v1/proposals/{id}/votes/mine` | Eigene Stimme zurückziehen |
| GET, POST | `/api/v1/proposals/{id}/comments` | Kommentare zum Vorschlag auflisten oder hinzufügen |
| GET, POST | `/api/v1/proposals/{id}/issues` | Issues auflisten oder verknüpfen |
| DELETE | `/api/v1/proposals/{proposal_id}/issues/{issue_id}` | Verknüpfung eines Issues lösen |
| GET | `/api/v1/proposals/{id}/decision` | Die Entscheidung zum Vorschlag |
| GET | `/api/v1/proposals/{id}/timeline`, `/api/v1/proposals/{id}/chain` | Zeitleiste und Kette |

### Veto

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET, POST, DELETE | `/api/v1/proposals/{id}/veto` | Veto lesen, einlegen oder zurückziehen |
| POST | `/api/v1/proposals/{id}/veto/escalation` | Veto eskalieren (Autor des Vorschlags) |
| POST | `/api/v1/proposals/{id}/veto/escalation/vote` | Über eine Eskalation abstimmen (`overturn`) |
| GET, POST, DELETE | `/api/v1/vetoers` | Veto-Berechtigte auflisten, ernennen oder abberufen |

### Governance und Entscheidungen

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET, PUT | `/api/v1/governance/config` | Governance-Konfiguration pro Projekt (`project_id`) |
| GET | `/api/v1/governance/audit-logs` | Governance-Audit-Logs |
| GET | `/api/v1/decisions` | Entscheidungen auflisten |
| GET | `/api/v1/decisions/{id}` | Entscheidung abrufen |
| GET | `/api/v1/decisions/analytics` | Auswertung der Entscheidungen |
| GET, POST, PATCH, DELETE | `/api/v1/proposals/{id}/impact-review` | Wirkungsprüfung eines Vorschlags |
| GET | `/api/v1/impact-reviews` | Wirkungsprüfungen auflisten |
| GET, POST, PUT, DELETE | `/api/v1/proposal-templates`, `/api/v1/proposal-templates/{id}` | Vorschlagsvorlagen |

### Vertrauenspunkte

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/trust-scores` | Vertrauenspunkte auflisten |
| GET | `/api/v1/trust-scores/{user_id}` | Vertrauenspunkte eines Benutzers |
| GET | `/api/v1/trust-scores/{user_id}/history` | Punkteverlauf eines Benutzers |
| GET | `/api/v1/trust-scores/{user_id}/{domain}` | Punkte eines Benutzers in einer Domäne |
| GET, POST | `/api/v1/trust-scores/appeals` | Einsprüche auflisten oder einlegen (`log_id`, `reason`) |
| GET, PATCH, DELETE | `/api/v1/trust-scores/appeals/{id}` | Einspruch lesen, prüfen oder löschen |

### KI-Teilnehmer und Aufgaben

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET, POST | `/api/v1/projects/{project_id}/ai-participants` | KI-Teilnehmer auflisten oder registrieren |
| GET, PATCH, DELETE | `/api/v1/projects/{project_id}/ai-participants/{id}` | KI-Teilnehmer lesen, aktualisieren oder entfernen |
| GET | `/api/v1/projects/{project_id}/ai-participants/{id}/stats` | Statistiken eines KI-Teilnehmers |
| GET, POST | `/api/v1/projects/{project_id}/ai/tasks` | KI-Aufgaben auflisten oder anlegen |
| POST | `/api/v1/ai/callbacks/task/{task_id}/progress` | Fortschritt einer Aufgabe melden |
| POST | `/api/v1/ai/callbacks/task/{task_id}/complete` | Aufgabe abschließen |
| POST | `/api/v1/ai/callbacks/task/{task_id}/fail` | Aufgabe als fehlgeschlagen melden |

### Datei-Upload

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| POST | `/api/v1/upload` | Datei hochladen (`multipart/form-data`, Feld `file`, höchstens 50 MB) |
| GET | `/api/v1/uploads/{file_name}` | Hochgeladene Datei herunterladen |

Zulässige Endungen: `png`, `jpg`, `jpeg`, `gif`, `webp`, `mp4`, `webm`, `mov`, `avi`, `zip`, `gz`, `tar.gz`, `log`, `txt`, `pdf`, `json`, `csv`, `xml`.

### Webhooks

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/workspaces/{workspace_id}/webhooks` | Webhooks auflisten |
| POST | `/api/v1/workspaces/{workspace_id}/webhooks` | Webhook anlegen (`url`, `events`; optional `name`, `secret`, `active`, `bot_user_id`) |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhook abrufen |
| PATCH | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhook aktualisieren |
| DELETE | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}` | Webhook löschen |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries` | Zustellungsdatensätze |
| GET | `/api/v1/workspaces/{workspace_id}/webhooks/{webhook_id}/deliveries/{delivery_id}` | Ein einzelner Zustellungsdatensatz |

`events` akzeptiert genau diese 14 Namen: `issue.created`, `issue.updated`, `issue.assigned`, `issue.deleted`, `issue.state_changed`, `comment.created`, `comment.updated`, `comment.deleted`, `label.added`, `label.removed`, `sprint.started`, `sprint.completed`, `ai.task_completed`, `ai.task_failed`. Siehe [Webhooks des Arbeitsbereichs](/de/sylvode/workspace/#webhooks).

### Benachrichtigungen

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/notifications` | Benachrichtigungen auflisten |
| GET | `/api/v1/notifications/unread-count` | Anzahl ungelesener |
| PATCH oder PUT | `/api/v1/notifications/{id}/read` | Eine als gelesen markieren |
| PATCH oder PUT | `/api/v1/notifications/read-all` | Alle als gelesen markieren |
| DELETE | `/api/v1/notifications/{id}` | Benachrichtigung löschen |

### Suche

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET | `/api/v1/search?q=<query>` | Teilstringsuche über Issues, Projekte und Kommentare (`type`, `limit`) |

### Administration

| Methode | Endpunkt | Beschreibung |
|--------|----------|-------------|
| GET, POST | `/api/v1/admin/users` | Benutzer auflisten oder anlegen (Systemadministrator) |
| GET, PUT, DELETE | `/api/v1/admin/users/{id}` | Benutzer lesen, aktualisieren oder löschen (Systemadministrator) |
| PATCH | `/api/v1/admin/users/{id}/status` | Benutzer aktivieren oder deaktivieren |
| PUT | `/api/v1/admin/users/{id}/password` | Passwort eines Benutzers zurücksetzen |
| GET | `/api/v1/admin/stats` | Systemstatistiken |

### Health

Diese beiden Pfade liegen außerhalb von `/api/v1`.

| Methode | Endpunkt | Beschreibung | Auth |
|--------|----------|-------------|------|
| GET | `/health` | Liveness | Nein |
| GET | `/ready` | Readiness, einschließlich eines Datenbank-Pings | Nein |

### Nächste Schritte

- [Authentifizierung](#authentication) -- Tokens
- [API-Überblick](/de/sylvode/api/) -- Antwortformat und Konventionen
- [MCP-Server](/de/sylvode/mcp-server/) -- KI-freundliche Schnittstelle
