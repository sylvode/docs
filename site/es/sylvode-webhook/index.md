# Sylvode Webhook

Sylvode Webhook es un receptor de webhooks y despachador de agentes para [Sylvode](https://github.com/sylvode/sylvode). Recibe entregas webhook de un despliegue de Sylvode, conserva solo las dirigidas a un bot y enruta cada una de ellas a un agente configurado para su procesamiento.

> Sylvode Webhook cambió de nombre junto con Sylvode. Los nombres antiguos del ejecutable, la imagen y la cabecera de firma siguen funcionando durante toda la serie 1.x; consulta la [guía de migración](/es/sylvode/getting-started/migrating-from-openpr).

## Qué Hace

Cuando ocurre un evento en Sylvode (por ejemplo, se asigna una incidencia a un usuario bot o se menciona a un usuario bot en un comentario), la API de Sylvode envía un `POST` de webhook firmado a este servicio. Sylvode Webhook entonces:

1. **Verifica la petición** -- una firma HMAC-SHA256 sobre el cuerpo sin procesar, comprobada contra los secretos configurados
2. **Filtra eventos** -- solo se procesan las tareas de bot: payloads con `bot_context.is_bot_task = true` y un `bot_name` o `bot_id`, o envoltorios de tareas de IA del worker que llevan `task_id` y `ai_participant_id`. Todo lo demás se responde con `{"status":"ignored","reason":"not_bot_task"}`
3. **Selecciona un agente** -- por `id` o `name` del agente y después por tipo de agente, opcionalmente restringido por reglas `[agents.route]` de cada agente
4. **Despacha** -- ejecuta la acción del agente (enviar un mensaje, ejecutar un comando, reenviar el payload, lanzar una CLI de programación con IA) y devuelve el resultado en la respuesta HTTP

## Descripción de la Arquitectura

```
Sylvode API
    |
    | POST /webhook (X-Webhook-Signature: sha256=<hex>)
    v
+-------------------+
| sylvode-webhook   |
|                   |
| Signature verify  |
| Bot-task filter   |
| Agent selection   |
+-------------------+
    |          |          |          |          |
    v          v          v          v          v
 openclaw   sylvode    webhook    custom     cli agent
 (command)  (Signal    (HTTP      (command)  (codex /
            API or     forward)              claude-code /
            command)                         opencode)
```

## Características Principales

- **Verificación de firma HMAC-SHA256** en los webhooks entrantes; se pueden configurar varios secretos para su rotación
- **Filtrado de tareas de bot** -- los eventos no dirigidos a un bot se confirman y se ignoran
- **5 tipos de agentes** -- `openclaw`, `sylvode`, `webhook`, `custom`, `cli`
- **Restricciones de ruta** -- limita un agente a determinados nombres o ids de bot, tipos de agente de bot, tipos de proyecto, tipos de disparador, eventos o claves de formulario
- **Plantillas de mensajes** con marcadores de posición para los agentes basados en mensajes
- **Callbacks de estado** -- los agentes CLI pueden informar a Sylvode del inicio y el resultado de una tarea y establecer el estado de la incidencia, a través del servidor MCP de Sylvode o de un endpoint HTTP simple
- **Túnel WSS** -- una conexión WebSocket saliente a un plano de control que envía tareas al agente CLI
- **Automatización en bucle cerrado con MCP** -- los agentes de programación con IA leen la incidencia y escriben los resultados de vuelta mediante herramientas MCP de Sylvode
- **Variables de entorno por agente** para los ejecutores CLI (`[agents.cli.env_vars]`)
- **Valores predeterminados seguros** -- el túnel, la CLI y los callbacks están desactivados salvo que se habiliten con feature flags, y `SYLVODE_WEBHOOK_SAFE_MODE` fuerza la desactivación de los tres

## Tipos de Agentes Soportados

| Tipo | Propósito | Mecanismo |
|------|---------|-----------|
| `openclaw` | Enviar notificaciones mediante la CLI de OpenClaw (por ejemplo, Signal o Telegram) | Subproceso |
| `sylvode` | Enviar mensajes mediante un daemon de la API Signal de Sylvode o un comando CLI | API HTTP / subproceso |
| `webhook` | Reenviar el payload del evento a un endpoint HTTP, opcionalmente firmado | HTTP POST |
| `custom` | Ejecutar un comando con el mensaje renderizado como último argumento | Subproceso |
| `cli` | Ejecutar un agente de programación con IA (`codex`, `claude-code`, `opencode`) sobre la incidencia | Subproceso, en segundo plano |

## Enlaces Rápidos

- [Instalación](getting-started/installation.md)
- [Inicio Rápido](getting-started/quickstart.md)
- [Tipos de Agentes](agents/index.md)
- [Referencia de Ejecutores](agents/executors.md)
- [Túnel WSS](tunnel/index.md)
- [Referencia de Configuración](configuration/index.md)
- [Resolución de Problemas](troubleshooting/index.md)

## Repositorio

Código fuente: [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

Licencia: MIT OR Apache-2.0
