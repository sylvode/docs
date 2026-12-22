---
title: Web, multimedia e integraciones
---

# Web, multimedia e integraciones

---

## Herramienta de navegador {#browser}

La herramienta de navegador proporciona a los agentes PRX capacidades completas de automatizacion web -- navegar paginas, llenar formularios, hacer clic en elementos, extraer contenido y capturar pantallas. Usa una arquitectura de backend intercambiable que soporta tres motores de automatizacion y aplica restricciones de dominio para prevenir acceso web no restringido.

Las herramientas de navegador tienen gate de caracteristica y requieren `browser.enabled = true` en la configuracion. Cuando estan habilitadas, PRX registra `browser` y `browser_open` en el registro de herramientas. La herramienta de navegador soporta flujos de trabajo web complejos de multiples pasos, mientras que `browser_open` proporciona una interfaz mas simple para abrir una URL y extraer su contenido.

PRX tambien incluye herramientas relacionadas con vision (`screenshot`, `image`, `image_info`) que complementan la herramienta de navegador para tareas visuales. Las capturas de pantalla capturadas por la herramienta de navegador pueden pasarse a LLMs con capacidad de vision para razonamiento visual.

### Configuracion

```toml
[browser]
enabled = true
backend = "agent_browser"       # "agent_browser" | "rust_native" | "computer_use"
allowed_domains = ["github.com", "docs.rs", "*.sylvode.org", "stackoverflow.com"]
session_name = "default"        # Sesion de navegador con nombre para estado persistente
```

#### Opciones de backend

| Backend | Descripcion | Dependencias | Mejor para |
|---------|------------|-------------|----------|
| `agent_browser` | Llama al CLI `agent-browser`, una herramienta externa de navegador headless | Binario `agent-browser` en PATH | Automatizacion web general, sitios con JavaScript pesado |
| `rust_native` | Implementacion de navegador Rust integrada usando Chrome/Chromium headless | Chromium instalado | Automatizacion ligera, sin dependencias externas |
| `computer_use` | Sidecar computer-use para interaccion completa de escritorio | Sidecar computer-use de Anthropic | Interacciones a nivel de SO, flujos de trabajo GUI complejos |

#### Restricciones de dominio

La lista `allowed_domains` controla a que dominios puede acceder el navegador. La coincidencia de dominios soporta:

- **Coincidencia exacta**: `"github.com"` coincide solo con `github.com`
- **Comodin de subdominio**: `"*.sylvode.org"` coincide con `docs.sylvode.org`, `api.sylvode.org`, etc.
- **Sin comodin**: Una lista vacia bloquea toda la navegacion del navegador

```toml
[browser]
allowed_domains = [
  "github.com",
  "*.github.com",
  "docs.rs",
  "crates.io",
  "stackoverflow.com",
  "*.sylvode.org"
]
```

### Uso

#### Herramienta browser

La herramienta principal `browser` soporta multiples acciones para flujos de trabajo web complejos:

**Navegar a una URL:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

**Llenar un campo de formulario:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "fill",
    "selector": "#search-input",
    "value": "PRX documentation"
  }
}
```

**Hacer clic en un elemento:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "click",
    "selector": "button[type='submit']"
  }
}
```

**Tomar una captura de pantalla:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "screenshot"
  }
}
```

**Extraer contenido de la pagina:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "content"
  }
}
```

#### Herramienta browser_open

Una herramienta simplificada para abrir una URL y devolver su contenido:

```json
{
  "name": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio/latest/tokio/"
  }
}
```

#### Ejemplo de flujo de trabajo de multiples pasos

Un flujo de trabajo tipico de investigacion podria encadenar multiples acciones del navegador:

1. Navegar a un motor de busqueda
2. Llenar el cuadro de busqueda con una consulta
3. Hacer clic en el boton de busqueda
4. Extraer resultados de la pagina
5. Navegar a un resultado relevante
6. Extraer el contenido detallado
7. Tomar una captura de pantalla como referencia visual

### Parametros

#### Parametros de browser

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `action` | `string` | Si | -- | Accion a realizar: `"navigate"`, `"fill"`, `"click"`, `"screenshot"`, `"content"`, `"scroll"`, `"wait"`, `"back"`, `"forward"` |
| `url` | `string` | Condicional | -- | URL a la que navegar (requerida para accion `"navigate"`) |
| `selector` | `string` | Condicional | -- | Selector CSS para el elemento objetivo (requerido para `"fill"`, `"click"`) |
| `value` | `string` | Condicional | -- | Valor a llenar (requerido para accion `"fill"`) |
| `timeout_ms` | `integer` | No | `30000` | Tiempo maximo de espera para que la accion se complete |

#### Parametros de browser_open

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `url` | `string` | Si | -- | URL para abrir y extraer contenido |

#### Parametros de herramientas de vision

**screenshot:**

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `target` | `string` | No | `"screen"` | Que capturar: `"screen"` o un identificador de ventana |

**image:**

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `action` | `string` | Si | -- | Operacion de imagen: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | Si | -- | Ruta al archivo de imagen |

**image_info:**

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `path` | `string` | Si | -- | Ruta al archivo de imagen a inspeccionar |

### Detalles del backend

#### agent-browser

El backend `agent_browser` delega a la herramienta CLI externa `agent-browser`, que proporciona un entorno de automatizacion basado en Chrome headless. La comunicacion ocurre sobre stdio con mensajes JSON-RPC.

Ventajas:
- Ejecucion completa de JavaScript
- Persistencia de cookies y sesion
- Soporte de extensiones

#### rust_native

El backend `rust_native` usa enlaces Rust para controlar una instalacion local de Chromium/Chrome directamente. Se comunica via el Chrome DevTools Protocol (CDP).

Ventajas:
- Sin dependencia de binario externo (mas alla de Chromium)
- Menor latencia que generar un subproceso
- Integracion mas estrecha con los internos de PRX

#### computer_use

El backend `computer_use` aprovecha el sidecar computer-use de Anthropic para realizar interacciones a nivel de SO incluyendo movimiento del raton, entrada de teclado y captura de pantalla. Esto va mas alla de la automatizacion del navegador hacia el control completo del escritorio.

Ventajas:
- Puede interactuar con aplicaciones nativas, no solo navegadores
- Soporta flujos de trabajo GUI complejos
- Maneja popups, dialogos de archivos y prompts del sistema

### Seguridad

#### Lista de dominios permitidos

La herramienta de navegador aplica una lista estricta de dominios permitidos. Antes de navegar a cualquier URL:

1. La URL se analiza y se extrae el nombre de host
2. El nombre de host se verifica contra `allowed_domains`
3. Si no se encuentra coincidencia, la navegacion se bloquea y se devuelve un error

Esto previene que el agente acceda a sitios web arbitrarios, lo que podria exponerlo a contenido malicioso o disparar acciones no deseadas en sesiones autenticadas.

#### Aislamiento de sesion

Las sesiones de navegador se aislan por nombre. Diferentes sesiones de agente o sub-agentes pueden usar contextos de navegador separados para prevenir fuga de estado (cookies, localStorage, datos de sesion).

#### Limites de extraccion de contenido

La extraccion de contenido de paginas esta sujeta al limite `web_search.fetch_max_chars` para prevenir agotamiento de memoria por paginas excesivamente grandes.

#### Motor de politicas

Las llamadas a herramientas de navegador pasan por el motor de politicas de seguridad. La herramienta puede ser denegada completamente o supervisada para requerir aprobacion para cada navegacion:

```toml
[security.tool_policy.tools]
browser = "supervised"
browser_open = "allow"
```

#### Seguridad de credenciales

La herramienta de navegador no inyecta credenciales ni tokens de autenticacion en las sesiones del navegador. Si el agente necesita autenticarse en un sitio web, debe usar la herramienta de navegador para llenar formularios de inicio de sesion explicitamente, lo cual esta sujeto a politicas de supervision.

### Relacionado

- [Busqueda web](#web-search) -- buscar en la web sin automatizacion de navegador
- [Solicitud HTTP](#http-request) -- solicitudes HTTP programaticas a APIs
- [Ejecucion shell](/es/prx/tools/#shell) -- alternativa para interacciones web basadas en CLI (curl, wget)
- [Sandbox de seguridad](/es/prx/security/#sandbox) -- aislamiento de proceso para ejecucion de herramientas
- [Referencia de configuracion](/es/prx/config/reference) -- campos de configuracion `[browser]`
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Busqueda web {#web-search}

La herramienta `web_search_tool` permite a los agentes PRX buscar en la web informacion actual. Soporta dos proveedores de busqueda -- DuckDuckGo (gratis, sin clave API requerida) y Brave Search (requiere clave API) -- y devuelve resultados de busqueda estructurados.

La busqueda web tiene gate de caracteristica y requiere `web_search.enabled = true`. Cuando esta habilitada, PRX tambien registra opcionalmente la herramienta `web_fetch` para extraer contenido completo de paginas desde URLs encontradas en resultados de busqueda.

### Configuracion

```toml
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (gratis) o "brave" (requiere clave API)
max_results = 5              # Maximo de resultados por busqueda (1-10)
timeout_secs = 10            # Timeout de solicitud en segundos

# Web fetch (extraccion de contenido de paginas)
fetch_enabled = true         # Habilitar la herramienta web_fetch
fetch_max_chars = 50000      # Maximo de caracteres devueltos por web_fetch
```

#### Comparacion de proveedores

| Caracteristica | DuckDuckGo | Brave Search |
|---------------|-----------|-------------|
| Costo | Gratis | Nivel gratuito (2000 consultas/mes), planes de pago disponibles |
| Clave API | No requerida | Requerida (`brave_api_key`) |
| Calidad de resultados | Buena para consultas generales | Mayor calidad, mejor estructurada |
| Privacidad | Centrado en privacidad | Centrado en privacidad |

### Seguridad

#### Restricciones de dominio para web_fetch

La herramienta `web_fetch` respeta la lista `browser.allowed_domains`. Esto previene que el agente obtenga contenido de URLs arbitrarias.

```toml
[browser]
allowed_domains = ["docs.rs", "crates.io", "github.com", "*.rust-lang.org"]
```

### Relacionado

- [Solicitud HTTP](#http-request) -- solicitudes HTTP programaticas a APIs
- [Herramienta de navegador](#browser) -- automatizacion completa de navegador para sitios con JavaScript pesado
- [Gestion de secretos](/es/prx/security/#secrets) -- almacenamiento cifrado para claves API
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Solicitud HTTP {#http-request}

La herramienta `http_request` permite a los agentes PRX realizar solicitudes HTTP directas a APIs externas. Esta disenada para interacciones API estructuradas -- obtener datos JSON, llamar endpoints REST, publicar webhooks -- en lugar de navegacion web general. La herramienta aplica una politica de dominio denegar-por-defecto: solo los dominios explicitamente listados en `allowed_domains` son alcanzables.

La solicitud HTTP tiene gate de caracteristica y requiere `http_request.enabled = true` en la configuracion. La herramienta soporta todos los metodos HTTP estandar (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS), cabeceras personalizadas, cuerpos de solicitud y timeouts configurables.

### Configuracion

```toml
[http_request]
enabled = true
allowed_domains = [
  "api.github.com",
  "api.openai.com",
  "api.anthropic.com",
  "httpbin.org"
]
max_response_size = 1000000   # Tamano maximo del cuerpo de respuesta en bytes (1 MB)
timeout_secs = 30             # Timeout de solicitud en segundos
```

### Parametros

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `method` | `string` | No | `"GET"` | Metodo HTTP: `"GET"`, `"POST"`, `"PUT"`, `"PATCH"`, `"DELETE"`, `"HEAD"`, `"OPTIONS"` |
| `url` | `string` | Si | -- | La URL completa a solicitar. El dominio debe estar en `allowed_domains`. |
| `headers` | `object` | No | `{}` | Mapa clave-valor de cabeceras HTTP a incluir |
| `body` | `string` | No | -- | Cuerpo de solicitud (para metodos POST, PUT, PATCH) |
| `timeout_secs` | `integer` | No | Valor de config (`30`) | Sobreescritura de timeout por solicitud en segundos |

### Seguridad

#### Denegar por defecto

La herramienta usa un modelo de seguridad denegar-por-defecto. Si un dominio no esta listado explicitamente en `allowed_domains`, la solicitud se bloquea antes de que se haga cualquier conexion de red. Esto previene SSRF, exfiltracion de datos y DNS rebinding.

#### Soporte de proxy

Cuando `[proxy]` esta configurado, las solicitudes HTTP se enrutan a traves del proxy configurado:

```toml
[proxy]
enabled = true
https_proxy = "socks5://127.0.0.1:1080"
no_proxy = ["localhost", "127.0.0.1"]
```

### Relacionado

- [Busqueda web](#web-search) -- buscar en la web y obtener contenido de paginas
- [Herramienta de navegador](#browser) -- automatizacion completa de navegador para paginas web
- [Integracion MCP](#mcp) -- conectar a herramientas externas via protocolo MCP
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Mensajeria {#messaging}

PRX proporciona dos herramientas de mensajeria que permiten a los agentes enviar mensajes de vuelta a traves de canales de comunicacion. La herramienta `message_send` es la interfaz de alto nivel para enviar mensajes de texto, multimedia y voz a cualquier canal configurado, mientras que la herramienta `gateway` proporciona acceso de bajo nivel al gateway HTTP/WebSocket Axum para entrega de mensajes sin procesar.

### Referencia de herramientas

#### message_send

Envia un mensaje a cualquier canal configurado y destinatario. La herramienta enruta automaticamente al canal activo.

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `text` | `string` | Condicional | -- | Contenido del mensaje de texto |
| `channel` | `string` | No | Canal activo | Nombre del canal destino |
| `recipient` | `string` | No | Usuario actual | Identificador del destinatario |
| `media_path` | `string` | No | -- | Ruta al archivo multimedia |
| `caption` | `string` | No | -- | Titulo para mensajes multimedia |
| `voice_path` | `string` | No | -- | Ruta al archivo de voz/audio |

#### gateway

Acceso de bajo nivel al gateway para enviar mensajes sin procesar a traves del gateway HTTP/WebSocket Axum.

### Transportes de canal soportados

| Canal | Texto | Multimedia | Voz | Respuesta |
|-------|:-----:|:----------:|:---:|:---------:|
| Telegram | Si | Si | Si | Si |
| Discord | Si | Si | Si | Si |
| Slack | Si | Si | No | Si |
| WhatsApp | Si | Si | Si | Si |
| Signal | Si | Si | No | Si |
| Matrix | Si | Si | No | Si |
| Email | Si | Si (adjunto) | No | Si |
| CLI | Si | No | No | No |

### Relacionado

- [Vision general de canales](/es/prx/channels/) -- las 19 plataformas de mensajeria soportadas
- [Gateway](/es/prx/gateway/) -- arquitectura de API HTTP y WebSocket
- [Herramientas de renderizado (TTS)](#media) -- texto a voz para mensajes de voz
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Nodos remotos {#nodes}

La herramienta `nodes` permite a los agentes PRX interactuar con instancias PRX remotas en un despliegue distribuido. Un nodo es un daemon PRX separado ejecutandose en otra maquina -- potencialmente con diferentes capacidades de hardware, acceso a red o configuraciones de herramientas -- que ha sido emparejado con la instancia controladora.

A traves de la herramienta `nodes`, un agente puede descubrir nodos disponibles, verificar su salud, enrutar tareas a nodos con capacidades especializadas (ej., acceso GPU) y recuperar resultados.

### Parametros

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `action` | `string` | Si | -- | Accion de nodo: `"list"`, `"health"`, `"send"`, `"result"`, `"capabilities"` |
| `node_id` | `string` | Condicional | -- | Identificador del nodo objetivo |
| `task` | `string` | Condicional | -- | Descripcion de la tarea (requerido para `"send"`) |
| `task_id` | `string` | Condicional | -- | Identificador de la tarea (requerido para `"result"`) |

### Seguridad

- **Autenticacion TLS mutua**: Toda comunicacion de nodos usa mTLS
- **Requisito de emparejamiento**: Los nodos deben completar un handshake de emparejamiento antes de poder intercambiar tareas
- **Aislamiento de tareas**: Las tareas enviadas a nodos remotos se ejecutan dentro de la politica de seguridad del nodo

### Relacionado

- [Nodos remotos](/es/prx/nodes/) -- arquitectura del sistema de nodos
- [Emparejamiento de nodos](/es/prx/nodes/#pairing) -- protocolo de emparejamiento e intercambio de certificados
- [Protocolo de comunicacion](/es/prx/nodes/#protocol) -- detalles del protocolo de cable
- [Sesiones y agentes](/es/prx/tools/#sessions) -- alternativa para ejecucion multi-agente local
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Herramientas de medios {#media}

PRX incluye cinco herramientas relacionadas con medios que abarcan procesamiento de imagenes, captura de pantalla, sintesis de texto a voz y renderizado de contenido estructurado. Estas herramientas permiten a los agentes trabajar con contenido visual y de audio -- redimensionar imagenes, capturar pantallas para razonamiento visual, generar mensajes de voz y renderizar graficos y diagramas.

### Referencia de herramientas

#### image

Procesa y transforma imagenes. Soporta operaciones de redimensionar, recortar y conversion de formato.

#### image_info

Extrae metadatos y dimensiones de archivos de imagen sin modificarlos.

#### screenshot

Captura pantallas de la pantalla actual o ventanas especificas. Util para tareas de razonamiento visual.

#### tts

Sintesis de texto a voz. Convierte texto en un archivo de audio y lo envia como mensaje de voz a la conversacion actual. La herramienta maneja generacion de MP3, conversion opcional a M4A y entrega a traves del canal activo.

#### canvas

Renderiza contenido estructurado para salida visual. Soporta tablas, graficos, diagramas y disenos formateados. Los diagramas usan sintaxis Mermaid.

### Seguridad

Las herramientas de imagen y captura de pantalla leen y escriben archivos en el sistema de archivos local, sujetas a las mismas politicas de seguridad que `file_read` y `file_write`. Las herramientas de medios pueden controlarse individualmente via la politica de seguridad.

```toml
[security.tool_policy.tools]
image = "allow"
image_info = "allow"
screenshot = "supervised"    # Requiere aprobacion para capturas de pantalla
tts = "allow"
canvas = "allow"
```

### Relacionado

- [Herramienta de navegador](#browser) -- automatizacion web con soporte de captura de pantalla
- [Mensajeria](#messaging) -- entregar medios y voz a traves de canales
- [Vision general de canales](/es/prx/channels/) -- matriz de capacidades de medios de canales
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Integracion MCP {#mcp}

PRX implementa un cliente del Model Context Protocol (MCP) que conecta a servidores MCP externos y expone sus herramientas al agente. MCP es un protocolo abierto que estandariza como las aplicaciones LLM se comunican con proveedores de herramientas externos, permitiendo a PRX integrarse con un ecosistema creciente de servidores compatibles con MCP para sistemas de archivos, bases de datos, APIs y mas.

La herramienta `mcp` tiene gate de caracteristica y requiere `mcp.enabled = true` con al menos un servidor definido. PRX soporta transporte stdio (comunicacion con proceso local) y transporte HTTP (comunicacion con servidor remoto). Las herramientas de servidores MCP se descubren dinamicamente en tiempo de ejecucion via el metodo de protocolo `tools/list` y tienen namespace para evitar colisiones con herramientas integradas.

### Configuracion

#### Definiciones de servidor en config.toml

```toml
[mcp]
enabled = true

# -- Transporte stdio (proceso local) --------------------------------
[mcp.servers.filesystem]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
enabled = true
startup_timeout_ms = 10000
request_timeout_ms = 30000
tool_name_prefix = "fs"

[mcp.servers.github]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_xxxxxxxxxxxx" }
tool_name_prefix = "gh"

# -- Transporte HTTP (servidor remoto) --------------------------------
[mcp.servers.remote-api]
transport = "http"
url = "https://mcp.example.com/sse"
request_timeout_ms = 60000
tool_name_prefix = "api"
```

#### Configuracion por servidor

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `enabled` | `bool` | `true` | Habilitar o deshabilitar este servidor |
| `transport` | `string` | `"stdio"` | Tipo de transporte: `"stdio"`, `"http"`, `"streamable_http"` |
| `command` | `string` | -- | Comando para transporte stdio |
| `args` | `string[]` | `[]` | Argumentos para el comando stdio |
| `url` | `string` | -- | URL para transporte HTTP |
| `env` | `map` | `{}` | Variables de entorno para proceso stdio |
| `tool_name_prefix` | `string` | `"mcp"` | Prefijo para nombres de herramientas |
| `allow_tools` | `string[]` | `[]` | Lista de herramientas permitidas (vacia = permitir todas las descubiertas) |
| `deny_tools` | `string[]` | `[]` | Lista de herramientas denegadas (tiene precedencia sobre la lista permitida) |

#### mcp.json local del espacio de trabajo

PRX descubre servidores MCP desde un archivo `mcp.json` local del espacio de trabajo, siguiendo el mismo formato que VS Code y Claude Desktop. Los comandos en `mcp.json` estan restringidos a una lista blanca de lanzadores seguros.

### Seguridad

#### Sanitizacion de variables de entorno

PRX automaticamente elimina variables de entorno peligrosas de los procesos de servidor MCP: `LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `NODE_OPTIONS`, `PYTHONPATH`, `PYTHONSTARTUP`, `RUBYOPT`, `PERL5OPT`.

#### Lista blanca de comandos para mcp.json

El formato de archivo `mcp.json` restringe comandos a una lista blanca de lanzadores conocidos y seguros para prevenir ejecucion de binarios arbitrarios.

#### Listas de permitir/denegar herramientas

El filtrado de herramientas por servidor controla que herramientas se exponen al agente. La lista de denegar tiene precedencia sobre la lista de permitir.

### Relacionado

- [Referencia de configuracion](/es/prx/config/reference) -- configuraciones `[mcp]` y `[mcp.servers]`
- [Vision general de herramientas](/es/prx/tools/) -- herramientas integradas e integracion MCP
- [Sandbox de seguridad](/es/prx/security/#sandbox) -- sandbox para procesos de servidor MCP
- [Gestion de secretos](/es/prx/security/#secrets) -- almacenamiento cifrado para credenciales de servidor MCP

---

## Skillforge {#skillforge}

Skillforge es el pipeline automatizado de PRX para descubrir, evaluar e integrar nuevas habilidades (herramientas) de fuentes externas. En lugar de configurar manualmente cada herramienta, Skillforge puede explorar repositorios de GitHub y el registro Clawhub, evaluar si una habilidad descubierta se ajusta a las necesidades de tu agente y generar el manifiesto de integracion -- todo sin intervencion humana.

### Vision general

El pipeline de Skillforge consta de tres etapas:

| Etapa | Trait | Responsabilidad |
|-------|-------|----------------|
| **Explorar** | `Scout` | Descubrir habilidades candidatas de fuentes configuradas |
| **Evaluar** | `Evaluator` | Puntuar cada candidata por aptitud, seguridad y compatibilidad |
| **Integrar** | `Integrator` | Generar manifiestos y registrar habilidades en el registro de herramientas |

### Configuracion

```toml
[skillforge]
enabled = true
auto_discover = false
discover_interval_hours = 24
min_fitness_score = 0.7
require_approval = true
max_candidates = 20
```

### Notas de seguridad

- **Puertas de aprobacion** -- siempre configura `require_approval = true` en produccion
- **Aplicacion de sandbox** -- las habilidades integradas se ejecutan dentro de las mismas restricciones de sandbox que las herramientas integradas
- **Confianza de fuentes** -- solo habilita fuentes de exploracion en las que confies
- **Revision de manifiestos** -- revisa los manifiestos generados antes de la aprobacion

### Paginas relacionadas

- [Vision general de herramientas](/es/prx/tools/)
- [Pipeline de auto-evolucion](/es/prx/self-evolution/pipeline)
- [Motor de politicas de seguridad](/es/prx/security/policy-engine)
- [Backends de runtime](/es/prx/agent/runtime#runtime-backends)
- [Integracion MCP](#mcp)

---

## Hooks {#hooks}

Los hooks de PRX proporcionan un sistema de extension dirigido por eventos que permite reaccionar a eventos del ciclo de vida durante la ejecucion del agente. Cada momento significativo en el bucle del agente -- iniciar un turno, llamar a un LLM, invocar una herramienta, encontrar un error -- emite un evento de hook. Se asocian acciones a estos eventos via un archivo de configuracion `hooks.json`, manifiestos de plugins WASM o la API HTTP.

Los hooks son **disparar y olvidar** por diseno. Nunca bloquean el bucle del agente, nunca modifican el flujo de ejecucion y nunca inyectan datos de vuelta en la conversacion. Esto los hace ideales para registro de auditoria, recoleccion de metricas, notificaciones externas y automatizacion de efectos secundarios sin introducir latencia o modos de fallo en el pipeline principal del agente.

Hay tres backends de ejecucion de hooks:

- **Hooks de shell** -- Ejecutar un comando externo con el payload del evento pasado via variable de entorno, archivo temporal o stdin. Configurados en `hooks.json`.
- **Hooks de plugin WASM** -- Llamar a la funcion `on-event` exportada por un plugin WASM. Declarados en el manifiesto `plugin.toml` del plugin.
- **Hooks de bus de eventos** -- Publicar al bus de eventos interno en el topico `prx.lifecycle.<evento>`. Siempre activos; no requieren configuracion.

### Eventos de hook

PRX emite 8 eventos de ciclo de vida. Cada evento lleva un payload JSON con campos especificos del contexto.

| Evento | Cuando se emite | Campos del payload |
|--------|----------------|-------------------|
| `agent_start` | El bucle del agente inicia un nuevo turno | `agent` (string), `session` (string) |
| `agent_end` | El bucle del agente completa un turno | `success` (bool), `messages_count` (number) |
| `llm_request` | Antes de enviar una solicitud al proveedor LLM | `provider` (string), `model` (string), `messages_count` (number) |
| `llm_response` | Despues de recibir la respuesta del LLM | `provider` (string), `model` (string), `duration_ms` (number), `success` (bool) |
| `tool_call_start` | Antes de que una herramienta inicie ejecucion | `tool` (string), `arguments` (object) |
| `tool_call` | Despues de que una herramienta complete ejecucion | `tool` (string), `success` (bool), `output` (string) |
| `turn_complete` | Turno completo finalizado (todas las herramientas resueltas) | _(objeto vacio)_ |
| `error` | Cualquier error durante la ejecucion | `component` (string), `message` (string) |

### Configuracion

Los hooks de shell se configuran en un archivo `hooks.json` colocado en el directorio del espacio de trabajo. PRX observa este archivo para cambios y **recarga en caliente** la configuracion sin requerir reinicio.

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/usr/local/bin/notify",
        "args": ["--channel", "ops", "--title", "Agent Started"],
        "timeout_ms": 3000
      }
    ],
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/log_latency.py"],
        "stdin_json": true,
        "timeout_ms": 2000
      }
    ],
    "error": [
      {
        "command": "curl",
        "args": ["-X", "POST", "-H", "Content-Type: application/json", "-d", "@-", "https://hooks.slack.com/services/T00/B00/xxxxx"],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

### Campos de accion de hook

| Campo | Tipo | Requerido | Por defecto | Descripcion |
|-------|------|-----------|-------------|-------------|
| `command` | string | Si | -- | Ruta absoluta al ejecutable o nombre de comando en el PATH sanitizado |
| `args` | string[] | No | `[]` | Argumentos pasados al comando |
| `env` | object | No | `{}` | Variables de entorno adicionales fusionadas en el entorno de ejecucion sanitizado |
| `cwd` | string | No | directorio workspace | Directorio de trabajo para el proceso generado |
| `timeout_ms` | number | No | `30000` | Tiempo maximo de ejecucion en milisegundos. El proceso se mata (SIGKILL) si excede este limite |
| `stdin_json` | bool | No | `false` | Cuando es `true`, el payload JSON completo del evento se canaliza al proceso via stdin |

### Entrega de payload

Las acciones de hook reciben el payload del evento a traves de tres canales simultaneamente:

1. **Variable de entorno** (`ZERO_HOOK_PAYLOAD`) -- cadena JSON del payload (limite de 8 KB)
2. **Archivo temporal** (`ZERO_HOOK_PAYLOAD_FILE`) -- sin limite de tamano
3. **Entrada estandar** (stdin) -- cuando `stdin_json` es `true`

### Hooks de plugins WASM

Los plugins WASM pueden suscribirse a eventos de hook exportando la funcion `on-event` definida en la interfaz WIT de PRX. Los plugins declaran que eventos quieren recibir en su manifiesto `plugin.toml`.

### Integracion con bus de eventos

Cada evento de hook se publica automaticamente al bus de eventos interno en el topico `prx.lifecycle.<evento>`. Esto ocurre independientemente de si hay hooks de shell o WASM configurados.

### API HTTP

Los hooks pueden gestionarse programaticamente a traves de la API HTTP con endpoints para listar, crear, actualizar, eliminar y alternar hooks.

### Seguridad

- **Variables de entorno bloqueadas**: `LD_PRELOAD`, `LD_LIBRARY_PATH`, `DYLD_INSERT_LIBRARIES`, `PATH`, `HOME` se eliminan del entorno de ejecucion de hooks
- **Validacion de entrada**: Rechazo de bytes nulos, rechazo de metacaracteres de shell en el campo `command`
- **Aplicacion de timeout**: Cada proceso de hook esta sujeto al `timeout_ms` configurado
- **Aislamiento de recursos**: Los procesos de hook heredan las mismas restricciones de cgroup y namespace que las ejecuciones de herramientas shell

### Relacionado

- [Ejecucion shell](/es/prx/tools/#shell) -- herramienta shell que los hooks a menudo envuelven
- [Integracion MCP](#mcp) -- protocolo de herramientas externo que emite eventos `tool_call`
- [Plugins](/es/prx/plugins/) -- sistema de plugins WASM incluyendo capacidades de hook
- [Observabilidad](/es/prx/observability/) -- metricas y rastreo que complementan los hooks
- [Seguridad](/es/prx/security/) -- sandbox y motor de politicas que gobierna la ejecucion de hooks
