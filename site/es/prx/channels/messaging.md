---
title: Aplicaciones de mensajeria
---

# Aplicaciones de mensajeria

---

## Telegram {#telegram}

> Conecta PRX a Telegram usando el Bot API oficial con soporte para DMs, grupos, respuestas en streaming y adjuntos multimedia.

### Requisitos previos

- Una cuenta de Telegram
- Un token de bot de [@BotFather](https://t.me/BotFather)
- Los IDs de usuario o nombres de usuario de Telegram de los usuarios permitidos

### Configuracion rapida

#### 1. Crear un bot

1. Abre Telegram y enviale un mensaje a [@BotFather](https://t.me/BotFather)
2. Envia `/newbot` y sigue las instrucciones para nombrar tu bot
3. Copia el token del bot (formato: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`)

#### 2. Configurar

Agrega lo siguiente a tu archivo de configuracion de PRX:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
allowed_users = ["123456789", "your_username"]
```

Si `allowed_users` se deja vacio, PRX entra en **modo de emparejamiento** y genera un codigo de vinculacion de un solo uso. Envia `/bind <codigo>` desde tu cuenta de Telegram para emparejarte.

#### 3. Verificar

```bash
prx channel doctor telegram
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `bot_token` | `String` | *requerido* | Token del Bot API de Telegram de @BotFather |
| `allowed_users` | `[String]` | `[]` | IDs o nombres de usuario de Telegram. Vacio = modo emparejamiento. `"*"` = permitir todos |
| `stream_mode` | `String` | `"none"` | Modo streaming: `"none"`, `"edit"` o `"typing"`. El modo edit actualiza progresivamente el mensaje de respuesta |
| `draft_update_interval_ms` | `u64` | `500` | Intervalo minimo (ms) entre ediciones de mensaje borrador para evitar limites de velocidad |
| `interrupt_on_new_message` | `bool` | `false` | Cuando es true, un nuevo mensaje del mismo remitente cancela la solicitud en curso |
| `mention_only` | `bool` | `false` | Cuando es true, solo responder a @menciones en grupos. Los DMs siempre se procesan |
| `ack_reactions` | `bool` | *heredado* | Sobreescritura para el ajuste global `ack_reactions`. Recurre a `[channels_config].ack_reactions` si no esta establecido |

### Caracteristicas

- **Mensajes directos y chats grupales** -- responde a DMs y conversaciones grupales
- **Respuestas en streaming** -- ediciones progresivas del mensaje muestran la respuesta a medida que se genera
- **Modo de emparejamiento** -- vinculacion segura con codigo de un solo uso cuando no hay usuarios permitidos configurados
- **Adjuntos multimedia** -- maneja documentos, fotos y descripciones
- **Division de mensajes largos** -- divide automaticamente las respuestas que exceden el limite de 4096 caracteres de Telegram en los limites de palabras
- **Reacciones de confirmacion** -- reacciona a los mensajes entrantes para confirmar la recepcion
- **Transcripcion de voz** -- transcribe mensajes de voz cuando STT esta configurado

### Limitaciones

- Telegram limita los mensajes de texto a 4,096 caracteres (PRX divide automaticamente los mensajes mas largos)
- El polling del Bot API introduce una ligera latencia comparado con el modo webhook
- Los bots no pueden iniciar conversaciones; los usuarios deben enviar un mensaje al bot primero
- Las subidas de archivos estan limitadas a 50 MB a traves del Bot API

### Solucion de problemas

#### El bot no responde a los mensajes
- Verifica que el token del bot es correcto con `prx channel doctor telegram`
- Comprueba que el ID de usuario o nombre de usuario del remitente esta en `allowed_users`
- Si `allowed_users` esta vacio, usa `/bind <codigo>` para emparejarte primero

#### Errores de limite de velocidad en streaming
- Aumenta `draft_update_interval_ms` (ej., a `1000` o mas)
- Telegram aplica limites de velocidad por chat en las ediciones de mensajes

#### El bot responde en DMs pero no en grupos
- Asegurate de que `mention_only` esta establecido en `false`, o menciona al bot con @
- En BotFather, deshabilita el modo "Group Privacy" para que el bot pueda ver todos los mensajes del grupo

---

## Discord {#discord}

> Conecta PRX a Discord usando una aplicacion de bot con Gateway WebSocket para mensajeria en tiempo real en servidores y DMs.

### Requisitos previos

- Una cuenta de Discord
- Una aplicacion de Discord con un usuario bot creado en el [Developer Portal](https://discord.com/developers/applications)
- El bot invitado a tu servidor con los permisos apropiados

### Configuracion rapida

#### 1. Crear una aplicacion de bot

1. Ve al [Discord Developer Portal](https://discord.com/developers/applications)
2. Haz clic en "New Application" y dale un nombre
3. Navega a la seccion "Bot" y haz clic en "Add Bot"
4. Copia el token del bot
5. Bajo "Privileged Gateway Intents", habilita **Message Content Intent**

#### 2. Invitar al bot

Genera una URL de invitacion bajo "OAuth2 > URL Generator":
- Scopes: `bot`
- Permissions: `Send Messages`, `Read Message History`, `Add Reactions`, `Attach Files`

#### 3. Configurar

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXX"
allowed_users = ["123456789012345678"]
```

#### 4. Verificar

```bash
prx channel doctor discord
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `bot_token` | `String` | *requerido* | Token del bot de Discord del Developer Portal |
| `guild_id` | `String` | `null` | ID opcional del guild (servidor) para restringir el bot a un unico servidor |
| `allowed_users` | `[String]` | `[]` | IDs de usuario de Discord. Vacio = denegar todos. `"*"` = permitir todos |
| `listen_to_bots` | `bool` | `false` | Cuando es true, procesa mensajes de otros bots (siempre ignora sus propios mensajes) |
| `mention_only` | `bool` | `false` | Cuando es true, solo responder a mensajes que mencionen al bot con @ |

### Caracteristicas

- **Gateway WebSocket** -- entrega de mensajes en tiempo real a traves de la API Gateway de Discord
- **Soporte de servidor y DM** -- responde en canales de guild y mensajes directos
- **Procesamiento de adjuntos de texto** -- obtiene e integra automaticamente adjuntos `text/*`
- **Restriccion de guild** -- opcionalmente limita el bot a un unico servidor con `guild_id`
- **Comunicacion bot-a-bot** -- habilita `listen_to_bots` para flujos de trabajo multi-bot
- **Indicadores de escritura** -- muestra el estado de escritura mientras genera respuestas

### Limitaciones

- Los mensajes de Discord estan limitados a 2,000 caracteres (PRX divide automaticamente las respuestas mas largas)
- Solo los adjuntos con tipo MIME `text/*` se obtienen e integran; otros tipos de archivo se omiten
- El "Message Content Intent" debe estar habilitado para que el bot pueda leer el texto de los mensajes
- Requiere una conexion WebSocket estable al Gateway de Discord

### Solucion de problemas

#### El bot esta en linea pero no responde
- Asegurate de que "Message Content Intent" esta habilitado en el Developer Portal bajo los ajustes del Bot
- Verifica que el ID de usuario de Discord del remitente esta en `allowed_users`
- Comprueba que el bot tiene permisos de `Send Messages` y `Read Message History` en el canal

#### El bot solo funciona en algunos canales
- Si `guild_id` esta establecido, el bot solo responde en ese servidor especifico
- Verifica que el bot ha sido invitado con los permisos correctos para cada canal

#### Los mensajes de otros bots se ignoran
- Establece `listen_to_bots = true` para procesar mensajes de otras cuentas de bot
- El bot siempre ignora sus propios mensajes para prevenir bucles de retroalimentacion

---

## Slack {#slack}

> Conecta PRX a Slack usando un bot con tokens OAuth, Socket Mode para eventos en tiempo real y soporte de conversaciones en hilos.

### Requisitos previos

- Un espacio de trabajo de Slack donde tengas permisos para instalar aplicaciones
- Una aplicacion de Slack creada en [api.slack.com/apps](https://api.slack.com/apps)
- Un token de bot (`xoxb-...`) y opcionalmente un token de nivel de aplicacion (`xapp-...`) para Socket Mode

### Configuracion rapida

#### 1. Crear una aplicacion de Slack

1. Ve a [api.slack.com/apps](https://api.slack.com/apps) y haz clic en "Create New App"
2. Elige "From scratch" y selecciona tu espacio de trabajo
3. Bajo "OAuth & Permissions", agrega estos scopes de bot:
   - `chat:write`, `channels:history`, `groups:history`, `im:history`, `mpim:history`
   - `files:read`, `files:write`, `reactions:write`, `users:read`
4. Instala la aplicacion en tu espacio de trabajo y copia el **Bot User OAuth Token** (`xoxb-...`)

#### 2. Habilitar Socket Mode (recomendado)

1. Bajo "Socket Mode", habilitalo y genera un token de nivel de aplicacion (`xapp-...`) con el scope `connections:write`
2. Bajo "Event Subscriptions", suscribete a: `message.channels`, `message.groups`, `message.im`, `message.mpim`

#### 3. Configurar

```toml
[channels_config.slack]
bot_token = "xoxb-your-bot-token-here"
app_token = "xapp-your-app-token-here"
allowed_users = ["U01ABCDEF"]
```

#### 4. Verificar

```bash
prx channel doctor slack
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `bot_token` | `String` | *requerido* | Token OAuth del bot de Slack (`xoxb-...`) |
| `app_token` | `String` | `null` | Token de nivel de aplicacion (`xapp-...`) para Socket Mode. Sin este, recurre a polling |
| `channel_id` | `String` | `null` | Restringir el bot a un unico canal. Omitir o establecer `"*"` para escuchar en todos los canales |
| `allowed_users` | `[String]` | `[]` | IDs de usuario de Slack. Vacio = denegar todos. `"*"` = permitir todos |
| `interrupt_on_new_message` | `bool` | `false` | Cuando es true, un nuevo mensaje del mismo remitente cancela la solicitud en curso |
| `thread_replies` | `bool` | `true` | Cuando es true, las respuestas permanecen en el hilo de origen. Cuando es false, van a la raiz del canal |
| `mention_only` | `bool` | `false` | Cuando es true, solo responder a @menciones. Los DMs siempre se procesan |

### Caracteristicas

- **Socket Mode** -- entrega de eventos en tiempo real sin URL publica (requiere `app_token`)
- **Respuestas en hilos** -- responde automaticamente dentro del hilo de origen
- **Adjuntos de archivos** -- descarga e integra archivos de texto; procesa imagenes de hasta 5 MB
- **Nombres de visualizacion de usuarios** -- resuelve IDs de usuario de Slack a nombres de visualizacion con cache (TTL de 6 horas)
- **Soporte multi-canal** -- escucha en multiples canales o restringe a uno
- **Indicadores de escritura** -- muestra el estado de escritura mientras genera respuestas
- **Soporte de interrupcion** -- cancela solicitudes en curso cuando el usuario envia un seguimiento

### Limitaciones

- Los mensajes de Slack estan limitados a 40,000 caracteres (raramente un problema)
- Las descargas de archivos estan limitadas a 256 KB para texto y 5 MB para imagenes
- Maximo 8 adjuntos de archivos procesados por mensaje
- Socket Mode requiere el scope `connections:write` en un token de nivel de aplicacion
- Sin Socket Mode (`app_token`), el canal recurre a polling con mayor latencia

### Solucion de problemas

#### El bot no recibe mensajes
- Verifica que Socket Mode esta habilitado y el `app_token` es correcto
- Comprueba que "Event Subscriptions" incluye los eventos `message.*` necesarios
- Asegurate de que el bot ha sido invitado al canal (`/invite @botname`)

#### Las respuestas van al canal en lugar del hilo
- Comprueba que `thread_replies` no esta establecido en `false`
- Las respuestas en hilos requieren que el mensaje original tenga un `thread_ts`

#### Los adjuntos de archivos no se procesan
- Asegurate de que el bot tiene el scope `files:read`
- Solo los tipos MIME `text/*` e imagenes comunes estan soportados
- Los archivos que superan los limites de tamano se omiten silenciosamente

---

## WhatsApp (Cloud API) {#whatsapp}

> Conecta PRX a WhatsApp usando la Meta Business Cloud API para mensajeria basada en webhooks con la plataforma WhatsApp Business.

### Requisitos previos

- Una [cuenta de Meta Business](https://business.facebook.com/)
- Una aplicacion de WhatsApp Business API configurada en el [Meta Developer Portal](https://developers.facebook.com/)
- Un ID de numero de telefono y token de acceso de la WhatsApp Business API
- Un endpoint HTTPS accesible publicamente para webhooks

### Configuracion rapida

#### 1. Configurar la WhatsApp Business API

1. Ve al [Meta Developer Portal](https://developers.facebook.com/) y crea una aplicacion
2. Agrega el producto "WhatsApp" a tu aplicacion
3. Bajo "WhatsApp > API Setup", anota tu **Phone Number ID** y genera un **Permanent Access Token**

#### 2. Configurar PRX

```toml
[channels_config.whatsapp]
access_token = "EAAxxxxxxxxxxxxxxxxxxxxxxxx"
phone_number_id = "123456789012345"
verify_token = "my-secret-verify-token"
allowed_numbers = ["+1234567890"]
```

#### 3. Configurar webhooks

1. En el Meta Developer Portal, ve a "WhatsApp > Configuration"
2. Establece la URL del webhook a `https://your-domain.com/whatsapp`
3. Ingresa el mismo `verify_token` que configuraste en PRX
4. Suscribete al campo de webhook `messages`

#### 4. Verificar

```bash
prx channel doctor whatsapp
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `access_token` | `String` | *requerido* | Token de acceso permanente de la Meta Business API |
| `phone_number_id` | `String` | *requerido* | ID del numero de telefono de la Meta Business API. La presencia de este campo selecciona el modo Cloud API |
| `verify_token` | `String` | *requerido* | Secreto compartido para el handshake de verificacion de webhook |
| `app_secret` | `String` | `null` | Secreto de aplicacion para verificacion de firma de webhook (HMAC-SHA256). Tambien se puede establecer via la variable de entorno `ZEROCLAW_WHATSAPP_APP_SECRET` |
| `allowed_numbers` | `[String]` | `[]` | Numeros de telefono permitidos en formato E.164 (ej., `"+1234567890"`). `"*"` = permitir todos |

### Caracteristicas

- **Mensajeria basada en webhooks** -- recibe mensajes via notificaciones push de webhook de Meta
- **Filtrado de numeros de telefono E.164** -- restringe el acceso a numeros de telefono especificos
- **Aplicacion de HTTPS** -- rechaza transmitir datos por URLs no HTTPS
- **Verificacion de firma de webhook** -- validacion opcional HMAC-SHA256 con `app_secret`
- **Mensajes de texto y multimedia** -- maneja texto entrante, imagenes y otros tipos de medios

### Limitaciones

- Requiere un endpoint HTTPS accesible publicamente para la entrega de webhooks
- La Cloud API de Meta tiene limites de velocidad basados en tu nivel de negocio
- Ventana de mensajeria de 24 horas: solo puedes responder dentro de las 24 horas del ultimo mensaje del usuario (a menos que uses plantillas de mensaje)
- Los numeros de telefono deben estar en formato E.164 para la lista de permitidos

### Solucion de problemas

#### La verificacion de webhook falla
- Asegurate de que `verify_token` en la configuracion de PRX coincide exactamente con lo que ingresaste en el Meta Developer Portal
- El endpoint de webhook debe responder a solicitudes GET con el parametro `hub.challenge`

#### No se reciben mensajes
- Verifica que la suscripcion de webhook incluye el campo `messages`
- Verifica que la URL del webhook es accesible publicamente por HTTPS
- Revisa los logs de entrega de webhook en el Meta Developer Portal

#### Error "Refusing to transmit over non-HTTPS"
- Toda la comunicacion con la WhatsApp Cloud API requiere HTTPS
- Asegurate de que tu gateway PRX esta detras de un proxy con terminacion TLS (ej., Caddy, Nginx con SSL)

::: tip Modo WhatsApp Web
Para un cliente nativo de WhatsApp Web que no requiere configuracion de Meta Business API, consulta [WhatsApp Web](#whatsapp-web).
:::

---

## WhatsApp Web {#whatsapp-web}

> Conecta PRX a WhatsApp usando un cliente Web nativo en Rust (wa-rs) con cifrado de extremo a extremo, vinculacion por codigo QR o codigo de emparejamiento, y soporte completo de medios.

### Requisitos previos

- Una cuenta de WhatsApp con un numero de telefono activo
- PRX compilado con el feature flag `whatsapp-web`
- No se requiere cuenta de Meta Business API

### Configuracion rapida

#### 1. Habilitar el feature flag

Compila PRX con soporte de WhatsApp Web:

```bash
cargo build --release --features whatsapp-web
```

#### 2. Configurar

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
allowed_numbers = ["+1234567890", "*"]
```

Para vinculacion por codigo de emparejamiento (en lugar de codigo QR):

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
pair_phone = "15551234567"
allowed_numbers = ["*"]
```

#### 3. Vincular tu cuenta

Inicia PRX. En la primera ejecucion, mostrara:
- Un **codigo QR** en la terminal para escanear con tu aplicacion movil de WhatsApp, o
- Un **codigo de emparejamiento** si `pair_phone` esta establecido (ingresa el codigo en WhatsApp > Dispositivos vinculados)

#### 4. Verificar

```bash
prx channel doctor whatsapp
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `session_path` | `String` | *requerido* | Ruta a la base de datos SQLite de sesion. La presencia de este campo selecciona el modo Web |
| `pair_phone` | `String` | `null` | Numero de telefono para vinculacion por codigo de emparejamiento (formato: codigo de pais + numero, ej., `"15551234567"`). Si no esta establecido, se usa emparejamiento por codigo QR |
| `pair_code` | `String` | `null` | Codigo de emparejamiento personalizado para vinculacion. Dejar vacio para que WhatsApp genere uno |
| `allowed_numbers` | `[String]` | `[]` | Numeros de telefono permitidos en formato E.164 (ej., `"+1234567890"`). `"*"` = permitir todos |

### Caracteristicas

- **No requiere Meta Business API** -- se conecta directamente como dispositivo vinculado usando el protocolo WhatsApp Web
- **Cifrado de extremo a extremo** -- los mensajes se cifran via Signal Protocol, igual que los clientes oficiales de WhatsApp
- **Vinculacion por codigo QR y codigo de emparejamiento** -- dos formas de vincular tu cuenta de WhatsApp
- **Sesiones persistentes** -- el estado de sesion se almacena en una base de datos SQLite local, sobrevive a reinicios
- **Grupos y DMs** -- soporta tanto chats privados como conversaciones grupales
- **Mensajes multimedia** -- maneja imagenes, documentos y otros tipos de medios
- **Soporte de notas de voz** -- transcribe notas de voz entrantes (cuando STT esta configurado) y opcionalmente responde con notas de voz (cuando TTS esta configurado)
- **Presencia y reacciones** -- soporta indicadores de escritura y reacciones a mensajes

### Limitaciones

- Requiere el feature flag `whatsapp-web` en tiempo de compilacion
- Solo se soporta una sesion de dispositivo vinculado por numero de telefono (limitacion de WhatsApp)
- La sesion puede expirar si no se usa durante un periodo prolongado; se requiere re-vinculacion
- Solo macOS, Linux y Windows WSL2 (igual que PRX en si)
- WhatsApp puede requerir re-autenticacion ocasionalmente

### Solucion de problemas

#### El codigo QR no aparece
- Asegurate de que `session_path` esta establecido y el directorio es escribible
- Verifica que PRX fue compilado con `--features whatsapp-web`
- Elimina la base de datos de sesion y reinicia para forzar un nuevo emparejamiento

#### Sesion expirada o desconectada
- Elimina la base de datos de sesion en la `session_path` configurada
- Reinicia PRX para activar un nuevo flujo de codigo QR o codigo de emparejamiento

#### Las notas de voz no se transcriben
- Configura la seccion `[transcription]` en tu configuracion de PRX para habilitar STT
- Backends STT soportados: OpenAI Whisper, Deepgram, AssemblyAI, Google STT

::: tip Modo Cloud API
Si tienes una cuenta de Meta Business y prefieres mensajeria basada en webhooks, consulta [WhatsApp (Cloud API)](#whatsapp).
:::

---

## Signal {#signal}

> Conecta PRX a Signal usando la API JSON-RPC y SSE del demonio signal-cli para mensajeria cifrada en DMs y grupos.

### Requisitos previos

- Un numero de telefono registrado en Signal
- [signal-cli](https://github.com/AsamK/signal-cli) instalado y registrado
- signal-cli ejecutandose en modo demonio con la API HTTP habilitada

### Configuracion rapida

#### 1. Instalar y registrar signal-cli

```bash
# Instalar signal-cli (ver https://github.com/AsamK/signal-cli para la ultima version)
# Registrar tu numero de telefono
signal-cli -u +1234567890 register
signal-cli -u +1234567890 verify <verification-code>
```

#### 2. Iniciar el demonio signal-cli

```bash
signal-cli -u +1234567890 daemon --http localhost:8686
```

#### 3. Configurar

```toml
[channels_config.signal]
http_url = "http://127.0.0.1:8686"
account = "+1234567890"
allowed_from = ["+1987654321", "*"]
```

#### 4. Verificar

```bash
prx channel doctor signal
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `http_url` | `String` | *requerido* | URL base del demonio HTTP signal-cli (ej., `"http://127.0.0.1:8686"`) |
| `account` | `String` | *requerido* | Numero de telefono E.164 de la cuenta signal-cli (ej., `"+1234567890"`) |
| `group_id` | `String` | `null` | Filtrar mensajes por grupo. `null` = aceptar todos (DMs y grupos). `"dm"` = solo aceptar DMs. ID de grupo especifico = solo ese grupo |
| `allowed_from` | `[String]` | `[]` | Numeros de telefono de remitentes permitidos en formato E.164. `"*"` = permitir todos |
| `ignore_attachments` | `bool` | `false` | Omitir mensajes que son solo adjuntos (sin cuerpo de texto) |
| `ignore_stories` | `bool` | `false` | Omitir mensajes de historias entrantes |

### Caracteristicas

- **Cifrado de extremo a extremo** -- todos los mensajes estan cifrados via el Protocolo Signal
- **Soporte de DM y grupos** -- maneja tanto mensajes directos como conversaciones grupales
- **Flujo de eventos SSE** -- escucha via Server-Sent Events en `/api/v1/events` para entrega en tiempo real
- **Envio JSON-RPC** -- envia respuestas via JSON-RPC en `/api/v1/rpc`
- **Filtrado flexible de grupos** -- acepta todos los mensajes, solo DMs o un grupo especifico
- **Manejo de adjuntos** -- procesa u omite opcionalmente mensajes que son solo adjuntos

### Limitaciones

- Requiere que signal-cli se ejecute como un proceso demonio separado
- signal-cli debe estar registrado y verificado con un numero de telefono valido
- Una instancia de signal-cli soporta un numero de telefono
- El envio de mensajes de grupo requiere que la cuenta signal-cli sea miembro del grupo
- signal-cli es una aplicacion Java con sus propios requisitos de recursos

### Solucion de problemas

#### No se puede conectar a signal-cli
- Verifica que el demonio signal-cli esta ejecutandose: `curl http://127.0.0.1:8686/api/v1/about`
- Comprueba que `http_url` coincide con la direccion y puerto de enlace del demonio
- Asegurate de que no hay reglas de firewall bloqueando la conexion

#### Los mensajes de grupos se ignoran
- Verifica el filtro `group_id` -- si esta establecido en `"dm"`, los mensajes de grupo se excluyen
- Si esta establecido en un ID de grupo especifico, solo se aceptan mensajes de ese grupo
- Establece `group_id` en `null` (u omitelo) para aceptar todos los mensajes

#### Los mensajes de solo adjuntos se omiten
- Este es el comportamiento esperado cuando `ignore_attachments = true`
- Establece `ignore_attachments = false` para procesar mensajes de solo adjuntos

---

## iMessage {#imessage}

> Conecta PRX a iMessage usando la base de datos de Messages de macOS y el puente AppleScript para integracion nativa con iMessage.

### Requisitos previos

- **Solo macOS** -- la integracion con iMessage requiere macOS (se recomienda Monterey 12.0 o posterior)
- Una cuenta de iMessage activa con sesion iniciada en la aplicacion Messages
- Acceso completo al disco otorgado al proceso PRX (para leer la base de datos de Messages)

### Configuracion rapida

#### 1. Otorgar acceso completo al disco

1. Abre **Ajustes del Sistema > Privacidad y Seguridad > Acceso completo al disco**
2. Agrega la aplicacion de terminal o el binario PRX a la lista
3. Reinicia la terminal o el proceso PRX

#### 2. Configurar

```toml
[channels_config.imessage]
allowed_contacts = ["+1234567890", "user@icloud.com"]
```

#### 3. Verificar

```bash
prx channel doctor imessage
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `allowed_contacts` | `[String]` | *requerido* | Contactos de iMessage permitidos: numeros de telefono (E.164) o direcciones de correo electronico. Vacio = denegar todos |

### Caracteristicas

- **Integracion nativa con macOS** -- lee directamente de la base de datos SQLite de Messages
- **Puente AppleScript** -- envia respuestas via `osascript` para entrega confiable de mensajes
- **Contactos por telefono y email** -- filtra por numeros de telefono o direcciones de correo de Apple ID
- **Soporte de macOS moderno** -- maneja el formato typedstream `attributedBody` usado en macOS Ventura y posterior
- **Basado en polling** -- verifica periodicamente la base de datos de Messages en busca de nuevos mensajes

### Limitaciones

- **Solo macOS** -- no disponible en Linux o Windows
- Requiere acceso completo al disco para leer `~/Library/Messages/chat.db`
- La aplicacion Messages debe estar ejecutandose (o al menos con sesion iniciada)
- No puede iniciar conversaciones con nuevos contactos; el contacto debe tener una conversacion existente
- Los chats grupales de iMessage no estan soportados actualmente
- El intervalo de polling introduce una ligera latencia comparado con canales basados en push
- El envio basado en AppleScript puede no funcionar en entornos macOS sin interfaz grafica (solo SSH)

### Solucion de problemas

#### "Permission denied" al leer la base de datos de Messages
- Asegurate de que el acceso completo al disco esta otorgado al proceso PRX o a su terminal padre
- En macOS Ventura+, verifica bajo **Ajustes del Sistema > Privacidad y Seguridad > Acceso completo al disco**
- Reinicia la terminal despues de otorgar permisos

#### Los mensajes no se detectan
- Verifica que la aplicacion Messages tiene sesion iniciada con tu Apple ID
- Comprueba que el contacto esta en `allowed_contacts` (numero de telefono en formato E.164 o email)
- Los nuevos mensajes pueden tardar un ciclo de polling en ser detectados

#### Las respuestas no se envian
- Asegurate de que la aplicacion Messages esta ejecutandose (no solo con sesion iniciada)
- El envio por AppleScript requiere acceso a la interfaz grafica; las sesiones solo por SSH pueden fallar
- Revisa Console.app de macOS para errores de AppleScript
