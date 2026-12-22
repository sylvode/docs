---
title: CLI-Referenz
description: "Das Kommandozeilenwerkzeug sylvode -- Flow-Befehle und Arbeitsbereichsbefehle, globale Optionen, Konfiguration, Ausgabeformate und Exit-Codes -- sowie die alten CLI-Namen von mcp-server."
---
# CLI-Referenz

`sylvode` ist das Kommandozeilenwerkzeug von Sylvode. Es umfasst zwei Befehlsfamilien:

- **Flow-Befehle** -- `features`, `objects`, `collections`, `records`, `collab`, `deliveries` -- für Flow-Objekte, Collections, Datensätze und Diagnosen der Zusammenarbeit.
- **Arbeitsbereichsbefehle** -- `projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools` -- für Projekte, Issues und den übrigen Arbeitsbereich.

Jeder Befehl verbindet sich mit einer laufenden Sylvode-API; die CLI hält keinen lokalen Zustand. `sylvode` hat keinen Befehl `serve`: Der MCP-Server wird mit `mcp-server serve` gestartet (siehe [MCP-Server](/de/sylvode/mcp-server/)).

## Installation

`sylvode` ist ein Binary des Pakets `mcp-server` im Sylvode-Repository:

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release` baut es zusammen mit den anderen Binaries.

## Konfiguration

`sylvode` liest den Abschnitt `[mcp]` einer Sylvode-Konfigurationsdatei und keine Umgebungsvariablen:

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

Die Datei ist `config/sylvode.toml` relativ zum Arbeitsverzeichnis, sofern `--config` keine andere nennt. Fehlt die neue Datei, wird eine alte `config/openpr.toml` mit Veraltungswarnung auf stderr verwendet; existieren beide, schlägt der Befehl fehl, bis `--config` eine davon auswählt.

Die CLI legt ihr Token über den Transport `cli` vor, und ein Bot-Token funktioniert nur auf der Transportschnittstelle, für die es angelegt wurde. Legen Sie das Token mit `POST /api/v1/workspaces/{workspace_id}/bots` und `"transport_surface": "cli"` an; siehe [Bot-Tokens](/de/sylvode/workspace/#bot-tokens).

## Globale Optionen

| Option | Beschreibung | Standard |
|--------|-------------|---------|
| `--config <PATH>` | Konfigurationsdatei | `config/sylvode.toml` (Rückfall auf das alte `config/openpr.toml`) |
| `--format <FORMAT>` | `json` (der stabile maschinenlesbare Vertrag) oder `table` (eine Anzeige für Menschen) | `json` |
| `--api-url <API_URL>` | Überschreibt `mcp.api_url` | -- |
| `--bot-token <BOT_TOKEN>` | Überschreibt `mcp.bot_token` | -- |

Die Arbeitsbereichsbefehle akzeptieren außerdem `--workspace-id <WORKSPACE_ID>`, das `mcp.workspace_id` überschreibt. Bevorzugen Sie für das Token die Konfigurationsdatei: Ein in `argv` übergebener Wert ist für andere lokale Prozesse lesbar.

Mit `sylvode <COMMAND> --help` sehen Sie die Optionen eines Befehls. `sylvode` hat keine Option `--version`.

## Ausgabe und Exit-Codes

Die beiden Familien folgen unterschiedlichen Ausgabekonventionen:

| | Flow-Befehle | Arbeitsbereichsbefehle |
|---|---|---|
| Ausgabe mit `--format json` | Ein kompakter `sylvode.cli.v1`-Umschlag mit `schema_version`, `ok`, `command`, `data` oder `error` sowie `request_id` | Der Text des Tools, wie ihn die MCP-Tool-Schicht zurückgibt (der formatierte API-Umschlag), ohne `sylvode.cli.v1`-Hülle |
| Fehler | Fehlerumschlag auf stdout | Meldung auf stderr, stdout leer |
| Exit-Codes | Die vollständige Tabelle unten | `0` Erfolg, `1` Fehler, `2` ungültige Argumente |
| Auswahl des Arbeitsbereichs | Pro Befehl `--workspace <ID>`, wo ein Befehl einen benötigt | Global `--workspace-id`, Standard ist `mcp.workspace_id` |
| Anfragepfad | Direkt über die REST-API | Über die MCP-Tool-Schicht, einschließlich ihrer Projektrichtlinienprüfungen und des Tool-Audits |

Erfolg und Fehler eines Flow-Befehls sehen so aus:

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Exit-Codes der Flow-Befehle:

| Code | Bedeutung |
|-----:|---------|
| 0 | Erfolg |
| 2 | Ungültige lokale Argumente, ungültiges JSON oder ungültige Datei; es wurde keine Anfrage gesendet |
| 3 | Nicht authentifiziert |
| 4 | Verboten, oder die Funktion bzw. Richtlinie ist deaktiviert |
| 5 | Nicht gefunden |
| 6 | Veralteter oder widersprüchlicher Zustand; erneut lesen und wiederholen |
| 7 | Ungültiges Protokoll oder ungültiger entfernter Payload |
| 8 | Kontingent-, Raten-, Größen- oder Komplexitätslimit |
| 9 | Vorübergehender Fehler (Draining, Netzwerk, Konkurrenz); Wiederholung ist sicher |
| 10 | Ein Prüf- oder Integritätsbefehl lief und fand eine Inkonsistenz |
| 11 | Dauerhafte serverseitige Ablehnung; eine Wiederholung hilft nicht |

## Arbeitsbereichsbefehle

| Befehl | Syntax |
|---------|----------|
| `projects list` | Alle Projekte im Arbeitsbereich auflisten |
| `projects get <ID>` | Ein Projekt per UUID abrufen |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | Ein Projekt anlegen. Der Schlüssel darf nur Großbuchstaben und Ziffern enthalten |
| `work-items list --project <PROJECT> [--state <STATE>]` | Work Items eines Projekts auflisten |
| `work-items get <ID>` | Ein Work Item per UUID oder Bezeichner abrufen (zum Beispiel `PRX-42`) |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | Ein Work Item anlegen. `--state` ist standardmäßig `backlog`, `--priority` standardmäßig `medium` |
| `work-items search --query <QUERY>` | Work Items durchsuchen |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | Ein Work Item aktualisieren |
| `comments list --work-item <WORK_ITEM>` | Kommentare zu einem Work Item auflisten |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | Einen Kommentar anlegen |
| `labels list [--project <PROJECT>]` | Labels des Arbeitsbereichs oder eines Projekts auflisten |
| `sprints list --project <PROJECT>` | Sprints eines Projekts auflisten |
| `search <QUERY>` | Globale Suche im Arbeitsbereich |
| `files upload --file <FILE>` | Eine Datei vom Datenträger hochladen |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | Bot-Operationsprotokolle (nur Metadaten) auflisten, neueste zuerst (`--limit` ist standardmäßig 50) |
| `tools call --name <NAME> [--args-json <JSON>]` | Ein beliebiges MCP-Tool per Namen mit einem JSON-Objekt als Argumenten aufrufen (Standard `{}`) |

`tools call` erreicht jedes MCP-Tool und deckt damit alles ab, wofür es keinen eigenen Unterbefehl gibt. Der Aufruf durchläuft dieselbe Schemaprüfung, Richtlinie und Protokollierung wie jeder andere Tool-Aufruf.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Flow-Befehle

Befehle, die den Zustand ändern, verlangen ein `--idempotency-key`; wird ein Befehl mit demselben Schlüssel wiederholt, wird das ursprüngliche Ergebnis erneut geliefert, statt die Änderung zweimal anzuwenden.

| Befehl | Syntax |
|---------|----------|
| `features flow get` | `--workspace <ID>`; `flow_enabled`, `default_member_level` und `authz_epoch` lesen |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`; nur für Arbeitsbereichsadministratoren |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`; eine Seite, einen Navigator oder eine Collection anlegen |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`: `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`: `--kind <TYPE>`; `unlink`: `--relation <ID>`; beide `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`: `--target-type <TYPE> --target <ID> [--display-file <FILE>]`; `unreference`: `--reference <ID>`; beide `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`: `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`: `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`: `--collection <ID>`; beide `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`; Zustand, Verzögerung und Integritätsübersicht des Arbeitsbereichs |
| `collab inspect <ID>` | Dokumentmetadaten eines Objekts; niemals Rohbytes |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` oder `--execute`, `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`; Paket eines Objekts einschließlich Historie |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

Die `--help`-Ausgabe jedes Befehls ist die maßgebliche Liste seiner Argumente.

## Alte `mcp-server`-CLI

Die ausführbare Datei `mcp-server` akzeptiert weiterhin die neun Arbeitsbereichsbefehle -- dieselben Befehlsdefinitionen und Handler wie `sylvode`, mit bytegleicher Standardausgabe und identischen Exit-Codes -- und gibt pro Prozess eine Veraltungsmeldung auf stderr aus:

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve` warnt nicht. Die Flow-Befehle gibt es nur unter `sylvode`. Die alten CLI-Namen werden nicht vor Sylvode v2.0 entfernt; siehe [Migration von OpenPR](/de/sylvode/getting-started/installation#migrating-from-openpr).

## Skriptbeispiel

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## Siehe auch

- [MCP-Server](/de/sylvode/mcp-server/) -- Die MCP-Tools, die die Arbeitsbereichsbefehle aufrufen
- [Konfiguration](/de/sylvode/configuration/) -- Der Abschnitt `[mcp]`
- [API-Referenz](/de/sylvode/api/) -- REST-API
