---
title: Configuracion
description: Vision general del sistema de configuracion de PRX -- configuracion basada en TOML con recarga en caliente, archivos divididos, herramientas CLI y exportacion de esquema.
---
# Configuracion

PRX utiliza un sistema de configuracion basado en TOML con soporte de recarga en caliente. Todos los ajustes residen en un unico archivo (con fragmentos divididos opcionales), y la mayoria de los cambios surten efecto inmediatamente sin reiniciar el demonio.

## Ubicacion del archivo de configuracion

El archivo de configuracion principal es:

```
~/.openprx/config.toml
```

PRX resuelve el directorio de configuracion en el siguiente orden:

1. Variable de entorno `OPENPRX_CONFIG_DIR` (si esta definida)
2. Variable de entorno `OPENPRX_WORKSPACE` (si esta definida)
3. Marcador de espacio de trabajo activo (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (por defecto)

El directorio del espacio de trabajo (donde se almacenan memoria, sesiones y datos) por defecto es `~/.openprx/workspace/`.

## Formato TOML

La configuracion de PRX usa [TOML](https://toml.io/) -- un formato minimo y legible por humanos. Aqui tienes una configuracion minima funcional:

```toml
# Seleccion de proveedor y modelo
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# Clave API (o usa la variable de entorno ANTHROPIC_API_KEY)
api_key = "sk-ant-..."

# Backend de memoria
[memory]
backend = "sqlite"
auto_save = true

# Servidor gateway
[gateway]
port = 16830
host = "127.0.0.1"
```

## Secciones de configuracion

La configuracion esta organizada en estas secciones de nivel superior:

| Seccion | Proposito |
|---------|-----------|
| *(nivel superior)* | Proveedor, modelo, temperatura y clave API por defecto |
| `[gateway]` | Gateway HTTP: host, puerto, emparejamiento, limites de velocidad |
| `[channels_config]` | Canales de mensajeria: Telegram, Discord, Slack, etc. |
| `[channels_config.telegram]` | Configuracion del bot de Telegram |
| `[channels_config.discord]` | Configuracion del bot de Discord |
| `[memory]` | Backend de memoria y configuracion de embeddings |
| `[router]` | Router heuristico de LLM y Automix |
| `[security]` | Sandbox, limites de recursos, logging de auditoria |
| `[autonomy]` | Niveles de autonomia y reglas de alcance de herramientas |
| `[observability]` | Backend de metricas y trazado |
| `[mcp]` | Integracion del servidor Model Context Protocol |
| `[browser]` | Configuracion de la herramienta de automatizacion de navegador |
| `[web_search]` | Configuracion de herramientas de busqueda web y fetch |
| `[xin]` | Motor de tareas autonomas Xin |
| `[reliability]` | Cadenas de reintento y proveedor de respaldo |
| `[cost]` | Limites de gasto y precios de modelos |
| `[cron]` | Definiciones de tareas programadas |
| `[self_system]` | Controles del motor de autoevolucion |
| `[proxy]` | Configuracion de proxy HTTP/HTTPS/SOCKS5 |
| `[secrets]` | Almacen de credenciales cifrado |
| `[auth]` | Importacion de credenciales externas (Codex CLI, etc.) |
| `[storage]` | Proveedor de almacenamiento persistente |
| `[tunnel]` | Exposicion mediante tunel publico |
| `[nodes]` | Configuracion de proxy de nodos remotos |

Consulta la [Referencia de configuracion](/es/prx/config/reference) para la documentacion completa campo por campo.

## Archivos de configuracion divididos

Para despliegues complejos, PRX soporta dividir la configuracion en archivos de fragmentos bajo un directorio `config.d/` junto a `config.toml`:

```
~/.openprx/
  config.toml          # Config principal (nivel superior + sobreescrituras)
  config.d/
    channels.toml      # Seccion [channels_config]
    memory.toml        # Secciones [memory] y [storage]
    security.toml      # Secciones [security] y [autonomy]
    agents.toml        # Secciones [agents] y [sessions_spawn]
    identity.toml      # Secciones [identity] y [identity_bindings]
    network.toml       # Secciones [gateway], [tunnel] y [proxy]
    scheduler.toml     # Secciones [scheduler], [cron] y [heartbeat]
```

Los archivos de fragmentos se fusionan sobre `config.toml` (los fragmentos tienen precedencia). Los archivos se cargan en orden alfabetico.

## Como editar

### Asistente interactivo

El asistente de configuracion te guia a traves de la seleccion de proveedor, configuracion de canales y configuracion de memoria:

```bash
prx init
```

### Comandos CLI de configuracion

Visualiza y modifica la configuracion desde la linea de comandos:

```bash
# Mostrar configuracion actual
prx config show

# Editar un valor especifico
prx config set default_provider anthropic
prx config set default_model "anthropic/claude-sonnet-4-6"

# Activar una recarga manual
prx config reload
```

### Edicion directa

Abre `~/.openprx/config.toml` en cualquier editor de texto. Los cambios se detectan automaticamente por el monitor de archivos y se aplican en 1 segundo (consulta [Recarga en caliente](#hot-reload)).

### Exportacion de esquema

Exporta el esquema completo de configuracion como JSON Schema para autocompletado y validacion en editores:

```bash
prx config schema
```

Esto produce un documento JSON Schema que se puede usar con VS Code, IntelliJ o cualquier editor que soporte validacion de esquemas TOML.

## Recarga en caliente

La mayoria de los cambios de configuracion se aplican inmediatamente sin reiniciar PRX. El monitor de archivos usa una ventana de debounce de 1 segundo y realiza un intercambio atomico de la configuracion activa tras un analisis exitoso. Si el nuevo archivo tiene errores de sintaxis, se mantiene la configuracion anterior y se registra una advertencia.

Consulta [Recarga en caliente](#hot-reload) para detalles sobre que requiere un reinicio.

## Siguientes pasos

- [Referencia de configuracion](/es/prx/config/reference) -- documentacion completa campo por campo
- [Recarga en caliente](#hot-reload) -- que cambios se aplican en vivo vs. requieren reinicio
- [Variables de entorno](#environment) -- variables de entorno, claves API y soporte `.env`
- [Proveedores de LLM](/es/prx/providers/) -- configuracion especifica por proveedor

---

## Recarga en caliente {#hot-reload}

PRX soporta la recarga en caliente de la mayoria de los cambios de configuracion. Cuando editas `config.toml` (o cualquier fragmento en `config.d/`), los cambios se detectan y aplican en segundos -- sin necesidad de reiniciar.

### Como funciona

PRX utiliza un mecanismo de tres capas para actualizaciones de configuracion en vivo:

1. **Monitor de archivos** -- Un monitor de sistema de archivos `notify` supervisa el directorio de configuracion (tanto `config.toml` como todo el arbol `config.d/`) en busca de eventos de escritura.

2. **Debounce** -- Los eventos se agrupan con una ventana de 1 segundo para consolidar escrituras sucesivas rapidas (ej., de editores que escriben y luego renombran).

3. **Intercambio atomico** -- Al detectar un cambio, PRX:
   - Calcula una huella SHA-256 de la nueva configuracion
   - La compara con la ultima huella conocida (omite si es identica)
   - Analiza el nuevo TOML en una estructura `Config`
   - En caso de exito: publica atomicamente la nueva configuracion via `ArcSwap` (sin bloqueos)
   - En caso de fallo: mantiene la configuracion anterior y registra una advertencia

El tipo `SharedConfig` (`Arc<ArcSwap<Config>>`) asegura que todos los componentes que leen la configuracion obtengan una instantanea consistente sin contension. Los lectores llaman a `.load_full()` para obtener una instantanea `Arc<Config>` que permanece valida incluso si la configuracion se intercambia durante su uso.

### Que es recargable en caliente

Los siguientes cambios surten efecto inmediatamente (en ~1 segundo):

| Categoria | Ejemplos |
|-----------|----------|
| **Ajustes de proveedor** | `default_provider`, `default_model`, `default_temperature`, `api_key`, `api_url` |
| **Ajustes de canal** | `allowed_users` de Telegram, `mention_only` de Discord, `channel_id` de Slack, etc. |
| **Ajustes de memoria** | `backend`, `auto_save`, `embedding_provider`, periodos de retencion |
| **Ajustes del router** | `enabled`, pesos (`alpha`/`beta`/`gamma`/`delta`/`epsilon`), umbrales de Automix |
| **Ajustes de seguridad** | Backend de sandbox, limites de recursos, configuracion de auditoria |
| **Ajustes de autonomia** | Reglas de alcance, niveles de autonomia |
| **Ajustes MCP** | Definiciones de servidores, timeouts, listas de herramientas permitidas |
| **Ajustes de busqueda web** | `enabled`, `provider`, `max_results` |
| **Ajustes de navegador** | `enabled`, `allowed_domains` |
| **Ajustes Xin** | `enabled`, `interval_minutes`, limites de tareas |
| **Ajustes de costos** | `daily_limit_usd`, `monthly_limit_usd`, precios |
| **Ajustes de fiabilidad** | `max_retries`, `fallback_providers` |
| **Ajustes de observabilidad** | `backend`, endpoint OTLP |
| **Ajustes de proxy** | URLs de proxy, listas de exclusion, alcance |

### Que requiere reinicio

Un pequeno numero de ajustes se enlazan al inicio y no pueden cambiarse en tiempo de ejecucion:

| Ajuste | Razon |
|--------|-------|
| `[gateway] host` | El listener TCP se enlaza una vez al inicio |
| `[gateway] port` | El listener TCP se enlaza una vez al inicio |
| Ajustes de `[tunnel]` | Las conexiones de tunel se establecen al inicio |
| Tokens de bot de canales | Las conexiones de bot (long-poll de Telegram, gateway de Discord, socket de Slack) se inicializan una vez |

Para estos ajustes, debes reiniciar el demonio PRX:

```bash
# Si se ejecuta como servicio systemd
sudo systemctl restart prx

# Si se ejecuta en primer plano
# Detener con Ctrl+C, luego iniciar de nuevo
prx
```

### Comando de recarga CLI

Puedes activar manualmente una recarga de configuracion sin editar el archivo:

```bash
prx config reload
```

Esto es equivalente a que el monitor de archivos detecte un cambio. Relee y reanaliza los archivos de configuracion e intercambia atomicamente la configuracion activa. Esto es util cuando:

- Has modificado el archivo pero el monitor no detecto el evento (raro)
- Quieres forzar una recarga despues de actualizar variables de entorno
- Estas automatizando cambios de configuracion mediante scripts

### Manejo de errores

Si el nuevo archivo de configuracion contiene errores:

- **Errores de sintaxis TOML** -- El analizador rechaza el archivo. Se mantiene la configuracion anterior. Se registra una advertencia con los detalles del error de analisis.
- **Valores de campo invalidos** -- La validacion detecta problemas como `confidence_threshold > 1.0` o `premium_model_id` vacio cuando Automix esta habilitado. Se mantiene la configuracion anterior.
- **Archivo faltante** -- Si se elimina `config.toml`, el monitor registra un error pero la configuracion en memoria continua funcionando.

En todos los casos de error, PRX continua operando con la ultima configuracion valida conocida. No se pierden datos y no se produce interrupcion del servicio.

### Monitoreo de recargas

El `HotReloadManager` mantiene un contador monotono `reload_version` que se incrementa en cada recarga exitosa. Puedes verificar la version actual a traves del endpoint de estado del gateway:

```bash
curl http://localhost:16830/api/status
```

La respuesta incluye el conteo de recargas actual, ayudandote a verificar que tus cambios se han aplicado.

### Recargas de archivos divididos

Cuando se usan archivos de configuracion divididos (`config.d/*.toml`), el monitor supervisa todo el directorio `config.d/` recursivamente. Un cambio en cualquier fragmento `.toml` activa una re-fusion y recarga completa de toda la configuracion. Esto significa:

- Editar `config.d/channels.toml` recarga toda la configuracion (no solo los canales)
- Agregar o eliminar un archivo de fragmento activa una recarga
- El orden de fusion es alfabetico por nombre de archivo, con los fragmentos teniendo precedencia sobre `config.toml`

---

## Variables de entorno {#environment}

PRX lee variables de entorno para claves API, rutas de configuracion y sobreescrituras en tiempo de ejecucion. Las variables de entorno tienen precedencia sobre los valores en `config.toml` para campos sensibles como las claves API.

### Rutas de configuracion

| Variable | Por defecto | Descripcion |
|----------|-------------|-------------|
| `OPENPRX_CONFIG_DIR` | `~/.openprx` | Sobreescribir el directorio de configuracion. PRX busca `config.toml` y `config.d/` dentro de este directorio |
| `OPENPRX_WORKSPACE` | `~/.openprx/workspace` | Sobreescribir el directorio del espacio de trabajo (memoria, sesiones, datos) |

Cuando `OPENPRX_CONFIG_DIR` esta definida, tiene precedencia sobre `OPENPRX_WORKSPACE` y el marcador de espacio de trabajo activo.

Orden de resolucion del directorio de configuracion:

1. `OPENPRX_CONFIG_DIR` (maxima prioridad)
2. `OPENPRX_WORKSPACE`
3. Marcador de espacio de trabajo activo (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (por defecto)

### Claves API de proveedores

Cada proveedor tiene una variable de entorno dedicada. PRX las verifica antes de recurrir al campo `api_key` en `config.toml`.

#### Proveedores principales

| Variable | Proveedor |
|----------|-----------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `OPENAI_API_KEY` | OpenAI |
| `GEMINI_API_KEY` | Google Gemini |
| `GOOGLE_API_KEY` | Google Gemini (alternativa) |
| `OPENROUTER_API_KEY` | OpenRouter |
| `OLLAMA_API_KEY` | Ollama (normalmente no necesaria) |
| `GLM_API_KEY` | Zhipu GLM |
| `ZAI_API_KEY` | Z.AI |
| `MINIMAX_API_KEY` | Minimax |
| `MOONSHOT_API_KEY` | Moonshot |
| `DASHSCOPE_API_KEY` | Alibaba Qwen (DashScope) |

#### Tokens OAuth

Algunos proveedores soportan autenticacion OAuth ademas de (o en lugar de) claves API:

| Variable | Proveedor | Descripcion |
|----------|-----------|-------------|
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic | Token OAuth de Claude Code |
| `CLAUDE_CODE_ACCESS_TOKEN` | Anthropic | Token de acceso de Claude Code (alternativa) |
| `CLAUDE_CODE_REFRESH_TOKEN` | Anthropic | Token de actualizacion de Claude Code para renovacion automatica |
| `MINIMAX_OAUTH_TOKEN` | Minimax | Token de acceso OAuth de Minimax |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | Minimax | Token de actualizacion OAuth de Minimax |
| `MINIMAX_OAUTH_CLIENT_ID` | Minimax | Sobreescritura de ID de cliente OAuth |
| `MINIMAX_OAUTH_REGION` | Minimax | Region OAuth (`global` o `cn`) |
| `QWEN_OAUTH_TOKEN` | Qwen | Token de acceso OAuth de Qwen |
| `QWEN_OAUTH_REFRESH_TOKEN` | Qwen | Token de actualizacion OAuth de Qwen |
| `QWEN_OAUTH_CLIENT_ID` | Qwen | Sobreescritura de ID de cliente OAuth de Qwen |
| `QWEN_OAUTH_RESOURCE_URL` | Qwen | Sobreescritura de URL de recurso OAuth de Qwen |

#### Proveedores compatibles / de terceros

| Variable | Proveedor |
|----------|-----------|
| `GROQ_API_KEY` | Groq |
| `MISTRAL_API_KEY` | Mistral |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `XAI_API_KEY` | xAI (Grok) |
| `TOGETHER_API_KEY` | Together AI |
| `FIREWORKS_API_KEY` | Fireworks AI |
| `PERPLEXITY_API_KEY` | Perplexity |
| `COHERE_API_KEY` | Cohere |
| `NVIDIA_API_KEY` | NVIDIA NIM |
| `VENICE_API_KEY` | Venice |
| `LLAMACPP_API_KEY` | servidor llama.cpp |
| `KIMI_CODE_API_KEY` | Kimi Code (Moonshot) |
| `QIANFAN_API_KEY` | Baidu Qianfan |
| `CLOUDFLARE_API_KEY` | Cloudflare AI |
| `VERCEL_API_KEY` | Vercel AI |

#### Respaldo

| Variable | Descripcion |
|----------|-------------|
| `API_KEY` | Respaldo generico usado cuando no se establece una variable especifica del proveedor |

### Variables de herramientas y canales

| Variable | Descripcion |
|----------|-------------|
| `BRAVE_API_KEY` | Clave API de Brave Search (para `[web_search]` con `provider = "brave"`) |
| `GITHUB_TOKEN` | Token de acceso personal de GitHub (usado por habilidades e integraciones) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Ruta del archivo ADC de Google Cloud (Gemini via cuenta de servicio) |

### Variables de tiempo de ejecucion

| Variable | Descripcion |
|----------|-------------|
| `PRX_VERSION` | Sobreescribir la cadena de version reportada |
| `PRX_AUTOSTART_CHANNELS` | Establecer a `"1"` para auto-iniciar los listeners de canales al arrancar |
| `PRX_EVOLUTION_CONFIG` | Sobreescribir la ruta de configuracion de evolucion |
| `PRX_EVOLUTION_DEBUG_RAW` | Habilitar logging de depuracion crudo de evolucion |

### Sustitucion de variables en la configuracion

PRX **no** expande nativamente la sintaxis `${VAR_NAME}` dentro de `config.toml`. Sin embargo, puedes lograr la sustitucion de variables de entorno a traves de estos enfoques:

#### 1. Usar variables de entorno directamente

Para claves API, PRX automaticamente verifica la variable de entorno correspondiente. No necesitas referenciarlas en el archivo de configuracion:

```toml
# No se necesita api_key -- PRX verifica ANTHROPIC_API_KEY automaticamente
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
```

#### 2. Usar un wrapper de shell

Genera `config.toml` desde una plantilla usando `envsubst` o similar:

```bash
envsubst < config.toml.template > ~/.openprx/config.toml
```

#### 3. Usar configuracion dividida con secretos

Mantiene los secretos en un archivo separado que se genera desde variables de entorno en el momento del despliegue:

```bash
# Generar fragmento de secretos
cat > ~/.openprx/config.d/secrets.toml << EOF
api_key = "$ANTHROPIC_API_KEY"

[channels_config.telegram]
bot_token = "$TELEGRAM_BOT_TOKEN"
EOF
```

### Soporte de archivos `.env`

PRX no carga archivos `.env` automaticamente. Si necesitas soporte de archivos `.env`, usa uno de estos enfoques:

#### Con systemd

Agrega `EnvironmentFile` a tu unidad de servicio:

```ini
[Service]
EnvironmentFile=/opt/prx/.env
ExecStart=/usr/local/bin/prx
```

#### Con un wrapper de shell

Carga el archivo `.env` antes de iniciar PRX:

```bash
#!/bin/bash
set -a
source /opt/prx/.env
set +a
exec prx
```

#### Con direnv

Si usas [direnv](https://direnv.net/), coloca un archivo `.envrc` en tu directorio de trabajo:

```bash
# .envrc
export ANTHROPIC_API_KEY="sk-ant-..."
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
```

### Recomendaciones de seguridad

- **Nunca commits claves API** al control de versiones. Usa variables de entorno o secretos cifrados.
- El subsistema `[secrets]` de PRX cifra campos sensibles en `config.toml` con ChaCha20-Poly1305. Habilitalo con `[secrets] encrypt = true` (habilitado por defecto).
- El `.dockerignore` que viene con PRX excluye archivos `.env` y `.env.*` de las compilaciones de contenedores.
- Los logs de auditoria redactan automaticamente claves API y tokens.
- Cuando uses `OPENPRX_CONFIG_DIR` para apuntar a un directorio compartido, asegura los permisos de archivo adecuados (`chmod 600 config.toml`).
