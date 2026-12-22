---
title: CLI-Befehlsreferenz
description: Vollständige Referenz für alle 27 sd-CLI-Unterbefehle, nach Kategorie geordnet, mit globalen Optionen und schnellen Verwendungsbeispielen.
---
# CLI-Befehlsreferenz

Die `sd`-Befehlszeilenschnittstelle bietet 27 Unterbefehle, die in 10 Kategorien organisiert sind. Diese Seite dient als Schnellreferenz-Index. Jeder Befehl verlinkt auf seine detaillierte Dokumentationsseite, sofern verfügbar.

## Globale Optionen

Diese Flags können an jeden Unterbefehl übergeben werden:

| Flag | Standard | Beschreibung |
|------|----------|--------------|
| `--log-level <LEVEL>` | `warn` | Protokollierungsdetailgrad: `trace`, `debug`, `info`, `warn`, `error` |
| `--data-dir <PATH>` | `~/.sd` | Basis-Datenverzeichnis für Signaturen, Quarantäne, Konfiguration und Plugins |
| `--help` | -- | Hilfe für jeden Befehl oder Unterbefehl anzeigen |
| `--version` | -- | Engine-Version anzeigen |

```bash
# Debug-Protokollierung aktivieren
sd --log-level debug scan /tmp

# Benutzerdefiniertes Datenverzeichnis verwenden
sd --data-dir /opt/sd scan /home
```

## Scannen

Befehle für bedarfsgerechtes Datei- und System-Scanning.

| Befehl | Beschreibung |
|--------|--------------|
| `sd scan <PATH>` | Datei oder Verzeichnis auf Bedrohungen scannen |
| `sd scan-memory` | Laufenden Prozessarbeitsspeicher scannen (nur Linux, erfordert Root) |
| `sd scan-usb [DEVICE]` | USB/Wechselgeräte scannen |
| `sd check-rootkit` | Auf Rootkit-Indikatoren prüfen (nur Linux) |

```bash
# Verzeichnis rekursiv mit automatischer Quarantäne scannen
sd scan /home --auto-quarantine

# Mit JSON-Ausgabe für Automatisierung scannen
sd scan /tmp --json

# Mit 4 Threads und HTML-Bericht scannen
sd scan /var --threads 4 --report /tmp/report.html

# Muster ausschließen
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# Scannen und automatisch bereinigen (Prozess beenden, Quarantäne, Persistenz entfernen)
sd scan /tmp --remediate

# Prozessarbeitsspeicher scannen
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# USB-Geräte scannen
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# Auf Rootkits prüfen
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## Echtzeitüberwachung

Befehle für kontinuierliche Dateisystemüberwachung und Hintergrund-Daemon-Betrieb.

| Befehl | Beschreibung |
|--------|--------------|
| `sd monitor <PATHS...>` | Echtzeit-Dateisystemüberwachung starten |
| `sd daemon [PATHS...]` | Als Hintergrund-Daemon mit Überwachung und automatischen Updates ausführen |

```bash
# /home und /tmp auf Änderungen überwachen
sd monitor /home /tmp

# Mit Block-Modus überwachen (fanotify, erfordert Root)
sudo sd monitor /home --block

# Als Daemon mit Standardpfaden (/home, /tmp) ausführen
sd daemon

# Daemon mit benutzerdefiniertem Update-Intervall (alle 2 Stunden)
sd daemon /home /tmp /var --update-hours 2
```

## Quarantäneverwaltung

Befehle zur Verwaltung des AES-256-GCM-verschlüsselten Quarantänetresors.

| Befehl | Beschreibung |
|--------|--------------|
| `sd quarantine list` | Alle Dateien in Quarantäne auflisten |
| `sd quarantine restore <ID>` | Eine Datei aus der Quarantäne an ihren ursprünglichen Ort wiederherstellen |
| `sd quarantine delete <ID>` | Eine Datei aus der Quarantäne dauerhaft löschen |
| `sd quarantine delete-all` | Alle Dateien aus der Quarantäne dauerhaft löschen |
| `sd quarantine stats` | Statistiken zum Quarantänetresor anzeigen |

```bash
# Dateien in Quarantäne auflisten
sd quarantine list

# Datei wiederherstellen (erste 8 Zeichen der ID verwenden)
sd quarantine restore a1b2c3d4

# An alternativen Pfad wiederherstellen
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# Einen bestimmten Eintrag löschen
sd quarantine delete a1b2c3d4

# Alle Einträge löschen (mit Bestätigungsaufforderung)
sd quarantine delete-all

# Alle Einträge ohne Bestätigung löschen
sd quarantine delete-all --yes

# Quarantäne-Statistiken anzeigen
sd quarantine stats
```

## Signaturverwaltung

Befehle zum Aktualisieren und Importieren von Bedrohungssignaturen.

| Befehl | Beschreibung |
|--------|--------------|
| `sd update` | Auf Signatur-Datenbankupdates prüfen und anwenden |
| `sd import <FILE>` | Hash-Signaturen aus einer Blocklist-Datei importieren |
| `sd import-clamav <FILES...>` | ClamAV-Signaturdateien importieren (.cvd, .hdb, .hsb) |
| `sd info` | Engine-Version, Signaturstatus und Systeminformationen anzeigen |

```bash
# Signaturen aktualisieren
sd update

# Auf Updates prüfen ohne herunterzuladen
sd update --check-only

# Neudownload erzwingen
sd update --force

# Benutzerdefinierte Hash-Datei importieren
sd import /path/to/hashes.txt

# ClamAV-Signaturen importieren
sd import-clamav main.cvd daily.cvd

# Engine-Informationen anzeigen
sd info
```

## Konfiguration

Befehle zur Verwaltung der Engine-Konfiguration und Bereinigungsrichtlinie.

| Befehl | Beschreibung |
|--------|--------------|
| `sd config show` | Aktuelle Konfiguration anzeigen |
| `sd config set <KEY> <VALUE>` | Konfigurationswert festlegen |
| `sd config reset` | Konfiguration auf Standardwerte zurücksetzen |
| `sd policy show` | Bereinigungsrichtlinie anzeigen |
| `sd policy set <KEY> <VALUE>` | Bereinigungsrichtlinienwert festlegen |
| `sd policy reset` | Bereinigungsrichtlinie auf Standardwerte zurücksetzen |

```bash
# Konfiguration anzeigen
sd config show

# Scan-Threads festlegen
sd config set scan.threads 8

# Auf Standardwerte zurücksetzen
sd config reset

# Bereinigungsrichtlinie anzeigen
sd policy show
```

Weitere Informationen finden Sie unter [Konfigurationsübersicht](/de/sd/configuration/) und [Konfigurationsreferenz](/de/sd/configuration/#reference).

## Geplante Scans

Befehle zur Verwaltung wiederkehrender geplanter Scans über systemd-Timer oder Cron.

| Befehl | Beschreibung |
|--------|--------------|
| `sd schedule add <PATH>` | Einen wiederkehrenden geplanten Scan registrieren |
| `sd schedule remove` | Den geplanten Scan entfernen |
| `sd schedule status` | Aktuellen Zeitplanstatus anzeigen |

```bash
# Wöchentlichen Scan von /home planen
sd schedule add /home --frequency weekly

# Täglichen Scan planen
sd schedule add /var --frequency daily

# Verfügbare Frequenzen: hourly, 4h, 12h, daily, weekly
sd schedule add /tmp --frequency 4h

# Zeitplan entfernen
sd schedule remove

# Zeitplanstatus prüfen
sd schedule status
```

## Alarme & Webhooks

Befehle zur Konfiguration von Alarmbenachrichtigungen über Webhooks und E-Mail.

| Befehl | Beschreibung |
|--------|--------------|
| `sd webhook list` | Konfigurierte Webhook-Endpunkte auflisten |
| `sd webhook add <NAME> <URL>` | Einen Webhook-Endpunkt hinzufügen |
| `sd webhook remove <NAME>` | Einen Webhook-Endpunkt entfernen |
| `sd webhook test` | Testalarm an alle Webhooks senden |
| `sd email-alert configure` | SMTP-E-Mail-Alarme konfigurieren |
| `sd email-alert test` | Test-Alarm-E-Mail senden |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | Benutzerdefinierte Alarm-E-Mail senden |

```bash
# Slack-Webhook hinzufügen
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# Discord-Webhook hinzufügen
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# Generischen Webhook hinzufügen
sd webhook add my-webhook https://example.com/webhook

# Alle Webhooks auflisten
sd webhook list

# Alle Webhooks testen
sd webhook test

# E-Mail-Alarme konfigurieren
sd email-alert configure

# E-Mail-Alarme testen
sd email-alert test
```

## Netzwerkschutz

Befehle für DNS-basierte Werbe- und Malicious-Domain-Blockierung.

| Befehl | Beschreibung |
|--------|--------------|
| `sd adblock enable` | Adblock-Schutz über Hosts-Datei aktivieren |
| `sd adblock disable` | Adblock-Schutz deaktivieren |
| `sd adblock sync` | Alle Filterlisten neu herunterladen |
| `sd adblock stats` | Adblock-Engine-Statistiken anzeigen |
| `sd adblock check <URL>` | Prüfen ob eine URL/Domain blockiert ist |
| `sd adblock log` | Kürzlich blockierte Einträge anzeigen |
| `sd adblock add <NAME> <URL>` | Benutzerdefinierte Filterliste hinzufügen |
| `sd adblock remove <NAME>` | Filterliste entfernen |
| `sd dns-proxy` | Lokalen DNS-Proxy mit Filterung starten |

```bash
# Adblock aktivieren
sudo sd adblock enable

# DNS-Proxy starten
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

Weitere Informationen finden Sie unter [Adblock](/de/sd/network/#adblock) und [DNS-Proxy](/de/sd/network/#dns-proxy).

## Berichterstattung

| Befehl | Beschreibung |
|--------|--------------|
| `sd report <OUTPUT>` | Einen HTML-Bericht aus JSON-Scan-Ergebnissen generieren |

```bash
# Mit JSON-Ausgabe scannen, dann HTML-Bericht generieren
sd scan /home --json > results.json
sd report report.html --input results.json

# Oder direkt das --report-Flag verwenden
sd scan /home --report /tmp/scan-report.html
```

## System

Befehle für Engine-Wartung, Integration und Selbstaktualisierung.

| Befehl | Beschreibung |
|--------|--------------|
| `sd status` | Daemon-Status anzeigen (läuft/gestoppt, PID, blockierte Bedrohungen) |
| `sd install-integration` | Dateimanager-Kontextmenü-Scan-Integration installieren |
| `sd self-update` | Auf Engine-Binärdatei-Updates prüfen und anwenden |

```bash
# Daemon-Status prüfen
sd status

# Desktop-Integration installieren
sd install-integration

# Auf Engine-Updates prüfen
sd self-update --check-only

# Engine-Update anwenden
sd self-update
```

## Community

Befehle für Community-Bedrohungsgeheimdienst-Austausch.

| Befehl | Beschreibung |
|--------|--------------|
| `sd community status` | Community-Sharing-Konfiguration anzeigen |
| `sd community enroll` | Diese Maschine mit der Community-API registrieren |
| `sd community disable` | Community-Sharing deaktivieren |

```bash
# Registrierungsstatus prüfen
sd community status

# Beim Community-Sharing registrieren
sd community enroll

# Sharing deaktivieren (Anmeldedaten bleiben erhalten)
sd community disable
```

## Nächste Schritte

- Mit dem [Schnellstart-Leitfaden](/de/sd/getting-started/installation#quickstart) beginnen, um in 5 Minuten zu scannen
- [Konfiguration](/de/sd/configuration/) erkunden, um das Engine-Verhalten anzupassen
- [Echtzeitüberwachung](../realtime/) einrichten für kontinuierlichen Schutz
- Über die [Erkennungsengine](/de/sd/detection/) Pipeline lernen

---

## WASM-Plugin-Entwicklung {#plugins}

SD enthält ein Plugin-System, das auf [Wasmtime](https://wasmtime.dev/) basiert und es ermöglicht, die Erkennungsengine mit benutzerdefinierten Scannern zu erweitern, die in jeder Sprache geschrieben wurden, die nach WebAssembly kompiliert (Rust, Go, C, AssemblyScript usw.). Plugins laufen in einer sandboxed WASM-Umgebung mit konfigurierbaren Ressourcenlimits.

### Architektur

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # Plugin-Manifest
    my_scanner.wasm      # Kompiliertes WASM-Modul
  another-plugin/
    plugin.json
    another_plugin.wasm
```

Wenn die Scan-Engine startet, durchläuft die `PluginRegistry` das Plugins-Verzeichnis, lädt jedes Unterverzeichnis mit einer `plugin.json`, kompiliert das WASM-Modul und ruft den `on_load`-Export des Plugins auf. Während eines Scans wird jedes Plugin, dessen `file_types` und `platforms` zur aktuellen Datei passen, der Reihe nach aufgerufen.

#### Ausführungsfluss

1. **Entdeckung** -- `PluginRegistry` findet `plugin.json`-Dateien in `~/.sd/plugins/`
2. **Kompilierung** -- Wasmtime kompiliert das `.wasm`-Modul mit Kraftstoff-Messung und Speicherlimits
3. **Initialisierung** -- `on_load()` wird aufgerufen; `plugin_name()` und `plugin_version()` werden gelesen
4. **Scanning** -- Für jede Datei wird `scan(ptr, len) -> score` mit den Dateidaten aufgerufen
5. **Berichterstattung** -- Plugins rufen `report_finding()` auf, um Bedrohungen zu registrieren, oder geben einen Nicht-Null-Score zurück

### Plugin-Manifest (`plugin.json`)

Jedes Plugin-Verzeichnis muss eine `plugin.json` enthalten, die das Plugin und seine Sandbox-Einschränkungen beschreibt:

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### Manifest-Felder

| Feld | Typ | Erforderlich | Beschreibung |
|------|-----|--------------|-------------|
| `name` | `string` | Ja | Lesbarer Plugin-Name |
| `version` | `string` | Ja | Semantische Version des Plugins |
| `author` | `string` | Ja | Plugin-Autor oder -Organisation |
| `description` | `string` | Ja | Kurze Beschreibung, was das Plugin erkennt |
| `wasm_file` | `string` | Ja | Dateiname des kompilierten WASM-Moduls (relativ zum Plugin-Verzeichnis) |
| `platforms` | `string[]` | Ja | Zielplattformen: `"linux"`, `"macos"`, `"windows"` oder `"all"` |
| `file_types` | `string[]` | Ja | Zu inspizierende Dateitypen: `"pe"`, `"elf"`, `"macho"`, `"pdf"` oder `"all"` |
| `min_engine_version` | `string` | Ja | Erforderliche Mindest-SD-Engine-Version |
| `permissions.network` | `boolean` | Nein | Ob das Plugin auf das Netzwerk zugreifen darf (Standard: `false`) |
| `permissions.filesystem` | `boolean` | Nein | Ob das Plugin via WASI auf das Host-Dateisystem zugreifen darf (Standard: `false`) |
| `permissions.max_memory_mb` | `integer` | Nein | Maximaler linearer Speicher in MiB (Standard: `64`) |
| `permissions.max_exec_ms` | `integer` | Nein | Maximale Wanduhr-Ausführungszeit in ms (Standard: `5000`) |

### Erforderliche WASM-Exporte

Das WASM-Modul muss die folgenden Funktionen exportieren:

#### `scan(ptr: i32, len: i32) -> i32`

Der Haupt-Scan-Einstiegspunkt. Empfängt einen Zeiger und eine Länge zu den Dateidaten im Guest-Speicher. Gibt einen Bedrohungs-Score von 0 bis 100 zurück:

- `0` = sauber
- `1-29` = informativ
- `30-59` = verdächtig
- `60-100` = bösartig

#### `memory`

Das Modul muss seinen linearen Speicher als `memory` exportieren, damit der Host Dateidaten schreiben und Ergebnisse lesen kann.

### Optionale WASM-Exporte

| Export | Signatur | Beschreibung |
|--------|----------|-------------|
| `on_load() -> i32` | `() -> i32` | Einmal nach der Kompilierung aufgerufen. `0` für Erfolg zurückgeben. |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Plugin-Namen in den Puffer schreiben. Tatsächliche Länge zurückgeben. |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | Plugin-Version in den Puffer schreiben. Tatsächliche Länge zurückgeben. |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | `size` Bytes Guest-Speicher allokieren. Zeiger zurückgeben. |

### Vom Host bereitgestellte Funktionen für Plugins

Der Host stellt diese Funktionen im `"env"`-Namespace bereit:

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

Eine Bedrohungserkenntnng melden. Kann während eines einzelnen Scans mehrfach aufgerufen werden.

- `name_ptr` / `name_len` -- Zeiger und Länge des Bedrohungsname-Strings (z.B. `"Trojan.Marker"`)
- `score` -- Bedrohungs-Score (0-100, begrenzt)
- `detail_ptr` / `detail_len` -- Zeiger und Länge eines Detail-Strings

#### `log_message(level, msg_ptr, msg_len)`

Eine Protokollnachricht in das Tracing-System der Engine schreiben.

- `level` -- `0`=trace, `1`=debug, `2`=info, `3`=warn, `4`=error
- `msg_ptr` / `msg_len` -- Zeiger und Länge des Nachrichtenstrings

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

Den Pfad der gescannten Datei in einen Guest-Puffer lesen.

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

Den erkannten Dateityp (z.B. `"pe"`, `"elf"`, `"pdf"`) in einen Guest-Puffer lesen.

### PluginFinding-Struktur

Wenn ein Plugin eine Erkenntnis meldet (entweder über `report_finding()` oder durch Zurückgeben eines Nicht-Null-Scores), erstellt die Engine ein `PluginFinding`:

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // Name des Plugins
    pub threat_name: String,   // z.B. "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // Freitext-Detail-String
}
```

Wenn das Plugin einen Nicht-Null-Score zurückgibt, aber `report_finding()` nicht aufruft, synthetisiert die Engine automatisch eine Erkenntnis:

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### Entwicklungs-Workflow

#### 1. Plugin-Verzeichnis erstellen

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. Manifest schreiben

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. Plugin schreiben (Rust-Beispiel)

Neues Rust-Bibliotheksprojekt erstellen:

```bash
cargo new --lib my-scanner
cd my-scanner
```

Zu `Cargo.toml` hinzufügen:

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

`src/lib.rs` schreiben:

```rust
// Host function imports
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // Example: look for a known malicious marker
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. Nach WASM kompilieren

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. Plugin testen

```bash
# Testdatei mit dem Marker erstellen
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# Mit Debug-Protokollierung scannen, um Plugin-Aktivität zu sehen
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
`--log-level debug` verwenden, um detaillierte Plugin-Lade- und Ausführungsmeldungen zu sehen, einschließlich Kraftstoffverbrauch und Speichernutzung.
:::

### Sandbox-Sicherheit

Plugins laufen in einer Wasmtime-Sandbox mit folgenden Einschränkungen:

| Einschränkung | Durchsetzung |
|--------------|-------------|
| **Speicherlimit** | `max_memory_mb` im Manifest; Wasmtime erzwingt lineares Speicherlimit |
| **CPU-Limit** | `max_exec_ms` in Kraftstoff-Einheiten umgerechnet; Ausführung wird gestoppt, wenn Kraftstoff aufgebraucht |
| **Netzwerk** | Standardmäßig deaktiviert; erfordert `permissions.network: true` |
| **Dateisystem** | Standardmäßig deaktiviert; erfordert `permissions.filesystem: true` (WASI preopens) |
| **Plattform-Prüfung** | Plugins mit nicht übereinstimmenden `platforms` werden beim Laden übersprungen |
| **Dateityp-Filter** | Plugins mit nicht übereinstimmenden `file_types` werden pro Datei übersprungen |

::: warning
Auch mit `network: true` oder `filesystem: true` schränkt die WASI-Sandbox den Zugriff auf bestimmte Verzeichnisse und Endpunkte ein. Diese Berechtigungen sind eine Absichtserklärung, keine umfassenden Zugriffsgewährungen.
:::

### Hot Reload

Ein neues Plugin-Verzeichnis in `~/.sd/plugins/` ablegen und die Registry nimmt es beim nächsten Scan auf. Für den Daemon einen Reload durch Aufrufen von `sd update` oder Neustart des Daemons auslösen.

### Nächste Schritte

- Das [Beispiel-Plugin](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin) im Repository prüfen
- Die [Erkennungsengine](/de/sd/detection/)-Pipeline kennenlernen, um zu verstehen, wie Plugin-Erkenntnisse aggregiert werden
- Die [CLI-Referenz](/de/sd/cli/) für alle verfügbaren Befehle lesen

---

## Desktop-Anwendung (GUI) {#gui}

SD enthält eine plattformübergreifende Desktop-Anwendung, die mit **Tauri 2** (Rust-Backend) und **Vue 3** (TypeScript-Frontend) erstellt wurde. Die GUI bietet eine visuelle Schnittstelle zu allen Kernfunktionen der Engine, ohne die Kommandozeile zu benötigen.

### Architektur

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   System Tray Icon (32x32)                    |
+----------------------------------------------+
```

Das Tauri-Backend stellt 18 IPC-Befehle bereit, die das Vue-Frontend aufruft, um mit der Scan-Engine, dem Quarantänetresor, der Signaturdatenbank und der Adblock-Filter-Engine zu interagieren. Alle rechenintensiven Aufgaben (Scanning, YARA-Matching, Hash-Lookups) laufen in Rust; das Frontend übernimmt nur das Rendering.

### Funktionen

#### Echtzeit-Dashboard

Das Dashboard zeigt den Sicherheitsstatus auf einen Blick:

- **Gesamtanzahl der Scans** durchgeführt
- **Anzahl gefundener Bedrohungen**
- **Anzahl in Quarantäne befindlicher Dateien**
- **Letzter Scan-Zeitpunkt**
- **Überwachungsstatus** (aktiv/inaktiv)
- **Scan-Verlauf-Diagramm** (letzte 7 Tage)
- **Liste der letzten Bedrohungen** mit Pfaden, Bedrohungsnamen und Schweregraden

<!-- Screenshot placeholder: dashboard.png -->

#### Drag-and-Drop-Scanning

Dateien oder Ordner auf das Anwendungsfenster ziehen, um sofort einen Scan zu starten. Ergebnisse erscheinen in einer sortierbaren Tabelle mit Spalten für Pfad, Bedrohungsstufe, Erkennungstyp, Bedrohungsname und Scan-Zeit.

<!-- Screenshot placeholder: scan-results.png -->

#### Quarantäneverwaltung

Unter Quarantäne gestellte Dateien über eine visuelle Schnittstelle anzeigen, wiederherstellen und löschen:

- Sortierbare Tabelle mit ID, ursprünglichem Pfad, Bedrohungsname, Datum und Dateigröße
- Einmal-Klick-Wiederherstellung zum ursprünglichen Speicherort
- Einmal-Klick-Endlöschung
- Tresordaten (Gesamtdateien, Gesamtgröße, ältester/neuester Eintrag)

#### Konfigurations-Editor

Alle Engine-Einstellungen über eine formularbasierte Schnittstelle bearbeiten. Änderungen werden in `~/.sd/config.json` geschrieben und werden beim nächsten Scan wirksam.

#### Signatur-Updates

Signatur-Datenbank-Updates über die GUI auslösen. Das Backend lädt das neueste Manifest herunter, verifiziert die SHA-256-Integrität und installiert das Update. Die Engine wird automatisch mit den neuen Signaturen neu initialisiert.

#### Adblock-Panel

Werbung und bösartige Domain-Blockierung verwalten:

- Adblock-Schutz aktivieren/deaktivieren
- Filterlisten synchronisieren
- Einzelne Domains prüfen
- Blockprotokoll anzeigen (letzte 50 Einträge)
- Listenkonfiguration und Statistiken anzeigen

#### System-Tray

SD sitzt im System-Tray mit einem dauerhaften Symbol und bietet schnellen Zugriff auf:

- Hauptfenster öffnen
- Echtzeitüberwachung starten/stoppen
- Daemon-Status prüfen
- Schnell-Scan auslösen
- Anwendung beenden

::: tip
Das System-Tray-Symbol ist mit 32x32 Pixeln konfiguriert. Auf HiDPI-Displays verwendet Tauri automatisch die Variante `128x128@2x.png`.
:::

### Aus dem Quellcode erstellen

#### Voraussetzungen

- **Rust** 1.85.0 oder höher
- **Node.js** 18+ mit npm
- **System-Abhängigkeiten** (Linux):

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### Entwicklungsmodus

Frontend-Dev-Server und Tauri-Backend zusammen mit Hot Reload ausführen:

```bash
cd gui
npm install
npm run tauri dev
```

Dies startet:
- Vite-Dev-Server unter `http://localhost:1420`
- Tauri-Backend, das die Dev-URL lädt

#### Produktions-Build

Verteilbares Anwendungspaket erstellen:

```bash
cd gui
npm install
npm run tauri build
```

Die Build-Ausgabe variiert je nach Plattform:

| Plattform | Ausgabe |
|-----------|--------|
| Linux | `.deb`, `.AppImage`, `.rpm` in `src-tauri/target/release/bundle/` |
| macOS | `.dmg`, `.app` in `src-tauri/target/release/bundle/` |
| Windows | `.msi`, `.exe` in `src-tauri\target\release\bundle\` |

### Anwendungskonfiguration

Die Tauri-App wird über `gui/src-tauri/tauri.conf.json` konfiguriert:

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### IPC-Befehle

Das Backend stellt diese Tauri-Befehle dem Frontend bereit:

| Befehl | Beschreibung |
|--------|-------------|
| `scan_path` | Datei oder Verzeichnis scannen, Ergebnisse zurückgeben |
| `scan_directory` | Verzeichnis rekursiv scannen |
| `start_monitor` | Echtzeitüberwachung validieren und starten |
| `stop_monitor` | Überwachungs-Daemon stoppen |
| `get_quarantine_list` | Alle Quarantäne-Einträge auflisten |
| `restore_quarantine` | Quarantänierte Datei nach ID wiederherstellen |
| `delete_quarantine` | Quarantäne-Eintrag nach ID löschen |
| `get_config` | Aktuelle Scan-Konfiguration lesen |
| `save_config` | Scan-Konfiguration auf Festplatte schreiben |
| `get_engine_info` | Engine-Version, Signaturanzahl, YARA-Regeln abrufen |
| `update_signatures` | Neueste Signaturen herunterladen und installieren |
| `get_alert_history` | Alarmverlauf aus Audit-Protokollen lesen |
| `get_dashboard_stats` | Dashboard-Statistiken aggregieren |
| `get_adblock_stats` | Adblock-Status und Regelanzahl abrufen |
| `adblock_enable` | Hosts-Datei-Werbeblockerung aktivieren |
| `adblock_disable` | Hosts-Datei-Werbeblockerung deaktivieren |
| `adblock_sync` | Filterlisten neu herunterladen |
| `adblock_check` | Prüfen, ob eine Domain blockiert ist |
| `get_adblock_log` | Letzte Blockprotokoll-Einträge lesen |

### Datenverzeichnis

Die GUI verwendet dasselbe `~/.sd/`-Datenverzeichnis wie die CLI. Konfigurationsänderungen in der GUI sind für `sd`-Befehle sichtbar und umgekehrt.

::: warning
GUI und CLI teilen denselben Scan-Engine-Zustand. Wenn der Daemon über `sd daemon` läuft, validiert die Schaltfläche "Monitor starten" der GUI die Bereitschaft, aber die eigentliche Überwachung wird vom Daemon-Prozess verwaltet. Vermeiden Sie es, den GUI-Scanner und den Daemon-Scanner gleichzeitig auf denselben Dateien auszuführen.
:::

### Tech-Stack

| Komponente | Technologie |
|------------|-----------|
| Backend | Tauri 2, Rust |
| Frontend | Vue 3, TypeScript, Vite 6 |
| IPC | Tauri-Befehlsprotokoll |
| Tray | Tauri-Tray-Plugin |
| Bundler | Tauri-Bundler (deb/AppImage/dmg/msi) |
| API-Bindungen | `@tauri-apps/api` v2 |

### Nächste Schritte

- SD gemäß dem [Installationsleitfaden](/de/sd/getting-started/installation) installieren
- Die [CLI](/de/sd/cli/) für Skripting und Automatisierung erlernen
- Die Engine über die [Konfigurationsreferenz](/de/sd/configuration/#reference) konfigurieren
- Erkennung mit [WASM-Plugins](#plugins) erweitern
