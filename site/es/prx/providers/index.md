---
title: Proveedores LLM
description: Vision general de los 9+ proveedores LLM soportados por PRX, incluyendo matriz de capacidades, configuracion, cadenas de respaldo y enrutamiento.
---
# Proveedores LLM

PRX se conecta a modelos de lenguaje grandes a traves de **proveedores** -- backends intercambiables que implementan el trait `Provider`. Cada proveedor maneja autenticacion, formato de solicitudes, streaming y clasificacion de errores para una API LLM especifica.

PRX incluye 9 proveedores integrados, un endpoint compatible con OpenAI para servicios de terceros, e infraestructura para cadenas de respaldo y enrutamiento inteligente.

## Matriz de capacidades

| Proveedor | Modelos clave | Streaming | Vision | Uso de herramientas | OAuth | Auto-alojado |
|-----------|--------------|-----------|--------|-------------------|-------|-------------|
| [Anthropic](#anthropic) | Claude Opus 4, Claude Sonnet 4 | Si | Si | Si | Si (Claude Code) | No |
| [OpenAI](#openai) | GPT-4o, o1, o3 | Si | Si | Si | No | No |
| [Google Gemini](#google-gemini) | Gemini 2.0 Flash, Gemini 1.5 Pro | Si | Si | Si | Si (Gemini CLI) | No |
| [OpenAI Codex](/es/prx/providers/local-and-coding#openai-codex) | Modelos Codex | Si | No | Si | Si | No |
| [GitHub Copilot](/es/prx/providers/local-and-coding#github-copilot) | Modelos Copilot Chat | Si | No | Si | Si (Device Flow) | No |
| [Ollama](/es/prx/providers/local-and-coding#ollama) | Llama 3, Mistral, Qwen, cualquier GGUF | Si | Depende del modelo | Si | No | Si |
| [AWS Bedrock](#aws-bedrock) | Claude, Titan, Llama | Si | Depende del modelo | Depende del modelo | AWS IAM | No |
| [GLM](#glm) | GLM-4, Zhipu, Minimax, Moonshot, Qwen, Z.AI | Si | Depende del modelo | Depende del modelo | Si (Minimax/Qwen) | No |
| [OpenRouter](#openrouter) | 200+ modelos de multiples proveedores | Si | Depende del modelo | Depende del modelo | No | No |
| [Compatible personalizado](/es/prx/providers/local-and-coding#custom-compatible) | Cualquier API compatible con OpenAI | Si | Depende del endpoint | Depende del endpoint | No | Si |

## Configuracion rapida

Los proveedores se configuran en `~/.config/prx/config.toml` (o `~/.prx/config.toml`). Como minimo, establece el proveedor por defecto y proporciona una clave API:

```toml
# Select the default provider and model
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (can also be set via ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."
```

Para proveedores auto-alojados como Ollama, especifica el endpoint:

```toml
default_provider = "ollama"
default_model = "llama3:70b"
api_url = "http://localhost:11434"
```

Cada proveedor resuelve su clave API de (en orden):

1. El campo `api_key` en `config.toml`
2. Variable de entorno especifica del proveedor (ej., `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`)
3. La variable de entorno generica `API_KEY`

Consulta [Variables de entorno](/es/prx/config/#environment) para la lista completa de variables soportadas.

## Cadenas de respaldo con ReliableProvider

PRX envuelve las llamadas a proveedores en una capa `ReliableProvider` que proporciona:

- **Reintento automatico** con backoff exponencial para fallos transitorios (5xx, limites de velocidad 429, timeouts de red)
- **Cadenas de respaldo** -- cuando el proveedor primario falla, las solicitudes se enrutan automaticamente al siguiente proveedor en la cadena
- **Deteccion de errores no reintentables** -- errores de cliente como claves API invalidas (401/403) y modelos desconocidos (404) fallan rapido sin desperdiciar reintentos

Configura la confiabilidad en la seccion `[reliability]`:

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

Cuando el proveedor primario (ej., Anthropic) devuelve un error transitorio, PRX reintenta hasta `max_retries` veces con backoff. Si todos los reintentos se agotan, pasa al primer proveedor de respaldo. La cadena de respaldo continua hasta obtener una respuesta exitosa o agotar todos los proveedores.

### Clasificacion de errores

El ReliableProvider clasifica errores en dos categorias:

- **Reintentables**: HTTP 5xx, 429 (limite de velocidad), 408 (timeout), errores de red
- **No reintentables**: HTTP 4xx (excepto 429/408), claves API invalidas, modelos desconocidos, respuestas malformadas

Los errores no reintentables omiten los reintentos y pasan inmediatamente al siguiente proveedor, evitando latencia desperdiciada.

## Integracion con el router

Para configuraciones avanzadas multi-modelo, PRX soporta un router LLM heuristico que selecciona el proveedor y modelo optimo por solicitud basandose en:

- **Puntuacion de capacidades** -- emparejar la complejidad de la consulta con las fortalezas del modelo
- **Calificacion Elo** -- rastrear el rendimiento del modelo a lo largo del tiempo
- **Optimizacion de costos** -- preferir modelos mas baratos para consultas simples
- **Ponderacion de latencia** -- considerar el tiempo de respuesta
- **Enrutamiento semantico KNN** -- usar embeddings de consultas historicas para enrutamiento basado en similitud
- **Escalacion Automix** -- comenzar con un modelo barato y escalar a un modelo premium cuando la confianza es baja

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
premium_model_id = "anthropic/claude-sonnet-4-6"
```

Consulta [Configuracion del router](/es/prx/router/) para detalles completos.

## Paginas de proveedores

- [Anthropic (Claude)](#anthropic)
- [OpenAI](#openai)
- [Google Gemini](#google-gemini)
- [OpenAI Codex](/es/prx/providers/local-and-coding#openai-codex)
- [GitHub Copilot](/es/prx/providers/local-and-coding#github-copilot)
- [Ollama](/es/prx/providers/local-and-coding#ollama)
- [AWS Bedrock](#aws-bedrock)
- [GLM (Zhipu / Minimax / Moonshot / Qwen / Z.AI)](#glm)
- [OpenRouter](#openrouter)
- [Endpoint compatible personalizado](/es/prx/providers/local-and-coding#custom-compatible)

---

## Anthropic {#anthropic}

> Accede a modelos Claude (Opus, Sonnet, Haiku) via la API de mensajes de Anthropic con uso nativo de herramientas, vision, cache de prompts y auto-renovacion de tokens OAuth.

### Requisitos previos

- Una clave API de Anthropic de [console.anthropic.com](https://console.anthropic.com/), **o**
- Un token OAuth de Claude Code (auto-detectado desde `~/.claude/.credentials.json`)

### Configuracion rapida

#### 1. Obtener clave API

1. Registrarse en [console.anthropic.com](https://console.anthropic.com/)
2. Navegar a **API Keys** en el panel
3. Hacer clic en **Create Key** y copiar la clave (comienza con `sk-ant-`)

#### 2. Configurar

```toml
[default]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
```

O establecer la variable de entorno:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

#### 3. Verificar

```bash
prx doctor models
```

### Modelos disponibles

| Modelo | Contexto | Vision | Uso de herramientas | Notas |
|--------|----------|--------|-------------------|-------|
| `claude-opus-4-20250514` | 200K | Si | Si | Mas capaz, mejor para razonamiento complejo |
| `claude-sonnet-4-20250514` | 200K | Si | Si | Mejor equilibrio de velocidad y capacidad |
| `claude-haiku-3-5-20241022` | 200K | Si | Si | Mas rapido, mas economico |
| `claude-sonnet-4-6` | 200K | Si | Si | Ultima version de Sonnet |
| `claude-opus-4-6` | 200K | Si | Si | Ultima version de Opus |

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | requerido | Clave API de Anthropic (`sk-ant-...`) o token OAuth |
| `api_url` | string | `https://api.anthropic.com` | URL base personalizada de la API (para proxies) |
| `model` | string | `claude-sonnet-4-20250514` | Modelo por defecto a usar |

### Caracteristicas

#### Llamada nativa a herramientas

PRX envia definiciones de herramientas en el formato nativo de Anthropic con `input_schema`, evitando la conversion con perdidas del formato OpenAI a Anthropic. Los resultados de herramientas se envuelven correctamente como bloques de contenido `tool_result`.

#### Vision (analisis de imagenes)

Las imagenes incrustadas en mensajes como marcadores `[IMAGE:data:image/png;base64,...]` se convierten automaticamente a bloques de contenido `image` nativos de Anthropic con los campos `media_type` y `source_type` apropiados. Se soportan imagenes de hasta 20 MB (se registra una advertencia para payloads que excedan este tamano).

#### Cache de prompts

PRX aplica automaticamente el cache efimero de prompts de Anthropic para reducir costos y latencia:

- **Prompts del sistema** mas grandes que ~1024 tokens (3 KB) reciben un bloque `cache_control`
- **Conversaciones** con mas de 4 mensajes no del sistema tienen el ultimo mensaje en cache
- **Definiciones de herramientas** tienen la ultima herramienta marcada con `cache_control: ephemeral`

No se requiere configuracion; el cache se aplica de forma transparente.

#### Auto-renovacion de token OAuth

Cuando se usan credenciales de Claude Code, PRX automaticamente:

1. Detecta tokens OAuth en cache desde `~/.claude/.credentials.json`
2. Renueva proactivamente los tokens 90 segundos antes de expirar
3. Reintenta ante respuestas 401 con un token fresco
4. Persiste las credenciales renovadas de vuelta al disco

Esto significa que `prx` puede usar un inicio de sesion existente de Claude Code con cero configuracion adicional.

#### Integracion con Claude Code

PRX reconoce las siguientes fuentes de autenticacion de Anthropic:

| Fuente | Deteccion |
|--------|-----------|
| Clave API directa | Prefijo `sk-ant-api-...`, enviada via cabecera `x-api-key` |
| Token de configuracion OAuth | Prefijo `sk-ant-oat01-...`, enviado via `Authorization: Bearer` con cabecera `anthropic-beta` |
| Credencial en cache de Claude Code | `~/.claude/.credentials.json` con `access_token` + `refresh_token` |
| Variable de entorno | `ANTHROPIC_API_KEY` |

#### URL base personalizada

Para enrutar a traves de un proxy o endpoint alternativo:

```toml
[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
api_url = "https://my-proxy.example.com"
```

### Alias del proveedor

Los siguientes nombres resuelven al proveedor Anthropic:

- `anthropic`
- `claude-code`
- `claude-cli`

### Solucion de problemas

#### "Anthropic credentials not set"

PRX no pudo encontrar ninguna autenticacion. Asegurate de que uno de estos este configurado:

1. Variable de entorno `ANTHROPIC_API_KEY`
2. `api_key` en `config.toml` bajo `[providers.anthropic]`
3. Un `~/.claude/.credentials.json` valido de Claude Code

#### 401 Unauthorized

- **Clave API**: Verifica que comienza con `sk-ant-api-` y no ha expirado
- **Token OAuth**: Ejecuta `prx auth login --provider anthropic` para re-autenticar, o reinicia Claude Code para renovar el token
- **Problema de proxy**: Si usas un `api_url` personalizado, confirma que el proxy reenvie correctamente la cabecera `x-api-key` o `Authorization`

#### Payload de imagen demasiado grande

Anthropic recomienda imagenes menores a 20 MB en forma codificada en base64. Redimensiona o comprime imagenes grandes antes de enviar.

#### El cache de prompts no funciona

El cache es automatico pero requiere:
- Prompt del sistema > 3 KB para activar cache a nivel de sistema
- Mas de 4 mensajes no del sistema para activar cache de conversacion
- Version de API `2023-06-01` (establecida automaticamente por PRX)

---

## OpenAI {#openai}

> Accede a modelos GPT via la API de Chat Completions de OpenAI con llamada nativa a funciones, vision y soporte para modelos de razonamiento.

### Requisitos previos

- Una clave API de OpenAI de [platform.openai.com](https://platform.openai.com/)

### Configuracion rapida

#### 1. Obtener clave API

1. Registrarse en [platform.openai.com](https://platform.openai.com/)
2. Navegar a **API Keys** en la barra lateral izquierda
3. Hacer clic en **Create new secret key** y copiarla (comienza con `sk-`)

#### 2. Configurar

```toml
[default]
provider = "openai"
model = "gpt-4o"

[providers.openai]
api_key = "${OPENAI_API_KEY}"
```

O establecer la variable de entorno:

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. Verificar

```bash
prx doctor models
```

### Modelos disponibles

| Modelo | Contexto | Vision | Uso de herramientas | Notas |
|--------|----------|--------|-------------------|-------|
| `gpt-4o` | 128K | Si | Si | Mejor modelo de proposito general |
| `gpt-4o-mini` | 128K | Si | Si | Mas pequeno, rapido y economico |
| `gpt-4-turbo` | 128K | Si | Si | Modelo insignia de generacion anterior |
| `o3` | 128K | Si | Si | Modelo de razonamiento |
| `o4-mini` | 128K | Si | Si | Modelo de razonamiento mas pequeno |
| `gpt-4` | 8K | No | Si | GPT-4 original |

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | requerido | Clave API de OpenAI (`sk-...`) |
| `api_url` | string | `https://api.openai.com/v1` | URL base personalizada de la API |
| `model` | string | `gpt-4o` | Modelo por defecto a usar |

### Caracteristicas

#### Llamada nativa a funciones

PRX envia herramientas en el formato nativo `function` de OpenAI. Las definiciones de herramientas incluyen `name`, `description` y `parameters` (JSON Schema). El proveedor soporta `tool_choice: "auto"` para seleccion automatica de herramientas.

#### Vision

Los modelos con capacidad de vision (GPT-4o, GPT-4o-mini) pueden analizar imagenes incluidas en la conversacion. Las imagenes se envian en linea a traves del formato de mensaje estandar.

#### Soporte para modelos de razonamiento

Para modelos de razonamiento (o1, o3, o4-mini), PRX maneja automaticamente el fallback de `reasoning_content`. Cuando el modelo devuelve salida en `reasoning_content` en lugar de `content`, PRX extrae el texto de razonamiento de forma transparente.

#### Conversaciones multi-turno

El historial completo de conversacion se preserva y envia a la API, incluyendo prompts del sistema, mensajes del usuario, respuestas del asistente y pares de llamada/resultado de herramientas en el formato estructurado nativo de OpenAI.

#### URL base personalizada

Para usar un proxy, Azure OpenAI o cualquier endpoint compatible con OpenAI:

```toml
[providers.openai]
api_key = "${OPENAI_API_KEY}"
api_url = "https://my-proxy.example.com/v1"
```

#### Precalentamiento de conexion

Al iniciar, PRX envia una solicitud ligera `GET /models` para establecer TLS y pooling de conexiones HTTP/2, reduciendo la latencia en la primera solicitud real.

### Solucion de problemas

#### "OpenAI API key not set"

Establece la variable de entorno `OPENAI_API_KEY` o agrega `api_key` a `[providers.openai]` en tu `config.toml`.

#### 429 Rate Limit

OpenAI aplica limites de tokens y solicitudes por minuto. Soluciones:
- Esperar y reintentar (PRX maneja esto automaticamente con el wrapper de proveedor confiable)
- Actualizar tu plan de OpenAI para limites de velocidad mas altos
- Usar `fallback_providers` para recurrir a otro proveedor durante la limitacion de velocidad

#### Respuesta vacia de modelos de razonamiento

Si usas o1/o3/o4-mini y obtienes respuestas vacias, este es el comportamiento esperado cuando la salida del modelo esta completamente en `reasoning_content`. PRX automaticamente recurre a `reasoning_content` cuando `content` esta vacio.

---

## Google Gemini {#google-gemini}

> Accede a modelos Gemini via la API de Lenguaje Generativo de Google con soporte para claves API, tokens OAuth de Gemini CLI y ventanas de contexto largas de hasta 2M tokens.

### Requisitos previos

- Una clave API de Google AI Studio de [aistudio.google.com](https://aistudio.google.com/app/apikey), **o**
- Gemini CLI instalado y autenticado (comando `gemini`), **o**
- Una variable de entorno `GEMINI_API_KEY` o `GOOGLE_API_KEY`

### Configuracion rapida

#### 1. Obtener clave API

**Opcion A: Clave API (recomendada para la mayoria de usuarios)**

1. Visitar [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Hacer clic en **Create API key**
3. Copiar la clave

**Opcion B: Gemini CLI (cero configuracion para usuarios existentes)**

Si ya usas el Gemini CLI, PRX detecta automaticamente tu token OAuth desde `~/.gemini/oauth_creds.json`. No se necesita configuracion adicional.

#### 2. Configurar

```toml
[default]
provider = "gemini"
model = "gemini-2.5-flash"

[providers.gemini]
api_key = "${GEMINI_API_KEY}"
```

O establecer la variable de entorno:

```bash
export GEMINI_API_KEY="AIza..."
```

#### 3. Verificar

```bash
prx doctor models
```

### Modelos disponibles

| Modelo | Contexto | Vision | Uso de herramientas | Notas |
|--------|----------|--------|-------------------|-------|
| `gemini-2.5-pro` | 1M | Si | Si | Modelo Gemini mas capaz |
| `gemini-2.5-flash` | 1M | Si | Si | Rapido y economico |
| `gemini-2.0-flash` | 1M | Si | Si | Flash de generacion anterior |
| `gemini-1.5-pro` | 2M | Si | Si | Ventana de contexto mas larga |
| `gemini-1.5-flash` | 1M | Si | Si | Generacion anterior |

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | opcional | Clave API de Google AI (`AIza...`) |
| `model` | string | `gemini-2.5-flash` | Modelo por defecto a usar |

### Caracteristicas

#### Multiples metodos de autenticacion

PRX resuelve credenciales de Gemini en este orden de prioridad:

| Prioridad | Fuente | Como funciona |
|-----------|--------|--------------|
| 1 | Clave API explicita en config | Enviada como parametro de consulta `?key=` a la API publica |
| 2 | Variable de entorno `GEMINI_API_KEY` | Igual que arriba |
| 3 | Variable de entorno `GOOGLE_API_KEY` | Igual que arriba |
| 4 | Token OAuth de Gemini CLI | Enviado como `Authorization: Bearer` a la API interna de Code Assist |

#### Integracion OAuth de Gemini CLI

Si te has autenticado con el Gemini CLI (comando `gemini`), PRX automaticamente:

1. Lee `~/.gemini/oauth_creds.json`
2. Verifica la expiracion del token (omite tokens expirados con una advertencia)
3. Enruta solicitudes a la API interna de Code Assist de Google (`cloudcode-pa.googleapis.com`) usando el formato de envoltorio apropiado

Esto significa que los usuarios existentes de Gemini CLI pueden usar PRX con cero configuracion adicional.

#### Ventanas de contexto largas

Los modelos Gemini soportan ventanas de contexto extremadamente largas (hasta 2M tokens para Gemini 1.5 Pro). PRX establece `maxOutputTokens` a 8192 por defecto. El historial completo de conversacion se envia como `contents` con el mapeo de roles apropiado (`user`/`model`).

#### Instrucciones del sistema

Los prompts del sistema se envian usando el campo nativo `systemInstruction` de Gemini (no como un mensaje regular), asegurando que sean manejados correctamente por el modelo.

#### Formato automatico de nombre de modelo

PRX automaticamente antepone `models/` a los nombres de modelo cuando es necesario. Tanto `gemini-2.5-flash` como `models/gemini-2.5-flash` funcionan correctamente.

### Alias del proveedor

Los siguientes nombres resuelven al proveedor Gemini:

- `gemini`
- `google`
- `google-gemini`

### Solucion de problemas

#### "Gemini API key not found"

PRX no pudo encontrar ninguna autenticacion. Opciones:

1. Establecer la variable de entorno `GEMINI_API_KEY`
2. Ejecutar el CLI `gemini` para autenticar (los tokens se reutilizaran automaticamente)
3. Obtener una clave API de [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
4. Ejecutar `prx onboard` para configurar interactivamente

#### "400 Bad Request: API key not valid" con Gemini CLI

Esto ocurre cuando los tokens OAuth del Gemini CLI se envian al endpoint de la API publica. PRX maneja esto enrutando tokens OAuth al endpoint interno `cloudcode-pa.googleapis.com` automaticamente. Si ves este error, asegurate de estar usando la ultima version de PRX.

#### "Gemini CLI OAuth token expired"

Vuelve a ejecutar el CLI `gemini` para renovar tu token. PRX no renueva automaticamente los tokens del Gemini CLI (a diferencia de los tokens OAuth de Anthropic).

#### 403 Forbidden

Tu clave API puede no tener habilitada la API de Lenguaje Generativo. Ve a la [Google Cloud Console](https://console.cloud.google.com/) y habilita la **Generative Language API** para tu proyecto.

---

## AWS Bedrock {#aws-bedrock}

> Accede a modelos fundacionales (Claude, Titan, Llama, Mistral y mas) a traves de la API Converse de AWS Bedrock con autenticacion SigV4, llamada nativa a herramientas y cache de prompts.

### Requisitos previos

- Una cuenta AWS con acceso a modelos de Bedrock habilitado
- Credenciales AWS (Access Key ID + Secret Access Key) con permisos `bedrock:InvokeModel`

### Configuracion rapida

#### 1. Habilitar acceso a modelos

1. Abrir la [Consola AWS Bedrock](https://console.aws.amazon.com/bedrock/)
2. Navegar a **Model access** en la barra lateral izquierda
3. Solicitar acceso a los modelos que deseas usar (ej., Anthropic Claude, Meta Llama)

#### 2. Configurar credenciales AWS

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"  # optional, defaults to us-east-1
```

#### 3. Configurar PRX

```toml
[default]
provider = "bedrock"
model = "anthropic.claude-sonnet-4-20250514-v1:0"
```

#### 4. Verificar

```bash
prx doctor models
```

### Modelos disponibles

Los IDs de modelo siguen el formato de Bedrock `<provider>.<model>-<version>`:

| ID del modelo | Proveedor | Contexto | Vision | Uso de herramientas | Notas |
|--------------|----------|----------|--------|-------------------|-------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | 200K | Si | Si | Claude Sonnet 4 |
| `anthropic.claude-sonnet-4-6-v1:0` | Anthropic | 200K | Si | Si | Ultimo Claude Sonnet |
| `anthropic.claude-opus-4-6-v1:0` | Anthropic | 200K | Si | Si | Claude Opus |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Anthropic | 200K | Si | Si | Modelo Claude rapido |
| `meta.llama3-1-70b-instruct-v1:0` | Meta | 128K | No | Si | Llama 3.1 70B |
| `mistral.mistral-large-2407-v1:0` | Mistral | 128K | No | Si | Mistral Large |
| `amazon.titan-text-premier-v1:0` | Amazon | 32K | No | No | Amazon Titan |

Consulta la [documentacion de AWS Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html) para la lista completa de modelos disponibles en tu region.

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `model` | string | requerido | ID de modelo de Bedrock (ej., `anthropic.claude-sonnet-4-6`) |

La autenticacion se maneja completamente a traves de variables de entorno AWS:

| Variable de entorno | Requerida | Descripcion |
|--------------------|----------|-------------|
| `AWS_ACCESS_KEY_ID` | Si | ID de clave de acceso AWS |
| `AWS_SECRET_ACCESS_KEY` | Si | Clave de acceso secreta AWS |
| `AWS_SESSION_TOKEN` | No | Token de sesion temporal (para roles asumidos) |
| `AWS_REGION` | No | Region AWS (por defecto: `us-east-1`) |
| `AWS_DEFAULT_REGION` | No | Region de respaldo si `AWS_REGION` no esta establecida |

### Caracteristicas

#### Firma SigV4 sin dependencias

PRX implementa la firma de solicitudes AWS SigV4 usando solo los crates `hmac` y `sha2`, sin dependencia del SDK de AWS. Esto mantiene el binario pequeno y evita conflictos de versiones del SDK.

#### API Converse

PRX usa la API Converse de Bedrock (no la API legacy InvokeModel), que proporciona un formato de mensaje unificado, llamada estructurada a herramientas, soporte de prompts del sistema y formato de respuesta consistente.

#### Cache de prompts

PRX aplica heuristicas de cache de prompts de Bedrock: prompts del sistema > 3 KB reciben un bloque `cachePoint`, y conversaciones con > 4 mensajes no del sistema tienen el ultimo mensaje anotado con un `cachePoint`.

### Alias del proveedor

Los siguientes nombres resuelven al proveedor Bedrock:

- `bedrock`
- `aws-bedrock`

### Solucion de problemas

#### "AWS Bedrock credentials not set"

Asegurate de que tanto `AWS_ACCESS_KEY_ID` como `AWS_SECRET_ACCESS_KEY` estan establecidas como variables de entorno. PRX no lee de `~/.aws/credentials` ni `~/.aws/config`.

#### 403 AccessDeniedException

Causas comunes:
- El usuario/rol IAM no tiene permiso `bedrock:InvokeModel`
- No has solicitado acceso al modelo en la consola de Bedrock
- El modelo no esta disponible en tu region configurada

#### SignatureDoesNotMatch

Esto usualmente indica desfase de reloj. Asegurate de que el reloj de tu sistema esta sincronizado:
```bash
# Linux
sudo ntpdate pool.ntp.org
# macOS
sudo sntp -sS pool.ntp.org
```

---

## GLM (Zhipu AI) {#glm}

> Accede a modelos GLM de Zhipu y una familia de proveedores de IA chinos a traves de una configuracion unificada. Incluye alias para Minimax, Moonshot (Kimi), Qwen (DashScope) y Z.AI.

### Requisitos previos

- Una clave API de Zhipu AI de [open.bigmodel.cn](https://open.bigmodel.cn/) (para modelos GLM), **o**
- Claves API para el proveedor especifico que deseas usar (Minimax, Moonshot, Qwen, etc.)

### Configuracion rapida

#### 1. Obtener clave API

1. Registrarse en [open.bigmodel.cn](https://open.bigmodel.cn/)
2. Navegar a la seccion de API Keys
3. Crear una nueva clave (formato: `id.secret`)

#### 2. Configurar

```toml
[default]
provider = "glm"
model = "glm-4-plus"

[providers.glm]
api_key = "${GLM_API_KEY}"
```

O establecer la variable de entorno:

```bash
export GLM_API_KEY="abc123.secretXYZ"
```

#### 3. Verificar

```bash
prx doctor models
```

### Modelos disponibles

#### Modelos GLM

| Modelo | Contexto | Vision | Uso de herramientas | Notas |
|--------|----------|--------|-------------------|-------|
| `glm-4-plus` | 128K | Si | Si | Modelo GLM mas capaz |
| `glm-4` | 128K | Si | Si | GLM-4 estandar |
| `glm-4-flash` | 128K | Si | Si | Rapido y economico |
| `glm-4v` | 128K | Si | Si | Optimizado para vision |

#### Proveedores con alias

PRX tambien soporta estos proveedores como alias que se enrutan a traves de la interfaz compatible con OpenAI:

| Proveedor | Nombres de alias | URL base | Modelos clave |
|-----------|-----------------|----------|--------------|
| **Minimax** | `minimax`, `minimax-intl`, `minimax-cn` | `api.minimax.io/v1` (intl), `api.minimaxi.com/v1` (CN) | `MiniMax-Text-01`, `abab6.5s` |
| **Moonshot** | `moonshot`, `kimi`, `moonshot-intl`, `kimi-cn` | `api.moonshot.ai/v1` (intl), `api.moonshot.cn/v1` (CN) | `moonshot-v1-128k`, `moonshot-v1-32k` |
| **Qwen** | `qwen`, `dashscope`, `qwen-intl`, `qwen-us` | `dashscope.aliyuncs.com` (CN), `dashscope-intl.aliyuncs.com` (intl) | `qwen-max`, `qwen-plus`, `qwen-turbo` |
| **Z.AI** | `zai`, `z.ai`, `zai-cn` | `api.z.ai/api/coding/paas/v4` (global), `open.bigmodel.cn/api/coding/paas/v4` (CN) | Modelos de codificacion Z.AI |

### Referencia de configuracion

#### GLM (proveedor nativo)

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | requerido | Clave API GLM en formato `id.secret` |
| `model` | string | requerido | Nombre del modelo GLM |

#### Proveedores con alias (compatible con OpenAI)

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | requerido | Clave API especifica del proveedor |
| `api_url` | string | auto-detectada | Sobreescritura de la URL base por defecto |
| `model` | string | requerido | Nombre del modelo |

### Caracteristicas

#### Autenticacion JWT

GLM usa autenticacion basada en JWT en lugar de claves API simples. PRX automaticamente:

1. Divide la clave API en componentes `id` y `secret`
2. Genera un token JWT con cabecera, payload y firma HMAC-SHA256
3. Almacena el JWT en cache durante 3 minutos (el token expira a los 3.5 minutos)
4. Lo envia como `Authorization: Bearer <jwt>`

#### Endpoints regionales

La mayoria de los proveedores con alias ofrecen endpoints tanto internacionales como de China continental:

```toml
# International (default for most)
provider = "moonshot-intl"

# China mainland
provider = "moonshot-cn"

# Explicit regional variants
provider = "qwen-us"      # US region
provider = "qwen-intl"    # International
provider = "qwen-cn"      # China mainland
```

#### Soporte OAuth de Minimax

Minimax soporta autenticacion con token OAuth:

```bash
export MINIMAX_OAUTH_TOKEN="..."
export MINIMAX_OAUTH_REFRESH_TOKEN="..."
```

Establece `provider = "minimax-oauth"` o `provider = "minimax-oauth-cn"` para usar OAuth en lugar de autenticacion por clave API.

#### Modos OAuth y de codificacion de Qwen

Qwen ofrece modos de acceso adicionales:

- **Qwen OAuth**: `provider = "qwen-oauth"` o `provider = "qwen-code"` para acceso basado en OAuth
- **Qwen Coding**: `provider = "qwen-coding"` o `provider = "dashscope-coding"` para el endpoint de API especializado en codificacion

### Referencia de alias de proveedores

| Alias | Resuelve a | Endpoint |
|-------|-----------|----------|
| `glm`, `zhipu`, `glm-global`, `zhipu-global` | GLM (global) | `api.z.ai/api/paas/v4` |
| `glm-cn`, `zhipu-cn`, `bigmodel` | GLM (CN) | `open.bigmodel.cn/api/paas/v4` |
| `minimax`, `minimax-intl`, `minimax-global` | MiniMax (intl) | `api.minimax.io/v1` |
| `minimax-cn`, `minimaxi` | MiniMax (CN) | `api.minimaxi.com/v1` |
| `moonshot`, `kimi`, `moonshot-cn`, `kimi-cn` | Moonshot (CN) | `api.moonshot.cn/v1` |
| `moonshot-intl`, `kimi-intl`, `kimi-global` | Moonshot (intl) | `api.moonshot.ai/v1` |
| `qwen`, `dashscope`, `qwen-cn` | Qwen (CN) | `dashscope.aliyuncs.com` |
| `qwen-intl`, `dashscope-intl` | Qwen (intl) | `dashscope-intl.aliyuncs.com` |
| `qwen-us`, `dashscope-us` | Qwen (US) | `dashscope-us.aliyuncs.com` |
| `zai`, `z.ai` | Z.AI (global) | `api.z.ai/api/coding/paas/v4` |
| `zai-cn`, `z.ai-cn` | Z.AI (CN) | `open.bigmodel.cn/api/coding/paas/v4` |

### Solucion de problemas

#### "GLM API key not set or invalid format"

La clave API de GLM debe estar en formato `id.secret` (contiene exactamente un punto). Verifica el formato de tu clave:
```
abc123.secretXYZ  # correct
abc123secretXYZ   # wrong - missing dot
```

#### La generacion de JWT falla

Asegurate de que el reloj de tu sistema es preciso. Los tokens JWT incluyen una marca de tiempo y expiran despues de 3.5 minutos.

#### MiniMax rechaza "role: system"

MiniMax no acepta mensajes `role: system`. PRX automaticamente fusiona el contenido del mensaje del sistema en el primer mensaje del usuario cuando se usan proveedores MiniMax.

#### Timeout de Qwen/DashScope

La API DashScope de Qwen requiere HTTP/1.1 (no HTTP/2). PRX automaticamente fuerza HTTP/1.1 para endpoints DashScope. Si experimentas timeouts, asegurate de que tu red permite conexiones HTTP/1.1.

#### Errores de endpoint regional

Si obtienes errores de conexion, intenta cambiar entre endpoints regionales:
- Usuarios en China: Usa variantes `*-cn`
- Usuarios internacionales: Usa variantes `*-intl` o base
- Usuarios en EE.UU.: Prueba `qwen-us` para Qwen

---

## OpenRouter {#openrouter}

> Accede a mas de 200 modelos de multiples proveedores (OpenAI, Anthropic, Google, Meta, Mistral y mas) a traves de una unica clave API e interfaz unificada.

### Requisitos previos

- Una clave API de OpenRouter de [openrouter.ai](https://openrouter.ai/)

### Configuracion rapida

#### 1. Obtener clave API

1. Registrarse en [openrouter.ai](https://openrouter.ai/)
2. Ir a **Keys** en tu panel
3. Hacer clic en **Create Key** y copiarla (comienza con `sk-or-`)

#### 2. Configurar

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[providers.openrouter]
api_key = "${OPENROUTER_API_KEY}"
```

O establecer la variable de entorno:

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. Verificar

```bash
prx doctor models
```

### Modelos disponibles

OpenRouter proporciona acceso a cientos de modelos. Algunas opciones populares:

| Modelo | Proveedor | Contexto | Vision | Uso de herramientas | Notas |
|--------|----------|----------|--------|-------------------|-------|
| `anthropic/claude-sonnet-4` | Anthropic | 200K | Si | Si | Claude Sonnet 4 |
| `anthropic/claude-opus-4` | Anthropic | 200K | Si | Si | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | Si | Si | GPT-4o |
| `openai/o3` | OpenAI | 128K | Si | Si | Modelo de razonamiento |
| `google/gemini-2.5-pro` | Google | 1M | Si | Si | Gemini Pro |
| `google/gemini-2.5-flash` | Google | 1M | Si | Si | Gemini Flash |
| `meta-llama/llama-3.1-405b-instruct` | Meta | 128K | No | Si | Mayor modelo abierto |
| `deepseek/deepseek-chat` | DeepSeek | 128K | No | Si | DeepSeek V3 |
| `mistralai/mistral-large` | Mistral | 128K | No | Si | Mistral Large |
| `x-ai/grok-2` | xAI | 128K | No | Si | Grok 2 |

Explora la lista completa de modelos en [openrouter.ai/models](https://openrouter.ai/models).

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | requerido | Clave API de OpenRouter (`sk-or-...`) |
| `model` | string | requerido | ID del modelo en formato `proveedor/modelo` |

### Caracteristicas

#### Acceso unificado multi-proveedor

Con una unica clave API de OpenRouter, puedes acceder a modelos de OpenAI, Anthropic, Google, Meta, Mistral, Cohere y muchos mas. Esto elimina la necesidad de gestionar multiples claves API.

#### API compatible con OpenAI

OpenRouter expone una API de Chat Completions compatible con OpenAI en `https://openrouter.ai/api/v1/chat/completions`.

#### Llamada nativa a herramientas

Las herramientas se envian en el formato nativo de llamada a funciones de OpenAI. El proveedor soporta `tool_choice: "auto"` y maneja correctamente las respuestas estructuradas de `tool_calls`.

#### Precalentamiento de conexion

Al iniciar, PRX envia una solicitud ligera a `https://openrouter.ai/api/v1/auth/key` para verificar la clave API y establecer pooling de conexiones TLS/HTTP2.

### Proveedor por defecto

OpenRouter es el proveedor por defecto de PRX. Si no se especifica ningun `provider` en tu configuracion, PRX usa OpenRouter por defecto.

### Solucion de problemas

#### "OpenRouter API key not set"

Establece la variable de entorno `OPENROUTER_API_KEY` o agrega `api_key` bajo `[providers.openrouter]` en tu `config.toml`. Tambien puedes ejecutar `prx onboard` para configuracion interactiva.

#### 402 Payment Required

Tu cuenta de OpenRouter no tiene suficientes creditos. Agrega creditos en [openrouter.ai/credits](https://openrouter.ai/credits).

#### Errores especificos del modelo

Diferentes modelos en OpenRouter tienen diferentes capacidades y limites de velocidad. Si un modelo especifico devuelve errores:
- Verifica si el modelo soporta llamada a herramientas (no todos lo hacen)
- Confirma que el modelo no esta deprecado en OpenRouter
- Prueba una variante diferente del modelo

#### Respuestas lentas

OpenRouter enruta al proveedor subyacente. El tiempo de respuesta depende de la carga actual del proveedor del modelo, tu distancia geografica al proveedor y el tamano del modelo y longitud de contexto. Considera usar `fallback_providers` para cambiar a una conexion directa al proveedor si OpenRouter es lento.
