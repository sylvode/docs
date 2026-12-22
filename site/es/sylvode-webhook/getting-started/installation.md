# Instalación

Sylvode Webhook se distribuye como archivos de release, como imagen de contenedor y como código fuente. Todas las variantes incluyen dos ejecutables: `sylvode-webhook` y el heredado `openpr-webhook`, que ejecuta el mismo programa y escribe una línea de aviso de obsolescencia en stderr por proceso (no se eliminará antes de v2.0).

## Requisitos Previos

- Una instancia de Sylvode en ejecución que pueda enviar entregas webhook a este servicio
- Para compilar desde el código fuente: una toolchain de Rust que soporte la edición 2024 (Rust 1.85 o posterior)

## Archivos de Release

Cada release publica `sylvode-webhook-<platform>.tar.gz` con su archivo `.sha256` correspondiente para estas plataformas:

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

Cada archivo contiene tanto el ejecutable `sylvode-webhook` como el `openpr-webhook`. El mismo archivo también se publica como `openpr-webhook-<platform>.tar.gz` con su propio `.sha256`. Descárgalo desde la [página de releases](https://github.com/sylvode/sylvode/releases).

## Imagen de Contenedor

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

La imagen ejecuta `/app/sylvode-webhook /etc/sylvode-webhook/config.toml` como usuario no root y expone el puerto `9090`; la dirección `listen` de tu configuración debe usar ese puerto y enlazarse a `0.0.0.0` para que sea accesible desde fuera del contenedor. La imagen también contiene `/app/openpr-webhook` y se publica con el nombre heredado `ghcr.io/sylvode/openpr-webhook` con el mismo digest. No hay `ENTRYPOINT`, así que un `command` de compose sustituye el comando de arranque completo.

El `docker-compose.yml` del repositorio de Sylvode incluye este servicio como `webhook` dentro del perfil de compose opcional `connectors`. Usa la imagen `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`, ejecuta `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`, monta en solo lectura en `/etc/sylvode-webhook/config.toml` el archivo indicado por `SYLVODE_WEBHOOK_CONFIG` (por defecto `./config/sylvode-webhook.example.toml`) y se publica en `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}`:

```bash
docker compose --profile connectors up -d webhook
```

El archivo de ejemplo se llamaba `./config/openpr-webhook.example.toml` antes de cambiar de nombre; ese archivo ya no existe, así que un `SYLVODE_WEBHOOK_CONFIG` que todavía lo nombre debe actualizarse. Cuando la pila se inicia con `scripts/start.sh`, este sigue aceptando las variables heredadas `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` y `OPENPR_WEBHOOK_PORT` como alternativas obsoletas, con un aviso; una variable heredada y una canónica con valores distintos se rechazan. Desde cuándo existe el nombre de la imagen y qué cambiar en la configuración de ejemplo antes de iniciarla se explica en [Despliegue con Docker](/es/sylvode/deployment/docker#webhook).

## Compilar desde el Código Fuente

Clona el repositorio y compila en modo release:

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

Los ejecutables se generan en `target/release/sylvode-webhook` y `target/release/openpr-webhook`.

### Dependencias

Sylvode Webhook está construido sobre las siguientes librerías principales:

| Crate | Propósito |
|-------|---------|
| `axum` 0.8 | Framework de servidor HTTP |
| `tokio` 1 | Runtime asíncrono |
| `reqwest` 0.12 (rustls) | Cliente HTTP para el reenvío de webhooks, la API de Signal y los callbacks |
| `hmac` 0.12 + `sha2` 0.10 | Firmas HMAC-SHA256 |
| `toml` 0.8 | Análisis de la configuración |
| `tokio-tungstenite` 0.28 | Cliente WebSocket para el túnel |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | Registro |

## Archivo de Configuración

Crea un archivo `config.toml`. El servicio lo lee una sola vez al arrancar. Consulta la [Referencia de Configuración](../configuration/index.md) para el esquema completo; el `config.example.toml` del repositorio es un punto de partida comentado.

Ejemplo mínimo:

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

`[server]` y `[security]` deben estar presentes; de lo contrario, el servicio se niega a arrancar.

## Ejecución

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

Uso, tal como lo muestra `sylvode-webhook --help`:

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

`sylvode-webhook --version` muestra el nombre y la versión, por ejemplo `sylvode-webhook 0.3.9`. El servicio se detiene limpiamente con `SIGINT` o `SIGTERM`.

## Registro

Los logs se escriben en stdout. El filtro procede de la variable de entorno `RUST_LOG`; el target de log de este servicio es `sylvode_webhook` y el filtro predeterminado es `sylvode_webhook=info`.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

Las directivas para el target heredado `openpr_webhook` se siguen respetando (se reescriben a `sylvode_webhook`) y generan una línea de aviso de obsolescencia en stderr. Una directiva heredada que nombre el mismo target que una directiva `sylvode_webhook` con un nivel distinto se rechaza al arrancar.

## Verificación de Estado

`GET /health` devuelve `200` con el cuerpo de texto plano `ok` mientras el servidor está en ejecución:

```bash
curl http://localhost:9090/health
# ok
```

## Ejecución como Servicio

### Instalador (systemd / launchd)

El instalador del repositorio registra un servicio por usuario:

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` usa por defecto `./sylvode-webhook` y después `./target/release/sylvode-webhook` (el nombre heredado `openpr-webhook` se prueba en último lugar).
- `--config-dir` debe contener `config.toml` y se convierte en el directorio de trabajo; por defecto es el directorio actual.
- En Linux instala la unidad de usuario de systemd `~/.config/systemd/user/sylvode-webhook.service` (gestiónala con `systemctl --user start|enable|stop sylvode-webhook` y consulta los logs con `journalctl --user -u sylvode-webhook -f`).
- En macOS instala y carga el launch agent `dev.sylvode.webhook` (`~/Library/LaunchAgents/dev.sylvode.webhook.plist`), con los logs en `~/Library/Logs/sylvode-webhook.log` y `sylvode-webhook.error.log`.
- Un `openpr-webhook.service` o `dev.openpr.webhook` heredado ya existente se actualiza en su lugar con su nombre antiguo; tener instalados a la vez el heredado y el nuevo es un error. El desinstalador elimina ambos nombres.

### Unidad systemd escrita a mano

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

## Próximos Pasos

- [Inicio Rápido](quickstart.md) -- configura tu primer agente y pruébalo de extremo a extremo
- [Referencia de Configuración](../configuration/index.md) -- documentación completa del esquema TOML
