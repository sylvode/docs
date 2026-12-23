---
title: Inicio rapido
description: Pon PRX en funcionamiento en 5 minutos. Instala, configura un proveedor de LLM, inicia el demonio y chatea.
---
# Inicio rapido

Esta guia te lleva de cero a un agente PRX en funcionamiento en menos de 5 minutos.

## Paso 1: Instalar PRX

Instala la ultima version:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | bash
```

Verifica la instalacion:

```bash
prx --version
```

::: tip
Consulta la [Guia de instalacion](/es/prx/getting-started/installation) para metodos alternativos (Cargo, compilacion desde el codigo fuente, Docker).
:::

## Paso 2: Ejecutar el asistente de configuracion inicial

El asistente de configuracion inicial configura tu proveedor de LLM, clave API y ajustes iniciales de forma interactiva:

```bash
prx init
```

El asistente te guia a traves de:

1. **Seleccionar un proveedor** -- Anthropic, OpenAI, Ollama, OpenRouter y mas
2. **Ingresar tu clave API** -- almacenada de forma segura en el archivo de configuracion
3. **Elegir un modelo por defecto** -- el asistente obtiene los modelos disponibles de tu proveedor
4. **Configurar un backend de memoria** -- Markdown (por defecto), SQLite o PostgreSQL

Despues de que el asistente finalice, tu configuracion se guarda en `~/.openprx/config.toml`.

::: info Configuracion rapida
Si ya conoces tu proveedor y modelo, omite el asistente interactivo:

```bash
prx init --provider anthropic --api-key sk-ant-... --model claude-sonnet-4-20250514
```

Consulta el [Asistente de configuracion inicial](#onboarding) para todas las opciones.
:::

## Paso 3: Iniciar el demonio

Inicia el demonio PRX en segundo plano. El demonio gestiona el runtime del agente, la API del gateway y todos los canales configurados:

```bash
prx daemon
```

Por defecto, el demonio escucha en `127.0.0.1:3120`. Puedes personalizar el host y el puerto:

```bash
prx daemon --host 0.0.0.0 --port 8080
```

::: tip Ejecutar como servicio
Para despliegues en produccion, instala PRX como un servicio del sistema para que se inicie automaticamente al arrancar:

```bash
prx service install
```

Esto crea una unidad systemd (Linux) o un plist de launchd (macOS). Consulta [prx service](/es/prx/cli/#service) para mas detalles.
:::

## Paso 4: Chatear con PRX

Abre una sesion de chat interactiva directamente en tu terminal:

```bash
prx chat
```

Esto se conecta al demonio en ejecucion y abre un REPL donde puedes hablar con tu LLM configurado. Escribe tu mensaje y presiona Enter:

```
You: What can you help me with?
PRX: I can help you with a wide range of tasks...
```

Tambien puedes especificar un proveedor y modelo para una unica sesion:

```bash
prx chat --provider ollama --model llama3.2
```

Presiona `Ctrl+C` o escribe `/quit` para salir del chat.

## Paso 5: Conectar un canal

PRX soporta 19 canales de mensajeria. Para conectar uno, agrega su configuracion a tu archivo `~/.openprx/config.toml`.

Por ejemplo, para conectar un bot de Telegram:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_username"]
```

Luego reinicia el demonio para que tome el nuevo canal:

```bash
prx daemon
```

O usa el comando de gestion de canales:

```bash
prx channel add telegram
```

Consulta la [Vision general de canales](/es/prx/channels/) para la lista completa de plataformas soportadas y su configuracion.

## Paso 6: Verificar el estado

Visualiza el estado actual de tu instancia PRX:

```bash
prx status
```

Esto muestra:

- **Version** y ruta del binario
- **Espacio de trabajo** (directorio)
- **Configuracion** (ubicacion del archivo)
- **Proveedor** y modelo en uso
- **Canales activos** y su estado de conexion
- **Backend de memoria** y estadisticas
- **Tiempo de actividad** y uso de recursos

Ejemplo de salida:

```
PRX Status

Version:     0.3.0
Workspace:   /home/user/.local/share/prx
Config:      /home/user/.openprx/config.toml
Provider:    anthropic (claude-sonnet-4-20250514)
Memory:      markdown (/home/user/.local/share/prx/memory)
Channels:    telegram (connected), cli (active)
Gateway:     http://127.0.0.1:3120
Uptime:      2h 15m
```

## Que sigue?

Ahora que PRX esta en funcionamiento, explora el resto de la documentacion:

| Tema | Descripcion |
|------|-------------|
| [Asistente de configuracion inicial](#onboarding) | Profundiza en todas las opciones de configuracion inicial |
| [Canales](/es/prx/channels/) | Conecta Telegram, Discord, Slack y 16 mas |
| [Proveedores](/es/prx/providers/) | Configura y cambia entre proveedores de LLM |
| [Herramientas](/es/prx/tools/) | Explora las 46+ herramientas integradas |
| [Autoevolucion](/es/prx/self-evolution/) | Aprende sobre el sistema de evolucion L1/L2/L3 |
| [Configuracion](/es/prx/config/) | Referencia completa de configuracion con todas las opciones |
| [Referencia CLI](/es/prx/cli/) | Referencia completa de comandos |

---

## Asistente de configuracion inicial {#onboarding}

El comando `prx init` crea tu archivo de configuracion inicial guiandote a traves de la seleccion de proveedor, ingreso de clave API, eleccion de modelo y configuracion del backend de memoria. Es la forma recomendada de configurar PRX por primera vez.

### Que hace Onboard

Cuando ejecutas `prx init`, el asistente realiza los siguientes pasos:

1. **Selecciona un proveedor de LLM** -- Te solicita elegir entre los 9 proveedores soportados (Anthropic, OpenAI, Google Gemini, Ollama, OpenRouter, etc.)
2. **Almacena tu clave API** -- Escribe de forma segura tu credencial del proveedor en el archivo de configuracion
3. **Obtiene los modelos disponibles** -- Consulta la API del proveedor para listar los modelos a los que tienes acceso
4. **Establece un modelo por defecto** -- Te permite elegir el modelo a usar por defecto
5. **Configura el backend de memoria** -- Elige entre Markdown (basado en archivos), SQLite o PostgreSQL
6. **Escribe el archivo de configuracion** -- Crea `~/.openprx/config.toml` con tus ajustes

Despues de la configuracion inicial, PRX esta listo para ejecutarse con `prx daemon` o `prx chat`.

### Modo interactivo

La experiencia de configuracion inicial por defecto es la configuracion rapida, que solo hace preguntas esenciales. Para un asistente interactivo completo que recorra cada seccion de configuracion, usa la opcion `--interactive`:

```bash
prx init --interactive
```

El asistente interactivo incluye configuracion adicional para:

- Ajustes de host y puerto del gateway
- Pre-configuracion de canales (Telegram, Discord, etc.)
- Nivel de seguridad y autonomia
- Directorio del espacio de trabajo
- Ajustes de observabilidad

### Configuracion rapida (Por defecto)

El `prx init` por defecto ejecuta una configuracion rapida simplificada:

```bash
prx init
```

Esto pregunta por tu proveedor, clave API y modelo -- nada mas. Todos los demas ajustes usan valores predeterminados razonables.

#### Configuracion rapida con opciones

Omite completamente las preguntas interactivas pasando opciones:

```bash
prx init \
  --provider anthropic \
  --api-key sk-ant-api03-xxxxxxxxxxxx \
  --model claude-sonnet-4-20250514
```

Opciones disponibles:

| Opcion | Descripcion | Ejemplo |
|--------|-------------|---------|
| `--provider` | Nombre del proveedor de LLM | `anthropic`, `openai`, `ollama`, `openrouter` |
| `--api-key` | Clave API o credencial del proveedor | `sk-ant-...`, `sk-...` |
| `--model` | Identificador del modelo por defecto | `claude-sonnet-4-20250514`, `gpt-4o` |
| `--memory` | Backend de memoria | `markdown`, `sqlite`, `postgres` |
| `--interactive` | Ejecutar el asistente interactivo completo | (sin valor) |
| `--channels-only` | Re-ejecutar solo el asistente de reparacion de canales | (sin valor) |

#### Ejemplos

**Anthropic Claude con valores por defecto:**

```bash
prx init --provider anthropic --api-key "$ANTHROPIC_API_KEY"
```

**Ollama local (no requiere clave API):**

```bash
prx init --provider ollama --model llama3.2
```

**OpenRouter con un modelo especifico:**

```bash
prx init --provider openrouter --api-key "$OPENROUTER_API_KEY" --model anthropic/claude-sonnet-4-20250514
```

**OpenAI con memoria SQLite:**

```bash
prx init --provider openai --api-key "$OPENAI_API_KEY" --model gpt-4o --memory sqlite
```

### Archivo de configuracion

El asistente de configuracion inicial escribe la configuracion en:

```
~/.openprx/config.toml
```

En Linux, esto sigue la especificacion XDG Base Directory. En macOS, usa `~/Library/Application Support/prx/prx.toml` a menos que `XDG_CONFIG_HOME` este configurado.

#### Ejemplo de configuracion generada

Despues de ejecutar `prx init --provider anthropic --model claude-sonnet-4-20250514`, la configuracion generada se ve asi:

```toml
# PRX Configuration
# Generated by: prx init

# ── Provider ──────────────────────────────────────────────
default_provider = "anthropic"
default_model = "claude-sonnet-4-20250514"
default_temperature = 0.7
api_key = "sk-ant-api03-xxxxxxxxxxxx"

# ── Workspace ─────────────────────────────────────────────
workspace_dir = "~/.local/share/prx"

# ── Memory ────────────────────────────────────────────────
[memory]
backend = "markdown"
# path defaults to workspace_dir/memory

# ── Gateway ───────────────────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 3120

# ── Channels ──────────────────────────────────────────────
[channels_config]
cli = true

# ── Security ──────────────────────────────────────────────
[security]
autonomy = "supervised"
```

Puedes editar este archivo en cualquier momento. PRX soporta [recarga en caliente](/es/prx/config/#hot-reload) -- la mayoria de los cambios surten efecto sin reiniciar el demonio.

#### Secciones de configuracion

El archivo de configuracion soporta las siguientes secciones de nivel superior:

| Seccion | Proposito |
|---------|-----------|
| `default_provider` | Proveedor de LLM a usar por defecto |
| `default_model` | Modelo a usar por defecto |
| `api_key` | Credencial API del proveedor |
| `[memory]` | Backend de memoria y ajustes de almacenamiento |
| `[gateway]` | Configuracion del gateway HTTP/WebSocket |
| `[channels_config]` | Configuraciones de canales de mensajeria |
| `[channels_config.telegram]` | Ajustes del bot de Telegram |
| `[channels_config.discord]` | Ajustes del bot de Discord |
| `[security]` | Nivel de autonomia, sandbox, politicas |
| `[router]` | Estrategia de enrutamiento de LLM |
| `[self_system]` | Ajustes del pipeline de autoevolucion |
| `[observability]` | Metricas, trazado, logging |
| `[cron]` | Configuracion de tareas programadas |
| `[plugins]` | Rutas y ajustes de plugins WASM |

Consulta la [Referencia completa de configuracion](/es/prx/config/reference) para todas las opciones disponibles.

### Verificacion posterior a la configuracion

Despues de la configuracion inicial, ejecuta el comando de diagnostico para verificar que todo esta configurado correctamente:

```bash
prx doctor
```

El doctor comprueba:

- **Archivo de configuracion** -- Valida la sintaxis TOML y los campos requeridos
- **Conectividad del proveedor** -- Prueba la clave API consultando al proveedor
- **Disponibilidad del modelo** -- Confirma que el modelo seleccionado es accesible
- **Backend de memoria** -- Verifica que el backend de almacenamiento es escribible
- **Dependencias del sistema** -- Comprueba herramientas opcionales (git, docker, etc.)
- **Red** -- Prueba la conectividad con los servicios configurados

Ejemplo de salida:

```
PRX Doctor

  Config file .............. OK  (~/.openprx/config.toml)
  Provider (anthropic) ..... OK  (authenticated)
  Model .................... OK  (claude-sonnet-4-20250514)
  Memory (markdown) ........ OK  (writable)
  Gateway port (3120) ...... OK  (available)
  Git ...................... OK  (2.43.0)
  Docker ................... WARN (not installed -- sandbox features limited)

All critical checks passed.
```

#### Subcomandos de Doctor

El doctor tambien tiene subcomandos para diagnosticos especificos:

```bash
# Sondear catalogos de modelos de todos los proveedores
prx doctor models

# Sondear modelos de un proveedor especifico
prx doctor models --provider anthropic
```

### Asistente de reparacion de canales

Si ya completaste la configuracion inicial y quieres agregar o arreglar configuraciones de canales, usa la opcion `--channels-only`:

```bash
prx init --channels-only
```

Esto omite la configuracion de proveedor y modelo y va directamente a la configuracion de canales.

### Re-ejecutar Onboard

Puedes ejecutar `prx init` nuevamente en cualquier momento. El asistente detecta tu configuracion existente y ofrece actualizarla en lugar de sobrescribirla desde cero. Tus configuraciones de canales existentes, datos de memoria y ajustes personalizados se preservan.

### Siguientes pasos

- [Inicio rapido](/es/prx/getting-started/quickstart) -- Inicia el demonio y chatea
- [Canales](/es/prx/channels/) -- Conecta plataformas de mensajeria
- [Referencia de configuracion](/es/prx/config/reference) -- Lista completa de todas las opciones de configuracion
