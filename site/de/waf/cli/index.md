---
title: CLI-Befehlsreferenz
description: "Vollständige Referenz für alle WAF CLI-Befehle und Unterbefehle. Server-Verwaltung, Regeloperationen, CrowdSec-Integration und Bot-Erkennung."
---
# CLI-Befehlsreferenz

Die `waf`-Kommandozeilenschnittstelle bietet Befehle für Server-Verwaltung, Regeloperationen, CrowdSec-Integration und Bot-Erkennung.

## Globale Optionen

| Flag | Standard | Beschreibung |
|------|---------|-------------|
| `-c, --config <FILE>` | `configs/default.toml` | Pfad zur TOML-Konfigurationsdatei |

```bash
waf -c /etc/waf/config.toml <COMMAND>
```

## Server-Befehle

| Befehl | Beschreibung |
|--------|-------------|
| `waf run` | Reverse-Proxy + Management-API starten (blockiert dauerhaft) |
| `waf migrate` | Nur Datenbankmigrationen ausführen |
| `waf seed-admin` | Standard-Admin-Benutzer erstellen (admin/admin) |

```bash
# Server starten
waf -c configs/default.toml run

# Migrationen vor dem ersten Start ausführen
waf -c configs/default.toml migrate

# Admin-Benutzer erstellen
waf -c configs/default.toml seed-admin
```

::: tip
Bei der Ersteinrichtung `migrate` und `seed-admin` vor `run` ausführen. Nachfolgende Starts benötigen nur `run` -- Migrationen werden automatisch überprüft.
:::

## Regelverwaltung

Befehle zur Verwaltung von Erkennungsregeln. Alle Regelbefehle operieren auf dem konfigurierten Regelverzeichnis.

| Befehl | Beschreibung |
|--------|-------------|
| `waf rules list` | Alle geladenen Regeln auflisten |
| `waf rules list --category <CAT>` | Regeln nach Kategorie filtern |
| `waf rules list --source <SRC>` | Regeln nach Quelle filtern |
| `waf rules info <RULE-ID>` | Detaillierte Informationen über eine Regel anzeigen |
| `waf rules enable <RULE-ID>` | Eine deaktivierte Regel aktivieren |
| `waf rules disable <RULE-ID>` | Eine Regel deaktivieren |
| `waf rules reload` | Alle Regeln von der Festplatte hot-reloaden |
| `waf rules validate <PATH>` | Eine Regeldatei auf Korrektheit validieren |
| `waf rules import <PATH\|URL>` | Regeln aus einer Datei oder URL importieren |
| `waf rules export [--format yaml]` | Aktuellen Regelsatz exportieren |
| `waf rules update` | Neueste Regeln aus Remote-Quellen abrufen |
| `waf rules search <QUERY>` | Regeln nach Name oder Beschreibung suchen |
| `waf rules stats` | Regelstatistiken anzeigen |

### Beispiele

```bash
# Alle SQL-Injection-Regeln auflisten
waf rules list --category sqli

# OWASP CRS-Regeln auflisten
waf rules list --source owasp

# Details für eine bestimmte Regel anzeigen
waf rules info CRS-942100

# Eine Regel deaktivieren, die Falsch-Positive verursacht
waf rules disable CRS-942100

# Nach Regelbearbeitung hot-reloaden
waf rules reload

# Benutzerdefinierte Regeln vor der Bereitstellung validieren
waf rules validate rules/custom/myapp.yaml

# Regeln aus einer URL importieren
waf rules import https://example.com/rules/custom.yaml

# Alle Regeln als YAML exportieren
waf rules export --format yaml > all-rules.yaml

# Statistiken anzeigen
waf rules stats
```

## Regelquellen-Verwaltung

Befehle zur Verwaltung von Remote-Regelquellen.

| Befehl | Beschreibung |
|--------|-------------|
| `waf sources list` | Konfigurierte Regelquellen auflisten |
| `waf sources add <NAME> <URL>` | Eine Remote-Regelquelle hinzufügen |
| `waf sources remove <NAME>` | Eine Regelquelle entfernen |
| `waf sources update [NAME]` | Neuestes von einer bestimmten Quelle abrufen (oder allen) |
| `waf sources sync` | Alle Remote-Quellen synchronisieren |

### Beispiele

```bash
# Alle Quellen auflisten
waf sources list

# Eine benutzerdefinierte Quelle hinzufügen
waf sources add my-rules https://example.com/rules/latest.yaml

# Alle Quellen synchronisieren
waf sources sync

# Eine bestimmte Quelle aktualisieren
waf sources update owasp-crs
```

## CrowdSec-Integration

Befehle zur Verwaltung der CrowdSec-Bedrohungsgeheimdienst-Integration.

| Befehl | Beschreibung |
|--------|-------------|
| `waf crowdsec status` | CrowdSec-Integrationsstatus anzeigen |
| `waf crowdsec decisions` | Aktive Entscheidungen von LAPI auflisten |
| `waf crowdsec test` | LAPI-Konnektivität testen |
| `waf crowdsec setup` | Interaktiver CrowdSec-Einrichtungsassistent |

### Beispiele

```bash
# Integrationsstatus prüfen
waf crowdsec status

# Aktive Block/Captcha-Entscheidungen auflisten
waf crowdsec decisions

# Konnektivität zu CrowdSec LAPI testen
waf crowdsec test

# Einrichtungsassistenten starten
waf crowdsec setup
```

## Bot-Erkennung

Befehle zur Verwaltung von Bot-Erkennungsregeln.

| Befehl | Beschreibung |
|--------|-------------|
| `waf bot list` | Bekannte Bot-Signaturen auflisten |
| `waf bot add <PATTERN> [--action ACTION]` | Ein Bot-Erkennungsmuster hinzufügen |
| `waf bot remove <PATTERN>` | Ein Bot-Erkennungsmuster entfernen |
| `waf bot test <USER-AGENT>` | Einen User-Agent gegen Bot-Regeln testen |

### Beispiele

```bash
# Alle Bot-Signaturen auflisten
waf bot list

# Ein neues Bot-Muster hinzufügen
waf bot add "(?i)my-bad-bot" --action block

# Ein Bot-Muster im Log-only-Modus hinzufügen
waf bot add "(?i)suspicious-crawler" --action log

# Einen User-Agent-String testen
waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# Ein Bot-Muster entfernen
waf bot remove "(?i)my-bad-bot"
```

## Nutzungsmuster

### Ersteinrichtung

```bash
# 1. Migrationen ausführen
waf -c configs/default.toml migrate

# 2. Admin-Benutzer erstellen
waf -c configs/default.toml seed-admin

# 3. Server starten
waf -c configs/default.toml run
```

### Regel-Wartungs-Workflow

```bash
# 1. Auf Upstream-Regelupdates prüfen
waf rules update

# 2. Nach Update validieren
waf rules validate rules/

# 3. Änderungen überprüfen
waf rules stats

# 4. Hot-Reload
waf rules reload
```

### CrowdSec-Integrationseinrichtung

```bash
# 1. Einrichtungsassistenten starten
waf crowdsec setup

# 2. Konnektivität testen
waf crowdsec test

# 3. Verifikation, dass Entscheidungen fließen
waf crowdsec decisions
```

## Nächste Schritte

- [Schnellstart](/de/waf/getting-started/installation#quickstart) -- Mit WAF beginnen
- [Regel-Engine](/de/waf/rules/) -- Erkennungspipeline verstehen
- [Konfigurationsreferenz](/de/waf/configuration/#reference) -- Alle Konfigurationsschlüssel
