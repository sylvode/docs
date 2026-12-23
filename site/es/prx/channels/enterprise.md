---
title: Empresariales y protocolos abiertos
---

# Empresariales y protocolos abiertos

---

## Lark / Feishu {#lark}

> Conecta PRX a Lark (internacional) o Feishu (China continental) usando la API Open Platform con conexion larga WebSocket o entrega de eventos por webhook HTTP.

### Requisitos previos

- Un tenant (organizacion) de Lark o Feishu
- Una aplicacion creada en la [Consola de Desarrollador de Lark](https://open.larksuite.com/app) o [Consola de Desarrollador de Feishu](https://open.feishu.cn/app)
- App ID, App Secret y Verification Token de la consola de desarrollador

### Configuracion rapida

#### 1. Crear una aplicacion de bot

1. Ve a la consola de desarrollador y crea una nueva Custom App
2. Bajo "Credentials", copia el **App ID** y **App Secret**
3. Bajo "Event Subscriptions", copia el **Verification Token**
4. Agrega la capacidad de bot y configura los permisos:
   - `im:message`, `im:message.group_at_msg`, `im:message.p2p_msg`

#### 2. Configurar

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["ou_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"]
```

Para Feishu (China):

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
use_feishu = true
allowed_users = ["*"]
```

#### 3. Verificar

```bash
prx channel doctor lark
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `app_id` | `String` | *requerido* | App ID de la consola de desarrollador de Lark/Feishu |
| `app_secret` | `String` | *requerido* | App Secret de la consola de desarrollador |
| `verification_token` | `String` | `null` | Token de verificacion para validacion de webhook |
| `encrypt_key` | `String` | `null` | Clave de cifrado para descifrado de mensajes de webhook |
| `allowed_users` | `[String]` | `[]` | IDs de usuario o union IDs permitidos. Vacio = denegar todos. `"*"` = permitir todos |
| `mention_only` | `bool` | `false` | Cuando es true, solo responder a @menciones en grupos. Los DMs siempre se procesan |
| `use_feishu` | `bool` | `false` | Cuando es true, usar endpoints API de Feishu (CN) en lugar de Lark (internacional) |
| `receive_mode` | `String` | `"websocket"` | Modo de recepcion de eventos: `"websocket"` (por defecto, no se necesita URL publica) o `"webhook"` |
| `port` | `u16` | `null` | Puerto HTTP solo para modo webhook. Requerido cuando `receive_mode = "webhook"`, ignorado para websocket |

### Caracteristicas

- **Conexion larga WebSocket** -- conexion WSS persistente para eventos en tiempo real sin URL publica (modo por defecto)
- **Modo webhook HTTP** -- entrega alternativa de eventos via callbacks HTTP para entornos que lo requieran
- **Soporte de Lark y Feishu** -- cambia automaticamente los endpoints API entre Lark (internacional) y Feishu (China)
- **Reacciones de confirmacion** -- reacciona a mensajes entrantes con reacciones apropiadas segun el idioma (zh-CN, zh-TW, en, ja)
- **Mensajeria de DM y grupo** -- maneja tanto chats privados como conversaciones grupales
- **Gestion de tenant access token** -- obtiene y renueva automaticamente los tokens de acceso del tenant
- **Deduplicacion de mensajes** -- previene el doble despacho de mensajes WebSocket dentro de una ventana de 30 minutos

### Limitaciones

- El modo WebSocket requiere una conexion saliente estable a los servidores de Lark/Feishu
- El modo webhook requiere un endpoint HTTPS accesible publicamente
- El bot debe ser agregado a un grupo antes de poder recibir mensajes de grupo
- Feishu y Lark usan dominios API diferentes; asegurate de que `use_feishu` coincida con la region de tu tenant
- La aprobacion de la aplicacion empresarial puede ser necesaria dependiendo de las politicas de administrador de tu tenant

### Solucion de problemas

#### El bot no recibe mensajes
- En modo websocket, verifica que las conexiones salientes a `open.larksuite.com` (o `open.feishu.cn`) estan permitidas
- Verifica que la aplicacion tiene los permisos `im:message` requeridos y ha sido aprobada/publicada
- Asegurate de que el bot ha sido agregado al grupo o el usuario ha iniciado un DM con el

#### "Verification failed" en eventos de webhook
- Verifica que `verification_token` coincide con el valor en la consola de desarrollador
- Si usas `encrypt_key`, asegurate de que coincide exactamente con el ajuste de la consola

#### Region API incorrecta
- Si usas un tenant de Feishu (China), establece `use_feishu = true`
- Si usas un tenant de Lark (internacional), asegurate de que `use_feishu = false` (el valor por defecto)

---

## DingTalk {#dingtalk}

> Conecta PRX a DingTalk usando la API WebSocket de Stream Mode para mensajeria de bot en tiempo real en la plataforma de trabajo de Alibaba.

### Requisitos previos

- Una organizacion de DingTalk (empresa o equipo)
- Una aplicacion de bot creada en la [Consola de Desarrollador de DingTalk](https://open-dev.dingtalk.com/)
- Client ID (AppKey) y Client Secret (AppSecret) de la consola de desarrollador

### Configuracion rapida

#### 1. Crear un bot de DingTalk

1. Ve a la [DingTalk Open Platform](https://open-dev.dingtalk.com/) e inicia sesion
2. Crea una nueva "Enterprise Internal Application" (o "H5 Micro Application")
3. Agrega la capacidad "Robot" a tu aplicacion
4. Bajo "Credentials", copia el **Client ID** (AppKey) y **Client Secret** (AppSecret)
5. Habilita "Stream Mode" bajo la configuracion del bot

#### 2. Configurar

```toml
[channels_config.dingtalk]
client_id = "dingxxxxxxxxxxxxxxxxxx"
client_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["manager1234"]
```

#### 3. Verificar

```bash
prx channel doctor dingtalk
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `client_id` | `String` | *requerido* | Client ID (AppKey) de la consola de desarrollador de DingTalk |
| `client_secret` | `String` | *requerido* | Client Secret (AppSecret) de la consola de desarrollador |
| `allowed_users` | `[String]` | `[]` | IDs de personal de DingTalk permitidos. Vacio = denegar todos. `"*"` = permitir todos |

### Caracteristicas

- **WebSocket Stream Mode** -- conexion WebSocket persistente al gateway de DingTalk para entrega de mensajes en tiempo real
- **No se requiere URL publica** -- Stream Mode establece una conexion saliente, no se necesita configuracion de webhook entrante
- **Chats privados y grupales** -- maneja tanto conversaciones 1:1 como mensajes de chat grupal
- **Webhooks de sesion** -- responde via URLs de webhook de sesion por mensaje proporcionadas por DingTalk
- **Registro automatico de gateway** -- se registra con el gateway de DingTalk para obtener un endpoint WebSocket y ticket
- **Deteccion de tipo de conversacion** -- distingue entre chats privados y conversaciones grupales

### Limitaciones

- Stream Mode requiere una conexion WebSocket saliente estable a los servidores de DingTalk
- Las respuestas usan webhooks de sesion por mensaje, que pueden expirar si no se usan con prontitud
- El bot debe ser agregado a un chat grupal por un administrador antes de poder recibir mensajes de grupo
- Las APIs de DingTalk estan documentadas principalmente en chino; el soporte internacional es limitado
- La aprobacion del administrador empresarial puede ser necesaria para desplegar aplicaciones internas

### Solucion de problemas

#### El bot no se conecta a DingTalk
- Verifica que `client_id` y `client_secret` son correctos
- Asegurate de que "Stream Mode" esta habilitado en la consola de desarrollador de DingTalk bajo los ajustes del bot
- Verifica que las conexiones salientes a los servidores de DingTalk no estan bloqueadas por un firewall

#### Los mensajes se reciben pero las respuestas fallan
- Los webhooks de sesion son por mensaje y pueden expirar; asegurate de que las respuestas se envian con prontitud
- Verifica que el bot tiene los permisos API necesarios en la consola de desarrollador

#### Los mensajes de grupo no se reciben
- El bot debe ser agregado explicitamente al grupo por un administrador
- Verifica que el ID de personal del remitente esta en `allowed_users`, o establece `allowed_users = ["*"]`

---

## Mattermost {#mattermost}

> Conecta PRX a Mattermost usando la API REST v4 para mensajeria en esta alternativa de Slack de codigo abierto y auto-alojada.

### Requisitos previos

- Un servidor Mattermost (auto-alojado o en la nube)
- Una cuenta de bot creada en Mattermost con un token de acceso personal
- El bot invitado a los canales donde debe operar

### Configuracion rapida

#### 1. Crear una cuenta de bot

1. Ve a **System Console > Integrations > Bot Accounts** y habilita las cuentas de bot
2. Ve a **Integrations > Bot Accounts > Add Bot Account**
3. Establece un nombre de usuario, nombre para mostrar y rol
4. Copia el **Access Token** generado

Alternativamente, crea una cuenta de usuario regular y genera un token de acceso personal en **Profile > Security > Personal Access Tokens**.

#### 2. Configurar

```toml
[channels_config.mattermost]
url = "https://mattermost.example.com"
bot_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
channel_id = "abc123def456ghi789"
allowed_users = ["user123456"]
```

#### 3. Verificar

```bash
prx channel doctor mattermost
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `url` | `String` | *requerido* | URL del servidor Mattermost (ej., `"https://mattermost.example.com"`) |
| `bot_token` | `String` | *requerido* | Token de acceso del bot o token de acceso personal |
| `channel_id` | `String` | `null` | ID de canal opcional para restringir el bot a un unico canal |
| `allowed_users` | `[String]` | `[]` | IDs de usuario de Mattermost permitidos. Vacio = denegar todos. `"*"` = permitir todos |
| `thread_replies` | `bool` | `true` | Cuando es true, las respuestas se enlazan al hilo del post original. Cuando es false, van a la raiz del canal |
| `mention_only` | `bool` | `false` | Cuando es true, solo responder a mensajes que mencionen al bot con @ |

### Caracteristicas

- **API REST v4** -- usa la API estandar de Mattermost para enviar y recibir mensajes
- **Respuestas en hilos** -- responde automaticamente dentro del hilo de origen
- **Indicadores de escritura** -- muestra el estado de escritura mientras genera respuestas
- **Compatible con auto-alojamiento** -- funciona con cualquier despliegue de Mattermost, sin dependencias externas
- **Restriccion de canal** -- opcionalmente limita el bot a un unico canal con `channel_id`
- **Filtrado por mencion** -- solo responder a @menciones en canales concurridos

### Limitaciones

- Usa polling en lugar de WebSocket para entrega de mensajes, introduciendo una ligera latencia
- El bot debe ser miembro del canal para leer y enviar mensajes
- Las cuentas de bot requieren que el administrador del sistema las habilite en la System Console de Mattermost
- El procesamiento de adjuntos de archivos no esta soportado actualmente
- Las barras diagonales finales en la URL se eliminan automaticamente

### Solucion de problemas

#### El bot no responde
- Verifica que la `url` no tiene barra diagonal final (se elimina automaticamente, pero verifica)
- Confirma que el token del bot es valido: `curl -H "Authorization: Bearer <token>" https://your-mm.com/api/v4/users/me`
- Asegurate de que el bot ha sido agregado al canal

#### Las respuestas van al lugar equivocado
- Si `thread_replies = true`, las respuestas se enlazan al `root_id` del post original
- Si el mensaje original no esta en un hilo, se crea un nuevo hilo
- Establece `thread_replies = false` para siempre publicar en la raiz del canal

#### El bot responde a todo en el canal
- Establece `mention_only = true` para solo responder cuando se mencione con @
- Alternativamente, restringe a un canal dedicado con `channel_id`

---

## Nextcloud Talk {#nextcloud-talk}

> Conecta PRX a Nextcloud Talk usando la API OCS y entrega de mensajes basada en webhooks para mensajeria de equipo auto-alojada.

### Requisitos previos

- Una instancia de Nextcloud (version 25 o posterior recomendada) con la aplicacion Talk habilitada
- Un token de aplicacion de bot para autenticacion de la API OCS
- Configuracion de webhook para entrega de mensajes entrantes

### Configuracion rapida

#### 1. Crear un token de aplicacion de bot

En Nextcloud, genera una contrasena de aplicacion:
1. Ve a **Ajustes > Seguridad > Dispositivos y sesiones**
2. Crea una nueva contrasena de aplicacion con un nombre descriptivo (ej., "PRX Bot")
3. Copia el token generado

Alternativamente, para la API de bot de Nextcloud Talk (Nextcloud 27+):
1. Usa `occ` para registrar un bot: `php occ talk:bot:setup "PRX" <secret> <webhook-url>`

#### 2. Configurar

```toml
[channels_config.nextcloud_talk]
base_url = "https://cloud.example.com"
app_token = "xxxxx-xxxxx-xxxxx-xxxxx-xxxxx"
allowed_users = ["admin", "alice"]
```

#### 3. Configurar webhooks

Configura tu bot de Nextcloud Talk para enviar eventos de webhook al endpoint de gateway de PRX:

```
POST https://your-prx-domain.com/nextcloud-talk
```

#### 4. Verificar

```bash
prx channel doctor nextcloud_talk
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `base_url` | `String` | *requerido* | URL base de Nextcloud (ej., `"https://cloud.example.com"`) |
| `app_token` | `String` | *requerido* | Token de aplicacion de bot para autenticacion bearer de la API OCS |
| `webhook_secret` | `String` | `null` | Secreto compartido para verificacion de firma HMAC-SHA256 de webhook. Tambien se puede establecer via la variable de entorno `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` |
| `allowed_users` | `[String]` | `[]` | IDs de actor de Nextcloud permitidos. Vacio = denegar todos. `"*"` = permitir todos |

### Caracteristicas

- **Entrega basada en webhooks** -- recibe mensajes via push HTTP webhook de Nextcloud Talk
- **Respuestas por API OCS** -- envia respuestas a traves de la API REST OCS de Nextcloud Talk
- **Verificacion HMAC-SHA256** -- validacion opcional de firma de webhook con `webhook_secret`
- **Multiples formatos de payload** -- soporta tanto formato legacy/personalizado como formato Activity Streams 2.0 (webhooks de bot de Nextcloud Talk)
- **Auto-alojado** -- funciona con cualquier instancia de Nextcloud, manteniendo todos los datos en tu infraestructura

### Limitaciones

- Requiere un endpoint HTTPS accesible publicamente para entrega de webhooks (o un proxy inverso)
- La API de bot de Nextcloud Talk esta disponible desde Nextcloud 27+; versiones anteriores requieren configuracion de webhook personalizada
- El bot debe estar registrado en la sala de Talk para recibir mensajes
- El manejo de adjuntos de archivos y medios no esta soportado actualmente
- Los payloads de webhook que usan marcas de tiempo en milisegundos se normalizan automaticamente a segundos

### Solucion de problemas

#### Los eventos de webhook no se reciben
- Verifica que la URL del webhook es accesible publicamente y apunta a `https://your-domain/nextcloud-talk`
- Asegurate de que el bot esta registrado en la sala de Talk
- Revisa los logs del servidor de Nextcloud para errores de entrega de webhook

#### La verificacion de firma falla
- Asegurate de que `webhook_secret` coincide con el secreto usado al registrar el bot
- El secreto se puede establecer via configuracion o la variable de entorno `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET`

#### Las respuestas no se publican
- Verifica que `base_url` es correcta y accesible desde el servidor PRX
- Comprueba que el `app_token` tiene permiso para publicar mensajes en la sala
- Revisa la respuesta de la API OCS para errores de autenticacion o permisos

---

## QQ {#qq}

> Conecta PRX a QQ usando el Bot API oficial con soporte para mensajes privados, chats grupales, guilds y adjuntos multimedia.

### Requisitos previos

- Una cuenta de QQ (personal o empresarial)
- Una aplicacion de bot registrada en la [QQ Open Platform](https://q.qq.com/)
- Un App ID y App Secret de la consola de desarrollador
- El bot debe estar aprobado y publicado (modo sandbox disponible para pruebas)

### Configuracion rapida

#### 1. Crear un bot de QQ

1. Ve a la [QQ Open Platform](https://q.qq.com/) e inicia sesion con tu cuenta de QQ
2. Navega a "Applications" y crea una nueva aplicacion de bot
3. Rellena el nombre del bot, descripcion y avatar
4. Bajo "Development Settings", copia el **App ID** y **App Secret**
5. Configura los intents del bot (tipos de mensaje que el bot debe recibir)
6. Para pruebas, habilita el modo sandbox que limita el bot a un guild de prueba designado

#### 2. Configurar

Agrega lo siguiente a tu archivo de configuracion de PRX:

```toml
[channels_config.qq]
app_id = "102012345"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["user_openid_1", "user_openid_2"]
sandbox = true
```

Establece `sandbox = false` una vez que el bot haya sido aprobado para uso en produccion.

#### 3. Verificar

```bash
prx channel doctor qq
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `app_id` | `String` | *requerido* | ID de aplicacion de la consola de desarrollador de QQ Open Platform |
| `app_secret` | `String` | *requerido* | Secreto de aplicacion de la consola de desarrollador |
| `allowed_users` | `[String]` | `[]` | OpenIDs de usuario permitidos. Vacio = modo emparejamiento. `"*"` = permitir todos |
| `sandbox` | `bool` | `false` | Cuando es true, conectar al gateway sandbox para pruebas |
| `intents` | `[String]` | `["guilds", "guild_messages", "direct_messages"]` | Intents de eventos a suscribir |
| `stream_mode` | `String` | `"none"` | Modo streaming: `"none"` o `"typing"`. El modo typing envia un indicador de escritura mientras genera |
| `interrupt_on_new_message` | `bool` | `false` | Cuando es true, un nuevo mensaje del mismo remitente cancela la solicitud en curso |
| `mention_only` | `bool` | `false` | Cuando es true, solo responder a @menciones en canales de grupo o guild. Los DMs siempre se procesan |
| `ack_reactions` | `bool` | *heredado* | Sobreescritura para el ajuste global `ack_reactions`. Recurre a `[channels_config].ack_reactions` si no esta establecido |

### Como funciona

PRX se conecta al Bot API de QQ usando un flujo de eventos basado en WebSocket. El ciclo de vida de la conexion es:

1. **Autenticacion** -- PRX obtiene un token de acceso usando el App ID y App Secret via credenciales de cliente OAuth2
2. **Descubrimiento de gateway** -- el bot solicita la URL del gateway WebSocket a la API de QQ
3. **Establecimiento de sesion** -- se abre una conexion WebSocket al gateway con el token de acceso
4. **Suscripcion de intents** -- el bot declara que tipos de eventos quiere recibir
5. **Bucle de eventos** -- los mensajes entrantes se despachan al bucle del agente PRX; las respuestas se envian via la API REST

```
QQ Gateway (WSS) ──► PRX Channel Handler ──► Agent Loop
                                                │
QQ REST API ◄───── Reply with message ◄────────┘
```

### Caracteristicas

- **Mensajeria de guild y grupo** -- responde a mensajes en guilds (canales) y chats grupales de QQ
- **Mensajes directos** -- maneja conversaciones privadas 1:1 con usuarios
- **Modo de emparejamiento** -- vinculacion segura con codigo de un solo uso cuando no hay usuarios permitidos configurados
- **Adjuntos multimedia** -- soporta envio y recepcion de imagenes, archivos y tarjetas multimedia enriquecidas
- **Respuestas Markdown** -- los bots de QQ soportan un subconjunto de formato Markdown en respuestas
- **Reacciones de confirmacion** -- reacciona a mensajes entrantes para confirmar recepcion cuando esta habilitado
- **Modo sandbox** -- prueba el bot en un entorno de guild aislado antes del despliegue en produccion
- **Renovacion automatica de token** -- los tokens de acceso se renuevan automaticamente antes de expirar
- **Multiplataforma** -- funciona en QQ desktop, movil y QQ para Linux

### Tipos de mensaje

El Bot API de QQ soporta varios tipos de contenido de mensaje:

| Tipo | Direccion | Descripcion |
|------|-----------|-------------|
| Texto | Enviar / Recibir | Mensajes de texto plano, hasta 2,048 caracteres |
| Markdown | Enviar | Texto formateado con el subconjunto Markdown de QQ |
| Imagen | Enviar / Recibir | Adjuntos de imagen (JPEG, PNG, GIF) |
| Archivo | Recibir | Adjuntos de archivos de usuarios |
| Embed enriquecido | Enviar | Mensajes de tarjeta estructurados con titulo, descripcion y miniatura |
| Plantilla Ark | Enviar | Mensajes enriquecidos basados en plantillas usando el sistema Ark de QQ |

### Intents

Los intents controlan que eventos recibe el bot. Intents disponibles:

| Intent | Eventos | Notas |
|--------|---------|-------|
| `guilds` | Creacion, actualizacion, eliminacion de guild | Cambios de metadatos de guild |
| `guild_members` | Agregar, actualizar, eliminar miembro | Requiere permisos elevados |
| `guild_messages` | Mensajes en canales de texto de guild | Intent mas comun |
| `guild_message_reactions` | Agregar/eliminar reacciones en guilds | Reacciones emoji |
| `direct_messages` | DMs privados con el bot | Siempre recomendado |
| `group_and_c2c` | Chats grupales y mensajes C2C | Requiere aprobacion separada |
| `interaction` | Clics en botones e interacciones | Para componentes de mensaje interactivos |

### Limitaciones

- El Bot API de QQ tiene restriccion regional; los bots estan disponibles principalmente en China continental
- El modo sandbox limita el bot a un unico guild de prueba con un numero pequeno de miembros
- Los bots de produccion requieren aprobacion del equipo de revision de QQ Open Platform
- El chat grupal y la mensajeria C2C requieren una solicitud de permiso separada
- Las subidas de archivos estan limitadas a 20 MB por adjunto
- La moderacion de contenido es aplicada por QQ; los mensajes con contenido prohibido se descartan silenciosamente
- Se aplican limites de velocidad: aproximadamente 5 mensajes por segundo por guild, 2 por segundo para DMs
- El bot no puede iniciar conversaciones; los usuarios o administradores deben agregar al bot primero

### Solucion de problemas

#### El bot no se conecta al gateway de QQ

- Verifica que `app_id` y `app_secret` son correctos con `prx channel doctor qq`
- Si usas modo sandbox, asegurate de que `sandbox = true` esta establecido (sandbox y produccion usan gateways diferentes)
- Comprueba que las conexiones salientes a `api.sgroup.qq.com` y el gateway WebSocket no estan bloqueadas

#### El bot se conecta pero no recibe mensajes

- Verifica que los `intents` correctos estan configurados para tu caso de uso
- En canales de guild, el bot puede necesitar que un admin del guild le otorgue el permiso "Receive Messages"
- Comprueba que el OpenID del usuario remitente esta en `allowed_users`, o establece `allowed_users = ["*"]`

#### Las respuestas no se entregan

- QQ aplica moderacion de contenido; revisa los logs de PRX para respuestas de rechazo de la API
- Asegurate de que el bot tiene el permiso "Send Messages" en el guild o grupo objetivo
- Para respuestas DM, el usuario debe haber enviado un mensaje al bot primero para abrir la conversacion

#### Fallos de renovacion de token

- El App Secret puede haber sido rotado en la consola de desarrollador; actualiza la configuracion con el nuevo secreto
- Los problemas de red pueden prevenir la renovacion de token; verifica la conectividad a `bots.qq.com`

### Paginas relacionadas

- [Vision general de canales](/es/prx/channels/)
- [DingTalk](#dingtalk) -- configuracion similar para la plataforma DingTalk
- [Lark](#lark) -- configuracion similar para Lark / Feishu
- [Seguridad: Emparejamiento](/es/prx/security/policy-engine#pairing) -- detalles sobre el emparejamiento con codigo de vinculacion de un solo uso

---

## LINQ {#linq}

> Conecta PRX a iMessage, RCS y SMS a traves de la API Linq Partner V3 para mensajeria movil multi-protocolo.

### Requisitos previos

- Una cuenta [Linq](https://linqapp.com) Partner con acceso API
- Un token API de Linq
- Un numero de telefono provisionado a traves de Linq para enviar mensajes

### Configuracion rapida

#### 1. Obtener credenciales API

1. Registrate para una cuenta Linq Partner en [linqapp.com](https://linqapp.com)
2. Obtén tu **Token API** del panel de socios
3. Anota el **numero de telefono** asignado a tu cuenta para envio

#### 2. Configurar

```toml
[channels_config.linq]
api_token = "your-linq-api-token"
from_phone = "+15551234567"
allowed_senders = ["+1987654321"]
```

#### 3. Configurar webhooks

Configura Linq para enviar eventos de webhook al endpoint de gateway de PRX:

```
POST https://your-prx-domain.com/linq
```

#### 4. Verificar

```bash
prx channel doctor linq
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_token` | `String` | *requerido* | Token API de Linq Partner (usado como Bearer auth) |
| `from_phone` | `String` | *requerido* | Numero de telefono de envio (formato E.164, ej., `"+15551234567"`) |
| `signing_secret` | `String` | `null` | Secreto de firma de webhook para verificacion de firma HMAC |
| `allowed_senders` | `[String]` | `[]` | Numeros de telefono de remitentes permitidos en formato E.164. `"*"` = permitir todos |

### Caracteristicas

- **Mensajeria multi-protocolo** -- enviar y recibir via iMessage, RCS y SMS a traves de una unica integracion
- **Entrega basada en webhooks** -- recibe mensajes via push HTTP webhook de Linq
- **Soporte de imagenes** -- procesa adjuntos de imagenes entrantes y los renderiza como marcadores de imagen
- **Deteccion saliente/entrante** -- filtra automaticamente tus propios mensajes salientes
- **Verificacion de firma** -- validacion opcional de firma HMAC de webhook con `signing_secret`
- **Filtrado de numeros de telefono E.164** -- restringe el acceso a numeros de telefono de remitentes especificos

### Limitaciones

- Requiere un endpoint HTTPS accesible publicamente para entrega de webhooks
- El acceso a la API Linq Partner requiere una cuenta de socio (no una cuenta de consumidor)
- La entrega de mensajes depende del protocolo de mensajeria del destinatario (iMessage, RCS o fallback a SMS)
- Solo los tipos MIME de imagen se procesan para adjuntos en linea; otros tipos de medios se omiten
- Los limites de velocidad de la API dependen de tu nivel de Linq Partner

### Solucion de problemas

#### Los eventos de webhook no se reciben
- Verifica que la URL del webhook es accesible publicamente y apunta a `https://your-domain/linq`
- Revisa el panel de socios de Linq para logs de entrega de webhook y errores
- Asegurate de que el gateway de PRX esta ejecutandose y escuchando en el puerto correcto

#### Los mensajes se envian pero las respuestas fallan
- Verifica que el `api_token` es valido y no ha expirado
- Comprueba que `from_phone` es un numero de telefono valido y provisionado en tu cuenta Linq
- Revisa la respuesta de la API Linq para detalles del error

#### El bot responde a sus propios mensajes
- Esto no deberia ocurrir; PRX filtra automaticamente los mensajes salientes usando los campos `is_from_me` y `direction`
- Si ocurre, verifica que el formato del payload del webhook coincide con la estructura esperada de Linq V3

---

## Matrix {#matrix}

> Conecta PRX a la red Matrix usando la API Client-Server con cifrado de extremo a extremo (E2EE) opcional y mensajeria basada en salas.

### Requisitos previos

- Un homeserver de Matrix (ej., [matrix.org](https://matrix.org), o Synapse/Dendrite auto-alojado)
- Una cuenta de bot en el homeserver con un token de acceso
- El ID de la sala donde el bot debe escuchar
- PRX compilado con el feature flag `[channels_config]`

### Configuracion rapida

#### 1. Crear una cuenta de bot

Crea una cuenta en tu homeserver de Matrix para el bot. Puedes usar Element o la linea de comandos:

```bash
# Usando curl contra la API del homeserver
curl -X POST "https://matrix.org/_matrix/client/v3/register" \
  -H "Content-Type: application/json" \
  -d '{"username": "prx-bot", "password": "secure-password", "auth": {"type": "m.login.dummy"}}'
```

#### 2. Obtener un token de acceso

```bash
curl -X POST "https://matrix.org/_matrix/client/v3/login" \
  -H "Content-Type: application/json" \
  -d '{"type": "m.login.password", "user": "prx-bot", "password": "secure-password"}'
```

#### 3. Invitar al bot a una sala

Desde tu cliente de Matrix, invita la cuenta del bot a la sala donde debe operar. Anota el ID de la sala (formato: `!abc123:matrix.org`).

#### 4. Configurar

```toml
[channels_config.matrix]
homeserver = "https://matrix.org"
access_token = "syt_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
room_id = "!abc123def456:matrix.org"
allowed_users = ["@alice:matrix.org", "@bob:matrix.org"]
```

#### 5. Verificar

```bash
prx channel doctor matrix
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `homeserver` | `String` | *requerido* | URL del homeserver de Matrix (ej., `"https://matrix.org"`) |
| `access_token` | `String` | *requerido* | Token de acceso de Matrix para la cuenta del bot |
| `user_id` | `String` | `null` | ID de usuario de Matrix (ej., `"@bot:matrix.org"`). Usado para restauracion de sesion |
| `device_id` | `String` | `null` | ID de dispositivo de Matrix. Usado para continuidad de sesion E2EE |
| `room_id` | `String` | *requerido* | ID de la sala para escuchar (ej., `"!abc123:matrix.org"`) |
| `allowed_users` | `[String]` | `[]` | IDs de usuario de Matrix permitidos. Vacio = denegar todos. `"*"` = permitir todos |

### Caracteristicas

- **Cifrado de extremo a extremo** -- soporta salas cifradas usando matrix-sdk con Vodozemac
- **Mensajeria basada en salas** -- escucha y responde en una sala de Matrix especifica
- **Reacciones a mensajes** -- reacciona a mensajes para confirmar recepcion y finalizacion
- **Confirmaciones de lectura** -- envia confirmaciones de lectura para mensajes procesados
- **Persistencia de sesion** -- almacena sesiones criptograficas localmente para continuidad E2EE entre reinicios
- **Agnostico de homeserver** -- funciona con cualquier homeserver de Matrix (Synapse, Dendrite, Conduit, etc.)

### Limitaciones

- Actualmente escucha en una sola sala (establecida via `room_id`)
- Requiere el feature flag `[channels_config]` en tiempo de compilacion
- El respaldo de claves E2EE y la verificacion de firma cruzada aun no estan soportados
- Salas grandes con alto volumen de mensajes pueden aumentar el uso de recursos
- El bot debe ser invitado a la sala antes de poder escuchar

### Solucion de problemas

#### El bot no responde en salas cifradas
- Asegurate de que `user_id` y `device_id` estan establecidos para la gestion adecuada de sesiones E2EE
- Elimina el almacen criptografico local y reinicia para re-establecer las sesiones de cifrado
- Verifica que la cuenta del bot ha sido verificada/confiada por los miembros de la sala

#### Error "Room not found"
- Confirma que el formato del ID de la sala es correcto (prefijo `!`, sufijo `:homeserver`)
- Asegurate de que el bot ha sido invitado y se ha unido a la sala
- Los alias de sala (ej., `#room:matrix.org`) no estan soportados; usa el ID de la sala

#### Token de acceso rechazado
- Los tokens de acceso pueden expirar; genera uno nuevo via la API de login
- Asegurate de que el token pertenece al homeserver correcto

---

## Email {#email}

> Conecta PRX a cualquier proveedor de email usando IMAP para recibir y SMTP para enviar, con soporte push IDLE para entrega en tiempo real.

### Requisitos previos

- Una cuenta de email con acceso IMAP y SMTP habilitado
- Nombres de host y puertos de los servidores IMAP/SMTP
- Credenciales de email (usuario y contrasena o contrasena especifica de aplicacion)

### Configuracion rapida

#### 1. Habilitar acceso IMAP

Para la mayoria de proveedores de email:
- **Gmail**: Habilita IMAP en Configuracion de Gmail > Reenvio y POP/IMAP, luego genera una [Contrasena de aplicacion](https://myaccount.google.com/apppasswords)
- **Outlook**: IMAP esta habilitado por defecto; usa una contrasena de aplicacion si 2FA esta activo
- **Auto-alojado**: Asegurate de que tu servidor de correo tiene IMAP habilitado

#### 2. Configurar

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 465
username = "your-bot@gmail.com"
password = "your-app-password"
from_address = "your-bot@gmail.com"
allowed_senders = ["trusted-user@example.com"]
```

#### 3. Verificar

```bash
prx channel doctor email
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `imap_host` | `String` | *requerido* | Nombre de host del servidor IMAP (ej., `"imap.gmail.com"`) |
| `imap_port` | `u16` | `993` | Puerto del servidor IMAP (993 para TLS) |
| `imap_folder` | `String` | `"INBOX"` | Carpeta IMAP para verificar nuevos mensajes |
| `smtp_host` | `String` | *requerido* | Nombre de host del servidor SMTP (ej., `"smtp.gmail.com"`) |
| `smtp_port` | `u16` | `465` | Puerto del servidor SMTP (465 para TLS implicito, 587 para STARTTLS) |
| `smtp_tls` | `bool` | `true` | Usar TLS para conexiones SMTP |
| `username` | `String` | *requerido* | Usuario de email para autenticacion IMAP/SMTP |
| `password` | `String` | *requerido* | Contrasena de email o contrasena especifica de aplicacion |
| `from_address` | `String` | *requerido* | Direccion de remitente para emails salientes |
| `idle_timeout_secs` | `u64` | `1740` | Timeout de IDLE en segundos antes de reconectar (por defecto: 29 minutos segun RFC 2177) |
| `allowed_senders` | `[String]` | `[]` | Direcciones o dominios de remitentes permitidos. Vacio = denegar todos. `"*"` = permitir todos |
| `default_subject` | `String` | `"PRX Message"` | Linea de asunto por defecto para emails salientes |

### Caracteristicas

- **IMAP IDLE** -- notificaciones push en tiempo real para nuevos emails (RFC 2177), sin retardo de polling
- **Cifrado TLS** -- las conexiones a servidores IMAP y SMTP estan cifradas via TLS
- **Analisis MIME** -- maneja emails multipart, extrae contenido de texto y adjuntos
- **Filtrado a nivel de dominio** -- permite dominios completos (ej., `"@company.com"`) en la lista de remitentes permitidos
- **Reconexion automatica** -- re-establece la conexion IDLE despues del timeout de 29 minutos
- **Hilos de respuesta** -- responde al hilo de email original con cabeceras `In-Reply-To` apropiadas

### Limitaciones

- Solo procesa emails en la carpeta IMAP configurada (por defecto: INBOX)
- Los emails HTML se procesan como texto plano (las etiquetas HTML se eliminan)
- Los adjuntos grandes pueden no procesarse completamente dependiendo de las restricciones de memoria
- Algunos proveedores de email requieren contrasenas especificas de aplicacion cuando 2FA esta habilitado
- El soporte IDLE depende del servidor IMAP; la mayoria de servidores modernos lo soportan

### Solucion de problemas

#### No se puede conectar al servidor IMAP
- Verifica que `imap_host` y `imap_port` son correctos para tu proveedor
- Asegurate de que el acceso IMAP esta habilitado en la configuracion de tu cuenta de email
- Si usas Gmail, genera una contrasena de aplicacion (las contrasenas regulares estan bloqueadas con 2FA)
- Verifica que TLS no esta siendo bloqueado por un firewall

#### Los emails no se detectan
- Verifica que `imap_folder` es correcto (por defecto: `"INBOX"`)
- Comprueba que la direccion o dominio del remitente esta en `allowed_senders`
- Algunos proveedores pueden tener un retardo antes de que los emails aparezcan en IMAP

#### Las respuestas no se envian
- Verifica los ajustes de `smtp_host`, `smtp_port` y `smtp_tls` para tu proveedor
- Comprueba las credenciales de autenticacion SMTP (mismo `username`/`password` que IMAP, o credenciales SMTP separadas)
- Revisa los logs del servidor para razones de rechazo SMTP (ej., fallos SPF/DKIM)

---

## IRC {#irc}

> Conecta PRX a servidores de Internet Relay Chat (IRC) a traves de TLS con soporte para canales, DMs y multiples metodos de autenticacion.

### Requisitos previos

- Un servidor IRC al que conectarse (ej., Libera.Chat, OFTC o un servidor privado)
- Un nickname para el bot
- Servidor IRC con TLS habilitado (el puerto 6697 es el estandar)

### Configuracion rapida

#### 1. Elegir un servidor y registrar un nickname (opcional)

Para redes publicas como Libera.Chat, puede que quieras registrar el nickname de tu bot con NickServ:

```
/msg NickServ REGISTER <password> <email>
```

#### 2. Configurar

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel"]
allowed_users = ["mynick", "*"]
```

Con autenticacion NickServ:

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel", "#another-channel"]
allowed_users = ["*"]
nickserv_password = "your-nickserv-password"
```

#### 3. Verificar

```bash
prx channel doctor irc
```

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `server` | `String` | *requerido* | Nombre de host del servidor IRC (ej., `"irc.libera.chat"`) |
| `port` | `u16` | `6697` | Puerto del servidor IRC (6697 para TLS) |
| `nickname` | `String` | *requerido* | Nickname del bot en la red IRC |
| `username` | `String` | *nickname* | Nombre de usuario IRC (por defecto el nickname si no esta establecido) |
| `channels` | `[String]` | `[]` | Canales IRC a unirse al conectar (ej., `["#channel1", "#channel2"]`) |
| `allowed_users` | `[String]` | `[]` | Nicknames permitidos (insensible a mayusculas). Vacio = denegar todos. `"*"` = permitir todos |
| `server_password` | `String` | `null` | Contrasena del servidor (para bouncers como ZNC) |
| `nickserv_password` | `String` | `null` | Contrasena IDENTIFY de NickServ para autenticacion de nickname |
| `sasl_password` | `String` | `null` | Contrasena SASL PLAIN para autenticacion IRCv3 |
| `verify_tls` | `bool` | `true` | Verificar el certificado TLS del servidor |

### Caracteristicas

- **Cifrado TLS** -- todas las conexiones usan TLS para seguridad
- **Multiples metodos de autenticacion** -- soporta contrasena de servidor, IDENTIFY de NickServ y SASL PLAIN (IRCv3)
- **Soporte multi-canal** -- unirse y responder en multiples canales simultaneamente
- **Soporte de canal y DM** -- maneja tanto PRIVMSG de canal como mensajes directos
- **Salida de texto plano** -- las respuestas se adaptan automaticamente para IRC (sin markdown, sin bloques de codigo)
- **Division inteligente de mensajes** -- los mensajes largos se dividen respetando los limites de longitud de linea de IRC
- **Keepalive de conexion** -- responde a mensajes PING del servidor y detecta conexiones muertas (timeout de lectura de 5 minutos)
- **IDs de mensaje monotonicos** -- asegura ordenamiento unico de mensajes bajo trafico en rafagas

### Limitaciones

- IRC es solo texto plano; markdown, HTML y formato enriquecido no estan soportados
- Los mensajes estan sujetos a limites de longitud de linea de IRC (tipicamente 512 bytes incluyendo overhead del protocolo)
- Sin capacidad integrada de compartir medios o archivos
- La conexion puede caer si el servidor no recibe respuesta al PING dentro del timeout
- Algunas redes IRC tienen medidas anti-flood que pueden limitar la velocidad del bot
- Los cambios de nick y la reconexion despues de divisiones de red se manejan pero pueden causar breves interrupciones

### Solucion de problemas

#### No se puede conectar al servidor IRC
- Verifica que el nombre de host del `server` y el `port` son correctos
- Asegurate de que el puerto 6697 (TLS) no esta bloqueado por un firewall
- Si usas un certificado auto-firmado, establece `verify_tls = false`

#### El bot se une a canales pero no responde
- Verifica que el nickname del remitente esta en `allowed_users` (coincidencia insensible a mayusculas)
- Establece `allowed_users = ["*"]` para permitir todos los usuarios durante pruebas
- Verifica que el bot tiene permiso para hablar en el canal (no silenciado ni baneado)

#### La autenticacion NickServ falla
- Asegurate de que `nickserv_password` es correcta
- El nickname del bot debe estar registrado con NickServ antes de poder identificarse
- Algunas redes requieren autenticacion SASL en lugar de NickServ; usa `sasl_password` en ese caso
