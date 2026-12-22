---
title: Konfigurationsübersicht
description: "Verstehen, wie die SD-Konfiguration funktioniert, wo Konfigurationsdateien gespeichert werden und wie Einstellungen mit dem Befehl sd config angezeigt, geändert und zurückgesetzt werden."
---
# Konfigurationsübersicht

SD speichert die gesamte Konfiguration in einer einzigen JSON-Datei unter `~/.sd/config.json`. Diese Datei wird beim ersten Start automatisch mit sinnvollen Standardwerten erstellt. Sie können die Konfiguration mit dem Befehl `sd config` anzeigen, ändern und zurücksetzen oder die JSON-Datei direkt bearbeiten.

## Speicherort der Konfigurationsdatei

| Plattform | Standardpfad |
|-----------|-------------|
| Linux / macOS | `~/.sd/config.json` |
| Windows | `%USERPROFILE%\.sd\config.json` |
| Benutzerdefiniert | `--data-dir /path/to/dir` (globales CLI-Flag) |

Das globale Flag `--data-dir` überschreibt den Standardspeicherort. Wenn gesetzt, wird die Konfigurationsdatei aus `<data-dir>/config.json` gelesen.

```bash
# Benutzerdefiniertes Datenverzeichnis verwenden
sd --data-dir /opt/sd config show
```

## Der Befehl `sd config`

### Aktuelle Konfiguration anzeigen

Alle aktuellen Einstellungen einschließlich des Konfigurationsdateipfads anzeigen:

```bash
sd config show
```

Ausgabe:

```
Current Configuration
  File: /home/user/.sd/config.json

{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

### Konfigurationswert festlegen

Beliebigen Konfigurationsschlüssel mit punkt-separierter Notation festlegen. Werte werden automatisch als entsprechenden JSON-Typ geparst (Boolean, Integer, Float, Array, Objekt oder String).

```bash
sd config set <key> <value>
```

Beispiele:

```bash
# Maximale Dateigröße auf 200 MiB festlegen
sd config set scan.max_file_size 209715200

# Scan-Threads auf 8 festlegen
sd config set scan.threads 8

# Automatische Quarantäne aktivieren
sd config set quarantine.auto_quarantine true

# Heuristischen Schwellenwert auf 50 setzen (empfindlicher)
sd config set scan.heuristic_threshold 50

# Ausschlusspfade als JSON-Array festlegen
sd config set scan.exclude_paths '["*.log", "/proc", "/sys"]'

# Update-Server-URL ändern
sd config set update_server_url "https://custom-update.example.com/v1"
```

Ausgabe:

```
OK Set scan.max_file_size = 209715200 (was 104857600)
```

::: tip
Verschachtelte Schlüssel verwenden Punkt-Notation. Zum Beispiel navigiert `scan.max_file_size` in das `scan`-Objekt und setzt das Feld `max_file_size`. Zwischenobjekte werden automatisch erstellt, wenn sie nicht vorhanden sind.
:::

### Auf Standardwerte zurücksetzen

Alle Konfigurationen auf Werkseinstellungen zurücksetzen:

```bash
sd config reset
```

Ausgabe:

```
OK Configuration reset to defaults.
```

::: warning
Das Zurücksetzen der Konfiguration löscht keine Signaturdatenbanken, YARA-Regeln oder Dateien in Quarantäne. Es setzt nur die Datei `config.json` auf Standardwerte zurück.
:::

## Konfigurationskategorien

Die Konfiguration ist in vier Hauptbereiche unterteilt:

| Bereich | Zweck |
|---------|-------|
| `scan.*` | Datei-Scan-Verhalten: Dateigrößenbeschränkungen, Threads, Zeitüberschreitungen, Archive, Heuristik |
| `monitor.*` | Echtzeitüberwachung: Block-Modus, Ereigniskanal-Kapazität |
| `quarantine.*` | Quarantänetresor: Auto-Quarantäne, maximale Tresorgröße |
| `update_server_url` | Signatur-Update-Server-Endpunkt |

Eine vollständige Referenz aller Konfigurationsschlüssel, deren Typen, Standardwerte und Beschreibungen finden Sie in der [Konfigurationsreferenz](#reference).

## Standardkonfiguration

Beim ersten Start generiert SD die folgende Standardkonfiguration:

```json
{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

Wichtige Standardwerte:

- **Maximale Dateigröße:** 100 MiB (größere Dateien werden übersprungen)
- **Threads:** `null` (automatische Erkennung basierend auf CPU-Anzahl)
- **Zeitüberschreitung:** 30 Sekunden pro Datei
- **Archive:** Gescannt, bis zu 3 Verschachtelungsebenen
- **Heuristischer Schwellenwert:** 60 (Score 60+ = bösartig, 30-59 = verdächtig)
- **Block-Modus:** Deaktiviert (Monitor meldet, blockiert aber keinen Dateizugriff)
- **Auto-Quarantäne:** Deaktiviert (Bedrohungen werden gemeldet, aber nicht verschoben)
- **Tresorgröße-Limit:** 1024 MiB

## Konfigurationsdatei direkt bearbeiten

Sie können `~/.sd/config.json` auch mit einem beliebigen Texteditor bearbeiten. SD liest die Datei zu Beginn jedes Befehls, sodass Änderungen sofort wirksam werden.

```bash
# Im Editor öffnen
$EDITOR ~/.sd/config.json
```

Stellen Sie sicher, dass die Datei gültiges JSON ist. Wenn sie fehlerhaft ist, fällt SD auf Standardwerte zurück und gibt eine Warnung aus.

## Datenverzeichnisstruktur

```
~/.sd/
  config.json       # Engine-Konfiguration
  signatures/       # LMDB-Hash-Signaturdatenbank
  yara/             # Kompilierte YARA-Regeldateien
  quarantine/       # AES-256-GCM-verschlüsselter Quarantänetresor
  adblock/          # Adblock-Filterlisten und Protokolle
  plugins/          # WASM-Plugin-Verzeichnisse
  audit/            # Scan-Audit-Protokolle (JSONL)
  sd.pid        # Daemon-PID-Datei (wenn aktiv)
```

## Nächste Schritte

- Die [Konfigurationsreferenz](#reference) für jeden Schlüssel, Typ und Standardwert lesen
- Über [Scannen](/de/sd/scanning/#file-scan) lernen, um zu verstehen, wie die Konfiguration Scans beeinflusst
- [Echtzeitüberwachung](../realtime/) einrichten und `monitor.block_mode` konfigurieren
- [Quarantäne](/de/sd/quarantine/) mit Auto-Quarantäne-Verhalten konfigurieren

---

## Konfigurationsreferenz {#reference}

Diese Seite dokumentiert jeden Konfigurationsschlüssel in `~/.sd/config.json`. Verwenden Sie `sd config set <key> <value>`, um eine Einstellung zu ändern, oder bearbeiten Sie die JSON-Datei direkt.

### Scan-Einstellungen (`scan.*`)

Einstellungen, die steuern, wie die Scan-Engine Dateien verarbeitet.

| Schlüssel | Typ | Standard | Beschreibung |
|-----------|-----|----------|--------------|
| `scan.max_file_size` | `integer` | `104857600` (100 MiB) | Maximale Dateigröße in Bytes. Dateien, die größer als dieser Wert sind, werden beim Scannen übersprungen. Auf `0` setzen, um das Limit zu deaktivieren (nicht empfohlen). |
| `scan.threads` | `integer \| null` | `null` (auto) | Anzahl der parallelen Scanner-Threads. Bei `null` verwendet SD die Anzahl der logischen CPU-Kerne. Auf eine bestimmte Zahl setzen, um die Parallelität zu begrenzen oder zu erhöhen. |
| `scan.timeout_per_file_ms` | `integer` | `30000` (30 s) | Maximale Zeit in Millisekunden für das Scannen einer einzelnen Datei. Bei Überschreitung wird die Datei als Fehler markiert und der Scan mit der nächsten Datei fortgesetzt. |
| `scan.scan_archives` | `boolean` | `true` | Ob in Archivdateien (ZIP, tar.gz, 7z, RAR usw.) rekursiv gescannt werden soll. |
| `scan.max_archive_depth` | `integer` | `3` | Maximale Verschachtelungstiefe beim Rekursiv-Scannen von Archiven. Verhindert Zip-Bomb-Angriffe. |
| `scan.heuristic_threshold` | `integer` | `60` | Minimaler heuristischer Score (0-100), um eine Datei als **Bösartig** zu markieren. Dateien mit einem Score zwischen 30 und diesem Schwellenwert werden als **Verdächtig** markiert. Niedrigere Werte erhöhen die Empfindlichkeit, können aber mehr Fehlalarme erzeugen. |
| `scan.exclude_paths` | `string[]` | `[]` | Liste von Glob-Mustern oder Pfadpräfixen, die vom Scannen ausgeschlossen werden sollen. Unterstützt `*` (beliebige Zeichen) und `?` (einzelnes Zeichen) als Platzhalter. |

#### Beispiele

```bash
# Maximale Dateigröße auf 500 MiB erhöhen
sd config set scan.max_file_size 524288000

# Genau 4 Threads verwenden
sd config set scan.threads 4

# Zeitüberschreitung pro Datei auf 60 Sekunden erhöhen
sd config set scan.timeout_per_file_ms 60000

# Archiv-Scan deaktivieren
sd config set scan.scan_archives false

# Archiv-Verschachtelungstiefe auf 5 setzen
sd config set scan.max_archive_depth 5

# Heuristischen Schwellenwert für höhere Empfindlichkeit senken
sd config set scan.heuristic_threshold 40

# Pfade ausschließen
sd config set scan.exclude_paths '["/proc", "/sys", "/dev", "*.log", "*.tmp"]'
```

### Monitor-Einstellungen (`monitor.*`)

Einstellungen, die die Echtzeit-Dateisystemüberwachung steuern (`sd monitor` und `sd daemon`).

| Schlüssel | Typ | Standard | Beschreibung |
|-----------|-----|----------|--------------|
| `monitor.block_mode` | `boolean` | `false` | Bei `true` werden fanotify-Berechtigungsereignisse (nur Linux) verwendet, um den Zugriff auf bösartige Dateien zu **blockieren**, bevor der anfragende Prozess sie lesen kann. Erfordert Root-Rechte. Bei `false` werden Dateien nach der Erstellung/Änderung gescannt und Bedrohungen werden gemeldet, aber nicht blockiert. |
| `monitor.channel_capacity` | `integer` | `4096` | Größe des internen Ereigniskanal-Puffers zwischen dem Dateisystem-Watcher und dem Scanner. Erhöhen Sie diesen Wert, wenn unter hoher Dateisystemaktivität "Channel full"-Warnungen auftreten. |

#### Beispiele

```bash
# Block-Modus aktivieren (erfordert Root)
sd config set monitor.block_mode true

# Kanal-Puffer für stark ausgelastete Server erhöhen
sd config set monitor.channel_capacity 16384
```

::: warning
Block-Modus (`monitor.block_mode = true`) verwendet Linux fanotify-Berechtigungsereignisse. Dies erfordert:
- Root-Rechte
- Einen Linux-Kernel mit aktiviertem `CONFIG_FANOTIFY_ACCESS_PERMISSIONS`
- Den SD-Daemon, der als Root läuft

Unter macOS und Windows ist der Block-Modus nicht verfügbar und diese Einstellung wird ignoriert.
:::

### Update-Einstellungen

| Schlüssel | Typ | Standard | Beschreibung |
|-----------|-----|----------|--------------|
| `update_server_url` | `string` | `null` | URL des Signatur-Update-Servers. Die Engine holt `<url>/manifest.json`, um auf Updates zu prüfen. Überschreiben Sie dies, um einen privaten Spiegel oder einen Air-Gap-Update-Server zu verwenden. |

#### Beispiele

```bash
# Privaten Spiegel verwenden
sd config set update_server_url "https://internal-mirror.example.com/sd/v1"

# Auf offiziellen Server zurücksetzen
sd config set update_server_url null
```

### Quarantäne-Einstellungen (`quarantine.*`)

Einstellungen, die den verschlüsselten Quarantänetresor steuern.

| Schlüssel | Typ | Standard | Beschreibung |
|-----------|-----|----------|--------------|
| `quarantine.auto_quarantine` | `boolean` | `false` | Bei `true` werden Dateien, die als **Bösartig** erkannt werden, beim Scannen automatisch in den Quarantänetresor verschoben. Bei `false` werden Bedrohungen gemeldet, aber Dateien verbleiben an ihrem Ort. |
| `quarantine.max_vault_size_mb` | `integer` | `1024` (1 GiB) | Maximale Gesamtgröße des Quarantänetresors in MiB. Wenn dieses Limit erreicht ist, können keine neuen Dateien mehr in Quarantäne verschoben werden, bis ältere Einträge gelöscht werden. |

#### Beispiele

```bash
# Automatische Quarantäne aktivieren
sd config set quarantine.auto_quarantine true

# Tresorgröße auf 5 GiB erhöhen
sd config set quarantine.max_vault_size_mb 5120

# Auto-Quarantäne deaktivieren (nur melden)
sd config set quarantine.auto_quarantine false
```

### Vollständige Standardkonfiguration

Als Referenz hier die vollständige Standardkonfiguration:

```json
{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

### Wert-Parsing-Regeln

Bei Verwendung von `sd config set` werden Werte automatisch in dieser Reihenfolge geparst:

1. **Boolean** -- `true` oder `false`
2. **Null** -- `null`
3. **Integer** -- z.B. `42`, `104857600`
4. **Float** -- z.B. `3.14`
5. **JSON-Array/Objekt** -- z.B. `'["/proc", "*.log"]'`, `'{"key": "value"}'`
6. **String** -- alles andere, z.B. `"https://example.com"`

::: tip
Wenn Sie Arrays oder Objekte festlegen, schließen Sie den Wert in einfache Anführungszeichen ein, um Shell-Expansion zu verhindern:
```bash
sd config set scan.exclude_paths '["*.log", "/proc", "/sys"]'
```
:::

### Verwandte Befehle

| Befehl | Beschreibung |
|--------|--------------|
| `sd config show` | Aktuelle Konfiguration anzeigen |
| `sd config set <key> <value>` | Einen Konfigurationswert festlegen |
| `sd config reset` | Alle Einstellungen auf Standardwerte zurücksetzen |
| `sd policy show` | Bereinigungsrichtlinie anzeigen |
| `sd policy set <key> <value>` | Einen Bereinigungsrichtlinienwert festlegen |
| `sd policy reset` | Bereinigungsrichtlinie auf Standardwerte zurücksetzen |

### Nächste Schritte

- Zur [Konfigurationsübersicht](/de/sd/configuration/) für eine allgemeine Einführung zurückkehren
- Lernen Sie, wie sich `scan.*`-Einstellungen auf das [Datei-Scannen](/de/sd/scanning/#file-scan) auswirken
- [Echtzeitüberwachung](../realtime/) mit `monitor.*`-Einstellungen konfigurieren
- [Quarantäne](/de/sd/quarantine/) mit Auto-Quarantäne einrichten
