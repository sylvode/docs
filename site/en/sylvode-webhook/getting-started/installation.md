# Installation

Sylvode Webhook ships as release archives, a container image and source. Every form contains two executables: `sylvode-webhook` and the legacy `openpr-webhook`, which runs the same program and writes one deprecation line to stderr per process (it is not removed before v2.0).

## Prerequisites

- A running Sylvode instance that can send webhook deliveries to this service
- To build from source: a Rust toolchain that supports edition 2024 (Rust 1.85 or newer)

## Release Archives

Each release publishes `sylvode-webhook-<platform>.tar.gz` with a matching `.sha256` file for these platforms:

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

Each archive contains both the `sylvode-webhook` and the `openpr-webhook` executable. The same archive is also published as `openpr-webhook-<platform>.tar.gz` with its own `.sha256`. Download from the [releases page](https://github.com/sylvode/sylvode/releases).

## Container Image

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

The image runs `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` as a non-root user and exposes port `9090`; the `listen` address in your config must use that port and bind `0.0.0.0` so it is reachable from outside the container. The image also contains `/app/openpr-webhook`, and it is published under the legacy name `ghcr.io/sylvode/openpr-webhook` with the same digest. There is no `ENTRYPOINT`, so a compose `command` replaces the whole start command.

The Sylvode repository's `docker-compose.yml` includes this service as `webhook` under the optional compose profile `connectors`. It uses the image `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`, runs `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`, mounts the file named by `SYLVODE_WEBHOOK_CONFIG` (default `./config/sylvode-webhook.example.toml`) read-only at `/etc/sylvode-webhook/config.toml`, and is published on `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}`:

```bash
docker compose --profile connectors up -d webhook
```

The example file was called `./config/openpr-webhook.example.toml` before it was renamed; that file no longer exists, so a `SYLVODE_WEBHOOK_CONFIG` that still names it must be updated. When the stack is started through `scripts/start.sh`, the legacy variables `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` and `OPENPR_WEBHOOK_PORT` are still accepted as deprecated alternatives, with a warning; a legacy and a canonical variable set to different values are refused. [Docker Deployment](/en/sylvode/deployment/docker#webhook) describes when the image name becomes available and what to change in the example configuration before starting the service.

## Build from Source

Clone the repository and build in release mode:

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

The executables are produced at `target/release/sylvode-webhook` and `target/release/openpr-webhook`.

### Dependencies

Sylvode Webhook is built on the following core libraries:

| Crate | Purpose |
|-------|---------|
| `axum` 0.8 | HTTP server framework |
| `tokio` 1 | Async runtime |
| `reqwest` 0.12 (rustls) | HTTP client for webhook forwarding, the Signal API and callbacks |
| `hmac` 0.12 + `sha2` 0.10 | HMAC-SHA256 signatures |
| `toml` 0.8 | Configuration parsing |
| `tokio-tungstenite` 0.28 | WebSocket client for the tunnel |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | Logging |

## Configuration File

Create a `config.toml` file. The service reads it once at startup. See [Configuration Reference](../configuration/index.md) for the full schema; the repository's `config.example.toml` is a commented starting point.

Minimal example:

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

`[server]` and `[security]` must both be present; the service refuses to start otherwise.

## Running

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

Usage, as printed by `sylvode-webhook --help`:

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

`sylvode-webhook --version` prints the name and version, for example `sylvode-webhook 0.3.9`. The service stops cleanly on `SIGINT` or `SIGTERM`.

## Logging

Logs are written to stdout. The filter comes from the `RUST_LOG` environment variable; this service's log target is `sylvode_webhook`, and the default filter is `sylvode_webhook=info`.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

Directives for the legacy target `openpr_webhook` are still honoured (rewritten to `sylvode_webhook`) and produce a deprecation line on stderr. A legacy directive that names the same target as a `sylvode_webhook` directive with a different level is refused at startup.

## Health Check

`GET /health` returns `200` with the plain-text body `ok` while the server is running:

```bash
curl http://localhost:9090/health
# ok
```

## Running as a Service

### Installer (systemd / launchd)

The repository's installer registers a per-user service:

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` defaults to `./sylvode-webhook`, then `./target/release/sylvode-webhook` (the legacy `openpr-webhook` name is tried last).
- `--config-dir` must contain `config.toml` and becomes the working directory; it defaults to the current directory.
- On Linux it installs the systemd user unit `~/.config/systemd/user/sylvode-webhook.service` (manage it with `systemctl --user start|enable|stop sylvode-webhook`, logs via `journalctl --user -u sylvode-webhook -f`).
- On macOS it installs and loads the launch agent `dev.sylvode.webhook` (`~/Library/LaunchAgents/dev.sylvode.webhook.plist`), with logs in `~/Library/Logs/sylvode-webhook.log` and `sylvode-webhook.error.log`.
- An existing legacy `openpr-webhook.service` or `dev.openpr.webhook` is updated in place under its old name; having both the legacy and the new one installed is an error. The uninstaller removes both names.

### Hand-written systemd unit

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

## Next Steps

- [Quick Start](quickstart.md) -- set up your first agent and test it end-to-end
- [Configuration Reference](../configuration/index.md) -- full TOML schema documentation
