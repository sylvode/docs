# Installation

Sylvode Webhook wird als Release-Archiv, als Container-Image und als Quellcode ausgeliefert. Jede Form enthält zwei ausführbare Dateien: `sylvode-webhook` und das ältere `openpr-webhook`, das dasselbe Programm ausführt und pro Prozess eine Veraltungsmeldung auf stderr schreibt (es wird nicht vor v2.0 entfernt).

## Voraussetzungen

- Eine laufende Sylvode-Instanz, die Webhook-Zustellungen an diesen Dienst senden kann
- Für den Build aus dem Quellcode: eine Rust-Toolchain mit Unterstützung für Edition 2024 (Rust 1.85 oder neuer)

## Release-Archive

Jedes Release veröffentlicht `sylvode-webhook-<platform>.tar.gz` mit passender `.sha256`-Datei für diese Plattformen:

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

Jedes Archiv enthält sowohl die ausführbare Datei `sylvode-webhook` als auch `openpr-webhook`. Dasselbe Archiv wird zusätzlich als `openpr-webhook-<platform>.tar.gz` mit eigener `.sha256` veröffentlicht. Herunterladen können Sie es von der [Releases-Seite](https://github.com/sylvode/sylvode/releases).

## Container-Image

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

Das Image führt `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` als Nicht-Root-Benutzer aus und stellt Port `9090` bereit; die `listen`-Adresse in Ihrer Konfiguration muss diesen Port verwenden und an `0.0.0.0` binden, damit der Dienst von außerhalb des Containers erreichbar ist. Das Image enthält außerdem `/app/openpr-webhook` und wird mit demselben Digest auch unter dem alten Namen `ghcr.io/sylvode/openpr-webhook` veröffentlicht. Es gibt keinen `ENTRYPOINT`, daher ersetzt ein Compose-`command` den gesamten Startbefehl.

Die `docker-compose.yml` des Sylvode-Repositorys enthält diesen Dienst als `webhook` im optionalen Compose-Profil `connectors`. Er verwendet das Image `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`, führt `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` aus, bindet die in `SYLVODE_WEBHOOK_CONFIG` angegebene Datei (Standard: `./config/sylvode-webhook.example.toml`) schreibgeschützt unter `/etc/sylvode-webhook/config.toml` ein und wird auf `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}` veröffentlicht:

```bash
docker compose --profile connectors up -d webhook
```

Die Beispieldatei hieß vor ihrer Umbenennung `./config/openpr-webhook.example.toml`; diese Datei gibt es nicht mehr, daher muss ein `SYLVODE_WEBHOOK_CONFIG`, das sie noch nennt, angepasst werden. Wird der Stack über `scripts/start.sh` gestartet, akzeptiert es die alten Variablen `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` und `OPENPR_WEBHOOK_PORT` weiterhin als veraltete Alternativen, mit Warnung; eine alte und eine neue Variable mit unterschiedlichen Werten werden abgewiesen. Ab wann es den Image-Namen gibt und was vor dem Start an der Beispielkonfiguration zu ändern ist, beschreibt [Docker-Deployment](/de/sylvode/deployment/docker#webhook).

## Build aus dem Quellcode

Klonen Sie das Repository und bauen Sie im Release-Modus:

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

Die ausführbaren Dateien entstehen unter `target/release/sylvode-webhook` und `target/release/openpr-webhook`.

### Abhängigkeiten

Sylvode Webhook basiert auf den folgenden Kernbibliotheken:

| Crate | Zweck |
|-------|---------|
| `axum` 0.8 | HTTP-Server-Framework |
| `tokio` 1 | Asynchrone Laufzeit |
| `reqwest` 0.12 (rustls) | HTTP-Client für Webhook-Weiterleitung, die Signal-API und Callbacks |
| `hmac` 0.12 + `sha2` 0.10 | HMAC-SHA256-Signaturen |
| `toml` 0.8 | Konfigurations-Parsing |
| `tokio-tungstenite` 0.28 | WebSocket-Client für den Tunnel |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | Logging |

## Konfigurationsdatei

Legen Sie eine Datei `config.toml` an. Der Dienst liest sie einmal beim Start. Das vollständige Schema finden Sie in der [Konfigurationsreferenz](../configuration/index.md); die `config.example.toml` des Repositorys ist ein kommentierter Ausgangspunkt.

Minimales Beispiel:

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

`[server]` und `[security]` müssen beide vorhanden sein; andernfalls verweigert der Dienst den Start.

## Ausführen

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

Die Verwendung, wie sie `sylvode-webhook --help` ausgibt:

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

`sylvode-webhook --version` gibt Name und Version aus, zum Beispiel `sylvode-webhook 0.3.9`. Der Dienst beendet sich sauber bei `SIGINT` oder `SIGTERM`.

## Logging

Logs werden auf stdout geschrieben. Der Filter stammt aus der Umgebungsvariable `RUST_LOG`; das Log-Target dieses Dienstes ist `sylvode_webhook`, der Standardfilter ist `sylvode_webhook=info`.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

Direktiven für das alte Target `openpr_webhook` werden weiterhin berücksichtigt (in `sylvode_webhook` umgeschrieben) und erzeugen eine Veraltungsmeldung auf stderr. Eine alte Direktive, die dasselbe Target wie eine `sylvode_webhook`-Direktive mit abweichender Stufe benennt, wird beim Start abgelehnt.

## Health-Check

`GET /health` liefert `200` mit dem Klartext-Body `ok`, solange der Server läuft:

```bash
curl http://localhost:9090/health
# ok
```

## Als Dienst betreiben

### Installer (systemd / launchd)

Der Installer des Repositorys registriert einen benutzerbezogenen Dienst:

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` ist standardmäßig `./sylvode-webhook`, danach `./target/release/sylvode-webhook` (der alte Name `openpr-webhook` wird zuletzt versucht).
- `--config-dir` muss `config.toml` enthalten und wird zum Arbeitsverzeichnis; Standard ist das aktuelle Verzeichnis.
- Unter Linux installiert er die systemd-User-Unit `~/.config/systemd/user/sylvode-webhook.service` (Verwaltung mit `systemctl --user start|enable|stop sylvode-webhook`, Logs über `journalctl --user -u sylvode-webhook -f`).
- Unter macOS installiert und lädt er den Launch Agent `dev.sylvode.webhook` (`~/Library/LaunchAgents/dev.sylvode.webhook.plist`), mit Logs in `~/Library/Logs/sylvode-webhook.log` und `sylvode-webhook.error.log`.
- Ein vorhandenes altes `openpr-webhook.service` oder `dev.openpr.webhook` wird unter seinem alten Namen an Ort und Stelle aktualisiert; sind sowohl der alte als auch der neue Dienst installiert, ist das ein Fehler. Der Uninstaller entfernt beide Namen.

### Handgeschriebene systemd-Unit

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## Nächste Schritte

- [Schnellstart](quickstart.md) -- richten Sie Ihren ersten Agenten ein und testen Sie ihn durchgängig
- [Konfigurationsreferenz](../configuration/index.md) -- vollständige Dokumentation des TOML-Schemas
