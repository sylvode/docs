---
title: Installation
description: "Sylvode mit Docker Compose (scripts/start.sh) oder Podman installieren oder die Rust-Binaries und das SvelteKit-Frontend aus dem Quellcode bauen."
---
# Installation

Sylvode lässt sich mit Docker Compose über `scripts/start.sh`, mit Podman oder aus dem Quellcode installieren. Der Compose-Weg führt am schnellsten zu einer vollständigen Instanz.

::: tip Empfohlen
`scripts/start.sh` erzeugt die Konfiguration, baut die Release-Binaries und startet alle Dienste (PostgreSQL, API, Worker, MCP-Server, Frontend) mit `docker compose`.
:::

## Voraussetzungen {#prerequisites}

| Anforderung | Benötigt für | Hinweise |
|-------------|------------|-------|
| Docker mit dem Plugin `docker compose` oder Podman | Compose-Installation | `scripts/start.sh` ruft `docker compose` auf |
| Rust-Toolchain | Compose-Installation und Build aus dem Quellcode | `scripts/start.sh` führt `cargo build --workspace --release` auf dem Host aus, und `Dockerfile.prebuilt` kopiert diese Binaries in die Images. `rust-toolchain.toml` legt Rust 1.100.1 fest |
| Python 3 mit `tomllib` (3.11+) | Compose-Installation | `scripts/start.sh` prüft damit die erzeugten Dateien |
| `curl` | Compose-Installation | Wird verwendet, um zu warten, bis die Dienste antworten |
| Bun | Build des Frontends aus dem Quellcode | Das Compose-Frontend-Image baut mit Bun im Container |
| PostgreSQL 16 | Build aus dem Quellcode | Der Compose-Stack nutzt das Image `postgres:16` |

## Methode 1: Docker Compose (empfohlen) {#method-1-docker-compose-recommended}

Klonen Sie das Repository und führen Sie das Startskript aus:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

Beim ersten Lauf geht das Skript so vor:

1. Es legt `.env` aus `.env.example` mit einem zufälligen `POSTGRES_PASSWORD` an. Diese Datei wird nur von `docker compose` und dem PostgreSQL-Image gelesen.
2. Es erzeugt `config/sylvode.compose.toml` (gelesen von API und Worker) und `config/sylvode.compose.mcp.toml` (gelesen vom MCP-Server) mit zufälligen lokalen Bootstrap-Geheimnissen, ohne diese auszugeben.
3. Es prüft beide Dateien und `.env`.
4. Es baut die Release-Binaries und führt `docker compose up -d --build` aus.
5. Es wartet, bis API, MCP-Server und Frontend antworten, und gibt dann ihre URLs aus.

Die erzeugten Dateien enthalten echte Geheimnisse: Ersetzen Sie die Bootstrap-Werte vor dem Produktiveinsatz und committen Sie sie niemals.

Die Compose-Datei definiert diese Dienste:

| Dienst | Veröffentlichter Port | Beschreibung |
|---------|----------------|-------------|
| `postgres` | keiner (nur Compose-Netzwerk) | PostgreSQL 16; Datenbank und Rolle `openpr` |
| `api` | `8081` (Container-Port `8080`) | REST-API |
| `worker` | keiner | Hintergrund-Pipelines |
| `mcp-server` | `8090` | MCP-Server, HTTP-Transport |
| `frontend` | `3000` (Container-Port `80`) | Web-UI auf nginx; leitet `/api` an die API weiter |
| `webhook` | `9090`, nur mit dem Profil `connectors` | Optionaler Sylvode Webhook-Empfänger |

Ports werden auf `127.0.0.1` veröffentlicht, sofern `SYLVODE_BIND_HOST` nichts anderes vorgibt; die Compose-Variablen finden Sie unter [Konfiguration](/de/sylvode/configuration/#docker-compose-variables).

Dienste prüfen:

```bash
docker compose ps
```

Das Skript akzeptiert außerdem eine dieser Optionen:

| Option | Wirkung |
|--------|--------|
| `--check-config` | Fehlende Dateien erzeugen, die Konfigurationsdateien und `.env` prüfen und dann beenden, ohne etwas zu starten |
| `--pull` | Vor dem Bauen `docker compose pull` ausführen |
| `--no-build` | `cargo build` überspringen und bereits in `target/release` vorhandene Binaries verwenden (`api`, `worker`, `mcp-server`) |

::: warning Erstes Konto
Die Web-UI hat keine Registrierungsseite. Das erste Konto wird mit `POST /api/v1/auth/register` angelegt, solange die Datenbank keine Benutzer enthält, und wird zum Systemadministrator. Tun Sie dies, bevor die API für andere erreichbar ist; siehe den [Schnellstart](#quickstart).
:::

## Methode 2: Podman

`scripts/start.sh` führt `docker compose` aus. Stellen Sie auf einem Podman-Host daher einen `docker`-Befehl bereit, der Podman ansteuert (zum Beispiel das Kompatibilitätspaket `podman-docker`), zusammen mit einem Compose-Provider. Mit podman-compose sorgt `SYLVODE_COMPOSE_STAGED=1` dafür, dass das Skript einmal baut und die Dienste dann einzeln in Abhängigkeitsreihenfolge startet:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip DNS im Frontend-Container
Das nginx des Frontends löst den Dienst `api` zum Zeitpunkt der Anfrage auf. Sein Resolver wird beim Containerstart aus der containereigenen `/etc/resolv.conf` geschrieben und funktioniert daher in Docker- wie in Podman-Netzwerken, ohne das Image anzupassen.
:::

Unter rootless Podman warnt `scripts/start.sh`, wenn `./uploads` im Container nicht uid 1000 gehört, und gibt den Befehl `podman unshare chown` aus, der das behebt.

## Methode 3: Build aus dem Quellcode

### Backend

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

Die Binaries liegen in `target/release/`:

- `api` -- REST-API-Server
- `worker` -- Hintergrund-Worker
- `mcp-server` -- MCP-Server (und der alte CLI-Name)
- `sylvode` -- das Kommandozeilenwerkzeug
- `list-tools` -- gibt die MCP-Tool-Registry aus

### Datenbank

`scripts/dev-up.sh` startet nur den PostgreSQL-Dienst von Compose und veröffentlicht ihn auf `127.0.0.1:5432`. Sie können auch Ihr eigenes PostgreSQL 16 mit einer Datenbank und Rolle namens `openpr` verwenden.

Die SQL-Dateien in `migrations/` werden in das API-Binary einkompiliert, und die API wendet fehlende davon beim Start der Reihe nach an. Ein manueller Migrationsschritt ist nicht nötig.

### Konfiguration

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

Setzen Sie mindestens `database.url` und `auth.jwt_secret` für API und Worker sowie den Abschnitt `[mcp]` für den MCP-Server. Ein Lauf auf dem Host erreicht PostgreSQL über den veröffentlichten Port; `database.url` muss daher `localhost` nennen, nicht den Compose-Hostnamen `postgres`. Siehe die [Konfigurationsreferenz](/de/sylvode/configuration/).

### Frontend

```bash
cd frontend
bun install
bun run build
```

Das Build-Ergebnis ist eine statische Single-Page-App in `frontend/build/`. Liefern Sie sie mit einem Webserver aus, der außerdem `/api` an die API weiterleitet, wie es die mitgelieferte `frontend/nginx.conf` tut.

### Dienste starten

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config` ist optional: Jedes Binary sucht relativ zu seinem Arbeitsverzeichnis nach `config/sylvode.toml`.

## Installation prüfen

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

Öffnen Sie dann `http://localhost:3000` in Ihrem Browser.

## Deinstallation

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### Build aus dem Quellcode

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## Nächste Schritte

- [Schnellstart](#quickstart) -- Ersten Administrator, Arbeitsbereich und Projekt anlegen
- [Docker-Bereitstellung](/de/sylvode/deployment/#docker) -- Der Compose-Stack im Detail
- [Produktionsbereitstellung](/de/sylvode/deployment/#production) -- Reverse-Proxy, Geheimnisse und Backups

---

## Schnellstart {#quickstart}

Diese Anleitung führt Sie durch den Start von Sylvode und das Anlegen Ihres ersten Arbeitsbereichs, Projekts und Ihrer ersten Issues. Sie setzt voraus, dass Sie die [Installation](/de/sylvode/getting-started/installation) mit Docker Compose abgeschlossen haben, sodass die API unter `http://localhost:8081` und die Web-UI unter `http://localhost:3000` erreichbar ist.

### Schritt 1: Sylvode starten

Im Repository-Verzeichnis:

```bash
bash scripts/start.sh
```

Das Skript wartet, bis API, MCP-Server und Frontend antworten, und gibt dann die Dienst-URLs und die Ausgabe von `docker compose ps` aus. Die Dienste können Sie jederzeit erneut prüfen:

```bash
docker compose ps
```

### Schritt 2: Ersten Administrator anlegen

Die Web-UI hat eine Anmeldeseite, aber keine Registrierungsseite. Solange die Datenbank überhaupt keine Benutzer enthält, legt `POST /api/v1/auth/register` das erste Konto ohne Authentifizierung an und gibt ihm die Systemrolle `admin`:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`, `name` und `password` sind erforderlich, und das Passwort muss mindestens 8 Zeichen lang sein.

::: warning Nur das erste Konto ist offen
Sobald ein Benutzer existiert, verlangt derselbe Endpunkt das Bearer-Token eines Systemadministrators und legt gewöhnliche `user`-Konten an. Legen Sie das erste Konto an, bevor die API für andere erreichbar ist. Administratoren legen weitere Konten in der Web-UI unter **Admin → Users** an.
:::

Für eine befüllte Demo legt `scripts/bootstrap-restaurant-demo.sh` stattdessen ein Demokonto, einen Arbeitsbereich, ein Projekt `restaurant_ordering_default` mit Beispieldatensätzen und ein Bot-Token des Arbeitsbereichs an. Nicht lokale API-URLs lehnt es ab, sofern nicht `OPENPR_DEMO_ALLOW_REMOTE=1` gesetzt ist.

### Schritt 3: Anmelden und Arbeitsbereich anlegen

Öffnen Sie `http://localhost:3000`, melden Sie sich mit dem Konto aus Schritt 2 an und legen Sie einen Arbeitsbereich an:

1. Öffnen Sie **Workspace** und wählen Sie das Anlegen eines Arbeitsbereichs.
2. Geben Sie einen Namen ein. Der Slug wird aus dem Namen erzeugt und kann bearbeitet werden.
3. Bestätigen Sie.

Ein Arbeitsbereich ist der oberste Container für Projekte, Mitglieder, Labels und Bot-Tokens. Der Benutzer, der ihn anlegt, wird sein **Owner**.

### Schritt 4: Projekt anlegen

Legen Sie im Arbeitsbereich ein Projekt an:

1. Geben Sie einen Namen und einen Projektschlüssel ein (zum Beispiel `API`). Der Schlüssel darf nur Großbuchstaben und Ziffern enthalten.
2. Wählen Sie einen Projekttyp.
3. Bestätigen Sie.

Issue-Bezeichner setzen sich aus dem Projektschlüssel und einer fortlaufenden Nummer pro Projekt zusammen, zum Beispiel `API-1`, `API-2`.

### Schritt 5: Issues anlegen

Öffnen Sie das Projekt und legen Sie ein Issue mit einem Titel und optional Beschreibung, Zustand, Priorität, Bearbeiter und Fälligkeitsdatum an. Issues lassen sich auch über die REST-API anlegen:

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

Das `access_token` liefert `POST /api/v1/auth/login` (siehe [Authentifizierung](/de/sylvode/api/#authentication)). Fehlt `state`, wird der Standardzustand des Projekts verwendet; fehlt `priority`, ist sie `medium`.

### Schritt 6: Kanban-Board verwenden

Öffnen Sie die Ansicht **Board** des Projekts. Issues sind in einer Spalte pro Workflow-Zustand angeordnet. Mit dem eingebauten Workflow sind das:

| Spalte | Zustand |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

Projekte können stattdessen einen eigenen Workflow verwenden; siehe [Workflow-Zustände](/de/sylvode/issues/#workflow).

### Schritt 7: Teammitglieder hinzufügen

Mitglieder sind bestehende Benutzerkonten. Öffnen Sie **Workspace → Members**, suchen Sie einen Benutzer, wählen Sie eine Rolle und fügen Sie ihn hinzu.

| Rolle | Wie zugewiesen |
|------|--------------|
| `owner` | Der Ersteller des Arbeitsbereichs. Die Rolle des Owners kann nicht geändert werden. |
| `admin` | Beim Hinzufügen oder Bearbeiten eines Mitglieds gewählt. Admins verwalten Mitglieder und Arbeitsbereichseinstellungen. |
| `member` | Beim Hinzufügen oder Bearbeiten eines Mitglieds gewählt. |

Die genauen Regeln finden Sie unter [Mitglieder & Berechtigungen](/de/sylvode/workspace/#members).

### Schritt 8: KI-Assistenten verbinden (optional)

1. Legen Sie ein Bot-Token für den MCP-stdio-Transport an. Ein Bot-Token ist an den Transport gebunden, über den es verwendet wird, und in der Web-UI angelegte Tokens sind für die direkte REST-Nutzung gedacht. Legen Sie dieses daher als Owner oder Admin des Arbeitsbereichs über die API an:

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   Die Antwort enthält das unverschlüsselte `token` genau einmal; kopieren Sie es.
2. Tragen Sie das Token und die Arbeitsbereichs-ID in den Abschnitt `[mcp]` einer Sylvode-Konfigurationsdatei ein:

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. Richten Sie Ihren MCP-Client mit dieser Datei auf das Binary `mcp-server` aus. Für Claude Desktop:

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

Das Binary `mcp-server` liest keine Umgebungsvariablen, daher gibt es keinen `env`-Block; verwenden Sie einen absoluten Pfad, weil der Client das Arbeitsverzeichnis bestimmt. Der Assistent kann dann Projekte auflisten, Issues anlegen, Sprints verwalten und die übrigen MCP-Tools aufrufen. Die Transporte HTTP und SSE beschreibt [MCP-Server](/de/sylvode/mcp-server/).

### Wie geht es weiter?

- [Arbeitsbereichsverwaltung](/de/sylvode/workspace/) -- Arbeitsbereiche, Projekte und Mitglieder
- [Issues & Workflow](/de/sylvode/issues/) -- Issue-Felder und Zustände
- [Sprint-Planung](/de/sylvode/issues/#sprints) -- Sprints
- [Governance-Center](/de/sylvode/governance/) -- Vorschläge, Abstimmungen und Vertrauenspunkte
- [API-Referenz](/de/sylvode/api/) -- REST-API
- [MCP-Server](/de/sylvode/mcp-server/) -- MCP-Transporte und Tools
- [CLI](/de/sylvode/cli/) -- Das Kommandozeilenwerkzeug `sylvode`

---

## Migration von OpenPR {#migrating-from-openpr}

Sylvode hieß früher **OpenPR**. Das Produkt, sein Kommandozeilenwerkzeug, Konfigurationsdateien, Compose-Variablen, MCP-Ressourcen-URIs, Release-Archive, Protokoll-Header und der begleitende Webhook-Dienst tragen jetzt den Namen Sylvode. Ihre Daten bleiben, wo sie sind: REST-API, MCP-Tool-Namen, Datenbankobjekte und Plugin-ABI behalten ihre bestehenden Bezeichner, und weder die Datenbank noch das Datenverzeichnis muss umbenannt werden.

### Kompatibilitätsfenster

- Jeder unten aufgeführte alte Name **funktioniert während der gesamten 1.x-Reihe weiter** und durchläuft denselben Codepfad wie sein neuer Name.
- Ab **v1.0** erzeugt die Verwendung eines alten Namens eine **Veraltungswarnung**, die den alten Namen, seinen Ersatz und die früheste Version der Entfernung nennt.
- Alte Namen werden **frühestens mit v2.0** entfernt, und nur nach einer gesonderten, angenommenen Entscheidung über die Entfernung. v1.0 entfernt nichts.

Wo die Warnung erscheint:

| Verwendeter alter Name | Wo | Warnungstext |
|---|---|---|
| `mcp-server <command>` für jeden Befehl außer `serve` | stderr, einmal pro Prozess | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | keine | Der Name der ausführbaren Serverdatei ist eine stabile Dienstbezeichnung und warnt auf keinem Transport. |
| `config/openpr.toml`, gefunden durch die Standardsuche | eine `warn`-Log-Zeile pro Prozess in `api`, `worker`, `mcp-server` und `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` oder `config/openpr.compose.mcp.toml`, ausgewählt von `scripts/start.sh` | stderr, einmal pro Datei und Lauf | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `OPENPR_*`- oder `MCP_SERVER_PORT`-Compose-Variable, gelesen von `scripts/start.sh` | stderr, einmal pro Variable und Lauf | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://`-MCP-Ressourcen-URI | das Ergebnis von `resources/read` | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` neben `_meta.canonical_uri`, auf jedem Transport |

Die Beispieltexte zeigen jeweils einen Befehl, eine Datei oder eine Variable; die echte Zeile nennt das, was Sie verwendet haben. In der CLI-Warnung erscheinen nur Unterbefehlsnamen, niemals Argumentwerte. Ein ausdrückliches `--config config/openpr.toml` warnt nicht. Ein Lesevorgang über `sylvode://` trägt kein `_meta.deprecation`, der Ressourceninhalt ist unverändert, und Listen-Endpunkte liefern nur `sylvode://`-URIs.

Eine Warnung verändert niemals die Standardausgabe oder einen Exit-Code, und ein Fehler beim Ausgeben einer Warnung lässt den Befehl niemals fehlschlagen.

### Was umbenannt wurde

#### Produkt-Einstiegspunkte

| Alter Name | Neuer Name |
|---|---|
| `mcp-server` als CLI verwendet (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` mit denselben Befehlen; Standardausgabe und Exit-Codes sind unter beiden Namen identisch |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (Standardsuche) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (Compose-Variablen) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://`-MCP-Ressourcen-URIs | `sylvode://` |
| Release-Archive `openpr-<target>` | `sylvode-<target>` (das Archiv `openpr-<target>` enthält dieselben Binaries) |
| Repository `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub leitet die alte URL für Clones, Fetches und Weblinks weiter, sodass bestehende Clones weiter funktionieren. Führen Sie `git remote set-url origin https://github.com/sylvode/sylvode.git` aus, um einen Clone auf die neue URL umzustellen |

Die obigen Compose-Variablen werden nur von `docker compose` und `scripts/start.sh` gelesen: `api`, `worker` und `mcp-server` lesen überhaupt keine Umgebungsvariablen und beziehen jede Einstellung aus der TOML-Konfigurationsdatei. Anwendungseinstellungen, die ältere Releases aus Umgebungsvariablen lasen, etwa die Datenbank-URL, das JWT-Geheimnis sowie API-URL, Bot-Token und Arbeitsbereich des MCP-Servers, sind jetzt Schlüssel dieser Datei; siehe die [Konfigurationsreferenz](/de/sylvode/configuration/).

Die Flow-Befehle (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) gibt es nur unter `sylvode`, und `serve` gibt es nur unter `mcp-server`.

#### Webhook-Dienst

| Alter Name | Neuer Name |
|---|---|
| Anzeigename OpenPR Webhook | Sylvode Webhook |
| Ausführbare Datei `openpr-webhook` | `sylvode-webhook` |
| Image `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (gleicher Digest) |
| Archiv `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| Eingehender Signatur-Header `X-OpenPR-Signature` | `X-Sylvode-Signature` (oder `X-Webhook-Signature`) |
| Umgebungsvariable `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG`-Target `openpr_webhook` | `sylvode_webhook` |
| Dienst `openpr-webhook.service` / Launch Agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Jeder alte Webhook-Name schreibt bei Verwendung pro Prozess eine Veraltungsmeldung auf stderr. Einzelheiten unter Sylvode Webhook.

#### Protokoll-Header

| Schnittstelle | Neuer Bezeichner | Kompatibilität |
|---|---|---|
| Zuordnungs-Header von MCP an die API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` sendet während der gesamten 1.x-Reihe zusätzlich `X-OpenPR-MCP-Tool` und `X-OpenPR-MCP-Surface` mit denselben Werten, sodass ein neuer `mcp-server` auch gegenüber einer älteren API korrekt zuordnet; die API akzeptiert jeden der beiden Sätze allein. |
| Header beim Download von Anhangspaketen | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | Die API liefert außerdem `X-OpenPR-Attachment-Count` und `X-OpenPR-Attachment-File-Count` mit denselben Werten. |
| `User-Agent` ausgehender Webhooks | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | Das alte Token bleibt im Kommentarteil. Siehe [die Verhaltensänderung](#user-agent) unten. |

### Was gleich bleibt

Dies sind stabile Bezeichner. Sie werden nicht umbenannt, und ihre Entfernung ist nicht geplant:

- Das REST-API-Präfix `/api/v1` und seine Schema-Bezeichner
- MCP-Tool-Namen und ihre Eingabe- und Ausgabeschemata
- Namen von Datenbank, Rolle, Tabellen und Spalten sowie die Migrationshistorie, zum Beispiel die Datenbank und Rolle `openpr`
- Die Plugin-ABI: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` und `openpr-plugin-v1.wit`
- Das Bot-Token-Präfix `opr_`
- Die Compose-Dienstbezeichnungen `api`, `worker`, `mcp-server` und `frontend` sowie der Compose-Netzwerkname `openpr-network`
- Die ausführbare Dienstdatei `mcp-server serve`
- `OPENPR_TEST_DATABASE_URL`, eine Variable für Entwicklung und CI
- Das Webhook-Repository `https://github.com/sylvode/sylvode`

### Konfliktregeln

Wenn alte und neue Eingaben einander widersprechen, rät Sylvode nicht:

- **Beide Konfigurationsdateien vorhanden.** Existieren sowohl `config/sylvode.toml` als auch `config/openpr.toml`, schlägt der Start fehl. Übergeben Sie `--config <path>`, um eine davon ausdrücklich auszuwählen, solange Sie beide behalten.
- **Widersprüchliche Compose-Variablen.** Sind eine `SYLVODE_*`-Variable und ihr altes Gegenstück auf unterschiedliche Werte gesetzt, bricht `scripts/start.sh` mit einem Fehler ab. Gleiche Werte werden akzeptiert.
- **Widersprüchliche Zuordnungs-Header.** Tragen der kanonische und der alte Header eines Feldes oder wiederholte Vorkommen eines der beiden unterschiedliche Werte, lehnt die API die Anfrage mit dem Envelope-Code `401` ab, statt einen davon auszuwählen.
- **Widersprüchliche Webhook-Signatur-Header.** Sylvode Webhook lehnt eine Anfrage mit `401` ab, wenn ihre Signatur-Header unterschiedliche Signaturen tragen, selbst wenn eine davon gültig ist.
- **Widersprüchliche Safe-Mode-Variablen.** Sylvode Webhook verweigert den Start, wenn `SYLVODE_WEBHOOK_SAFE_MODE` und `OPENPR_WEBHOOK_SAFE_MODE` einander widersprechen.

### Verhaltensänderung: Webhook-User-Agent {#user-agent}

Der Header `User-Agent` kann nur einen Wert tragen und lässt sich daher nicht unter beiden Namen senden. Ausgehende Webhooks senden jetzt:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

Die mit jedem Zustellungsdatensatz gespeicherten `request_headers` tragen denselben Wert.

- Empfänger, die **irgendwo** im Header nach `OpenPR-Webhook/1.0` suchen, funktionieren weiter.
- Empfänger, die den Header **exakt** mit `OpenPR-Webhook/1.0` vergleichen oder prüfen, ob er **mit** `OpenPR-Webhook/` **beginnt**, passen nicht mehr. Passen Sie sie so an, dass sie `Sylvode-Webhook/` akzeptieren, bevor Sie den Absender aktualisieren.

### Upgrade-Reihenfolge

1. Sichern Sie die Datenbank und die bestehende Konfiguration.
2. Installieren Sie die neuen Binaries. Bestehende `mcp-server`-Aufrufe und die alte Konfigurationsdatei funktionieren weiter; sie geben jetzt die oben beschriebenen Veraltungswarnungen aus.
3. Ersetzen Sie in Skripten `mcp-server <command>` durch `sylvode <command>`. Ausgabe und Exit-Codes sind identisch.
4. Kopieren Sie die alte Konfiguration unter den Sylvode-Dateinamen (zum Beispiel `config/openpr.toml` nach `config/sylvode.toml`), vergleichen Sie beide und entfernen oder archivieren Sie dann die alte Datei, bevor Sie sich auf die Standardsuche verlassen.
5. Stellen Sie Compose-Variablen auf ihre `SYLVODE_*`-Namen um, ohne widersprüchliche Werte zu definieren. Weder Datenverzeichnis noch Datenbank müssen umbenannt werden.
6. Aktualisieren Sie Webhook-Empfänger, die den `User-Agent` exakt oder als Präfix vergleichen.
7. Lesen Sie MCP-Ressourcen über `sylvode://`-URIs.

Ein Rollback auf das vorherige Release ist sicher: Es behält jeden alten Namen und ignoriert die neuen Header, die Warnungen und `_meta.deprecation`.
