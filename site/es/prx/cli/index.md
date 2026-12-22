---
title: Referencia CLI
description: Referencia completa de la interfaz de linea de comandos de prx.
---
# Referencia CLI

El binario `prx` es el punto de entrada unico para todas las operaciones de PRX -- chat interactivo, gestion del demonio, administracion de canales y diagnosticos del sistema.

## Opciones globales

Estas opciones son aceptadas por todos los subcomandos.

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta al archivo de configuracion |
| `--log-level` | `-l` | `info` | Verbosidad del log: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-color` | | `false` | Deshabilitar salida con colores |
| `--quiet` | `-q` | `false` | Suprimir salida no esencial |
| `--help` | `-h` | | Mostrar informacion de ayuda |
| `--version` | `-V` | | Mostrar version |

## Comandos

| Comando | Descripcion |
|---------|-------------|
| [`prx agent`](#agent) | Interaccion LLM de un solo turno (compatible con pipes) |
| [`prx chat`](#chat) | Chat enriquecido en terminal con streaming e historial |
| [`prx daemon`](#daemon) | Iniciar el runtime completo de PRX (gateway + canales + cron + evolucion) |
| [`prx gateway`](#gateway) | Servidor gateway HTTP/WebSocket independiente |
| [`prx onboard`](#onboard) | Asistente de configuracion interactivo |
| [`prx channel`](#channel) | Gestion de canales (list, add, remove, start, doctor) |
| [`prx cron`](#cron) | Gestion de tareas cron (list, add, remove, pause, resume) |
| [`prx evolution`](#evolution) | Operaciones de autoevolucion (status, history, config, trigger) |
| [`prx auth`](#auth) | Gestion de perfiles OAuth (login, refresh, logout) |
| [`prx config`](#config) | Operaciones de configuracion (schema, split, merge, get, set) |
| [`prx doctor`](#doctor) | Diagnosticos del sistema (salud del demonio, estado de canales, disponibilidad de modelos) |
| [`prx service`](#service) | Gestion de servicios systemd/OpenRC (install, start, stop, status) |
| [`prx skills`](#skills) | Gestion de habilidades (list, install, remove) |
| `prx status` | Panel de estado del sistema |
| `prx models refresh` | Actualizar catalogos de modelos de proveedores |
| `prx providers` | Listar todos los proveedores de LLM soportados |
| `prx completions` | Generar autocompletado de shell (bash, zsh, fish) |

## Ejemplos rapidos

```bash
# Configuracion inicial
prx onboard

# Iniciar chat interactivo
prx chat

# Consulta de un solo turno (scriptable)
echo "Summarize this file" | prx agent -f report.pdf

# Iniciar el demonio con todos los servicios
prx daemon

# Verificar la salud del sistema
prx doctor
```

## Autocompletado de shell

Genera autocompletado para tu shell y agregalo a tu perfil:

```bash
# Bash
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish
```

## Variables de entorno

PRX respeta las siguientes variables de entorno (estas sobreescriben los valores del archivo de configuracion):

| Variable | Descripcion |
|----------|-------------|
| `PRX_CONFIG` | Ruta al archivo de configuracion (igual que `--config`) |
| `PRX_LOG` | Nivel de log (igual que `--log-level`) |
| `PRX_DATA_DIR` | Directorio de datos (por defecto: `~/.local/share/prx`) |
| `ANTHROPIC_API_KEY` | Clave API del proveedor Anthropic |
| `OPENAI_API_KEY` | Clave API del proveedor OpenAI |
| `GOOGLE_API_KEY` | Clave API del proveedor Google Gemini |

## Relacionado

- [Vision general de configuracion](/es/prx/config/) -- formato y opciones del archivo de configuracion
- [Primeros pasos](/es/prx/getting-started/installation) -- instrucciones de instalacion
- [Solucion de problemas](/es/prx/troubleshooting/) -- errores comunes y soluciones

---

## prx onboard {#onboard}

Ejecuta el asistente de configuracion para configurar PRX por primera vez. El asistente te guia a traves de la seleccion de proveedor, configuracion de clave API, configuracion de canales y preferencias basicas.

### Uso

```bash
prx onboard [OPTIONS]
```

### Opciones

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--quick` | `-q` | `false` | Modo rapido -- preguntas minimas, valores predeterminados razonables |
| `--provider` | `-P` | | Pre-seleccionar un proveedor (omite el paso de seleccion de proveedor) |
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta de salida del archivo de configuracion |
| `--force` | `-f` | `false` | Sobrescribir el archivo de configuracion existente |
| `--non-interactive` | | `false` | Modo no interactivo (requiere `--provider` y variables de entorno para las claves) |

### Pasos del asistente

El asistente interactivo te guia a traves de los siguientes pasos:

1. **Seleccion de proveedor** -- elige tu proveedor de LLM principal (Anthropic, OpenAI, Ollama, etc.)
2. **Configuracion de clave API** -- ingresa y valida tu clave API
3. **Seleccion de modelo** -- elige un modelo por defecto del proveedor seleccionado
4. **Configuracion de canales** (opcional) -- configura uno o mas canales de mensajeria
5. **Backend de memoria** -- elige donde almacenar la memoria de conversacion (markdown, SQLite, PostgreSQL)
6. **Seguridad** -- configura el codigo de emparejamiento y las preferencias de sandbox
7. **Revision de configuracion** -- previsualiza la configuracion generada y confirma

### Ejemplos

```bash
# Asistente interactivo completo
prx onboard

# Configuracion rapida con Anthropic
prx onboard --quick --provider anthropic

# No interactivo (clave API desde variable de entorno)
export ANTHROPIC_API_KEY="sk-ant-..."
prx onboard --non-interactive --provider anthropic

# Escribir configuracion en una ruta personalizada
prx onboard --config /etc/prx/config.toml

# Re-ejecutar asistente (sobrescribir configuracion existente)
prx onboard --force
```

### Modo rapido

El modo rapido (`--quick`) omite los pasos opcionales y usa valores predeterminados razonables:

- Backend de memoria: SQLite
- Seguridad: sandbox habilitado, sin emparejamiento requerido
- Canales: ninguno (agregar despues con `prx channel add`)
- Evolucion: deshabilitada (habilitar despues en la configuracion)

Esta es la forma mas rapida de obtener una configuracion funcional:

```bash
prx onboard --quick --provider ollama
```

### Post-configuracion

Despues de completar la configuracion inicial, puedes:

```bash
# Verificar la configuracion
prx doctor

# Comenzar a chatear
prx chat

# Agregar mas canales
prx channel add

# Iniciar el demonio completo
prx daemon
```

### Relacionado

- [Primeros pasos](/es/prx/getting-started/quickstart) -- guia de inicio rapido
- [Vision general de configuracion](/es/prx/config/) -- formato y opciones del archivo de configuracion
- [prx config](#config) -- modificar la configuracion despues de la configuracion inicial
- [prx channel](#channel) -- agregar canales despues de la configuracion inicial

---

## prx agent {#agent}

Ejecuta una interaccion LLM de un solo turno. El agente procesa un prompt, devuelve la respuesta y finaliza. Disenado para scripting, piping e integracion con otras herramientas.

### Uso

```bash
prx agent [OPTIONS] [PROMPT]
```

Si se omite `PROMPT`, la entrada se lee desde stdin.

### Opciones

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--provider` | `-P` | por defecto de config | Proveedor de LLM a usar |
| `--model` | `-m` | por defecto del proveedor | Identificador del modelo |
| `--system` | `-s` | | Prompt de sistema personalizado |
| `--file` | `-f` | | Adjuntar un archivo al contexto del prompt |
| `--no-tools` | | `false` | Deshabilitar el uso de herramientas |
| `--no-memory` | | `false` | Deshabilitar lecturas y escrituras de memoria |
| `--json` | `-j` | `false` | Salida en JSON crudo |
| `--temperature` | `-t` | por defecto del proveedor | Temperatura de muestreo (0.0 - 2.0) |
| `--max-tokens` | | por defecto del proveedor | Tokens maximos de respuesta |
| `--timeout` | | `120` | Tiempo de espera en segundos |

### Ejemplos

```bash
# Pregunta simple
prx agent "What is the capital of France?"

# Redirigir contenido para analisis
cat error.log | prx agent "Summarize these errors"

# Adjuntar un archivo
prx agent -f report.pdf "Summarize the key findings"

# Usar un modelo especifico
prx agent -P anthropic -m claude-sonnet-4-20250514 "Explain quantum entanglement"

# Salida JSON para scripting
prx agent --json "List 5 programming languages" | jq '.content'

# Encadenar con otros comandos
git diff HEAD~1 | prx agent "Write a commit message for this diff"
```

### Stdin vs argumento

El prompt puede proporcionarse como argumento posicional o a traves de stdin. Cuando ambos estan presentes, se concatenan (contenido de stdin primero, luego el argumento como instrucciones).

```bash
# Solo argumento
prx agent "Hello"

# Solo stdin
echo "Hello" | prx agent

# Ambos: stdin como contexto, argumento como instruccion
cat data.csv | prx agent "Find anomalies in this dataset"
```

### Adjuntos de archivos

La opcion `--file` agrega el contenido del archivo al contexto del prompt. Se pueden adjuntar multiples archivos:

```bash
prx agent -f src/main.rs -f src/lib.rs "Review this code for bugs"
```

Los tipos de archivo soportados incluyen archivos de texto, PDFs, imagenes (para modelos con capacidad de vision) y formatos de documento comunes.

### Codigos de salida

| Codigo | Significado |
|--------|-------------|
| `0` | Exito |
| `1` | Error general (configuracion invalida, fallo de red) |
| `2` | Tiempo de espera excedido |
| `3` | Error del proveedor (limite de velocidad, fallo de autenticacion) |

### Relacionado

- [prx chat](#chat) -- chat interactivo multi-turno
- [Vision general de proveedores](/es/prx/providers/) -- proveedores de LLM soportados
- [Vision general de herramientas](/es/prx/tools/) -- herramientas disponibles durante la ejecucion del agente

---

## prx chat {#chat}

Inicia una sesion de chat interactiva en la terminal con respuestas en streaming, historial de conversacion y acceso completo a herramientas.

### Uso

```bash
prx chat [OPTIONS]
```

### Opciones

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--provider` | `-P` | por defecto de config | Proveedor de LLM a usar (ej., `anthropic`, `openai`, `ollama`) |
| `--model` | `-m` | por defecto del proveedor | Identificador del modelo (ej., `claude-sonnet-4-20250514`, `gpt-4o`) |
| `--system` | `-s` | | Prompt de sistema personalizado (sobreescribe la config) |
| `--session` | `-S` | nueva sesion | Reanudar una sesion con nombre |
| `--no-tools` | | `false` | Deshabilitar el uso de herramientas para esta sesion |
| `--no-memory` | | `false` | Deshabilitar lecturas y escrituras de memoria |
| `--no-stream` | | `false` | Esperar la respuesta completa en lugar de streaming |
| `--max-turns` | | ilimitado | Turnos maximos de conversacion antes de salir automaticamente |
| `--temperature` | `-t` | por defecto del proveedor | Temperatura de muestreo (0.0 - 2.0) |

### Controles interactivos

Una vez dentro de la sesion de chat, los siguientes atajos de teclado estan disponibles:

| Tecla | Accion |
|-------|--------|
| `Enter` | Enviar mensaje |
| `Shift+Enter` o `\` seguido de `Enter` | Nueva linea (entrada multilinea) |
| `Up` / `Down` | Navegar por el historial de mensajes |
| `Ctrl+C` | Cancelar la generacion actual |
| `Ctrl+D` | Salir de la sesion de chat |
| `Ctrl+L` | Limpiar pantalla |

### Comandos de barra

Escribe estos comandos directamente en la entrada del chat:

| Comando | Descripcion |
|---------|-------------|
| `/help` | Mostrar comandos disponibles |
| `/model <nombre>` | Cambiar modelo durante la sesion |
| `/provider <nombre>` | Cambiar proveedor durante la sesion |
| `/system <prompt>` | Actualizar prompt de sistema |
| `/clear` | Limpiar historial de conversacion |
| `/save [nombre]` | Guardar la sesion actual |
| `/load <nombre>` | Cargar una sesion guardada |
| `/sessions` | Listar sesiones guardadas |
| `/tools` | Listar herramientas disponibles |
| `/exit` | Salir del chat |

### Ejemplos

```bash
# Iniciar con valores por defecto
prx chat

# Usar un modelo especifico
prx chat --provider anthropic --model claude-sonnet-4-20250514

# Reanudar una sesion anterior
prx chat --session project-planning

# Pregunta rapida con modelo local
prx chat --provider ollama --model llama3

# Limitar a 10 turnos (util para flujos de trabajo automatizados)
prx chat --max-turns 10
```

### Gestion de sesiones

Las sesiones de chat se guardan automaticamente al salir. Cada sesion registra:

- Mensajes de la conversacion (usuario + asistente)
- Llamadas a herramientas y resultados
- Proveedor y modelo utilizados
- Marca de tiempo y duracion

Las sesiones se almacenan en el directorio de datos de PRX (`~/.local/share/prx/sessions/` por defecto).

```bash
# Listar todas las sesiones
prx chat --session ""  # nombre vacio lista las sesiones

# Reanudar por nombre
prx chat --session my-project
```

### Entrada multilinea

Para prompts mas largos, usa el modo multilinea. Presiona `Shift+Enter` para insertar una nueva linea sin enviar. El indicador del prompt cambia de `>` a `...` para mostrar que estas en modo multilinea.

Alternativamente, redirige la entrada desde un archivo:

```bash
# El chat se abre interactivamente, con el contenido del archivo como primer mensaje
prx chat < prompt.txt
```

### Sobreescritura de proveedor y modelo

Las opciones `--provider` y `--model` sobreescriben los valores por defecto de tu archivo de configuracion durante la sesion. Tambien puedes cambiar durante la sesion usando comandos de barra.

```bash
# Iniciar con OpenAI, cambiar a Anthropic durante la conversacion
prx chat --provider openai
# En el chat: /provider anthropic
# En el chat: /model claude-sonnet-4-20250514
```

### Relacionado

- [prx agent](#agent) -- modo no interactivo de un solo turno
- [Vision general de proveedores](/es/prx/providers/) -- proveedores de LLM soportados
- [Vision general de memoria](/es/prx/memory/) -- como funciona la memoria en las conversaciones
- [Vision general de herramientas](/es/prx/tools/) -- herramientas disponibles durante el chat

---

## prx daemon {#daemon}

Inicia el runtime completo de PRX. El proceso demonio gestiona todos los subsistemas de larga ejecucion: el gateway HTTP/WebSocket, las conexiones de canales de mensajeria, el programador cron y el motor de autoevolucion.

### Uso

```bash
prx daemon [OPTIONS]
```

### Opciones

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta al archivo de configuracion |
| `--port` | `-p` | `3120` | Puerto de escucha del gateway |
| `--host` | `-H` | `127.0.0.1` | Direccion de enlace del gateway |
| `--log-level` | `-l` | `info` | Verbosidad del log: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-evolution` | | `false` | Deshabilitar el motor de autoevolucion |
| `--no-cron` | | `false` | Deshabilitar el programador cron |
| `--no-gateway` | | `false` | Deshabilitar el gateway HTTP/WS |
| `--pid-file` | | | Escribir el PID en el archivo especificado |

### Que inicia el demonio

Al ejecutarse, `prx daemon` inicializa los siguientes subsistemas en orden:

1. **Cargador de configuracion** -- lee y valida el archivo de configuracion
2. **Backend de memoria** -- se conecta al almacen de memoria configurado (markdown, SQLite o PostgreSQL)
3. **Servidor gateway** -- inicia el servidor HTTP/WebSocket en el host y puerto configurados
4. **Gestor de canales** -- conecta todos los canales de mensajeria habilitados (Telegram, Discord, Slack, etc.)
5. **Programador cron** -- carga y activa las tareas programadas
6. **Motor de autoevolucion** -- inicia el pipeline de evolucion L1/L2/L3 (si esta habilitado)

### Ejemplos

```bash
# Iniciar con ajustes por defecto
prx daemon

# Enlazar a todas las interfaces en el puerto 8080
prx daemon --host 0.0.0.0 --port 8080

# Iniciar con logging de depuracion
prx daemon --log-level debug

# Iniciar sin evolucion (util para depuracion)
prx daemon --no-evolution

# Usar un archivo de configuracion personalizado
prx daemon --config /etc/prx/production.toml
```

### Senales

El demonio responde a senales Unix para control en tiempo de ejecucion:

| Senal | Comportamiento |
|-------|----------------|
| `SIGHUP` | Recargar el archivo de configuracion sin reiniciar. Los canales y tareas cron se reconcilian con la nueva configuracion. |
| `SIGTERM` | Apagado ordenado. Finaliza las solicitudes en curso, desconecta los canales de forma limpia y vacia las escrituras de memoria pendientes. |
| `SIGINT` | Igual que `SIGTERM` (Ctrl+C). |

```bash
# Recargar configuracion sin reiniciar
kill -HUP $(cat /var/run/prx.pid)

# Apagado ordenado
kill -TERM $(cat /var/run/prx.pid)
```

### Ejecutar como servicio systemd

La forma recomendada de ejecutar el demonio en produccion es mediante systemd. Usa [`prx service install`](#service) para generar e instalar el archivo de unidad automaticamente, o crea uno manualmente:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx

# Hardening
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

```bash
# Instalar e iniciar el servicio
prx service install
prx service start

# O manualmente
sudo systemctl enable --now prx
```

### Logging

El demonio registra en stderr por defecto. En un entorno systemd, los logs son capturados por el journal:

```bash
# Seguir los logs del demonio
journalctl -u prx -f

# Mostrar logs de la ultima hora
journalctl -u prx --since "1 hour ago"
```

Configura logging estructurado en JSON agregando `log_format = "json"` al archivo de configuracion para integracion con agregadores de logs.

### Comprobacion de salud

Mientras el demonio esta en ejecucion, usa [`prx doctor`](#doctor) o consulta el endpoint de salud del gateway:

```bash
# Diagnosticos CLI
prx doctor

# Endpoint HTTP de salud
curl http://127.0.0.1:3120/health
```

### Relacionado

- [prx gateway](#gateway) -- gateway independiente sin canales ni cron
- [prx service](#service) -- gestion de servicios systemd/OpenRC
- [prx doctor](#doctor) -- diagnosticos del demonio
- [Vision general de configuracion](/es/prx/config/) -- referencia del archivo de configuracion
- [Vision general de autoevolucion](/es/prx/self-evolution/) -- detalles del motor de evolucion

---

## prx gateway {#gateway}

Inicia el servidor gateway HTTP/WebSocket como un proceso independiente. A diferencia de [`prx daemon`](#daemon), este comando solo inicia el gateway -- sin canales, programador cron ni motor de evolucion.

Esto es util para despliegues donde quieres exponer la API de PRX sin el demonio completo, o cuando ejecutas los canales y la programacion como procesos separados.

### Uso

```bash
prx gateway [OPTIONS]
```

### Opciones

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta al archivo de configuracion |
| `--port` | `-p` | `3120` | Puerto de escucha |
| `--host` | `-H` | `127.0.0.1` | Direccion de enlace |
| `--log-level` | `-l` | `info` | Verbosidad del log: `trace`, `debug`, `info`, `warn`, `error` |
| `--cors-origin` | | `*` | Origenes CORS permitidos (separados por comas) |
| `--tls-cert` | | | Ruta al archivo de certificado TLS |
| `--tls-key` | | | Ruta al archivo de clave privada TLS |

### Endpoints

El gateway expone los siguientes grupos de endpoints:

| Ruta | Metodo | Descripcion |
|------|--------|-------------|
| `/health` | GET | Comprobacion de salud (devuelve `200 OK`) |
| `/api/v1/chat` | POST | Enviar un mensaje de chat |
| `/api/v1/chat/stream` | POST | Enviar un mensaje de chat (streaming SSE) |
| `/api/v1/sessions` | GET, POST | Gestion de sesiones |
| `/api/v1/sessions/:id` | GET, DELETE | Operaciones sobre una sesion individual |
| `/api/v1/tools` | GET | Listar herramientas disponibles |
| `/api/v1/memory` | GET, POST | Operaciones de memoria |
| `/ws` | WS | Endpoint WebSocket para comunicacion en tiempo real |
| `/webhooks/:channel` | POST | Receptor de webhooks entrantes para canales |

Consulta [API HTTP del Gateway](/es/prx/gateway/#http-api) y [WebSocket del Gateway](/es/prx/gateway/#websocket) para la documentacion completa de la API.

### Ejemplos

```bash
# Iniciar en el puerto por defecto
prx gateway

# Enlazar a todas las interfaces en el puerto 8080
prx gateway --host 0.0.0.0 --port 8080

# Con TLS
prx gateway --tls-cert /etc/prx/cert.pem --tls-key /etc/prx/key.pem

# Restringir CORS
prx gateway --cors-origin "https://app.example.com,https://admin.example.com"

# Logging de depuracion
prx gateway --log-level debug
```

### Detras de un proxy inverso

En produccion, coloca el gateway detras de un proxy inverso (Nginx, Caddy, etc.) para terminacion TLS y balanceo de carga:

```
# Ejemplo con Caddy
api.example.com {
    reverse_proxy localhost:3120
}
```

```nginx
# Ejemplo con Nginx
server {
    listen 443 ssl;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:3120;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### Senales

| Senal | Comportamiento |
|-------|----------------|
| `SIGHUP` | Recargar configuracion |
| `SIGTERM` | Apagado ordenado (finaliza las solicitudes en curso) |

### Relacionado

- [prx daemon](#daemon) -- runtime completo (gateway + canales + cron + evolucion)
- [Vision general del gateway](/es/prx/gateway/) -- arquitectura del gateway
- [API HTTP del gateway](/es/prx/gateway/#http-api) -- referencia de la API REST
- [WebSocket del gateway](/es/prx/gateway/#websocket) -- protocolo WebSocket

---

## prx channel {#channel}

Gestiona los canales de mensajeria a los que PRX se conecta. Los canales son los puentes entre las plataformas de mensajeria (Telegram, Discord, Slack, etc.) y el runtime del agente PRX.

### Uso

```bash
prx channel <SUBCOMANDO> [OPTIONS]
```

### Subcomandos

#### `prx channel list`

Lista todos los canales configurados y su estado actual.

```bash
prx channel list [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--json` | `-j` | `false` | Salida en formato JSON |
| `--verbose` | `-v` | `false` | Mostrar informacion detallada de conexion |

**Ejemplo de salida:**

```
 Name         Type       Status      Uptime
 telegram-main  telegram   connected   3d 14h
 discord-dev    discord    connected   3d 14h
 slack-team     slack      error       --
 cli            cli        stopped     --
```

#### `prx channel add`

Agrega una nueva configuracion de canal de forma interactiva o mediante opciones.

```bash
prx channel add [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--type` | `-t` | | Tipo de canal (ej., `telegram`, `discord`, `slack`) |
| `--name` | `-n` | auto-generado | Nombre para mostrar del canal |
| `--token` | | | Token del bot o clave API |
| `--enabled` | | `true` | Habilitar el canal inmediatamente |
| `--interactive` | `-i` | `true` | Usar el asistente interactivo |

```bash
# Modo interactivo (preguntas guiadas)
prx channel add

# No interactivo con opciones
prx channel add --type telegram --name my-bot --token "123456:ABC-DEF"
```

#### `prx channel remove`

Elimina una configuracion de canal.

```bash
prx channel remove <NOMBRE> [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--force` | `-f` | `false` | Omitir confirmacion |

```bash
prx channel remove slack-team
prx channel remove slack-team --force
```

#### `prx channel start`

Inicia (o reinicia) un canal especifico sin reiniciar el demonio.

```bash
prx channel start <NOMBRE>
```

```bash
# Reiniciar un canal con error
prx channel start slack-team
```

Este comando envia un mensaje de control al demonio en ejecucion. El demonio debe estar ejecutandose para que este comando funcione.

#### `prx channel doctor`

Ejecuta diagnosticos en las conexiones de los canales. Verifica la validez del token, conectividad de red, URLs de webhook y permisos.

```bash
prx channel doctor [NOMBRE]
```

Si se omite `NOMBRE`, se verifican todos los canales.

```bash
# Verificar todos los canales
prx channel doctor

# Verificar un canal especifico
prx channel doctor telegram-main
```

**Ejemplo de salida:**

```
 telegram-main
   Token valid ...................... OK
   API reachable ................... OK
   Webhook URL configured ......... OK
   Bot permissions ................. OK (read, send, edit, delete)

 slack-team
   Token valid ...................... OK
   API reachable ................... FAIL (timeout after 5s)
   Suggestion: Check network connectivity or Slack API status
```

### Ejemplos

```bash
# Flujo completo: agregar, verificar, iniciar
prx channel add --type discord --name dev-server --token "MTIz..."
prx channel doctor dev-server
prx channel start dev-server

# Listar canales como JSON para scripting
prx channel list --json | jq '.[] | select(.status == "error")'
```

### Relacionado

- [Vision general de canales](/es/prx/channels/) -- documentacion detallada de canales
- [prx daemon](#daemon) -- el demonio que ejecuta las conexiones de canales
- [prx doctor](#doctor) -- diagnosticos completos del sistema incluyendo canales

---

## prx cron {#cron}

Gestiona las tareas programadas que se ejecutan en el programador cron de PRX. Las tareas cron pueden ejecutar prompts de LLM, comandos de shell o invocaciones de herramientas en un horario definido.

### Uso

```bash
prx cron <SUBCOMANDO> [OPTIONS]
```

### Subcomandos

#### `prx cron list`

Lista todas las tareas cron configuradas y su estado.

```bash
prx cron list [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--json` | `-j` | `false` | Salida en formato JSON |
| `--verbose` | `-v` | `false` | Mostrar detalles completos de la tarea incluyendo la expresion del horario |

**Ejemplo de salida:**

```
 ID   Name               Schedule       Status    Last Run           Next Run
 1    daily-summary      0 9 * * *      active    2026-03-20 09:00   2026-03-21 09:00
 2    backup-memory      0 */6 * * *    active    2026-03-21 06:00   2026-03-21 12:00
 3    weekly-report      0 10 * * 1     paused    2026-03-17 10:00   --
```

#### `prx cron add`

Agrega una nueva tarea cron.

```bash
prx cron add [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--name` | `-n` | requerido | Nombre de la tarea |
| `--schedule` | `-s` | requerido | Expresion cron (5 o 6 campos) |
| `--prompt` | `-p` | | Prompt de LLM a ejecutar |
| `--command` | `-c` | | Comando de shell a ejecutar |
| `--channel` | | | Canal donde enviar la salida |
| `--provider` | `-P` | por defecto de config | Proveedor de LLM para tareas de prompt |
| `--model` | `-m` | por defecto del proveedor | Modelo para tareas de prompt |
| `--enabled` | | `true` | Habilitar la tarea inmediatamente |

Se debe proporcionar `--prompt` o `--command`.

```bash
# Programar un resumen diario
prx cron add \
  --name "daily-summary" \
  --schedule "0 9 * * *" \
  --prompt "Summarize the most important news today" \
  --channel telegram-main

# Programar un comando de respaldo
prx cron add \
  --name "backup-memory" \
  --schedule "0 */6 * * *" \
  --command "prx memory export --format json > /backup/memory-$(date +%Y%m%d%H%M).json"

# Informe semanal cada lunes a las 10am
prx cron add \
  --name "weekly-report" \
  --schedule "0 10 * * 1" \
  --prompt "Generate a weekly activity report from memory" \
  --channel slack-team
```

#### `prx cron remove`

Elimina una tarea cron por ID o nombre.

```bash
prx cron remove <ID|NOMBRE> [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--force` | `-f` | `false` | Omitir confirmacion |

```bash
prx cron remove daily-summary
prx cron remove 1 --force
```

#### `prx cron pause`

Pausa una tarea cron. La tarea permanece configurada pero no se ejecutara hasta que se reanude.

```bash
prx cron pause <ID|NOMBRE>
```

```bash
prx cron pause weekly-report
```

#### `prx cron resume`

Reanuda una tarea cron pausada.

```bash
prx cron resume <ID|NOMBRE>
```

```bash
prx cron resume weekly-report
```

### Formato de expresion cron

PRX usa expresiones cron estandar de 5 campos:

```
 ┌───────── minuto (0-59)
 │ ┌───────── hora (0-23)
 │ │ ┌───────── dia del mes (1-31)
 │ │ │ ┌───────── mes (1-12)
 │ │ │ │ ┌───────── dia de la semana (0-7, 0 y 7 = domingo)
 │ │ │ │ │
 * * * * *
```

Ejemplos comunes:

| Expresion | Descripcion |
|-----------|-------------|
| `0 9 * * *` | Todos los dias a las 9:00 AM |
| `*/15 * * * *` | Cada 15 minutos |
| `0 */6 * * *` | Cada 6 horas |
| `0 10 * * 1` | Cada lunes a las 10:00 AM |
| `0 0 1 * *` | Primer dia de cada mes a medianoche |

### Relacionado

- [Vision general de programacion](/es/prx/cron/) -- arquitectura cron y heartbeat
- [Tareas cron](/es/prx/cron/#tasks) -- tipos de tareas y detalles de ejecucion
- [prx daemon](#daemon) -- el demonio que ejecuta el programador cron

---

## prx evolution {#evolution}

Inspecciona y controla el motor de autoevolucion. PRX soporta tres niveles de evolucion autonoma: L1 (memoria), L2 (prompts) y L3 (estrategias). Este comando te permite verificar el estado de la evolucion, revisar el historial, actualizar la configuracion y activar ciclos de evolucion manuales.

### Uso

```bash
prx evolution <SUBCOMANDO> [OPTIONS]
```

### Subcomandos

#### `prx evolution status`

Muestra el estado actual del motor de evolucion.

```bash
prx evolution status [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--json` | `-j` | `false` | Salida en formato JSON |

**Ejemplo de salida:**

```
 Evolution Engine Status
 ───────────────────────
 Engine:    running
 L1 Memory:    enabled   (last: 2h ago, next: in 4h)
 L2 Prompt:    enabled   (last: 1d ago, next: in 23h)
 L3 Strategy:  disabled
 Total cycles: 142
 Rollbacks:    3
```

#### `prx evolution history`

Muestra el registro de historial de evolucion.

```bash
prx evolution history [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--limit` | `-n` | `20` | Numero de entradas a mostrar |
| `--level` | `-l` | todos | Filtrar por nivel: `l1`, `l2`, `l3` |
| `--json` | `-j` | `false` | Salida en formato JSON |

```bash
# Mostrar las ultimas 10 evoluciones L2
prx evolution history --limit 10 --level l2
```

**Ejemplo de salida:**

```
 Time                Level  Action                          Status
 2026-03-21 08:00    L1     memory consolidation            success
 2026-03-20 20:00    L1     memory consolidation            success
 2026-03-20 09:00    L2     prompt refinement (system)      success
 2026-03-19 14:22    L2     prompt refinement (tool-use)    rolled back
```

#### `prx evolution config`

Visualiza o actualiza la configuracion de evolucion.

```bash
prx evolution config [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--set` | | | Establecer un valor de configuracion (ej., `--set l1.enabled=true`) |
| `--json` | `-j` | `false` | Salida en formato JSON |

```bash
# Ver configuracion actual
prx evolution config

# Habilitar evolucion de estrategia L3
prx evolution config --set l3.enabled=true

# Establecer intervalo de L1 a 2 horas
prx evolution config --set l1.interval=7200
```

#### `prx evolution trigger`

Activar manualmente un ciclo de evolucion.

```bash
prx evolution trigger [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--level` | `-l` | `l1` | Nivel de evolucion a activar: `l1`, `l2`, `l3` |
| `--dry-run` | | `false` | Previsualizar la evolucion sin aplicar cambios |

```bash
# Activar evolucion de memoria L1
prx evolution trigger --level l1

# Previsualizar una evolucion de prompt L2
prx evolution trigger --level l2 --dry-run
```

### Niveles de evolucion

| Nivel | Objetivo | Descripcion |
|-------|----------|-------------|
| **L1** | Memoria | Consolida, deduplica y organiza las entradas de memoria |
| **L2** | Prompts | Refina los prompts de sistema y las instrucciones de uso de herramientas basandose en patrones de interaccion |
| **L3** | Estrategias | Adapta las estrategias de comportamiento de alto nivel (requiere activacion explicita) |

Todos los cambios de evolucion son reversibles. El motor mantiene un historial de rollback y revierte automaticamente los cambios que causan degradacion del rendimiento.

### Relacionado

- [Vision general de autoevolucion](/es/prx/self-evolution/) -- arquitectura y conceptos
- [L1: Evolucion de memoria](/es/prx/self-evolution/#l1-memory) -- detalles de consolidacion de memoria
- [L2: Evolucion de prompts](/es/prx/self-evolution/#l2-prompt) -- pipeline de refinamiento de prompts
- [L3: Evolucion de estrategia](/es/prx/self-evolution/#l3-strategy) -- adaptacion de estrategias
- [Seguridad de evolucion](/es/prx/self-evolution/pipeline#safety) -- mecanismos de rollback y seguridad

---

## prx auth {#auth}

Gestiona los perfiles de autenticacion OAuth. PRX usa flujos OAuth2 para proveedores y servicios que los soportan (GitHub Copilot, Google Gemini, etc.). Los perfiles de autenticacion almacenan tokens de forma segura en el almacen de secretos de PRX.

### Uso

```bash
prx auth <SUBCOMANDO> [OPTIONS]
```

### Subcomandos

#### `prx auth login`

Autenticarse con un proveedor o servicio.

```bash
prx auth login [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--provider` | `-P` | | Proveedor con el que autenticarse (ej., `github-copilot`, `google-gemini`) |
| `--profile` | | `default` | Perfil con nombre para multiples cuentas |
| `--browser` | | `true` | Abrir navegador para el flujo OAuth |
| `--device-code` | | `false` | Usar flujo de codigo de dispositivo (para entornos sin interfaz grafica) |

```bash
# Iniciar sesion en GitHub Copilot
prx auth login --provider github-copilot

# Flujo de codigo de dispositivo (sin navegador)
prx auth login --provider github-copilot --device-code

# Iniciar sesion con un perfil con nombre
prx auth login --provider google-gemini --profile work
```

El flujo de inicio de sesion:

1. PRX abre un navegador (o muestra un codigo de dispositivo) para la pagina de consentimiento OAuth del proveedor
2. Autorizas PRX en el navegador
3. PRX recibe y almacena de forma segura los tokens de acceso y actualizacion
4. El token se utiliza automaticamente para las llamadas API posteriores

#### `prx auth refresh`

Actualizar manualmente un token de acceso expirado.

```bash
prx auth refresh [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--provider` | `-P` | todos | Proveedor a actualizar (actualiza todos si se omite) |
| `--profile` | | `default` | Perfil con nombre a actualizar |

```bash
# Actualizar tokens de todos los proveedores
prx auth refresh

# Actualizar un proveedor especifico
prx auth refresh --provider github-copilot
```

::: tip
La actualizacion de tokens ocurre automaticamente durante la operacion normal. Usa este comando solo para solucionar problemas de autenticacion.
:::

#### `prx auth logout`

Eliminar credenciales almacenadas de un proveedor.

```bash
prx auth logout [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--provider` | `-P` | | Proveedor del que cerrar sesion (requerido) |
| `--profile` | | `default` | Perfil con nombre del que cerrar sesion |
| `--all` | | `false` | Cerrar sesion de todos los proveedores y perfiles |

```bash
# Cerrar sesion de GitHub Copilot
prx auth logout --provider github-copilot

# Cerrar sesion de todo
prx auth logout --all
```

### Perfiles de autenticacion

Los perfiles permiten multiples cuentas para el mismo proveedor. Esto es util cuando tienes cuentas separadas de trabajo y personales.

```bash
# Iniciar sesion con dos cuentas de Google diferentes
prx auth login --provider google-gemini --profile personal
prx auth login --provider google-gemini --profile work

# Usar un perfil especifico en el chat
prx chat --provider google-gemini  # usa el perfil "default"
```

Establece el perfil activo por proveedor en el archivo de configuracion:

```toml
[providers.google-gemini]
auth_profile = "work"
```

### Almacenamiento de tokens

Los tokens se cifran usando el cifrado ChaCha20-Poly1305 y se almacenan en el almacen de secretos de PRX en `~/.local/share/prx/secrets/`. La clave de cifrado se deriva de la identidad de la maquina.

### Relacionado

- [Vision general de autenticacion](/es/prx/auth/) -- arquitectura de autenticacion
- [Flujo OAuth2](/es/prx/auth/#oauth2) -- documentacion detallada del flujo OAuth2
- [Perfiles de autenticacion](/es/prx/auth/#profiles) -- gestion de perfiles
- [Almacen de secretos](/es/prx/security/#secrets) -- como se almacenan los tokens de forma segura

---

## prx config {#config}

Lee, escribe, valida y transforma el archivo de configuracion de PRX sin editar TOML manualmente.

### Uso

```bash
prx config <SUBCOMANDO> [OPTIONS]
```

### Subcomandos

#### `prx config get`

Lee un valor de configuracion por su ruta de clave con puntos.

```bash
prx config get <CLAVE> [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta del archivo de configuracion |
| `--json` | `-j` | `false` | Salida del valor en formato JSON |

```bash
# Obtener el proveedor por defecto
prx config get providers.default

# Obtener el puerto del gateway
prx config get gateway.port

# Obtener una seccion completa como JSON
prx config get providers --json
```

#### `prx config set`

Establece un valor de configuracion.

```bash
prx config set <CLAVE> <VALOR> [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta del archivo de configuracion |

```bash
# Cambiar el proveedor por defecto
prx config set providers.default "anthropic"

# Cambiar el puerto del gateway
prx config set gateway.port 8080

# Establecer un booleano
prx config set evolution.l1.enabled true

# Establecer un valor anidado
prx config set providers.anthropic.default_model "claude-sonnet-4-20250514"
```

#### `prx config schema`

Imprime el esquema JSON completo de la configuracion. Util para autocompletado en editores y validacion.

```bash
prx config schema [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--output` | `-o` | stdout | Escribir el esquema en un archivo |
| `--format` | | `json` | Formato de salida: `json` o `yaml` |

```bash
# Imprimir esquema en stdout
prx config schema

# Guardar esquema para integracion con editor
prx config schema --output ~/.config/prx/schema.json
```

#### `prx config split`

Divide un archivo de configuracion monolitico en archivos por seccion. Esto crea un directorio de configuracion con archivos separados para proveedores, canales, cron, etc.

```bash
prx config split [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Archivo de configuracion fuente |
| `--output-dir` | `-o` | `~/.config/prx/config.d/` | Directorio de salida |

```bash
prx config split

# Resultado:
# ~/.config/prx/config.d/
#   providers.toml
#   channels.toml
#   cron.toml
#   memory.toml
#   evolution.toml
#   gateway.toml
#   security.toml
```

#### `prx config merge`

Fusiona un directorio de configuracion dividido de nuevo en un unico archivo.

```bash
prx config merge [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--input-dir` | `-i` | `~/.config/prx/config.d/` | Directorio fuente |
| `--output` | `-o` | `~/.config/prx/config.toml` | Archivo de salida |
| `--force` | `-f` | `false` | Sobrescribir archivo de salida existente |

```bash
prx config merge --output /etc/prx/config.toml --force
```

### Ejemplos

```bash
# Inspeccion rapida de configuracion
prx config get .  # imprimir toda la configuracion

# Actualizar clave del proveedor
prx config set providers.anthropic.api_key "sk-ant-..."

# Generar esquema para VS Code
prx config schema --output ~/.config/prx/schema.json
# Luego en settings.json de VS Code:
# "json.schemas": [{"fileMatch": ["**/prx/config.toml"], "url": "./schema.json"}]

# Respaldar y dividir para control de versiones
cp ~/.config/prx/config.toml ~/.config/prx/config.toml.bak
prx config split
cd ~/.config/prx/config.d && git init && git add . && git commit -m "initial config"
```

### Relacionado

- [Vision general de configuracion](/es/prx/config/) -- formato y estructura del archivo de configuracion
- [Referencia completa](/es/prx/config/reference) -- todas las opciones de configuracion
- [Recarga en caliente](/es/prx/config/#hot-reload) -- recarga de configuracion en tiempo de ejecucion
- [Variables de entorno](/es/prx/config/#environment) -- sobreescrituras por variables de entorno

---

## prx doctor {#doctor}

Ejecuta diagnosticos completos de la instalacion de PRX. Verifica la validez de la configuracion, conectividad del demonio, salud de los canales, acceso a la API del proveedor y disponibilidad de modelos.

### Uso

```bash
prx doctor [SUBCOMANDO] [OPTIONS]
```

### Opciones

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta del archivo de configuracion |
| `--json` | `-j` | `false` | Salida en formato JSON |
| `--verbose` | `-v` | `false` | Mostrar salida detallada de las comprobaciones |
| `--fix` | | `false` | Intentar corregir automaticamente los problemas comunes |

### Subcomandos

#### `prx doctor` (sin subcomando)

Ejecuta todas las comprobaciones de diagnostico.

```bash
prx doctor
```

**Ejemplo de salida:**

```
 PRX Doctor
 ══════════════════════════════════════════

 Configuration
   Config file exists ............... OK
   Config file valid ................ OK
   Data directory writable .......... OK

 Daemon
   Daemon running ................... OK (PID 12345)
   Gateway reachable ................ OK (127.0.0.1:3120)
   Uptime ........................... 3d 14h 22m

 Providers
   anthropic ....................... OK (claude-sonnet-4-20250514)
   ollama .......................... OK (llama3, 2 models)
   openai .......................... WARN (key not configured)

 Channels
   telegram-main ................... OK (connected)
   discord-dev ..................... OK (connected)
   slack-team ...................... FAIL (auth error)

 Memory
   Backend (sqlite) ................ OK
   Entries ......................... 1,247

 Evolution
   Engine .......................... OK (running)
   Last L1 cycle ................... 2h ago

 Summary: 10 passed, 1 warning, 1 failure
```

#### `prx doctor models`

Verifica la disponibilidad de modelos en todos los proveedores configurados.

```bash
prx doctor models [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--provider` | `-P` | todos | Verificar solo un proveedor especifico |

```bash
# Verificar modelos de todos los proveedores
prx doctor models

# Verificar solo modelos de Ollama
prx doctor models --provider ollama
```

**Ejemplo de salida:**

```
 Provider     Model                        Status    Latency
 anthropic    claude-sonnet-4-20250514              OK        245ms
 anthropic    claude-haiku-4-20250514               OK        189ms
 ollama       llama3                       OK        12ms
 ollama       codellama                    OK        15ms
 openai       gpt-4o                       SKIP (no key)
```

### Comprobaciones de diagnostico

El doctor ejecuta las siguientes comprobaciones:

| Categoria | Comprobacion | Descripcion |
|-----------|-------------|-------------|
| Config | Archivo existe | El archivo de configuracion esta presente en la ruta esperada |
| Config | Sintaxis valida | El TOML se analiza sin errores |
| Config | Esquema valido | Todos los valores coinciden con los tipos y rangos esperados |
| Demonio | Proceso en ejecucion | El PID del demonio esta activo |
| Demonio | Gateway accesible | El endpoint HTTP de salud responde |
| Proveedores | Clave API configurada | Las claves API requeridas estan configuradas |
| Proveedores | API accesible | La API del proveedor responde a una solicitud de prueba |
| Canales | Token valido | Los tokens de bot de los canales son aceptados |
| Canales | Conectado | El canal esta activamente conectado |
| Memoria | Backend disponible | El almacen de memoria es accesible |
| Evolucion | Motor en ejecucion | El motor de evolucion esta activo |

### Correccion automatica

La opcion `--fix` intenta resolver los problemas comunes automaticamente:

- Crea directorios de datos faltantes
- Actualiza tokens OAuth expirados
- Reinicia canales desconectados
- Elimina entradas de cache invalidas

```bash
prx doctor --fix
```

### Relacionado

- [prx daemon](#daemon) -- iniciar el demonio si no esta en ejecucion
- [prx channel doctor](#channel) -- diagnosticos detallados de canales
- [Solucion de problemas](/es/prx/troubleshooting/) -- errores comunes y soluciones
- [Guia de diagnosticos](/es/prx/troubleshooting/#diagnostics) -- diagnosticos en profundidad

---

## prx service {#service}

Instala, inicia, detiene y verifica el estado de PRX como un servicio del sistema. Soporta tanto systemd (la mayoria de distribuciones Linux) como OpenRC (Alpine, Gentoo).

### Uso

```bash
prx service <SUBCOMANDO> [OPTIONS]
```

### Subcomandos

#### `prx service install`

Genera e instala un archivo de unidad de servicio para el sistema init actual.

```bash
prx service install [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | Ruta del archivo de configuracion para el servicio |
| `--user` | `-u` | usuario actual | Usuario con el que ejecutar el servicio |
| `--group` | `-g` | grupo actual | Grupo con el que ejecutar el servicio |
| `--bin-path` | | auto-detectado | Ruta al binario `prx` |
| `--enable` | | `false` | Habilitar el servicio para iniciar al arrancar |
| `--user-service` | | `false` | Instalar como servicio systemd de nivel de usuario (no requiere sudo) |

```bash
# Instalar como servicio del sistema (requiere sudo)
sudo prx service install --user prx --group prx --enable

# Instalar como servicio de usuario (sin sudo)
prx service install --user-service --enable

# Instalar con una ruta de configuracion personalizada
sudo prx service install --config /etc/prx/config.toml --user prx
```

El comando install:

1. Detecta el sistema init (systemd u OpenRC)
2. Genera el archivo de servicio apropiado
3. Lo instala en la ubicacion correcta (`/etc/systemd/system/prx.service` o `/etc/init.d/prx`)
4. Opcionalmente habilita el servicio para el arranque

#### `prx service start`

Inicia el servicio PRX.

```bash
prx service start
```

```bash
# Servicio del sistema
sudo prx service start

# Servicio de usuario
prx service start
```

#### `prx service stop`

Detiene el servicio PRX de forma ordenada.

```bash
prx service stop
```

```bash
sudo prx service stop
```

#### `prx service status`

Muestra el estado actual del servicio.

```bash
prx service status [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--json` | `-j` | `false` | Salida en formato JSON |

**Ejemplo de salida:**

```
 PRX Service Status
 ──────────────────
 State:      running
 PID:        12345
 Uptime:     3d 14h 22m
 Memory:     42 MB
 Init:       systemd
 Unit:       prx.service
 Enabled:    yes (start on boot)
 Config:     /etc/prx/config.toml
 Log:        journalctl -u prx
```

### Archivos de unidad generados

#### systemd

El archivo de unidad systemd generado incluye directivas de endurecimiento para produccion:

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

#### OpenRC

```bash
#!/sbin/openrc-run

name="PRX AI Agent Daemon"
command="/usr/local/bin/prx"
command_args="daemon --config /etc/prx/config.toml"
command_user="prx:prx"
pidfile="/run/prx.pid"
start_stop_daemon_args="--background --make-pidfile"

depend() {
    need net
    after firewall
}
```

### Servicio de nivel de usuario

Para despliegues de un solo usuario, instala como servicio systemd de usuario. Esto no requiere privilegios de root:

```bash
prx service install --user-service --enable

# Gestionar con systemctl --user
systemctl --user status prx
systemctl --user restart prx
journalctl --user -u prx -f
```

### Relacionado

- [prx daemon](#daemon) -- configuracion del demonio y senales
- [prx doctor](#doctor) -- verificar la salud del servicio
- [Vision general de configuracion](/es/prx/config/) -- referencia del archivo de configuracion

---

## prx skills {#skills}

Gestiona las habilidades -- paquetes de capacidades modulares que extienden lo que el agente PRX puede hacer. Las habilidades agrupan prompts, configuraciones de herramientas y plugins WASM en unidades instalables.

### Uso

```bash
prx skills <SUBCOMANDO> [OPTIONS]
```

### Subcomandos

#### `prx skills list`

Lista las habilidades instaladas y las habilidades disponibles en el registro.

```bash
prx skills list [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--installed` | | `false` | Mostrar solo las habilidades instaladas |
| `--available` | | `false` | Mostrar solo las disponibles (aun no instaladas) |
| `--json` | `-j` | `false` | Salida en formato JSON |

**Ejemplo de salida:**

```
 Name              Version   Status      Description
 code-review       1.2.0     installed   Automated code review with context
 web-research      1.0.3     installed   Deep web research with source citing
 image-gen         0.9.1     available   Image generation via DALL-E / Stable Diffusion
 data-analysis     1.1.0     available   CSV/JSON data analysis and visualization
 git-workflow      1.0.0     installed   Git branch management and PR creation
```

#### `prx skills install`

Instala una habilidad desde el registro o una ruta local.

```bash
prx skills install <NOMBRE|RUTA> [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--version` | `-v` | ultima | Version especifica a instalar |
| `--force` | `-f` | `false` | Reinstalar aunque ya este instalada |

```bash
# Instalar desde el registro
prx skills install code-review

# Instalar una version especifica
prx skills install web-research --version 1.0.2

# Instalar desde ruta local
prx skills install ./my-custom-skill/

# Forzar reinstalacion
prx skills install code-review --force
```

#### `prx skills remove`

Desinstala una habilidad.

```bash
prx skills remove <NOMBRE> [OPTIONS]
```

| Opcion | Corta | Por defecto | Descripcion |
|--------|-------|-------------|-------------|
| `--force` | `-f` | `false` | Omitir confirmacion |

```bash
prx skills remove image-gen
prx skills remove image-gen --force
```

### Estructura de una habilidad

Un paquete de habilidad contiene:

```
my-skill/
  skill.toml          # Metadatos y configuracion de la habilidad
  system_prompt.md    # Instrucciones adicionales del prompt de sistema
  tools.toml          # Definiciones de herramientas y permisos
  plugin.wasm         # Binario de plugin WASM opcional
```

El manifiesto `skill.toml`:

```toml
[skill]
name = "my-skill"
version = "1.0.0"
description = "What this skill does"
author = "your-name"

[permissions]
tools = ["shell", "http_request"]
memory = true
```

### Directorio de habilidades

Las habilidades instaladas se almacenan en:

```
~/.local/share/prx/skills/
  code-review/
  web-research/
  git-workflow/
```

### Relacionado

- [Vision general de plugins](/es/prx/plugins/) -- sistema de plugins WASM
- [Vision general de herramientas](/es/prx/tools/) -- herramientas integradas
- [Guia del desarrollador](/es/prx/plugins/developer-guide) -- construir plugins personalizados
