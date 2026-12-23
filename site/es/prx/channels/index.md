---
title: Vision general de canales
description: PRX se conecta a 19 plataformas de mensajeria. Vision general de todos los canales, matriz de comparacion, patrones de configuracion y politicas de DM.
---
# Canales

Los canales son integraciones de plataformas de mensajeria que conectan PRX con el mundo exterior. Cada canal implementa una interfaz unificada para enviar y recibir mensajes, manejar medios, gestionar indicadores de escritura y realizar comprobaciones de salud. PRX puede ejecutar multiples canales simultaneamente desde un unico proceso demonio.

## Canales soportados

PRX soporta 19 canales de mensajeria que abarcan plataformas de consumo, herramientas empresariales, protocolos de codigo abierto e interfaces para desarrolladores.

### Matriz de comparacion de canales

| Canal | DM | Grupo | Medios | Voz | E2EE | Plataforma | Estado |
|-------|:--:|:-----:|:------:|:---:|:----:|------------|:------:|
| [Telegram](/es/prx/channels/messaging#telegram) | Si | Si | Si | No | No | Multiplataforma | Estable |
| [Discord](/es/prx/channels/messaging#discord) | Si | Si | Si | No | No | Multiplataforma | Estable |
| [Slack](/es/prx/channels/messaging#slack) | Si | Si | Si | No | No | Multiplataforma | Estable |
| [WhatsApp](/es/prx/channels/messaging#whatsapp) | Si | Si | Si | No | Si | Cloud API | Estable |
| [WhatsApp Web](/es/prx/channels/messaging#whatsapp-web) | Si | Si | Si | No | Si | Multi-dispositivo | Beta |
| [Signal](/es/prx/channels/messaging#signal) | Si | Si | Si | No | Si | Multiplataforma | Estable |
| [iMessage](/es/prx/channels/messaging#imessage) | Si | Si | Si | No | Si | Solo macOS | Beta |
| [Matrix](/es/prx/channels/enterprise#matrix) | Si | Si | Si | No | Si | Federado | Estable |
| [Email](/es/prx/channels/enterprise#email) | Si | No | Si | No | No | IMAP/SMTP | Estable |
| [Lark / Feishu](/es/prx/channels/enterprise#lark) | Si | Si | Si | No | No | Multiplataforma | Estable |
| [DingTalk](/es/prx/channels/enterprise#dingtalk) | Si | Si | Si | No | No | Multiplataforma | Estable |
| [QQ](/es/prx/channels/enterprise#qq) | Si | Si | Si | No | No | Multiplataforma | Beta |
| [Mattermost](/es/prx/channels/enterprise#mattermost) | Si | Si | Si | No | No | Auto-alojado | Estable |
| [Nextcloud Talk](/es/prx/channels/enterprise#nextcloud-talk) | Si | Si | Si | No | No | Auto-alojado | Beta |
| [IRC](/es/prx/channels/enterprise#irc) | Si | Si | No | No | No | Federado | Estable |
| [LINQ](/es/prx/channels/enterprise#linq) | Si | Si | Si | No | No | API de socio | Alpha |
| [CLI](#cli) | Si | No | No | No | N/A | Terminal | Estable |
| Terminal | Si | No | No | No | N/A | Terminal | Estable |
| Wacli | Si | Si | Si | No | Si | JSON-RPC | Beta |

**Leyenda:**
- **Estable** -- Listo para produccion, completamente probado
- **Beta** -- Funcional con limitaciones conocidas
- **Alpha** -- Experimental, la API puede cambiar

## Patron de configuracion comun

Todos los canales se configuran bajo la seccion `[channels_config]` de `~/.openprx/config.toml`. Cada canal tiene su propia subseccion con ajustes especificos de la plataforma.

### Estructura basica

```toml
[channels_config]
# Habilitar el canal CLI integrado (por defecto: true)
cli = true

# Timeout de procesamiento por mensaje en segundos (por defecto: 300)
message_timeout_secs = 300

# ── Telegram ──────────────────────────────────────────────
[channels_config.telegram]
bot_token = "123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
allowed_users = ["alice", "bob"]
stream_mode = "edit"            # "edit" | "append" | "none"
mention_only = false

# ── Discord ───────────────────────────────────────────────
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXX"
guild_id = "1234567890"         # opcional: restringir a un servidor
allowed_users = []              # vacio = permitir todos
listen_to_bots = false
mention_only = false

# ── Slack ─────────────────────────────────────────────────
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
allowed_users = []
mention_only = true
```

### Ejemplos especificos por canal

**Lark / Feishu:**

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = []
use_feishu = false              # true para Feishu (China), false para Lark (Internacional)
receive_mode = "websocket"      # "websocket" | "webhook"
mention_only = false
```

**Signal:**

```toml
[channels_config.signal]
phone_number = "+1234567890"
signal_cli_path = "/usr/local/bin/signal-cli"
allowed_users = ["+1987654321"]
```

**Matrix (con E2EE):**

```toml
[channels_config.matrix]
homeserver_url = "https://matrix.org"
username = "@prx-bot:matrix.org"
password = "secure-password"
allowed_users = ["@alice:matrix.org"]
```

**Email (IMAP/SMTP):**

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 587
username = "prx-bot@gmail.com"
password = "app-specific-password"
allowed_from = ["alice@example.com"]
```

**DingTalk:**

```toml
[channels_config.dingtalk]
app_key = "dingxxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
robot_code = "dingxxxxxxxxx"
allowed_users = []
```

## Politicas de DM

PRX proporciona control detallado sobre quien puede enviar mensajes directos a tu agente. La politica de DM se configura por canal y determina como se manejan los mensajes directos entrantes.

### Tipos de politica

| Politica | Comportamiento |
|----------|----------------|
| `pairing` | Requiere un handshake de emparejamiento antes de aceptar al remitente. El usuario debe completar un flujo de desafio-respuesta para autenticarse. Funcion futura -- actualmente recurre a `allowlist`. |
| `allowlist` | **(Por defecto)** Solo los remitentes listados en el array `allowed_users` del canal pueden interactuar con el agente. Los mensajes de remitentes no listados se ignoran silenciosamente. |
| `open` | Cualquier usuario puede enviar mensajes directos al agente. Usar con precaucion en produccion. |
| `disabled` | Todos los mensajes directos se ignoran. Util cuando PRX solo debe responder en grupos. |

### Configuracion

Las politicas de DM se establecen en el nivel superior de la configuracion de canales:

```toml
[channels_config]
dm_policy = "allowlist"         # "pairing" | "allowlist" | "open" | "disabled"
```

El array `allowed_users` de cada canal es la lista de permitidos para ese canal:

```toml
[channels_config.telegram]
bot_token = "..."
allowed_users = ["alice", "bob"]  # Solo estos usuarios pueden enviar DM
```

Cuando `dm_policy = "open"`, el campo `allowed_users` se ignora y todos los remitentes son aceptados.

## Politicas de grupo

Similar a las politicas de DM, PRX controla en que conversaciones grupales participa el agente:

| Politica | Comportamiento |
|----------|----------------|
| `allowlist` | **(Por defecto)** Solo se monitorean los grupos listados en la lista de permitidos del canal. |
| `open` | El agente responde en cualquier grupo al que se agregue. |
| `disabled` | Todos los mensajes de grupo se ignoran. |

```toml
[channels_config]
group_policy = "allowlist"

[channels_config.telegram]
bot_token = "..."
# La lista de grupos permitidos se configura por canal
```

## Modo solo-mencion

La mayoria de los canales soportan una opcion `mention_only`. Cuando esta habilitada, el agente solo responde a mensajes que lo mencionan explicitamente (via @mencion, respuesta o disparador especifico de la plataforma). Esto es util en chats grupales para evitar que el agente responda a cada mensaje.

```toml
[channels_config.discord]
bot_token = "..."
mention_only = true   # Solo responder cuando se mencione con @
```

## Modo de streaming

Algunos canales soportan streaming de respuestas LLM en tiempo real. El ajuste `stream_mode` controla como se muestra la salida en streaming:

| Modo | Comportamiento |
|------|----------------|
| `edit` | Edita el mismo mensaje a medida que llegan los tokens (Telegram, Discord) |
| `append` | Agrega nuevo texto al mensaje |
| `none` | Espera la respuesta completa antes de enviar |

```toml
[channels_config.telegram]
bot_token = "..."
stream_mode = "edit"
draft_update_interval_ms = 1000   # Con que frecuencia actualizar el borrador (ms)
```

## Agregar un nuevo canal

Los canales de PRX estan basados en el trait `Channel`. Para conectar un nuevo canal:

1. Agrega la configuracion del canal a tu `prx.toml`
2. Reinicia el demonio: `prx daemon`

Alternativamente, usa el asistente interactivo de canales:

```bash
prx channel add telegram
```

Para listar canales activos:

```bash
prx channel list
```

Para diagnosticar problemas de conectividad de canales:

```bash
prx channel doctor
```

## Arquitectura de canales

Internamente, cada canal:

1. **Escucha** mensajes entrantes de la plataforma (via polling, webhooks o WebSocket)
2. **Filtra** mensajes basandose en politicas de DM/grupo y listas de permitidos
3. **Enruta** los mensajes aceptados al bucle del agente para procesamiento
4. **Envia** la respuesta del agente de vuelta a traves de la API de la plataforma
5. **Reporta** el estado de salud y se reconecta automaticamente con retroceso exponencial

Todos los canales se ejecutan concurrentemente dentro del proceso demonio, compartiendo el runtime del agente, la memoria y los subsistemas de herramientas.

## Siguientes pasos

Elige un canal para conocer su configuracion especifica:

- [Telegram](/es/prx/channels/messaging#telegram) -- Integracion del Bot API
- [Discord](/es/prx/channels/messaging#discord) -- Bot con comandos slash
- [Slack](/es/prx/channels/messaging#slack) -- Aplicacion Slack con Socket Mode
- [WhatsApp](/es/prx/channels/messaging#whatsapp) -- Integracion de Cloud API
- [Signal](/es/prx/channels/messaging#signal) -- Puente Signal CLI
- [Matrix](/es/prx/channels/enterprise#matrix) -- Chat federado con E2EE
- [Lark / Feishu](/es/prx/channels/enterprise#lark) -- Mensajeria empresarial
- [Email](/es/prx/channels/enterprise#email) -- Integracion IMAP/SMTP

---

## CLI {#cli}

> Usa PRX directamente desde la terminal con stdin/stdout para conversaciones interactivas sin dependencias de servicios externos.

### Requisitos previos

- PRX instalado y configurado con al menos un proveedor de LLM
- Una terminal con soporte stdin/stdout

### Configuracion rapida

#### 1. Configurar

El canal CLI esta habilitado por defecto. No se necesita configuracion adicional.

```toml
[channels_config]
cli = true  # por defecto, se puede omitir
```

#### 2. Iniciar

```bash
prx
```

PRX iniciara en modo interactivo, leyendo de stdin y escribiendo respuestas en stdout.

#### 3. Uso

Escribe tu mensaje y presiona Enter. Comandos especiales:

```
> Hello, how are you?
[PRX responds...]

> /quit    # Salir de la sesion
> /exit    # Salir de la sesion (alternativa)
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `cli` | `bool` | `true` | Habilitar o deshabilitar el canal CLI interactivo |

### Caracteristicas

- **Cero dependencias** -- no se necesitan cuentas externas, tokens ni APIs mas alla del proveedor de LLM
- **Siempre disponible** -- habilitado por defecto; funciona desde el momento de la instalacion
- **Interfaz stdin/stdout** -- E/S Unix estandar para facil scripting y piping
- **Filtrado de lineas vacias** -- las lineas en blanco se ignoran silenciosamente
- **Salida ordenada** -- escribe `/quit` o `/exit` para terminar la sesion de forma limpia
- **Acceso completo a herramientas** -- todas las herramientas configuradas (shell, archivo, navegador, memoria, etc.) estan disponibles

### Limitaciones

- Solo un usuario, una sesion
- Sin historial de conversacion persistente entre sesiones (a menos que la persistencia de sesion este habilitada globalmente)
- Sin soporte de medios o adjuntos de archivos (solo entrada de texto)
- Sin salida progresiva/streaming (las respuestas se imprimen completas despues de la generacion)
- No puede ejecutarse concurrentemente con otros canales en el mismo proceso a menos que se configure explicitamente

### Solucion de problemas

#### PRX no inicia en modo CLI
- Asegurate de que `cli = true` (u omitelo, ya que por defecto es `true`) en `[channels_config]`
- Si otros canales estan configurados, PRX puede priorizarlos; revisa los logs de inicio
- Verifica que al menos un proveedor de LLM esta configurado

#### La entrada no se procesa
- Asegurate de que estas escribiendo en la terminal donde PRX se esta ejecutando (no en un proceso en segundo plano)
- Las lineas vacias se ignoran; escribe un mensaje no vacio
- Verifica que stdin esta conectado (no redirigido desde `/dev/null`)

#### Como usar CLI con pipes
- PRX lee de stdin linea por linea, asi que puedes redirigir entrada:
  ```bash
  echo "What is 2 + 2?" | prx
  ```
- Para conversaciones multi-turno via scripts, usa un FIFO o un enfoque basado en `expect`
