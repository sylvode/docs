---
title: Vision general de herramientas
description: PRX proporciona mas de 46 herramientas integradas organizadas en 12 categorias. Las herramientas son capacidades que el agente puede invocar durante bucles agenticos para interactuar con el SO, la red, la memoria y servicios externos.
---
# Vision general de herramientas

Las herramientas son las capacidades que un agente PRX puede invocar durante su bucle de razonamiento. Cuando el LLM decide que necesita realizar una accion -- ejecutar un comando, leer un archivo, buscar en la web, almacenar un recuerdo -- llama a una herramienta por nombre con argumentos JSON estructurados. PRX ejecuta la herramienta, aplica politicas de seguridad y devuelve el resultado al LLM para el siguiente paso de razonamiento.

PRX incluye **mas de 46 herramientas integradas** en 12 categorias, desde E/S basica de archivos hasta automatizacion de navegador, delegacion multi-agente e integracion del protocolo MCP.

## Arquitectura de herramientas

Cada herramienta implementa el trait `Tool`:

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

Cada herramienta proporciona un JSON Schema para sus parametros, que se envia al LLM como definicion de funcion. El LLM genera llamadas estructuradas y PRX valida los argumentos contra el schema antes de la ejecucion.

## Registro de herramientas: `default_tools()` vs `all_tools()`

PRX usa un sistema de registro de dos niveles:

### `default_tools()` -- Nucleo minimo (3 herramientas)

El conjunto minimo de herramientas para agentes ligeros o restringidos. Siempre disponible, sin configuracion adicional requerida:

| Herramienta | Descripcion |
|------------|-------------|
| `shell` | Ejecucion de comandos de shell con aislamiento sandbox |
| `file_read` | Leer contenido de archivos (con reconocimiento de ACL) |
| `file_write` | Escribir contenido de archivos |

### `all_tools()` -- Registro completo (46+ herramientas)

El conjunto completo de herramientas, ensamblado basandose en tu configuracion. Las herramientas se registran condicionalmente dependiendo de que caracteristicas estan habilitadas:

- **Siempre registradas**: herramientas core, memoria, cron, programacion, git, vision, nodos, pushover, canvas, config proxy, schema
- **Condicionalmente registradas**: navegador (requiere `browser.enabled`), solicitudes HTTP (requiere `http_request.enabled`), busqueda web (requiere `web_search.enabled`), web fetch (requiere `web_search.fetch_enabled` + `browser.allowed_domains`), MCP (requiere `mcp.enabled`), Composio (requiere clave API), delegate/agents_list (requiere definiciones de agentes)

## Referencia por categoria

### Core (3 herramientas) -- Siempre disponibles

Las herramientas fundamentales presentes tanto en `default_tools()` como en `all_tools()`.

| Herramienta | Descripcion |
|------------|-------------|
| `shell` | Ejecutar comandos de shell con aislamiento sandbox configurable (Landlock/Firejail/Bubblewrap/Docker). Timeout de 60s, limite de salida de 1MB, entorno sanitizado. |
| `file_read` | Leer contenido de archivos con validacion de ruta. Cuando la ACL de memoria esta habilitada, bloquea acceso a archivos markdown de memoria para aplicar control de acceso. |
| `file_write` | Escribir contenido en archivos. Sujeto a verificaciones de politica de seguridad. |

### Memoria (5 herramientas)

Operaciones de memoria a largo plazo para almacenar, recuperar y gestionar el conocimiento persistente del agente.

| Herramienta | Descripcion |
|------------|-------------|
| `memory_store` | Almacenar hechos, preferencias o notas en memoria a largo plazo. Soporta categorias: `core` (permanente), `daily` (sesion), `conversation` (contexto de chat) o personalizada. |
| `memory_forget` | Eliminar entradas especificas de la memoria a largo plazo. |
| `memory_get` | Recuperar una entrada de memoria especifica por clave. Con reconocimiento de ACL cuando esta habilitada. |
| `memory_recall` | Recordar memorias por palabra clave o similitud semantica. Deshabilitada cuando la ACL de memoria esta habilitada. |
| `memory_search` | Busqueda de texto completo y vectorial en entradas de memoria. Con reconocimiento de ACL cuando esta habilitada. |

### Cron / Programacion (9 herramientas)

Automatizacion de tareas basada en tiempo y el motor de programacion Xin.

| Herramienta | Descripcion |
|------------|-------------|
| `cron` | Punto de entrada cron heredado -- crear o gestionar tareas programadas. |
| `cron_add` | Agregar un nuevo trabajo cron con expresion cron, comando y descripcion opcional. |
| `cron_list` | Listar todos los trabajos cron registrados con sus horarios y estado. |
| `cron_remove` | Eliminar un trabajo cron por ID. |
| `cron_update` | Actualizar el horario, comando o configuracion de un trabajo cron existente. |
| `cron_run` | Disparar manualmente un trabajo cron inmediatamente. |
| `cron_runs` | Ver historial de ejecucion y registros de ejecuciones de trabajos cron. |
| `schedule` | Programar una tarea unica o recurrente con expresiones de tiempo en lenguaje natural. |
| `xin` | El motor de programacion Xin -- programacion avanzada de tareas con cadenas de dependencia y ejecucion condicional. |

### Navegador / Vision (5 herramientas)

Automatizacion web y procesamiento de imagenes. Las herramientas de navegador requieren `[browser] enabled = true`.

| Herramienta | Descripcion |
|------------|-------------|
| `browser` | Automatizacion completa de navegador con backends intercambiables (CLI agent-browser, Rust nativo, sidecar computer-use). Soporta navegacion, llenado de formularios, clics, capturas de pantalla y acciones a nivel de SO. |
| `browser_open` | Apertura simple de URL en el navegador. Restringida por dominio via `browser.allowed_domains`. |
| `screenshot` | Capturar capturas de pantalla de la pantalla actual o ventanas especificas. |
| `image` | Procesar y transformar imagenes (redimensionar, recortar, convertir formatos). |
| `image_info` | Extraer metadatos y dimensiones de archivos de imagen. |

### Red (4 herramientas)

Solicitudes HTTP, busqueda web, web fetch e integracion del protocolo MCP.

| Herramienta | Descripcion |
|------------|-------------|
| `http_request` | Realizar solicitudes HTTP a APIs. Denegar por defecto: solo los `allowed_domains` son alcanzables. Timeout y tamano maximo de respuesta configurables. |
| `web_search_tool` | Buscar en la web via DuckDuckGo (gratis, sin clave) o Brave Search (requiere clave API). |
| `web_fetch` | Obtener y extraer contenido de paginas web. Requiere `web_search.fetch_enabled` y `browser.allowed_domains` configurados. |
| `mcp` | Cliente del Model Context Protocol -- conectar a servidores MCP externos (transportes stdio o HTTP) e invocar sus herramientas. Soporta descubrimiento local de `mcp.json` en el espacio de trabajo. |

### Mensajeria (2 herramientas)

Enviar mensajes de vuelta a traves de canales de comunicacion.

| Herramienta | Descripcion |
|------------|-------------|
| `message_send` | Enviar un mensaje (texto, multimedia, voz) a cualquier canal configurado y destinatario. Enruta automaticamente al canal activo. |
| `gateway` | Acceso de bajo nivel al gateway para enviar mensajes sin procesar a traves del gateway HTTP/WebSocket Axum. |

### Sesiones / Agentes (8 herramientas)

Orquestacion multi-agente: generar sub-agentes, delegar tareas y gestionar sesiones concurrentes.

| Herramienta | Descripcion |
|------------|-------------|
| `sessions_spawn` | Generar un sub-agente asincrono que se ejecuta en segundo plano. Retorna inmediatamente con un ID de ejecucion; el resultado se anuncia automaticamente al completarse. Soporta acciones `history` y `steer`. |
| `sessions_send` | Enviar un mensaje a una sesion de sub-agente en ejecucion. |
| `sessions_list` | Listar todas las sesiones activas de sub-agentes con estado. |
| `sessions_history` | Ver el registro de conversacion de una ejecucion de sub-agente. |
| `session_status` | Verificar el estado de una sesion especifica. |
| `subagents` | Gestionar el pool de sub-agentes -- listar, detener o inspeccionar sub-agentes. |
| `agents_list` | Listar todos los agentes delegados configurados con sus modelos y capacidades. Solo registrada cuando se definen agentes en la configuracion. |
| `delegate` | Delegar una tarea a un agente con nombre con su propio proveedor, modelo y conjunto de herramientas. Soporta credenciales de respaldo y bucles agenticos aislados. |

### Dispositivos remotos (2 herramientas)

Interactuar con nodos remotos y notificaciones push.

| Herramienta | Descripcion |
|------------|-------------|
| `nodes` | Gestionar y comunicarse con nodos PRX remotos en un despliegue distribuido. |
| `pushover` | Enviar notificaciones push via el servicio Pushover. |

### Git (1 herramienta)

Operaciones de control de versiones.

| Herramienta | Descripcion |
|------------|-------------|
| `git_operations` | Realizar operaciones Git (status, diff, commit, push, pull, log, branch) en el repositorio del espacio de trabajo. |

### Configuracion (2 herramientas)

Gestion de configuracion en tiempo de ejecucion.

| Herramienta | Descripcion |
|------------|-------------|
| `config_reload` | Recargar en caliente el archivo de configuracion PRX sin reiniciar el proceso. |
| `proxy_config` | Ver y modificar la configuracion de proxy/red en tiempo de ejecucion. |

### Integracion de terceros (1 herramienta)

Conectores de plataformas externas.

| Herramienta | Descripcion |
|------------|-------------|
| `composio` | Conectar a mas de 250 aplicaciones y servicios via la plataforma Composio. Requiere una clave API de Composio. |

### Renderizado (2 herramientas)

Generacion de contenido y formateo de salida.

| Herramienta | Descripcion |
|------------|-------------|
| `canvas` | Renderizar contenido estructurado (tablas, graficos, diagramas) para salida visual. |
| `tts` | Texto a voz -- convertir texto en un mensaje de voz y enviarlo a la conversacion actual. Maneja generacion de MP3, conversion a M4A y entrega automaticamente. |

### Admin (1 herramienta)

Schema interno y diagnosticos.

| Herramienta | Descripcion |
|------------|-------------|
| `schema` | Limpieza y normalizacion de JSON Schema para compatibilidad LLM entre proveedores. Resuelve `$ref`, aplana uniones, elimina palabras clave no soportadas. |

## Matriz completa de herramientas

| Herramienta | Categoria | Por defecto | Condicion |
|------------|-----------|-------------|-----------|
| `shell` | Core | Si | Siempre |
| `file_read` | Core | Si | Siempre |
| `file_write` | Core | Si | Siempre |
| `memory_store` | Memoria | -- | `all_tools()` |
| `memory_forget` | Memoria | -- | `all_tools()` |
| `memory_get` | Memoria | -- | `all_tools()` |
| `memory_recall` | Memoria | -- | `all_tools()`, deshabilitada cuando `memory.acl_enabled = true` |
| `memory_search` | Memoria | -- | `all_tools()` |
| `cron` | Cron | -- | `all_tools()` |
| `cron_add` | Cron | -- | `all_tools()` |
| `cron_list` | Cron | -- | `all_tools()` |
| `cron_remove` | Cron | -- | `all_tools()` |
| `cron_update` | Cron | -- | `all_tools()` |
| `cron_run` | Cron | -- | `all_tools()` |
| `cron_runs` | Cron | -- | `all_tools()` |
| `schedule` | Programacion | -- | `all_tools()` |
| `xin` | Programacion | -- | `all_tools()` |
| `browser` | Navegador | -- | `browser.enabled = true` |
| `browser_open` | Navegador | -- | `browser.enabled = true` |
| `screenshot` | Vision | -- | `all_tools()` |
| `image` | Vision | -- | `all_tools()` (implicito, via ImageTool) |
| `image_info` | Vision | -- | `all_tools()` |
| `http_request` | Red | -- | `http_request.enabled = true` |
| `web_search_tool` | Red | -- | `web_search.enabled = true` |
| `web_fetch` | Red | -- | `web_search.fetch_enabled = true` + `browser.allowed_domains` |
| `mcp` | Red | -- | `mcp.enabled = true` + servidores definidos |
| `message_send` | Mensajeria | -- | Canal activo (registrada a nivel de gateway) |
| `gateway` | Mensajeria | -- | `all_tools()` |
| `sessions_spawn` | Sesiones | -- | `all_tools()` |
| `sessions_send` | Sesiones | -- | `all_tools()` |
| `sessions_list` | Sesiones | -- | `all_tools()` |
| `sessions_history` | Sesiones | -- | `all_tools()` |
| `session_status` | Sesiones | -- | `all_tools()` |
| `subagents` | Sesiones | -- | `all_tools()` |
| `agents_list` | Agentes | -- | Secciones `[agents.*]` definidas |
| `delegate` | Agentes | -- | Secciones `[agents.*]` definidas |
| `nodes` | Remoto | -- | `all_tools()` |
| `pushover` | Remoto | -- | `all_tools()` |
| `git_operations` | Git | -- | `all_tools()` |
| `config_reload` | Config | -- | `all_tools()` |
| `proxy_config` | Config | -- | `all_tools()` |
| `composio` | Terceros | -- | `composio.api_key` configurada |
| `canvas` | Renderizado | -- | `all_tools()` |
| `tts` | Renderizado | -- | Canal activo (registrada a nivel de gateway) |
| `schema` | Admin | -- | Interno (modulo de normalizacion de schema) |

## Habilitar y deshabilitar herramientas

### Herramientas con gate de caracteristica

Muchas herramientas se habilitan a traves de sus secciones de configuracion respectivas. Agrega estas a tu `config.toml`:

```toml
# -- Herramientas de navegador ----------------------------------------
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# -- Herramienta de solicitud HTTP ------------------------------------
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# -- Herramienta de busqueda web --------------------------------------
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (gratis) o "brave" (requiere clave API)
# brave_api_key = "..."
max_results = 5
timeout_secs = 10

# Tambien habilitar web_fetch para extraccion de contenido de paginas:
fetch_enabled = true
fetch_max_chars = 50000

# -- Integracion Composio ---------------------------------------------
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### Pipeline de politica de herramientas

Para control granular, usa la seccion `[security.tool_policy]` para permitir, denegar o supervisar herramientas individuales o grupos:

```toml
[security.tool_policy]
# Politica por defecto: "allow", "deny" o "supervised"
default = "allow"

# Politicas a nivel de grupo
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# Sobreescrituras por herramienta (mayor prioridad)
[security.tool_policy.tools]
shell = "supervised"     # Requiere aprobacion antes de la ejecucion
gateway = "allow"
composio = "deny"        # Deshabilitar Composio incluso si la clave API esta configurada
```

Orden de resolucion de politica (mayor prioridad primero):
1. Politica por herramienta (`security.tool_policy.tools.<nombre>`)
2. Politica de grupo (`security.tool_policy.groups.<grupo>`)
3. Politica por defecto (`security.tool_policy.default`)

### Restricciones de herramientas para agentes delegados

Al configurar agentes delegados, puedes restringir a que herramientas pueden acceder:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]
```

## Integracion de herramientas MCP

PRX implementa el cliente del Model Context Protocol (MCP), permitiendole conectar a servidores MCP externos y exponer sus herramientas al agente.

### Configuracion

Define servidores MCP en `config.toml`:

```toml
[mcp]
enabled = true

[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_..." }

[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"
```

### `mcp.json` local del espacio de trabajo

PRX tambien descubre servidores MCP desde un archivo `mcp.json` local del espacio de trabajo, siguiendo el mismo formato que VS Code y Claude Desktop:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

Los comandos en `mcp.json` estan restringidos a una lista blanca de lanzadores seguros: `npx`, `node`, `python`, `python3`, `uvx`, `uv`, `deno`, `bun`, `docker`, `cargo`, `go`, `ruby`, `php`, `dotnet`, `java`.

### Descubrimiento dinamico de herramientas

Las herramientas MCP se descubren en tiempo de ejecucion via el metodo de protocolo `tools/list`. Las herramientas de cada servidor MCP tienen namespace y se exponen al LLM como funciones invocables. La herramienta `mcp` soporta un hook `refresh()` que re-descubre herramientas antes de cada turno del agente.

Las variables de entorno peligrosas (`LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `NODE_OPTIONS`, `PYTHONPATH`, etc.) se eliminan automaticamente de los procesos del servidor MCP.

## Seguridad: Sandbox y ACL

### Sandboxing de herramientas

La herramienta `shell` ejecuta comandos dentro de un sandbox configurable. PRX soporta 4 backends de sandbox mas un fallback sin operacion:

```toml
[security.sandbox]
enabled = true           # None = auto-detectar, true/false = explicito
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# Argumentos personalizados de Firejail (cuando backend = "firejail")
firejail_args = ["--net=none", "--noroot"]
```

| Backend | Plataforma | Nivel de aislamiento | Notas |
|---------|-----------|---------------------|-------|
| Landlock | Linux (LSM del kernel) | Sistema de archivos | Nativo del kernel, sin dependencias extra |
| Firejail | Linux | Completo (red, sistema de archivos, PID) | Espacio de usuario, ampliamente disponible |
| Bubblewrap | Linux, macOS | Basado en namespaces | Namespaces de usuario, ligero |
| Docker | Cualquiera | Contenedor | Aislamiento completo de contenedor |
| None | Cualquiera | Solo capa de aplicacion | Sin aislamiento a nivel de SO |

El modo auto-detectar (`backend = "auto"`) busca backends disponibles en orden: Landlock, Firejail, Bubblewrap, Docker, y luego recurre a None con una advertencia.

### Sanitizacion del entorno shell

La herramienta `shell` solo pasa una lista blanca estricta de variables de entorno a los procesos hijo: `PATH`, `HOME`, `TERM`, `LANG`, `LC_ALL`, `LC_CTYPE`, `USER`, `SHELL`, `TMPDIR`. Las claves API, tokens y secretos nunca se exponen.

### ACL de memoria

Cuando `memory.acl_enabled = true`, el control de acceso se aplica en las operaciones de memoria:

- `file_read` bloquea el acceso a archivos markdown de memoria
- `memory_recall` se deshabilita completamente (se elimina del registro de herramientas)
- `memory_get` y `memory_search` aplican restricciones de acceso por principal

### Politica de seguridad

Cada llamada a herramienta pasa por la capa `SecurityPolicy` antes de la ejecucion. El motor de politicas puede:

- Bloquear operaciones basandose en reglas de politica de herramientas
- Requerir aprobacion del supervisor para herramientas `supervised`
- Auditar todas las invocaciones de herramientas
- Aplicar limites de tasa y restricciones de recursos

```toml
[security.resources]
max_memory_mb = 512
max_cpu_percent = 80
max_open_files = 256
```

## Extender: Escribir herramientas personalizadas

Para agregar una nueva herramienta:

1. Crear un nuevo modulo en `src/tools/` implementando el trait `Tool`
2. Registrarlo en `all_tools_with_runtime_ext()` en `src/tools/mod.rs`
3. Agregar las entradas `pub mod` y `pub use` en `mod.rs`

Ejemplo:

```rust
use super::traits::{Tool, ToolResult};
use async_trait::async_trait;
use serde_json::json;

pub struct MyTool { /* ... */ }

#[async_trait]
impl Tool for MyTool {
    fn name(&self) -> &str { "my_tool" }

    fn description(&self) -> &str {
        "Does something useful."
    }

    fn parameters_schema(&self) -> serde_json::Value {
        json!({
            "type": "object",
            "properties": {
                "input": { "type": "string", "description": "The input value" }
            },
            "required": ["input"]
        })
    }

    async fn execute(&self, args: serde_json::Value) -> anyhow::Result<ToolResult> {
        let input = args["input"].as_str().unwrap_or_default();
        Ok(ToolResult {
            success: true,
            output: format!("Processed: {input}"),
            error: None,
        })
    }
}
```

Consulta la seccion 7.3 de `AGENTS.md` para la guia completa de cambios.

---

## Ejecucion shell {#shell}

La herramienta `shell` es una de las tres herramientas core en PRX, disponible tanto en los registros `default_tools()` como `all_tools()`. Proporciona ejecucion de comandos a nivel de SO dentro de un sandbox configurable, asegurando que los comandos iniciados por el agente se ejecuten bajo aislamiento estricto, limites de tiempo y restricciones de salida.

### Backends de sandbox

| Backend | Plataforma | Nivel de aislamiento | Sobrecarga | Notas |
|---------|-----------|---------------------|-----------|-------|
| **Landlock** | Linux (5.13+) | LSM de sistema de archivos | Minima | Nativo del kernel, sin dependencias extra |
| **Firejail** | Linux | Completo (red, sistema de archivos, PID) | Baja | Sandbox de espacio de usuario |
| **Bubblewrap** | Linux, macOS | Basado en namespaces | Baja | Namespaces de usuario, ligero |
| **Docker** | Cualquiera | Contenedor completo | Alta | Maximo aislamiento pero mayor latencia |
| **None** | Cualquiera | Solo capa de aplicacion | Ninguna | Sin aislamiento a nivel de SO |

### Sanitizacion de entorno

La herramienta shell solo pasa una lista blanca estricta de variables de entorno a los procesos hijo: `PATH`, `HOME`, `TERM`, `LANG`, `LC_ALL`, `LC_CTYPE`, `USER`, `SHELL`, `TMPDIR`. Las claves API, tokens y secretos nunca se exponen.

### Limites de recursos

| Limite | Por defecto | Configurable | Descripcion |
|--------|-------------|-------------|-------------|
| Timeout | 60 segundos | `security.resources.max_cpu_time_seconds` | Tiempo maximo de reloj de pared por comando |
| Tamano de salida | 1 MB | -- | Maximo stdout + stderr combinados |
| Memoria | 512 MB | `security.resources.max_memory_mb` | Uso maximo de memoria por comando |
| Subprocesos | 10 | `security.resources.max_subprocesses` | Maximo de procesos hijo generados |

### Seguridad

- **Aislamiento sandbox**: Los comandos se ejecutan dentro del backend de sandbox configurado
- **Sanitizacion de entorno**: Solo 9 variables de entorno de la lista blanca se pasan a procesos hijo
- **Motor de politicas**: Cada invocacion de shell pasa por el motor de politicas de seguridad antes de la ejecucion
- **Registro de auditoria**: Todos los comandos shell y sus resultados se registran en el log de auditoria
- **Modo supervisado**: La herramienta shell puede marcarse como `supervised` en la politica de herramientas
- **Limites de recursos**: Limites estrictos en timeout, memoria, tamano de salida y conteo de subprocesos

#### Mitigacion de amenazas

La herramienta shell es el vector principal para ataques de inyeccion de prompts. PRX mitiga esto a traves de: confinamiento sandbox, eliminacion de entorno, modo de supervision y registro de auditoria.

### Relacionado

- [Sandbox de seguridad](/es/prx/security/#sandbox) -- documentacion detallada del backend de sandbox
- [Motor de politicas](/es/prx/security/policy-engine) -- reglas de control de acceso a herramientas
- [Referencia de configuracion](/es/prx/config/reference) -- campos `security.sandbox` y `security.resources`
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Operaciones de archivo {#file-operations}

PRX proporciona dos herramientas core de operaciones de archivo -- `file_read` y `file_write` -- que forman parte del conjunto minimo `default_tools()`. Estas herramientas estan siempre disponibles, no requieren configuracion adicional y son la base de la capacidad del agente para interactuar con el sistema de archivos local.

Ambas herramientas estan sujetas al motor de politicas de seguridad. La validacion de ruta asegura que el agente solo pueda acceder a archivos dentro de directorios permitidos. Cuando la ACL de memoria esta habilitada, `file_read` adicionalmente bloquea el acceso a archivos markdown de memoria para prevenir que el agente eluda el control de acceso leyendo el almacenamiento de memoria directamente.

A diferencia de la herramienta `shell`, las operaciones de archivo no generan procesos externos. Estan implementadas como operaciones de E/S directas de Rust dentro del proceso PRX, haciendolas mas rapidas y faciles de auditar que comandos shell equivalentes como `cat` o `echo >`.

### Configuracion

Las operaciones de archivo no tienen una seccion de configuracion dedicada. Su comportamiento se controla a traves del motor de politicas de seguridad y la configuracion de ACL de memoria:

```toml
# La ACL de memoria afecta el comportamiento de file_read
[memory]
acl_enabled = false    # Cuando es true, file_read bloquea acceso a archivos de memoria

# La politica de seguridad puede restringir rutas de acceso a archivos
[security.tool_policy.tools]
file_read = "allow"    # "allow" | "deny" | "supervised"
file_write = "allow"

# Reglas de politica basadas en ruta
[[security.policy.rules]]
name = "allow-workspace-read"
action = "allow"
tools = ["file_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "allow-workspace-write"
action = "allow"
tools = ["file_write"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-paths"
action = "deny"
tools = ["file_read", "file_write"]
paths = ["/etc/shadow", "/root/**", "**/.ssh/**", "**/.env"]
```

### Uso

#### file_read

La herramienta `file_read` lee el contenido de archivos y los devuelve como cadena.

```json
{
  "name": "file_read",
  "arguments": {
    "path": "/home/user/project/src/main.rs"
  }
}
```

#### file_write

La herramienta `file_write` escribe contenido en un archivo, creandolo si no existe o sobrescribiendo su contenido si existe.

```json
{
  "name": "file_write",
  "arguments": {
    "path": "/home/user/project/src/config.toml",
    "content": "[server]\nport = 8080\nhost = \"0.0.0.0\"\n"
  }
}
```

### Parametros

#### Parametros de file_read

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `path` | `string` | Si | -- | Ruta absoluta o relativa al archivo a leer |

#### Parametros de file_write

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `path` | `string` | Si | -- | Ruta absoluta o relativa al archivo a escribir |
| `content` | `string` | Si | -- | El contenido a escribir en el archivo |

### Validacion de ruta

Ambas herramientas realizan validacion de ruta antes de ejecutar la operacion de E/S:

1. **Normalizacion de ruta** -- las rutas relativas se resuelven contra el directorio de trabajo actual. Los enlaces simbolicos se resuelven para detectar travesia de ruta.
2. **Verificacion de politica** -- la ruta resuelta se verifica contra las reglas de politica de seguridad.
3. **Bloqueo de rutas especiales** -- ciertas rutas se bloquean siempre independientemente de la politica:
   - `/proc/`, `/sys/` (interfaces del kernel Linux)
   - Archivos de dispositivo en `/dev/` (excepto `/dev/null`, `/dev/urandom`)
   - Archivos de almacenamiento de memoria cuando `memory.acl_enabled = true`

### Aplicacion de ACL de memoria

Cuando `memory.acl_enabled = true`, la herramienta `file_read` aplica restricciones adicionales:

- **Archivos de memoria bloqueados**: `file_read` rechaza leer archivos markdown almacenados en el directorio de memoria
- **memory_recall deshabilitado**: La herramienta `memory_recall` se elimina completamente del registro de herramientas cuando ACL esta habilitada
- **Acceso dirigido solamente**: El agente debe usar `memory_get` o `memory_search` con verificaciones ACL apropiadas para acceder al contenido de memoria

### Seguridad

#### Integracion con motor de politicas

Cada llamada a `file_read` y `file_write` pasa por el motor de politicas de seguridad antes de la ejecucion.

#### Registro de auditoria

Cuando el registro de auditoria esta habilitado, cada operacion de archivo se registra con marca de tiempo, nombre de herramienta, ruta de archivo resuelta, estado de exito/fallo y motivo de error (si fue denegado o fallo).

#### Proteccion de archivos sensibles

La politica de seguridad por defecto bloquea acceso a rutas sensibles comunes: claves SSH (`~/.ssh/`), archivos de entorno (`.env`), credenciales Git, historial de shell y archivos de contrasenas del sistema.

#### Manejo de archivos binarios

La herramienta `file_read` lee archivos como cadenas UTF-8. Los archivos binarios produciran salida ilegible o errores de codificacion. Se espera que el agente use la herramienta `shell` con comandos apropiados para inspeccion de archivos binarios.

### Relacionado

- [Ejecucion shell](#shell) -- herramienta de ejecucion de comandos (alternativa para archivos binarios)
- [Herramientas de memoria](#memory) -- acceso controlado a memoria con ACL
- [Motor de politicas](/es/prx/security/policy-engine) -- reglas de control de acceso basadas en ruta
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Operaciones Git {#git}

La herramienta `git_operations` proporciona a los agentes PRX capacidades de control de versiones a traves de una interfaz unificada. En lugar de requerir que el agente invoque comandos `git` a traves de la herramienta shell (que esta sujeta a restricciones de sandbox), `git_operations` ofrece una API estructurada y segura para los flujos de trabajo Git mas comunes: verificar estado, ver diffs, crear commits, push, pull, ver historial y gestionar ramas.

La herramienta opera en el repositorio del espacio de trabajo, que es tipicamente el directorio del proyecto donde el agente esta trabajando. Esta registrada en el registro `all_tools()` y siempre esta disponible cuando el agente se ejecuta con el conjunto completo de herramientas.

### Configuracion

```toml
# Politica de herramienta para operaciones git
[security.tool_policy.tools]
git_operations = "allow"    # "allow" | "deny" | "supervised"
```

### Uso

La herramienta `git_operations` acepta un parametro `operation` que especifica la accion Git a realizar:

#### status

Verificar el estado actual del repositorio (archivos staged, unstaged, sin rastrear).

#### diff

Ver cambios en el arbol de trabajo o entre commits.

#### commit

Crear un commit con un mensaje.

#### push

Enviar commits al repositorio remoto.

#### pull

Traer cambios del repositorio remoto.

#### log

Ver historial de commits.

#### branch

Listar, crear o cambiar ramas.

### Parametros

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `operation` | `string` | Si | -- | Operacion Git: `"status"`, `"diff"`, `"commit"`, `"push"`, `"pull"`, `"log"`, `"branch"` |
| `message` | `string` | Condicional | -- | Mensaje de commit (requerido para operacion `"commit"`) |
| `args` | `array` | No | `[]` | Argumentos adicionales pasados al comando Git |

### Seguridad

#### Comparado con shell

Usar `git_operations` en lugar de ejecutar `git` a traves de la herramienta `shell` proporciona varias ventajas de seguridad:

- **Validacion de argumentos**: Los parametros se validan antes de la ejecucion, previniendo ataques de inyeccion
- **Salida estructurada**: Los resultados se analizan y devuelven en formato predecible
- **Sin expansion de shell**: Los argumentos se pasan directamente a Git sin interpretacion del shell
- **Politica granular**: `git_operations` puede ser permitida mientras `shell` es denegada o supervisada

#### Proteccion contra operaciones destructivas

La herramienta incluye salvaguardas contra operaciones destructivas comunes:

- **Force push**: Los argumentos `--force` y `--force-with-lease` se registran con advertencias
- **Eliminacion de rama**: Las operaciones `-D` (eliminacion forzada) se marcan en el registro de auditoria
- **Operaciones de reset**: Los resets duros no se exponen directamente a traves de la herramienta

### Relacionado

- [Ejecucion shell](#shell) -- alternativa para comandos Git avanzados
- [Operaciones de archivo](#file-operations) -- leer/escribir archivos en el repositorio
- [Sesiones y agentes](#sessions) -- delegar tareas Git a agentes especializados
- [Motor de politicas](/es/prx/security/policy-engine) -- control de acceso para operaciones Git
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Herramientas de memoria {#memory}

PRX proporciona cinco herramientas de memoria que dan a los agentes la capacidad de persistir conocimiento entre conversaciones, recordar contexto relevante y gestionar su almacen de memoria a largo plazo.

El sistema de memoria soporta tres categorias integradas -- `core` (hechos permanentes), `daily` (notas de sesion) y `conversation` (contexto de chat) -- mas categorias personalizadas definidas por el usuario. Cada herramienta tiene reconocimiento de ACL: cuando el control de acceso a memoria esta habilitado, las operaciones se restringen basandose en reglas de acceso por principal.

### Configuracion

```toml
[memory]
backend = "sqlite"              # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
auto_save = true                # Auto-guardar entrada de conversacion en memoria
acl_enabled = false             # Habilitar listas de control de acceso
max_recall_items = 20           # Maximo de items devueltos por recall/search
recall_relevance_threshold = 0.3  # Puntuacion minima de relevancia para recall
```

### Referencia de herramientas

#### memory_store

Almacena un hecho, preferencia, nota o pieza de conocimiento en memoria a largo plazo.

#### memory_forget

Elimina una entrada especifica de la memoria a largo plazo por clave.

#### memory_get

Recupera una entrada de memoria especifica por su clave exacta. Con reconocimiento de ACL cuando esta habilitada.

#### memory_recall

Recuerda memorias por palabra clave o similitud semantica. Esta herramienta se **deshabilita completamente** cuando `memory.acl_enabled = true`.

#### memory_search

Busqueda de texto completo y vectorial en todas las entradas de memoria. A diferencia de `memory_recall`, permanece disponible cuando ACL esta habilitada, pero aplica restricciones de acceso por principal en los resultados.

### Seguridad

#### Aplicacion de ACL

Cuando `memory.acl_enabled = true`:

| Herramienta | Comportamiento ACL |
|------------|-------------------|
| `memory_store` | Almacena entradas con la propiedad del principal actual |
| `memory_forget` | Solo permite olvidar entradas propiedad del principal actual |
| `memory_get` | Solo devuelve entradas a las que el principal actual tiene acceso |
| `memory_recall` | **Completamente deshabilitada** (eliminada del registro de herramientas) |
| `memory_search` | Solo devuelve entradas a las que el principal actual tiene acceso |

### Relacionado

- [Sistema de memoria](/es/prx/memory/) -- arquitectura y backends de almacenamiento
- [Backend Markdown](/es/prx/memory/#markdown) -- almacenamiento de memoria basado en archivos
- [Backend SQLite](/es/prx/memory/#sqlite) -- almacenamiento en base de datos local
- [Backend PostgreSQL](/es/prx/memory/#postgres) -- almacenamiento en base de datos remota
- [Embeddings](/es/prx/memory/retrieval#embeddings) -- configuracion de busqueda vectorial
- [Higiene de memoria](/es/prx/memory/retrieval#hygiene) -- limpieza automatica y archivado
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Sesiones y agentes {#sessions}

PRX proporciona ocho herramientas para orquestacion multi-agente, permitiendo a un agente padre generar agentes hijo, delegar tareas a agentes especializados y gestionar sesiones concurrentes. Esta es la base de la arquitectura de descomposicion de tareas en paralelo de PRX.

### Configuracion

```toml
[agent.subagents]
max_concurrent = 4          # Maximo de sub-agentes simultaneos
max_depth = 3               # Profundidad maxima de anidamiento
max_total_spawns = 20       # Presupuesto total de generacion por sesion raiz
child_timeout_secs = 300    # Timeout para ejecucion individual de hijos
```

#### Definiciones de agentes delegados

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant. Find accurate, up-to-date information."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

[agents.coder]
provider = "openai"
model = "gpt-4o"
system_prompt = "You are a code generation specialist. Write clean, well-tested code."
agentic = true
max_iterations = 15
allowed_tools = ["shell", "file_read", "file_write", "git_operations"]
```

### Referencia de herramientas

#### sessions_spawn

Genera un sub-agente asincrono que se ejecuta en segundo plano. Retorna inmediatamente con un ID de ejecucion.

#### sessions_send

Envia un mensaje a una sesion de sub-agente en ejecucion.

#### sessions_list

Lista todas las sesiones activas de sub-agentes con su estado.

#### sessions_history

Ve el registro de conversacion de una ejecucion de sub-agente.

#### session_status

Verifica el estado de una sesion especifica.

#### subagents

Gestiona el pool de sub-agentes -- listar, detener o inspeccionar sub-agentes en ejecucion.

#### agents_list

Lista todos los agentes delegados configurados con sus modelos y capacidades.

#### delegate

Delega una tarea a un agente con nombre con su propio proveedor, modelo y conjunto de herramientas.

### Seguridad

PRX aplica limites estrictos en la generacion de sub-agentes para prevenir agotamiento de recursos: `max_concurrent`, `max_depth`, `max_total_spawns` y `child_timeout_secs`.

Los agentes delegados tienen sus herramientas definidas explicitamente en la configuracion y no pueden acceder a herramientas fuera de su lista `allowed_tools`.

### Relacionado

- [Sub-agentes](/es/prx/agent/runtime#subagents) -- arquitectura de sub-agentes y modelo de generacion
- [Runtime del agente](/es/prx/agent/runtime) -- arquitectura de ejecucion del agente
- [Bucle del agente](/es/prx/agent/runtime#loop) -- ciclo de ejecucion principal
- [Trabajador de sesion](/es/prx/agent/runtime#session-worker) -- aislamiento de proceso para sesiones
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro

---

## Herramientas cron {#cron-tools}

PRX proporciona nueve herramientas para automatizacion de tareas basada en tiempo, abarcando gestion tradicional de trabajos cron y el motor avanzado de programacion Xin. Estas herramientas permiten al agente crear tareas programadas, inspeccionar el historial de trabajos, disparar ejecuciones manuales y orquestar operaciones en segundo plano con horarios recurrentes.

Las herramientas cron se dividen en dos sistemas: el **subsistema cron** para trabajos programados estandar usando expresiones cron, y el **motor Xin** para programacion avanzada de tareas con cadenas de dependencia, ejecucion condicional e integracion con el pipeline de auto-evolucion.

Todas las herramientas cron y de programacion se registran en el registro `all_tools()` y estan disponibles siempre que el daemon este en ejecucion.

### Configuracion

#### Sistema cron

```toml
[cron]
enabled = true
timezone = "UTC"           # Zona horaria para expresiones cron

# Definir tareas programadas integradas
[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"     # Cada dia a las 09:00 UTC
action = "agent"
prompt = "Generate a daily summary report and send it to the user."

[[cron.tasks]]
name = "memory-cleanup"
schedule = "0 3 * * *"     # Cada dia a las 03:00 UTC
action = "agent"
prompt = "Run memory hygiene: archive old daily entries and compact core memories."

[[cron.tasks]]
name = "repo-check"
schedule = "*/30 * * * *"  # Cada 30 minutos
action = "shell"
command = "cd /home/user/project && git fetch --all"
```

#### Motor Xin

```toml
[xin]
enabled = true
interval_minutes = 5            # Intervalo de tick en minutos (minimo 1)
max_concurrent = 4              # Maximo de ejecuciones concurrentes de tareas por tick
max_tasks = 128                 # Maximo total de tareas en el almacen
stale_timeout_minutes = 60      # Minutos antes de marcar una tarea en ejecucion como obsoleta
builtin_tasks = true            # Auto-registrar tareas integradas del sistema
evolution_integration = false   # Dejar que Xin gestione la programacion de evolucion/aptitud
```

### Referencia de herramientas

#### cron_add

Agrega un nuevo trabajo cron con una expresion cron, comando o prompt, y descripcion opcional.

```json
{
  "name": "cron_add",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 2 * * *",
    "action": "shell",
    "command": "tar czf /tmp/workspace-$(date +%Y%m%d).tar.gz /home/user/workspace",
    "description": "Daily workspace backup at 2 AM"
  }
}
```

| Parametro | Tipo | Requerido | Por defecto | Descripcion |
|-----------|------|-----------|-------------|-------------|
| `name` | `string` | Si | -- | Nombre unico para el trabajo cron |
| `schedule` | `string` | Si | -- | Expresion cron (5 campos: minuto hora dia mes dia_semana) |
| `action` | `string` | Si | -- | Tipo de accion: `"shell"` (ejecutar comando) o `"agent"` (ejecutar prompt de agente) |
| `command` | `string` | Condicional | -- | Comando de shell (requerido cuando `action = "shell"`) |
| `prompt` | `string` | Condicional | -- | Prompt de agente (requerido cuando `action = "agent"`) |
| `description` | `string` | No | -- | Descripcion legible |

#### cron_list

Lista todos los trabajos cron registrados con sus horarios, estado y proxima ejecucion.

#### cron_remove

Elimina un trabajo cron por su nombre o ID.

#### cron_update

Actualiza el horario, comando o configuracion de un trabajo cron existente.

#### cron_run

Dispara manualmente un trabajo cron inmediatamente, fuera de su horario normal.

#### cron_runs

Ve el historial de ejecucion y registros de ejecuciones de trabajos cron.

#### schedule

Programa una tarea unica o recurrente con expresiones de tiempo en lenguaje natural.

```json
{
  "name": "schedule",
  "arguments": {
    "when": "in 30 minutes",
    "action": "agent",
    "prompt": "Check if the deployment completed and report the status."
  }
}
```

#### cron (Heredado)

Punto de entrada cron heredado para compatibilidad retroactiva. Enruta a la herramienta cron apropiada basandose en el argumento de accion.

#### xin

El motor de programacion Xin para automatizacion avanzada de tareas con cadenas de dependencia y ejecucion condicional.

### Formato de expresiones cron

PRX usa expresiones cron estandar de 5 campos:

```
+------------- minuto (0-59)
| +----------- hora (0-23)
| | +--------- dia del mes (1-31)
| | | +------- mes (1-12)
| | | | +----- dia de la semana (0-7, 0 y 7 = Domingo)
| | | | |
* * * * *
```

**Ejemplos:**

| Expresion | Descripcion |
|-----------|-------------|
| `0 9 * * *` | Cada dia a las 9:00 AM |
| `*/15 * * * *` | Cada 15 minutos |
| `0 9 * * 1-5` | Dias laborables a las 9:00 AM |
| `0 0 1 * *` | Primer dia de cada mes a medianoche |
| `30 8,12,18 * * *` | A las 8:30, 12:30 y 18:30 diariamente |

### Motor Xin

El motor Xin es un programador avanzado de tareas que va mas alla del simple temporizador cron:

- **Cadenas de dependencia**: Las tareas pueden depender de la finalizacion exitosa de otras tareas
- **Ejecucion condicional**: Las tareas se ejecutan solo cuando se cumplen las condiciones especificadas
- **Tareas integradas**: Las tareas de mantenimiento del sistema (heartbeat, higiene de memoria, rotacion de logs) se auto-registran cuando `builtin_tasks = true`
- **Integracion de evolucion**: Cuando `evolution_integration = true`, Xin gestiona la programacion de auto-evolucion y verificacion de aptitud
- **Deteccion de obsolescencia**: Las tareas que se ejecutan mas tiempo que `stale_timeout_minutes` se marcan como obsoletas y pueden limpiarse
- **Ejecucion concurrente**: Multiples tareas pueden ejecutarse en paralelo, limitadas por `max_concurrent`

### Seguridad

#### Sandboxing de comandos shell

Los trabajos cron con `action = "shell"` se ejecutan a traves del mismo sandbox que la herramienta `shell`. El backend de sandbox configurado (Landlock, Firejail, Bubblewrap, Docker) se aplica a los comandos programados.

#### Seguridad de prompts de agente

Los trabajos cron con `action = "agent"` generan una nueva sesion de agente con el prompt configurado. La sesion del agente hereda las politicas de seguridad del daemon, restricciones de herramientas y limites de recursos.

#### Motor de politicas

Las herramientas cron son gobernadas por el motor de politicas de seguridad:

```toml
[security.tool_policy.groups]
automation = "allow"

[security.tool_policy.tools]
cron_add = "supervised"    # Requiere aprobacion para agregar nuevos trabajos
cron_remove = "supervised" # Requiere aprobacion para eliminar trabajos
cron_run = "allow"         # Permitir disparos manuales
```

### Relacionado

- [Sistema cron](/es/prx/cron/) -- arquitectura y tareas integradas
- [Heartbeat cron](/es/prx/cron/#heartbeat) -- monitoreo de salud
- [Tareas cron](/es/prx/cron/#tasks) -- tareas de mantenimiento integradas
- [Auto-evolucion](/es/prx/self-evolution/) -- integracion de evolucion de Xin
- [Ejecucion shell](#shell) -- sandbox para trabajos cron basados en shell
- [Referencia de configuracion](/es/prx/config/reference) -- configuraciones `[cron]` y `[xin]`
- [Vision general de herramientas](/es/prx/tools/) -- todas las herramientas y sistema de registro
