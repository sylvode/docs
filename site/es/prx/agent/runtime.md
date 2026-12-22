---
title: Arquitectura del runtime del agente
description: Vision general del runtime del agente PRX, incluyendo el modelo de ejecucion, aislamiento de procesos y gestion del ciclo de vida.
---
# Arquitectura del runtime del agente

El runtime del agente PRX es el motor de ejecucion central que impulsa todo el comportamiento autonomo del agente. Gestiona el ciclo de vida de las sesiones del agente, coordina el despacho de herramientas, maneja las respuestas en streaming y aplica limites de recursos.

## Vision general de la arquitectura

El runtime esta construido alrededor de una arquitectura basada en eventos donde cada sesion del agente se ejecuta en un contexto de ejecucion aislado. Los componentes principales son:

- **Gestor de sesiones** -- crea y rastrea las sesiones activas del agente
- **Bucle del agente** -- el bucle de despacho central que procesa respuestas LLM y ejecuta llamadas a herramientas
- **Capa de memoria** -- proporciona recuperacion de contexto y compactacion entre turnos
- **Registro de herramientas** -- gestiona las herramientas disponibles y sus politicas de permisos

```
┌─────────────────────────────────────────┐
│              Session Manager             │
│  ┌───────────┐  ┌───────────┐           │
│  │ Session A  │  │ Session B  │  ...     │
│  │ ┌───────┐  │  │ ┌───────┐  │         │
│  │ │ Loop  │  │  │ │ Loop  │  │         │
│  │ │ Memory│  │  │ │ Memory│  │         │
│  │ │ Tools │  │  │ │ Tools │  │         │
│  │ └───────┘  │  │ └───────┘  │         │
│  └───────────┘  └───────────┘           │
└─────────────────────────────────────────┘
```

## Modelo de ejecucion

Cada sesion del agente sigue un ciclo de solicitud-respuesta:

1. **Recibir entrada del usuario** -- mensaje de texto, resultado de herramienta o evento del sistema
2. **Construir contexto** -- ensamblar prompt del sistema, memoria e historial de conversacion
3. **Inferencia LLM** -- transmitir la respuesta desde el proveedor configurado
4. **Despacho de herramientas** -- si el LLM emite llamadas a herramientas, ejecutarlas en el sandbox
5. **Continuar o retornar** -- continuar el bucle si se llamaron herramientas, o retornar la respuesta final

## Configuracion

El comportamiento del runtime se puede ajustar en `config.toml`:

```toml
[agent]
max_turns = 50
max_tool_calls_per_turn = 10
session_timeout_secs = 3600
stream_buffer_size = 64

[agent.limits]
max_concurrent_sessions = 8
max_memory_mb = 512
```

## Aislamiento de procesos

Las sesiones del agente pueden ejecutarse opcionalmente en procesos separados para aislamiento de fallos. Consulta [Session Worker](#session-worker) para detalles sobre el modelo de ejecucion con aislamiento de procesos.

## Paginas relacionadas

- [Bucle del agente](#loop) -- Despacho de herramientas, streaming, recuperacion de memoria
- [Sub-agentes](#subagents) -- Creacion de agentes hijos con control de concurrencia
- [Session Worker](#session-worker) -- Ejecucion de sesiones con aislamiento de procesos

---

## Bucle del agente {#loop}

El bucle del agente es el ciclo de ejecucion central que impulsa cada sesion del agente PRX. Cada iteracion procesa una respuesta LLM, despacha llamadas a herramientas, gestiona la memoria y decide si continuar o retornar una respuesta final.

### Ciclo de vida del bucle

```
User Message
    │
    ▼
┌─────────────┐
│ Build Context│──── Memory Recall
└──────┬──────┘
       ▼
┌─────────────┐
│ LLM Inference│──── Streaming Response
└──────┬──────┘
       ▼
┌─────────────┐
│ Parse Output │──── Tool Calls / Text
└──────┬──────┘
       ▼
   Tool Calls?
   ├── Yes ──→ Execute Tools ──→ Loop Again
   └── No  ──→ Return Response
```

### Despacho de herramientas

Cuando la respuesta LLM contiene llamadas a herramientas, el bucle:

1. Valida cada llamada a herramienta contra la politica de seguridad
2. Ejecuta las llamadas aprobadas (potencialmente en paralelo)
3. Recopila los resultados y los retroalimenta al LLM
4. Continua el bucle para el siguiente paso de inferencia

### Streaming

PRX transmite las respuestas LLM token por token al cliente mientras simultaneamente almacena en buffer para la deteccion de llamadas a herramientas. El pipeline de streaming soporta:

- Reenvio de tokens en tiempo real a clientes CLI o WebSocket
- Manejo de contrapresion cuando el cliente es lento
- Cancelacion ordenada via Ctrl+C o senales de API

### Recuperacion de memoria

Antes de cada llamada LLM, el bucle recupera contexto relevante del sistema de memoria:

- Turnos de conversacion recientes (ventana deslizante)
- Resultados de busqueda semantica del almacen de embeddings
- Hechos fijados y preferencias del usuario

### Compactacion de contexto

Cuando la conversacion excede la ventana de contexto del modelo, el bucle activa la compactacion:

1. Resumir turnos mas antiguos en una representacion condensada
2. Preservar resultados de llamadas a herramientas que aun estan referenciados
3. Mantener el prompt del sistema y las memorias fijadas intactos

### Configuracion

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # o "truncate"
```

### Paginas relacionadas

- [Runtime del agente](/es/prx/agent/runtime) -- Vision general de la arquitectura
- [Sub-agentes](#subagents) -- Creacion de agentes hijos
- [Sistema de memoria](/es/prx/memory/) -- Backends de memoria y recuperacion

---

## Sub-agentes {#subagents}

PRX soporta la generacion de sub-agentes (agentes hijos) desde dentro de una sesion de agente en ejecucion. Esto permite la descomposicion paralela de tareas, donde un agente padre delega trabajo a hijos especializados que se ejecutan concurrentemente.

### Vision general

Los sub-agentes son instancias de agente ligeras que:

- Comparten la configuracion de proveedor y credenciales del padre
- Tienen su propio historial de conversacion y alcance de memoria
- Se ejecutan dentro de la politica de sandbox del padre
- Reportan resultados al padre cuando completan

### Modelo de generacion

Un agente padre puede generar sub-agentes via la herramienta integrada `spawn_agent`. Cada hijo recibe:

- Una descripcion de tarea (sobreescritura del prompt del sistema)
- Un conjunto opcional de herramientas permitidas (subconjunto de las herramientas del padre)
- Un presupuesto maximo de turnos

```
Parent Agent
  ├── Sub-agent 1 (research task)
  ├── Sub-agent 2 (code generation)
  └── Sub-agent 3 (validation)
```

### Limites de concurrencia

Para prevenir el agotamiento de recursos, PRX aplica limites de concurrencia:

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- numero maximo de agentes hijos ejecutandose simultaneamente
- **max_depth** -- profundidad maxima de anidamiento (sub-agentes generando sub-agentes)
- **max_total_spawns** -- presupuesto total de generaciones por sesion raiz
- **child_timeout_secs** -- tiempo limite para la ejecucion individual de cada hijo

### Control de profundidad

Cada sub-agente rastrea su nivel de profundidad. Cuando se alcanza la profundidad maxima, la herramienta `spawn_agent` se elimina de las herramientas disponibles del hijo, previniendo anidamiento adicional.

### Agregacion de resultados

Cuando todos los hijos completan, sus resultados se recopilan y se presentan al agente padre como resultados de llamadas a herramientas. El padre puede entonces sintetizar las salidas en una respuesta final.

### Paginas relacionadas

- [Runtime del agente](/es/prx/agent/runtime) -- Vision general de la arquitectura
- [Bucle del agente](#loop) -- Ciclo central de ejecucion
- [Session Worker](#session-worker) -- Aislamiento de procesos

---

## Session Worker {#session-worker}

El session worker proporciona aislamiento a nivel de proceso para las sesiones del agente. En lugar de ejecutar todas las sesiones en un unico proceso, PRX puede generar procesos worker dedicados que contienen fallos y aplican limites de recursos a nivel del sistema operativo.

### Motivacion

El aislamiento de procesos proporciona varios beneficios:

- **Contencion de fallos** -- un fallo en una sesion no afecta a las demas
- **Limites de recursos** -- aplicar limites de memoria y CPU por sesion via cgroups o mecanismos del SO
- **Frontera de seguridad** -- sesiones con diferentes niveles de confianza se ejecutan en espacios de direcciones separados
- **Degradacion elegante** -- el proceso principal puede reiniciar workers fallidos

### Arquitectura

```
┌──────────────┐
│  Main Process │
│  (Supervisor) │
│               │
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session A ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session B ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
└──────────────┘
```

El proceso principal actua como supervisor, comunicandose con los workers via IPC (sockets de dominio Unix o pipes).

### Protocolo de comunicacion

Los workers se comunican con el supervisor usando un protocolo JSON con prefijo de longitud sobre el canal IPC:

1. **Spawn** -- el supervisor envia la configuracion de sesion al worker
2. **Mensajes** -- streaming bidireccional de mensajes usuario/agente
3. **Heartbeat** -- verificaciones periodicas de salud
4. **Shutdown** -- senal de terminacion elegante

### Configuracion

```toml
[agent.worker]
enabled = false
ipc_socket_dir = "/tmp/prx-workers"
heartbeat_interval_secs = 10
max_restart_attempts = 3
```

### Limites de recursos

Al ejecutarse en Linux, el session worker puede aplicar limites de recursos basados en cgroups:

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### Paginas relacionadas

- [Runtime del agente](/es/prx/agent/runtime) -- Vision general de la arquitectura
- [Bucle del agente](#loop) -- Ciclo central de ejecucion
- [Sandbox de seguridad](/es/prx/security/#sandbox) -- Backends de sandbox

---

## Backends de runtime {#runtime-backends}

PRX soporta multiples backends de ejecucion para ejecutar herramientas, comandos y procesos externos. El subsistema de runtime abstrae el entorno de ejecucion detras del trait `RuntimeAdapter`, permitiendote cambiar entre ejecucion de procesos locales, contenedores Docker y sandboxes WebAssembly sin modificar la configuracion de tu agente.

### Vision general

Cuando un agente ejecuta una herramienta que requiere ejecutar un comando externo (scripts de shell, servidores MCP, integraciones de skills), el backend de runtime determina como se ejecuta ese comando:

| Backend | Aislamiento | Sobrecarga | Caso de uso |
|---------|-------------|------------|-------------|
| **Native** | Nivel de proceso | Minima | Desarrollo, entornos de confianza |
| **Docker** | Nivel de contenedor | Moderada | Produccion, herramientas no confiables, reproducibilidad |
| **WASM** | Nivel de sandbox | Baja | Skills portables, maximo aislamiento, sistema de plugins |

```
Agent Loop
    │
    ├── Tool Call: "shell" with command "ls -la"
    │
    ▼
┌───────────────────────────────────┐
│         RuntimeAdapter            │
│  ┌─────────┬─────────┬─────────┐ │
│  │ Native  │ Docker  │  WASM   │ │
│  │ Runtime │ Runtime │ Runtime │ │
│  └────┬────┴────┬────┴────┬────┘ │
└───────┼─────────┼─────────┼──────┘
        │         │         │
   ┌────▼────┐ ┌──▼───┐ ┌──▼────┐
   │ Process │ │ ctr  │ │ wasmr │
   │ spawn   │ │ exec │ │ exec  │
   └─────────┘ └──────┘ └───────┘
```

### Trait RuntimeAdapter

Todos los backends implementan el trait `RuntimeAdapter`:

```rust
#[async_trait]
pub trait RuntimeAdapter: Send + Sync {
    async fn execute(&self, command: &str, args: &[String],
        env: &HashMap<String, String>, working_dir: Option<&Path>,
        timeout: Duration) -> Result<ExecutionOutput>;
    async fn is_available(&self) -> bool;
    fn name(&self) -> &str;
}
```

`ExecutionOutput` contiene `stdout`, `stderr`, `exit_code` y `duration`.

### Configuracion

Selecciona y configura el backend de runtime en `config.toml`:

```toml
[runtime]
# Backend selection: "native" | "docker" | "wasm" | "auto"
backend = "auto"

# Global execution timeout (can be overridden per-tool).
default_timeout_secs = 60

# Maximum output size captured from stdout/stderr.
max_output_bytes = 1048576  # 1 MB

# Environment variable whitelist. Only these variables are
# passed to child processes (all backends).
env_whitelist = ["PATH", "HOME", "TERM", "LANG", "USER"]
```

#### Auto-deteccion

Cuando `backend = "auto"`, PRX selecciona el runtime segun disponibilidad:

1. Si Docker esta ejecutandose y accesible, usa Docker
2. Si hay un runtime WASM disponible, usa WASM para herramientas compatibles
3. Recurre a Native

La auto-deteccion se ejecuta una vez al iniciar y registra en logs el backend seleccionado.

### Runtime nativo

El runtime nativo genera comandos como procesos hijo locales usando `tokio::process::Command`. Es el backend mas simple y rapido, sin dependencias adicionales.

#### Configuracion

```toml
[runtime]
backend = "native"

[runtime.native]
# Shell to use for command execution.
shell = "/bin/bash"

# Additional environment variables to set.
[runtime.native.env]
RUSTFLAGS = "-D warnings"
```

#### Caracteristicas

| Propiedad | Valor |
|-----------|-------|
| Aislamiento | Solo nivel de proceso (hereda permisos del usuario) |
| Tiempo de inicio | < 10ms |
| Acceso al sistema de archivos | Completo (limitado por permisos de usuario y sandbox) |
| Acceso a red | Completo (limitado por sandbox) |
| Dependencias | Ninguna |
| Plataforma | Todas (Linux, macOS, Windows) |

#### Consideraciones de seguridad

El runtime nativo no proporciona aislamiento mas alla de los limites estandar de procesos Unix. Los comandos se ejecutan con los mismos permisos que el proceso PRX. Siempre combinalo con el [subsistema de sandbox](/es/prx/security/#sandbox) al ejecutar comandos no confiables:

```toml
[runtime]
backend = "native"

[security.sandbox]
backend = "bubblewrap"
allow_network = false
writable_paths = ["/tmp"]
```

### Runtime Docker

El runtime Docker ejecuta comandos dentro de contenedores efimeros. Cada ejecucion crea un nuevo contenedor, ejecuta el comando, captura la salida y destruye el contenedor.

#### Configuracion

```toml
[runtime]
backend = "docker"

[runtime.docker]
image = "debian:bookworm-slim"
socket = "/var/run/docker.sock"
memory_limit = "256m"
cpu_limit = "1.0"
pids_limit = 100
network = "none"          # "none" | "bridge" | "host"
mount_workspace = true
workspace_mount_path = "/workspace"
auto_pull = true
auto_remove = true
```

El tiempo de inicio es de 500ms-2s dependiendo de la imagen. El acceso al sistema de archivos se limita al contenedor mas los volumenes montados explicitamente.

#### Seguridad

El runtime Docker proporciona fuerte aislamiento por defecto: aislamiento de red (`network = "none"`), limites de recursos (memoria/CPU/PID), sistema de archivos raiz de solo lectura, sin modo privilegiado y eliminacion automatica del contenedor despues de la ejecucion. Se soportan sobreescrituras de imagen por herramienta via `[runtime.docker.tool_images]`.

### Runtime WASM

El runtime WASM (WebAssembly) ejecuta herramientas compiladas a modulos `.wasm`. WASM proporciona ejecucion portable y aislada con control de capacidades detallado via WASI (WebAssembly System Interface).

#### Configuracion

```toml
[runtime]
backend = "wasm"

[runtime.wasm]
# WASM runtime engine: "wasmtime" | "wasmer"
engine = "wasmtime"

# Directory containing .wasm modules.
module_path = "~/.local/share/prx/wasm/"

# WASI capabilities granted to WASM modules.
[runtime.wasm.capabilities]
filesystem_read = ["/workspace"]
filesystem_write = ["/tmp"]
network = false
env_vars = ["HOME", "USER"]

# Maximum execution time for a single WASM call.
timeout_secs = 30

# Maximum memory allocation for WASM modules.
max_memory_mb = 128
```

#### Caracteristicas

| Propiedad | Valor |
|-----------|-------|
| Aislamiento | Sandbox WASM (basado en capacidades) |
| Tiempo de inicio | 10-50ms |
| Acceso al sistema de archivos | Solo directorios pre-abiertos de WASI |
| Acceso a red | Configurable via WASI |
| Dependencias | Runtime `wasmtime` o `wasmer` (compilacion condicional) |
| Plataforma | Todas (WASM es independiente de plataforma) |

#### Compilacion condicional

El runtime WASM se compila condicionalmente detras de un feature flag:

```bash
# Build PRX with WASM support
cargo build --release --features wasm-runtime
```

Sin el feature flag, el backend WASM no esta disponible y `backend = "auto"` lo omitira.

#### Sistema de plugins

El runtime WASM potencia el sistema de plugins de PRX. Los skills distribuidos como modulos `.wasm` pueden cargarse dinamicamente sin confiar en codigo nativo. Registra herramientas WASM en `config.toml` bajo `[tools.custom.<name>]` con `type = "wasm"` y una ruta `module`.

### Funcion factory

PRX usa una funcion factory (`create_runtime`) para seleccionar el backend al iniciar. Mapea la cadena `backend` configurada a la implementacion apropiada de `RuntimeAdapter` y valida que el backend este disponible (ej., daemon Docker ejecutandose, motor WASM compilado).

### Matriz de comparacion

| Caracteristica | Native | Docker | WASM |
|---------------|--------|--------|------|
| Complejidad de configuracion | Ninguna | Daemon Docker | Feature flag + modulos |
| Latencia de inicio | < 10ms | 500ms - 2s | 10-50ms |
| Fortaleza de aislamiento | Baja | Alta | Alta |
| Control de recursos | Limites del SO | cgroups | Limites de memoria WASM |
| Aislamiento de red | Via sandbox | Integrado | Capacidad WASI |
| Aislamiento de sistema de archivos | Via sandbox | Integrado | Pre-opens de WASI |
| Portabilidad | Nativo de plataforma | Imagenes OCI | Independiente de plataforma |
| Compatibilidad de herramientas | Todas | Todas (con imagen) | Solo compiladas a WASM |

### Notas de seguridad

- El backend de runtime es una capa de defensa, no un reemplazo para el [sandbox](/es/prx/security/#sandbox). Ambos sistemas trabajan juntos -- el runtime proporciona el entorno de ejecucion, el sandbox agrega restricciones a nivel de SO.
- El runtime Docker requiere acceso al socket de Docker, que en si mismo es un recurso privilegiado. Ejecuta PRX bajo una cuenta de servicio dedicada.
- Los modulos WASM no tienen autoridad ambiental. Cada capacidad (sistema de archivos, red, entorno) debe ser otorgada explicitamente.
- La configuracion `env_whitelist` aplica a todos los backends. Las claves API y secretos nunca se pasan a los entornos de ejecucion de herramientas.

### Paginas relacionadas

- [Arquitectura del runtime del agente](/es/prx/agent/runtime)
- [Sandbox](/es/prx/security/#sandbox)
- [Skillforge](/es/prx/tools/integrations#skillforge)
- [Session Worker](#session-worker)
- [Vision general de herramientas](/es/prx/tools/)

---

## Manejo de contenido multimodal {#multimodal}

PRX soporta contenido multimodal -- imagenes, audio y video -- a traves de sus canales y proveedores LLM. El subsistema multimodal maneja la deteccion de tipo de contenido, transcodificacion de formato, aplicacion de limites de tamano y negociacion de capacidades entre canales y proveedores.

### Vision general

Cuando un usuario envia un adjunto multimedia (foto, mensaje de voz, documento) a traves de un canal, el pipeline multimodal:

1. **Detecta** el tipo de contenido usando bytes magicos y extension de archivo
2. **Valida** el contenido contra restricciones de tamano y formato
3. **Transcodifica** el contenido si el proveedor destino no soporta el formato origen
4. **Despacha** el contenido al proveedor LLM como parte del contexto de conversacion
5. **Maneja** medios en la respuesta si el proveedor genera imagenes o audio

```
Channel Input                    Provider Output
  │                                  │
  ▼                                  ▼
┌──────────────┐              ┌──────────────┐
│ Content Type │              │ Response     │
│ Detection    │              │ Media        │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Validation   │              │ Transcoding  │
│ & Limits     │              │ (if needed)  │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Transcoding  │              │ Channel      │
│ (if needed)  │              │ Delivery     │
└──────┬───────┘              └──────────────┘
       │
       ▼
┌──────────────┐
│ Provider     │
│ Dispatch     │
└──────────────┘
```

### Tipos de contenido soportados

#### Imagenes

| Formato | Deteccion | Enviar a proveedor | Recibir de proveedor |
|---------|-----------|-------------------|---------------------|
| JPEG | Bytes magicos `FF D8 FF` | Si | Si |
| PNG | Bytes magicos `89 50 4E 47` | Si | Si |
| GIF | Bytes magicos `47 49 46` | Si (primer fotograma) | No |
| WebP | Cabecera RIFF + `WEBP` | Si | Si |
| BMP | Bytes magicos `42 4D` | Transcodificado a PNG | No |
| TIFF | Bytes magicos `49 49` o `4D 4D` | Transcodificado a PNG | No |
| SVG | Deteccion XML | Rasterizado a PNG | No |

#### Audio

| Formato | Deteccion | Transcripcion | Entrada al proveedor |
|---------|-----------|--------------|---------------------|
| OGG/Opus | Cabecera OGG | Si (via STT) | Texto transcrito |
| MP3 | Cabecera ID3/sync | Si (via STT) | Texto transcrito |
| WAV | RIFF + `WAVE` | Si (via STT) | Texto transcrito |
| M4A/AAC | Caja ftyp | Si (via STT) | Texto transcrito |
| WebM | Cabecera EBML | Si (via STT) | Texto transcrito |

#### Video

| Formato | Deteccion | Procesamiento |
|---------|-----------|--------------|
| MP4 | Caja ftyp | Extraer fotogramas clave + pista de audio |
| WebM | Cabecera EBML | Extraer fotogramas clave + pista de audio |
| MOV | Caja ftyp | Extraer fotogramas clave + pista de audio |

Los archivos de video se descomponen en imagenes de fotogramas clave y una pista de audio. Los fotogramas clave se envian como imagenes y el audio se transcribe.

### Deteccion de tipo de contenido

La deteccion usa un enfoque de dos pasadas:

1. **Bytes magicos** -- los primeros 16 bytes del archivo se verifican contra firmas conocidas
2. **Extension de archivo** -- si los bytes magicos no son concluyentes, se usa la extension de archivo como alternativa
3. **Cabecera de tipo MIME** -- para contenido recibido via HTTP, se consulta la cabecera `Content-Type`

El resultado de la deteccion determina que pipeline de procesamiento maneja el contenido.

### Configuracion

```toml
[multimodal]
enabled = true

[multimodal.images]
max_size_bytes = 20_971_520      # 20 MB
max_resolution = "4096x4096"     # maximum width x height
auto_resize = true               # resize images exceeding max_resolution
resize_quality = 85              # JPEG quality for resized images (1-100)
strip_exif = true                # remove EXIF metadata for privacy

[multimodal.audio]
max_size_bytes = 26_214_400      # 25 MB
max_duration_secs = 300          # 5 minutes
stt_provider = "whisper"         # "whisper", "deepgram", or "provider" (use LLM provider's STT)
stt_model = "whisper-1"
stt_language = "auto"            # "auto" for language detection, or ISO 639-1 code

[multimodal.video]
max_size_bytes = 104_857_600     # 100 MB
max_duration_secs = 120          # 2 minutes
keyframe_interval_secs = 5       # extract one keyframe every 5 seconds
max_keyframes = 20               # maximum keyframes to extract
extract_audio = true             # transcribe audio track
```

### Referencia de configuracion

#### Imagenes

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `max_size_bytes` | `u64` | `20971520` | Tamano maximo de archivo de imagen (20 MB) |
| `max_resolution` | `String` | `"4096x4096"` | Dimensiones maximas de imagen (AnchoxAlto) |
| `auto_resize` | `bool` | `true` | Redimensionar automaticamente imagenes sobredimensionadas |
| `resize_quality` | `u8` | `85` | Calidad JPEG para imagenes redimensionadas (1--100) |
| `strip_exif` | `bool` | `true` | Eliminar metadatos EXIF de las imagenes |

#### Audio

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `max_size_bytes` | `u64` | `26214400` | Tamano maximo de archivo de audio (25 MB) |
| `max_duration_secs` | `u64` | `300` | Duracion maxima de audio (5 minutos) |
| `stt_provider` | `String` | `"whisper"` | Proveedor de voz a texto |
| `stt_model` | `String` | `"whisper-1"` | Nombre del modelo STT |
| `stt_language` | `String` | `"auto"` | Indicacion de idioma para transcripcion |

#### Video

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `max_size_bytes` | `u64` | `104857600` | Tamano maximo de archivo de video (100 MB) |
| `max_duration_secs` | `u64` | `120` | Duracion maxima de video (2 minutos) |
| `keyframe_interval_secs` | `u64` | `5` | Segundos entre fotogramas clave extraidos |
| `max_keyframes` | `usize` | `20` | Numero maximo de fotogramas clave a extraer |
| `extract_audio` | `bool` | `true` | Transcribir la pista de audio del video |

### Capacidades de proveedores

No todos los proveedores LLM soportan los mismos tipos de medios. PRX negocia capacidades automaticamente:

| Proveedor | Entrada de imagen | Salida de imagen | Entrada de audio | Multimodal nativo |
|-----------|------------------|-----------------|-----------------|-------------------|
| Anthropic (Claude) | Si | No | No (transcribir primero) | Si (vision) |
| OpenAI (GPT-4o) | Si | Si (DALL-E) | Si (Whisper) | Si |
| Google (Gemini) | Si | Si (Imagen) | Si | Si |
| Ollama (LLaVA) | Si | No | No | Si (vision) |
| AWS Bedrock | Varia segun modelo | Varia | No | Varia |

Cuando un proveedor no soporta un tipo de medio de forma nativa, PRX aplica procesamiento alternativo:

- **Imagen no soportada** -- la imagen se describe usando un modelo con capacidad de vision, y la descripcion se envia como texto
- **Audio no soportado** -- el audio se transcribe usando el proveedor STT configurado, y la transcripcion se envia como texto
- **Video no soportado** -- los fotogramas clave y la transcripcion del audio se envian como un mensaje compuesto

### Limites de medios por canal

Cada canal impone sus propias restricciones de tamano de archivo y formato:

| Canal | Subida maxima | Descarga maxima | Formatos soportados |
|-------|--------------|----------------|---------------------|
| Telegram | 50 MB | 20 MB | Imagenes, audio, video, documentos |
| Discord | 25 MB (gratis) | 25 MB | Imagenes, audio, video, documentos |
| WhatsApp | 16 MB (medios) | 16 MB | JPEG, PNG, MP3, MP4, PDF |
| QQ | 20 MB | 20 MB | Imagenes, audio, documentos |
| DingTalk | 20 MB | 20 MB | Imagenes, audio, documentos |
| Lark | 25 MB | 25 MB | Imagenes, audio, video, documentos |
| Matrix | Depende del homeserver | Depende del homeserver | Todos los formatos comunes |
| Email | 25 MB (tipico) | 25 MB | Todos via adjuntos MIME |
| CLI | Limite del sistema de archivos | Limite del sistema de archivos | Todos los formatos |

PRX aplica los limites del canal antes de intentar enviar una respuesta. Si una imagen o archivo generado excede el limite del canal, se comprime o se proporciona un enlace de descarga en su lugar.

### Pipeline de transcodificacion

Cuando se necesita conversion de formato, PRX usa el siguiente pipeline de transcodificacion:

1. **Transcodificacion de imagenes** -- manejada por el crate `image` (Rust puro, sin dependencias externas)
2. **Transcodificacion de audio** -- manejada por FFmpeg si esta instalado, en caso contrario recurre a decodificadores nativos para formatos comunes
3. **Extraccion de fotogramas clave de video** -- requiere FFmpeg

#### Deteccion de FFmpeg

PRX detecta automaticamente FFmpeg al iniciar:

```bash
prx doctor multimodal
```

Salida:

```
Multimodal Support:
  Images: OK (native)
  Audio transcoding: OK (ffmpeg 6.1 detected)
  Video processing: OK (ffmpeg 6.1 detected)
  STT provider: OK (whisper-1 via OpenAI)
```

Si FFmpeg no esta instalado, la transcodificacion de audio y el procesamiento de video se limitan a formatos soportados nativamente.

### Limitaciones

- El procesamiento de video requiere que FFmpeg este instalado en el sistema
- Los archivos multimedia grandes pueden incrementar significativamente el uso de tokens del LLM (especialmente multiples fotogramas clave)
- Algunos proveedores cobran tarifas adicionales por llamadas a la API de vision/multimodal
- El streaming de audio en tiempo real (conversacion por voz en vivo) aun no esta soportado
- Las imagenes generadas por proveedores (DALL-E, Imagen) estan sujetas a la politica de contenido del proveedor
- La rasterizacion de SVG usa un renderizador basico; SVGs complejos pueden no renderizarse con precision

### Paginas relacionadas

- [Runtime del agente](/es/prx/agent/runtime) -- como el contenido multimedia fluye a traves del bucle del agente
- [Vision general de canales](/es/prx/channels/) -- manejo de medios especifico por canal
- [Vision general de proveedores](/es/prx/providers/) -- capacidades multimodales de proveedores
- [Backend de embeddings](/es/prx/memory/retrieval#embeddings) -- modelos de embedding para memoria
