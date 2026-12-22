---
title: Migration von OpenPR
description: "Sylvode hieß früher OpenPR. Diese Seite listet jeden umbenannten Namen, die unveränderten Namen, die Veraltungswarnungen, die Konfliktregeln und die Upgrade-Reihenfolge auf."
---

# Migration von OpenPR

Sylvode hieß früher **OpenPR**. Das Produkt, sein Kommandozeilenwerkzeug, Konfigurationsdateien, Compose-Variablen, MCP-Ressourcen-URIs, Release-Archive, Protokoll-Header und der begleitende Webhook-Dienst tragen jetzt den Namen Sylvode. Ihre Daten bleiben, wo sie sind: REST-API, MCP-Tool-Namen, Datenbankobjekte und Plugin-ABI behalten ihre bestehenden Bezeichner, und weder die Datenbank noch das Datenverzeichnis muss umbenannt werden.

## Kompatibilitätsfenster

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

## Was umbenannt wurde

### Produkt-Einstiegspunkte

| Alter Name | Neuer Name |
|---|---|
| `mcp-server` als CLI verwendet (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` mit denselben Befehlen; Standardausgabe und Exit-Codes sind unter beiden Namen identisch |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (Standardsuche) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (Compose-Variablen) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://`-MCP-Ressourcen-URIs | `sylvode://` |
| Release-Archive `openpr-<target>` | `sylvode-<target>` (das Archiv `openpr-<target>` enthält dieselben Binaries) |
| Repository `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub leitet die alte URL für Clones, Fetches und Weblinks weiter, sodass bestehende Clones weiter funktionieren. Führen Sie `git remote set-url origin https://github.com/sylvode/sylvode.git` aus, um einen Clone auf die neue URL umzustellen |

Die obigen Compose-Variablen werden nur von `docker compose` und `scripts/start.sh` gelesen: `api`, `worker` und `mcp-server` lesen überhaupt keine Umgebungsvariablen und beziehen jede Einstellung aus der TOML-Konfigurationsdatei. Anwendungseinstellungen, die ältere Releases aus Umgebungsvariablen lasen, etwa die Datenbank-URL, das JWT-Geheimnis sowie API-URL, Bot-Token und Arbeitsbereich des MCP-Servers, sind jetzt Schlüssel dieser Datei; siehe die [Konfigurationsreferenz](../configuration/).

Die Flow-Befehle (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) gibt es nur unter `sylvode`, und `serve` gibt es nur unter `mcp-server`.

### Webhook-Dienst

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

Jeder alte Webhook-Name schreibt bei Verwendung pro Prozess eine Veraltungsmeldung auf stderr. Einzelheiten unter [Sylvode Webhook](/de/sylvode-webhook/).

### Protokoll-Header

| Schnittstelle | Neuer Bezeichner | Kompatibilität |
|---|---|---|
| Zuordnungs-Header von MCP an die API | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` sendet während der gesamten 1.x-Reihe zusätzlich `X-OpenPR-MCP-Tool` und `X-OpenPR-MCP-Surface` mit denselben Werten, sodass ein neuer `mcp-server` auch gegenüber einer älteren API korrekt zuordnet; die API akzeptiert jeden der beiden Sätze allein. |
| Header beim Download von Anhangspaketen | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | Die API liefert außerdem `X-OpenPR-Attachment-Count` und `X-OpenPR-Attachment-File-Count` mit denselben Werten. |
| `User-Agent` ausgehender Webhooks | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | Das alte Token bleibt im Kommentarteil. Siehe [die Verhaltensänderung](#user-agent) unten. |

## Was gleich bleibt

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

## Konfliktregeln

Wenn alte und neue Eingaben einander widersprechen, rät Sylvode nicht:

- **Beide Konfigurationsdateien vorhanden.** Existieren sowohl `config/sylvode.toml` als auch `config/openpr.toml`, schlägt der Start fehl. Übergeben Sie `--config <path>`, um eine davon ausdrücklich auszuwählen, solange Sie beide behalten.
- **Widersprüchliche Compose-Variablen.** Sind eine `SYLVODE_*`-Variable und ihr altes Gegenstück auf unterschiedliche Werte gesetzt, bricht `scripts/start.sh` mit einem Fehler ab. Gleiche Werte werden akzeptiert.
- **Widersprüchliche Zuordnungs-Header.** Tragen der kanonische und der alte Header eines Feldes oder wiederholte Vorkommen eines der beiden unterschiedliche Werte, lehnt die API die Anfrage mit dem Envelope-Code `401` ab, statt einen davon auszuwählen.
- **Widersprüchliche Webhook-Signatur-Header.** Sylvode Webhook lehnt eine Anfrage mit `401` ab, wenn ihre Signatur-Header unterschiedliche Signaturen tragen, selbst wenn eine davon gültig ist.
- **Widersprüchliche Safe-Mode-Variablen.** Sylvode Webhook verweigert den Start, wenn `SYLVODE_WEBHOOK_SAFE_MODE` und `OPENPR_WEBHOOK_SAFE_MODE` einander widersprechen.

## Verhaltensänderung: Webhook-User-Agent {#user-agent}

Der Header `User-Agent` kann nur einen Wert tragen und lässt sich daher nicht unter beiden Namen senden. Ausgehende Webhooks senden jetzt:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

Die mit jedem Zustellungsdatensatz gespeicherten `request_headers` tragen denselben Wert.

- Empfänger, die **irgendwo** im Header nach `OpenPR-Webhook/1.0` suchen, funktionieren weiter.
- Empfänger, die den Header **exakt** mit `OpenPR-Webhook/1.0` vergleichen oder prüfen, ob er **mit** `OpenPR-Webhook/` **beginnt**, passen nicht mehr. Passen Sie sie so an, dass sie `Sylvode-Webhook/` akzeptieren, bevor Sie den Absender aktualisieren.

## Upgrade-Reihenfolge

1. Sichern Sie die Datenbank und die bestehende Konfiguration.
2. Installieren Sie die neuen Binaries. Bestehende `mcp-server`-Aufrufe und die alte Konfigurationsdatei funktionieren weiter; sie geben jetzt die oben beschriebenen Veraltungswarnungen aus.
3. Ersetzen Sie in Skripten `mcp-server <command>` durch `sylvode <command>`. Ausgabe und Exit-Codes sind identisch.
4. Kopieren Sie die alte Konfiguration unter den Sylvode-Dateinamen (zum Beispiel `config/openpr.toml` nach `config/sylvode.toml`), vergleichen Sie beide und entfernen oder archivieren Sie dann die alte Datei, bevor Sie sich auf die Standardsuche verlassen.
5. Stellen Sie Compose-Variablen auf ihre `SYLVODE_*`-Namen um, ohne widersprüchliche Werte zu definieren. Weder Datenverzeichnis noch Datenbank müssen umbenannt werden.
6. Aktualisieren Sie Webhook-Empfänger, die den `User-Agent` exakt oder als Präfix vergleichen.
7. Lesen Sie MCP-Ressourcen über `sylvode://`-URIs.

Ein Rollback auf das vorherige Release ist sicher: Es behält jeden alten Namen und ignoriert die neuen Header, die Warnungen und `_meta.deprecation`.
