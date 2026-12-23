---
title: Proveedores locales y de codigo
---

# Proveedores locales y de codigo

---

## Ollama {#ollama}

> Ejecuta LLMs localmente o en infraestructura auto-alojada con Ollama. Soporta vision, llamada nativa a herramientas, modelos de razonamiento y enrutamiento opcional a la nube via Ollama Cloud.

### Requisitos previos

- [Ollama](https://ollama.com/) instalado y ejecutandose localmente, **o**
- Una instancia remota de Ollama con acceso de red

### Configuracion rapida

#### 1. Instalar Ollama

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Start the server
ollama serve
```

#### 2. Descargar un modelo

```bash
ollama pull qwen3
```

#### 3. Configurar

```toml
[default]
provider = "ollama"
model = "qwen3"
```

No se requiere clave API para uso local.

#### 4. Verificar

```bash
prx doctor models
```

### Modelos disponibles

Cualquier modelo disponible a traves de Ollama puede usarse. Opciones populares incluyen:

| Modelo | Parametros | Vision | Uso de herramientas | Notas |
|--------|-----------|--------|-------------------|-------|
| `qwen3` | 8B | No | Si | Excelente modelo multilingue para codigo |
| `qwen2.5-coder` | 7B | No | Si | Especializado en codigo |
| `llama3.1` | 8B/70B/405B | No | Si | Familia de modelos abiertos de Meta |
| `mistral-nemo` | 12B | No | Si | Razonamiento eficiente |
| `deepseek-r1` | 7B/14B/32B | No | Si | Modelo de razonamiento |
| `llava` | 7B/13B | Si | No | Vision + lenguaje |
| `gemma2` | 9B/27B | No | Si | Modelo abierto de Google |
| `codellama` | 7B/13B/34B | No | No | Llama especializado en codigo |

Ejecuta `ollama list` para ver tus modelos instalados.

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | opcional | Clave API para instancias remotas/nube de Ollama |
| `api_url` | string | `http://localhost:11434` | URL base del servidor Ollama |
| `model` | string | requerido | Nombre del modelo (ej., `qwen3`, `llama3.1:70b`) |
| `reasoning` | bool | opcional | Habilitar modo `think` para modelos de razonamiento |

### Caracteristicas

#### Cero configuracion para uso local

Al ejecutar Ollama localmente, no se necesita clave API ni configuracion especial. PRX se conecta automaticamente a `http://localhost:11434`.

#### Llamada nativa a herramientas

PRX usa el soporte nativo de llamada a herramientas de Ollama via `/api/chat`. Las definiciones de herramientas se envian en el cuerpo de la solicitud y los `tool_calls` estructurados son devueltos por modelos compatibles (qwen2.5, llama3.1, mistral-nemo, etc.).

PRX tambien maneja comportamientos peculiares de modelos:
- **Llamadas a herramientas anidadas**: `{"name": "tool_call", "arguments": {"name": "shell", ...}}` se desenvuelven automaticamente
- **Nombres con prefijo**: `tool.shell` se normaliza a `shell`
- **Mapeo de resultados de herramientas**: Los IDs de llamada a herramientas se rastrean y mapean a campos `tool_name` en mensajes de resultado de herramientas posteriores

#### Soporte de vision

Los modelos con capacidad de vision (ej., LLaVA) reciben imagenes via el campo nativo `images` de Ollama. PRX extrae automaticamente datos de imagen base64 de marcadores `[IMAGE:...]` y los envia como entradas de imagen separadas.

#### Modo de razonamiento

Para modelos de razonamiento (QwQ, DeepSeek-R1, etc.), habilita el parametro `think`:

```toml
[providers.ollama]
reasoning = true
```

Esto envia `"think": true` en la solicitud, habilitando el proceso de razonamiento interno del modelo. Si el modelo devuelve solo un campo `thinking` con contenido vacio, PRX proporciona un mensaje de respaldo elegante.

#### Instancias remotas y en la nube

Para conectar a un servidor Ollama remoto:

```toml
[providers.ollama]
api_url = "https://my-ollama-server.example.com:11434"
api_key = "${OLLAMA_API_KEY}"
```

La autenticacion solo se envia para endpoints no locales (cuando el host no es `localhost`, `127.0.0.1` o `::1`).

#### Enrutamiento a la nube

Agrega `:cloud` al nombre del modelo para forzar el enrutamiento a traves de una instancia remota de Ollama:

```bash
prx chat --model "qwen3:cloud"
```

El enrutamiento a la nube requiere:
- Un `api_url` no local
- Un `api_key` configurado

#### Timeout extendido

Las solicitudes de Ollama usan un timeout de 300 segundos (comparado con 120 segundos para proveedores en la nube), considerando la inferencia potencialmente mas lenta en hardware local.

### Solucion de problemas

#### "Is Ollama running?"

El error mas comun. Soluciones:
- Iniciar el servidor: `ollama serve`
- Verificar si el puerto es accesible: `curl http://localhost:11434`
- Si usas un puerto personalizado, actualiza `api_url` en tu configuracion

#### Modelo no encontrado

Descarga el modelo primero:
```bash
ollama pull qwen3
```

#### Respuestas vacias

Algunos modelos de razonamiento pueden devolver solo contenido `thinking` sin una respuesta final. Esto usualmente significa que el modelo se detuvo prematuramente. Intenta:
- Enviar la solicitud de nuevo
- Usar un modelo diferente
- Deshabilitar el modo de razonamiento si el modelo no lo soporta bien

#### Las llamadas a herramientas no funcionan

No todos los modelos de Ollama soportan llamada a herramientas. Modelos que funcionan bien:
- `qwen2.5` / `qwen3`
- `llama3.1`
- `mistral-nemo`
- `command-r`

#### Errores de enrutamiento a la nube

- "requested cloud routing, but Ollama endpoint is local": Establece `api_url` a un servidor remoto
- "requested cloud routing, but no API key is configured": Establece `api_key` o `OLLAMA_API_KEY`

---

## OpenAI Codex {#openai-codex}

> Accede a los modelos Codex de OpenAI via la API de Respuestas de ChatGPT usando el flujo de autenticacion OAuth2 de GitHub Copilot. Proporciona acceso a modelos GPT-5.x Codex con capacidades de razonamiento y llamada nativa a herramientas.

### Requisitos previos

- Una suscripcion ChatGPT Plus, Team o Enterprise
- Un token OAuth2 existente de Codex CLI o GitHub Copilot, **o** disposicion para ejecutar el flujo `prx auth login`

### Configuracion rapida

#### 1. Autenticar

```bash
prx auth login --provider openai-codex
```

Esto inicia el flujo de dispositivo OAuth de GitHub y almacena tokens en `~/.openprx/`.

#### 2. Configurar

```toml
[default]
provider = "openai-codex"
model = "gpt-5.3-codex"
```

#### 3. Verificar

```bash
prx doctor models
```

### Modelos disponibles

| Modelo | Contexto | Vision | Uso de herramientas | Notas |
|--------|----------|--------|-------------------|-------|
| `gpt-5.3-codex` | 128K | Si | Si | Ultimo modelo Codex, mayor capacidad |
| `gpt-5.2-codex` | 128K | Si | Si | Generacion anterior de Codex |
| `gpt-5.1-codex` | 128K | Si | Si | Version estable de Codex |
| `gpt-5.1-codex-mini` | 128K | Si | Si | Variante mas pequena y rapida de Codex |
| `gpt-5-codex` | 128K | Si | Si | Primera generacion Codex 5 |
| `o3` | 128K | Si | Si | Modelo de razonamiento de OpenAI |
| `o4-mini` | 128K | Si | Si | Modelo de razonamiento mas pequeno |

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `model` | string | `gpt-5.3-codex` | Modelo Codex por defecto a usar |

No se necesita clave API en la configuracion. La autenticacion se maneja a traves del flujo OAuth almacenado en `~/.openprx/`.

### Caracteristicas

#### API de Respuestas

A diferencia del proveedor estandar de OpenAI que usa la API de Chat Completions, el proveedor Codex usa la API de Respuestas mas reciente (`/codex/responses`) con:

- Streaming SSE con eventos de texto delta en tiempo real
- Items de salida `function_call` estructurados para uso de herramientas
- Control de esfuerzo de razonamiento (`minimal` / `low` / `medium` / `high` / `xhigh`)
- Resumenes de razonamiento en metadatos de respuesta

#### Esfuerzo de razonamiento automatico

PRX ajusta automaticamente el esfuerzo de razonamiento segun el modelo:

| Modelo | `minimal` | `xhigh` |
|--------|-----------|---------|
| `gpt-5.2-codex` / `gpt-5.3-codex` | Limitado a `low` | Permitido |
| `gpt-5.1` | Permitido | Limitado a `high` |
| `gpt-5.1-codex-mini` | Limitado a `medium` | Limitado a `high` |

Sobreescribe con la variable de entorno `ZEROCLAW_CODEX_REASONING_EFFORT`.

#### Gestion de tokens OAuth2

PRX gestiona el ciclo de vida completo de OAuth2:

1. **Login**: `prx auth login --provider openai-codex` inicia el flujo de codigo de dispositivo
2. **Almacenamiento de tokens**: Los tokens se almacenan cifrados en `~/.openprx/`
3. **Auto-renovacion**: Los tokens de acceso expirados se renuevan automaticamente usando el token de actualizacion almacenado
4. **Importacion de Codex CLI**: Si tienes una instalacion existente de Codex CLI, PRX puede importar sus tokens automaticamente

### Variables de entorno

| Variable | Descripcion |
|----------|-------------|
| `ZEROCLAW_CODEX_REASONING_EFFORT` | Sobreescribir esfuerzo de razonamiento (`minimal` / `low` / `medium` / `high` / `xhigh`) |
| `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` | Timeout de inactividad del stream en segundos (por defecto: 45, minimo: 5) |

### Solucion de problemas

#### "OpenAI Codex auth profile not found"

Ejecuta `prx auth login --provider openai-codex` para autenticar. Esto requiere una suscripcion ChatGPT.

#### "OpenAI Codex account id not found"

El token JWT no contiene un ID de cuenta. Re-autenticate con `prx auth login --provider openai-codex`.

#### Errores de timeout del stream

Si ves `provider_response_timeout kind=stream_idle_timeout`, el modelo esta tardando demasiado en responder. Opciones:
- Aumentar el timeout: `export ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS=120`
- Usar un modelo mas rapido como `gpt-5.1-codex-mini`

#### Error "payload_too_large"

La respuesta excedio 4 MB. Esto usualmente indica una respuesta del modelo inusualmente grande. Intenta dividir tu solicitud en partes mas pequenas.

---

## GitHub Copilot {#github-copilot}

> Accede a modelos de GitHub Copilot Chat via la API de Copilot con autenticacion automatica OAuth device-flow y gestion de tokens.

### Requisitos previos

- Una cuenta de GitHub con una suscripcion activa de **Copilot Individual**, **Copilot Business** o **Copilot Enterprise**
- Opcionalmente, un token de acceso personal de GitHub (de lo contrario, se usa el inicio de sesion interactivo device-flow)

### Configuracion rapida

#### 1. Autenticar

En el primer uso, PRX te pedira autenticar via el flujo de codigo de dispositivo de GitHub:

```
GitHub Copilot authentication is required.
Visit: https://github.com/login/device
Code: XXXX-XXXX
Waiting for authorization...
```

Alternativamente, proporciona un token de GitHub directamente:

```bash
export GITHUB_TOKEN="ghp_..."
```

#### 2. Configurar

```toml
[default]
provider = "copilot"
model = "gpt-4o"
```

#### 3. Verificar

```bash
prx doctor models
```

### Modelos disponibles

GitHub Copilot proporciona acceso a un conjunto curado de modelos. Los modelos exactos disponibles dependen del nivel de tu suscripcion de Copilot:

| Modelo | Contexto | Vision | Uso de herramientas | Notas |
|--------|----------|--------|-------------------|-------|
| `gpt-4o` | 128K | Si | Si | Modelo Copilot por defecto |
| `gpt-4o-mini` | 128K | Si | Si | Mas rapido, economico |
| `claude-sonnet-4` | 200K | Si | Si | Disponible en Copilot Enterprise |
| `o3-mini` | 128K | No | Si | Modelo de razonamiento |

La disponibilidad de modelos puede variar segun tu plan de GitHub Copilot y las ofertas actuales de modelos de GitHub.

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | opcional | Token de acceso personal de GitHub (`ghp_...` o `gho_...`) |
| `model` | string | `gpt-4o` | Modelo por defecto a usar |

### Caracteristicas

#### Autenticacion sin configuracion

El proveedor Copilot implementa el mismo flujo OAuth device-code usado por la extension Copilot de VS Code:

1. **Solicitud de codigo de dispositivo**: PRX solicita un codigo de dispositivo a GitHub
2. **Autorizacion del usuario**: Visitas `github.com/login/device` e ingresas el codigo
3. **Intercambio de token**: El token OAuth de GitHub se intercambia por una clave API de Copilot de corta duracion
4. **Cache automatico**: Los tokens se almacenan en `~/.openprx/copilot/` con permisos de archivo seguros (0600)
5. **Auto-renovacion**: Las claves API de Copilot expiradas se re-intercambian automaticamente sin re-autenticacion

#### Almacenamiento seguro de tokens

Los tokens se almacenan con seguridad estricta:
- Directorio: `~/.openprx/copilot/` con permisos 0700
- Archivos: `access-token` y `api-key.json` con permisos 0600
- En plataformas no Unix, se usa la creacion estandar de archivos

#### Llamada nativa a herramientas

Las herramientas se envian en formato compatible con OpenAI via la API de Chat Completions de Copilot (`/chat/completions`). El proveedor soporta `tool_choice: "auto"` para seleccion automatica de herramientas.

### Solucion de problemas

#### "Failed to get Copilot API key (401/403)"

Tu token OAuth de GitHub puede haber expirado o tu suscripcion de Copilot esta inactiva:
- Asegurate de que tu cuenta de GitHub tiene una suscripcion activa de Copilot
- PRX limpia automaticamente el token de acceso en cache ante 401/403 y volvera a solicitar inicio de sesion device-flow

#### "Timed out waiting for GitHub authorization"

El flujo device-code tiene un timeout de 15 minutos. Si expira:
- Ejecuta tu comando PRX de nuevo para obtener un nuevo codigo
- Asegurate de visitar la URL correcta e ingresar el codigo exacto mostrado

#### Modelos no disponibles

Los modelos disponibles dependen del nivel de tu suscripcion de Copilot:
- **Copilot Individual**: GPT-4o, GPT-4o-mini
- **Copilot Business/Enterprise**: Puede incluir modelos adicionales como Claude

Verifica tu suscripcion en [github.com/settings/copilot](https://github.com/settings/copilot).

---

## Compatible personalizado {#custom-compatible}

> Conecta PRX a cualquier API LLM que siga el formato de Chat Completions de OpenAI. Funciona con LiteLLM, vLLM, Groq, Mistral, xAI, Venice, Vercel AI, Cloudflare AI, HuggingFace Inference y cualquier otro servicio compatible con OpenAI.

### Requisitos previos

- Una API LLM en ejecucion que implemente el formato de Chat Completions de OpenAI (`/v1/chat/completions` o `/chat/completions`)
- Una clave API (si el servicio lo requiere)

### Configuracion rapida

#### 1. Identificar tu endpoint

Determina la URL base y el metodo de autenticacion de tu API. Por ejemplo:

- Groq: `https://api.groq.com/openai/v1`
- Mistral: `https://api.mistral.ai/v1`
- xAI: `https://api.x.ai/v1`
- vLLM local: `http://localhost:8000/v1`
- Proxy LiteLLM: `http://localhost:4000`

#### 2. Configurar

```toml
[default]
provider = "compatible"
model = "your-model-name"

[providers.compatible]
api_key = "${YOUR_API_KEY}"
api_url = "https://api.your-provider.com/v1"
```

#### 3. Verificar

```bash
prx doctor models
```

### Proveedores compatibles integrados

PRX incluye alias preconfigurados para servicios populares compatibles con OpenAI:

| Nombre del proveedor | Alias | URL base | Estilo de auth |
|--------------------|-------|----------|--------------|
| Venice | `venice` | `https://api.venice.ai` | Bearer |
| Vercel AI | `vercel`, `vercel-ai` | `https://api.vercel.ai` | Bearer |
| Cloudflare AI | `cloudflare`, `cloudflare-ai` | `https://gateway.ai.cloudflare.com/v1` | Bearer |
| Groq | `groq` | `https://api.groq.com/openai/v1` | Bearer |
| Mistral | `mistral` | `https://api.mistral.ai/v1` | Bearer |
| xAI | `xai`, `grok` | `https://api.x.ai/v1` | Bearer |
| Qianfan | `qianfan`, `baidu` | `https://aip.baidubce.com` | Bearer |
| LiteLLM | `litellm`, `lite-llm` | configurable | Bearer |
| vLLM | `vllm`, `v-llm` | configurable | Bearer |
| HuggingFace | `huggingface`, `hf` | configurable | Bearer |

### Referencia de configuracion

| Campo | Tipo | Por defecto | Descripcion |
|-------|------|-------------|-------------|
| `api_key` | string | opcional | Clave de autenticacion API |
| `api_url` | string | requerido | URL base del endpoint de la API |
| `model` | string | requerido | Nombre/ID del modelo a usar |
| `auth_style` | string | `"bearer"` | Estilo de cabecera de autenticacion (ver abajo) |

#### Estilos de autenticacion

| Estilo | Formato de cabecera | Uso |
|--------|-------------------|-----|
| `bearer` | `Authorization: Bearer <key>` | La mayoria de proveedores (por defecto) |
| `x-api-key` | `x-api-key: <key>` | Algunos proveedores chinos |
| `custom` | Nombre de cabecera personalizado | Casos especiales |

### Caracteristicas

#### Deteccion automatica de endpoint

PRX automaticamente agrega `/chat/completions` a tu URL base. No necesitas incluir la ruta del endpoint:

```toml
# Correct - PRX appends /chat/completions
api_url = "https://api.groq.com/openai/v1"

# Also correct - explicit path works too
api_url = "https://api.groq.com/openai/v1/chat/completions"
```

#### Llamada nativa a herramientas

Las herramientas se envian en el formato estandar de llamada a funciones de OpenAI. El proveedor soporta `tool_choice: "auto"` y deserializa correctamente las respuestas estructuradas de `tool_calls`.

#### Soporte de vision

Para modelos con capacidad de vision, las imagenes incrustadas en mensajes como marcadores `[IMAGE:data:image/png;base64,...]` se convierten automaticamente al formato de vision de OpenAI con bloques de contenido `image_url`.

#### Soporte de streaming

El proveedor compatible soporta streaming SSE para entrega de tokens en tiempo real.

#### Fusion de mensajes del sistema

Algunos proveedores (ej., MiniMax) rechazan mensajes `role: system`. PRX puede fusionar automaticamente el contenido del mensaje del sistema en el primer mensaje del usuario.

#### Modo forzado HTTP/1.1

Algunos proveedores (notablemente DashScope/Qwen) requieren HTTP/1.1 en lugar de HTTP/2. PRX detecta automaticamente estos endpoints y fuerza HTTP/1.1.

### Configuracion avanzada

#### Servidor LLM local (vLLM, llama.cpp, etc.)

```toml
[default]
provider = "compatible"
model = "meta-llama/Llama-3.1-8B-Instruct"

[providers.compatible]
api_url = "http://localhost:8000/v1"
# No api_key needed for local servers
```

#### Proxy LiteLLM

```toml
[default]
provider = "litellm"
model = "gpt-4o"

[providers.litellm]
api_key = "${LITELLM_API_KEY}"
api_url = "http://localhost:4000"
```

#### Multiples proveedores personalizados

Usa el router de modelos para configurar multiples proveedores compatibles:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[[model_routes]]
pattern = "groq/*"
provider = "compatible"
api_url = "https://api.groq.com/openai/v1"
api_key = "${GROQ_API_KEY}"

[[model_routes]]
pattern = "mistral/*"
provider = "compatible"
api_url = "https://api.mistral.ai/v1"
api_key = "${MISTRAL_API_KEY}"
```

### Solucion de problemas

#### Conexion rechazada

Asegurate de que el endpoint de la API es alcanzable:
```bash
curl -v https://api.your-provider.com/v1/models
```

#### 401 Unauthorized

- Verifica que tu clave API es correcta
- Comprueba que el estilo de autenticacion coincide con tu proveedor (Bearer vs x-api-key)
- Algunos proveedores requieren cabeceras adicionales; usa un alias de proveedor con nombre si esta disponible

#### "role: system" rechazado

Si tu proveedor no soporta mensajes del sistema, PRX deberia manejar esto automaticamente para proveedores conocidos. Para endpoints personalizados, esta es una limitacion del proveedor. Solucion: incluir instrucciones del sistema en el primer mensaje del usuario.

#### El streaming no funciona

No todas las APIs compatibles con OpenAI soportan streaming. Si el streaming falla, PRX recurre al modo sin streaming automaticamente.

#### Modelo no encontrado

Verifica el nombre/ID exacto del modelo que tu proveedor espera. Diferentes proveedores usan diferentes convenciones de nomenclatura:
- Groq: `llama-3.3-70b-versatile`
- Mistral: `mistral-large-latest`
- xAI: `grok-2`

Consulta la documentacion de tu proveedor para los identificadores correctos de modelo.
