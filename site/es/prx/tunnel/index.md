---
title: Tuneles y travesia NAT
description: Vision general del sistema de tuneles de PRX para exponer instancias locales del agente a webhooks externos, canales y servicios.
---
# Tuneles y travesia NAT

Los agentes PRX frecuentemente necesitan recibir conexiones entrantes -- callbacks de webhooks de GitHub, actualizaciones de Telegram, eventos de Slack, o comunicacion entre nodos. Cuando se ejecuta detras de un NAT o firewall, el subsistema de tuneles proporciona ingreso automatico estableciendo una conexion saliente a un proveedor de tuneles y mapeando una URL publica a tu instancia PRX local.

## Por que importan los tuneles

Muchas caracteristicas de PRX requieren un endpoint accesible publicamente:

- **Canales de webhooks** -- Telegram, Discord, Slack y GitHub envian eventos a una URL que proporcionas. Sin un endpoint publico, estos canales no pueden entregar mensajes a tu agente.
- **Callbacks OAuth2** -- Los flujos de autenticacion de proveedores redirigen el navegador a una URL local. Los tuneles hacen que esto funcione incluso cuando PRX se ejecuta en una red privada.
- **Comunicacion nodo a nodo** -- Los despliegues distribuidos de PRX necesitan que los nodos se alcancen entre si. Los tuneles conectan nodos a traves de diferentes redes.
- **Alojamiento de servidor MCP** -- Cuando PRX actua como servidor MCP para clientes externos, el tunel proporciona el endpoint publico.

## Backends soportados

PRX incluye cuatro backends de tuneles y un fallback sin operacion:

| Backend | Proveedor | Nivel gratuito | Dominio personalizado | Auth requerida | Zero-trust |
|---------|-----------|----------------|----------------------|----------------|------------|
| [Cloudflare Tunnel](#cloudflare) | Cloudflare | Si | Si (con zona) | Si (`cloudflared`) | Si |
| [Tailscale Funnel](#tailscale) | Tailscale | Si (personal) | Via MagicDNS | Si (cuenta Tailscale) | Si |
| [ngrok](#ngrok) | ngrok | Si (limitado) | Si (pago) | Si (token auth) | No |
| Comando personalizado | Cualquiera | Depende | Depende | Depende | Depende |
| Ninguno | -- | -- | -- | -- | -- |

## Arquitectura

El subsistema de tuneles esta construido alrededor del trait `Tunnel`:

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// Start the tunnel and return the public URL.
    async fn start(&mut self) -> Result<String>;

    /// Stop the tunnel and clean up resources.
    async fn stop(&mut self) -> Result<()>;

    /// Check if the tunnel is healthy and the public URL is reachable.
    async fn health_check(&self) -> Result<bool>;
}
```

Cada backend implementa este trait. La struct `TunnelProcess` gestiona el proceso hijo subyacente (ej., `cloudflared`, `tailscale`, `ngrok`) -- manejando la creacion, captura de stdout/stderr, apagado graceful y reinicio automatico ante fallos.

```
┌─────────────────────────────────────────────┐
│                PRX Gateway                   │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (local)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (child process)                 │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (outbound TLS)
┌─────────────────▼───────────────────────────┐
│         Tunnel Provider Edge Network         │
│    https://your-agent.example.com            │
└──────────────────────────────────────────────┘
```

## Configuracion

Configura el tunel en `config.toml`:

```toml
[tunnel]
# Backend selection: "cloudflare" | "tailscale" | "ngrok" | "custom" | "none"
backend = "cloudflare"

# Local address that the tunnel will forward traffic to.
# This should match your gateway listen address.
local_addr = "127.0.0.1:8080"

# Health check interval in seconds. The tunnel is restarted if
# the health check fails consecutively for `max_failures` times.
health_check_interval_secs = 30
max_failures = 3

# Auto-detect: if backend = "auto", PRX probes for available
# tunnel binaries in order: cloudflared, tailscale, ngrok.
# Falls back to "none" with a warning if nothing is found.
```

### Configuracion especifica por backend

Cada backend tiene su propia seccion de configuracion. Consulta las paginas individuales de cada backend para detalles:

- [Cloudflare Tunnel](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### Backend de comando personalizado

Para proveedores de tuneles no soportados nativamente, usa el backend `custom`:

```toml
[tunnel]
backend = "custom"

[tunnel.custom]
# The command to run. Must accept traffic on local_addr and print
# the public URL to stdout within startup_timeout_secs.
command = "bore"
args = ["local", "8080", "--to", "bore.pub"]
startup_timeout_secs = 15

# Optional: regex to extract the public URL from stdout.
# The first capture group is used as the URL.
url_pattern = "listening at (https?://[\\S]+)"
```

## Auto-deteccion

Cuando `backend = "auto"`, PRX busca binarios de tuneles en `$PATH` en este orden:

1. `cloudflared` -- preferido por sus capacidades zero-trust
2. `tailscale` -- preferido para redes mesh privadas
3. `ngrok` -- ampliamente disponible, configuracion facil

Si no se encuentra ninguno, el tunel se deshabilita y PRX registra una advertencia. Los canales dependientes de webhooks no funcionaran sin un tunel o una IP publica.

## Ciclo de vida de TunnelProcess

La struct `TunnelProcess` gestiona el ciclo de vida del proceso hijo:

| Fase | Descripcion |
|------|-------------|
| **Spawn** | Iniciar el binario del tunel con los argumentos configurados |
| **Extraccion de URL** | Parsear stdout para la URL publica (dentro de `startup_timeout_secs`) |
| **Monitoreo** | Verificaciones de salud periodicas via HTTP GET a la URL publica |
| **Reinicio** | Si `max_failures` verificaciones de salud consecutivas fallan, detener y reiniciar |
| **Apagado** | Enviar SIGTERM, esperar 5 segundos, luego SIGKILL si sigue ejecutandose |

## Variables de entorno

La configuracion del tunel tambien puede establecerse via variables de entorno, que tienen precedencia sobre `config.toml`:

| Variable | Descripcion |
|----------|-------------|
| `PRX_TUNNEL_BACKEND` | Sobreescribir el backend del tunel |
| `PRX_TUNNEL_LOCAL_ADDR` | Sobreescribir la direccion de reenvio local |
| `PRX_TUNNEL_URL` | Omitir el inicio del tunel y usar esta URL |
| `CLOUDFLARE_TUNNEL_TOKEN` | Token de Cloudflare Tunnel |
| `NGROK_AUTHTOKEN` | Token de autenticacion de ngrok |

Establecer `PRX_TUNNEL_URL` es util cuando ya tienes un proxy reverso o balanceador de carga exponiendo PRX publicamente. El subsistema de tuneles omitira la gestion del proceso y usara la URL proporcionada directamente.

## Consideraciones de seguridad

- **Terminacion TLS** -- Todos los backends soportados terminan TLS en el borde del proveedor. El trafico entre el proveedor y tu instancia PRX local viaja a traves de un tunel cifrado.
- **Control de acceso** -- Cloudflare y Tailscale soportan politicas de acceso basadas en identidad. Usalas cuando expongas endpoints sensibles del agente.
- **Almacenamiento de credenciales** -- Los tokens de tuneles y claves de autenticacion se almacenan en el gestor de secretos de PRX. Nunca los incluyas en el control de versiones.
- **Aislamiento de procesos** -- `TunnelProcess` se ejecuta como un proceso hijo separado. No comparte memoria con el runtime del agente PRX.

## Solucion de problemas

| Sintoma | Causa | Resolucion |
|---------|-------|------------|
| El tunel inicia pero los webhooks fallan | URL no propagada a la configuracion del canal | Verifica que `tunnel.public_url` este siendo usada por el canal |
| El tunel se reinicia repetidamente | La verificacion de salud apunta al endpoint incorrecto | Verifica que `local_addr` coincida con la direccion de escucha de tu gateway |
| Error "binary not found" | CLI del tunel no instalado | Instala el binario apropiado (`cloudflared`, `tailscale`, `ngrok`) |
| Timeout durante la extraccion de URL | El binario del tunel tarda demasiado en iniciar | Aumenta `startup_timeout_secs` |

## Paginas relacionadas

- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Configuracion del gateway](/es/prx/gateway/)
- [Vision general de seguridad](/es/prx/security/)

---

## Cloudflare Tunnel {#cloudflare}

Cloudflare Tunnel (anteriormente Argo Tunnel) crea una conexion cifrada, solo saliente, desde tu instancia PRX a la red de borde de Cloudflare. No se requiere IP publica, puertos de firewall abiertos ni reenvio de puertos. Cloudflare termina TLS y enruta el trafico a tu agente local a traves del tunel.

### Vision general

Cloudflare Tunnel es el backend recomendado para despliegues PRX en produccion porque proporciona:

- **Acceso zero-trust** -- integra con Cloudflare Access para requerir verificacion de identidad antes de alcanzar tu agente
- **Dominios personalizados** -- usa tu propio dominio con certificados HTTPS automaticos
- **Proteccion DDoS** -- el trafico pasa a traves de la red de Cloudflare, protegiendo tu origen
- **Alta fiabilidad** -- Cloudflare mantiene multiples conexiones de borde para redundancia
- **Nivel gratuito** -- Cloudflare Tunnels esta disponible en el plan gratuito

### Prerequisitos

1. Una cuenta de Cloudflare (el nivel gratuito es suficiente)
2. CLI `cloudflared` instalado en la maquina que ejecuta PRX
3. Un dominio agregado a tu cuenta de Cloudflare (para tuneles con nombre)

#### Instalar cloudflared

```bash
# Debian / Ubuntu
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] \
  https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install -y cloudflared

# macOS
brew install cloudflared

# Binary download (all platforms)
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### Configuracion

#### Tunel rapido (sin dominio requerido)

La configuracion mas simple usa el tunel rapido de Cloudflare, que asigna un subdominio aleatorio `*.trycloudflare.com`. No se necesita configuracion de cuenta de Cloudflare mas alla de instalar `cloudflared`:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# Quick tunnel mode: no token, no named tunnel.
# A random trycloudflare.com URL is assigned on each start.
mode = "quick"
```

Los tuneles rapidos son ideales para desarrollo y pruebas. La URL cambia en cada reinicio, por lo que necesitaras actualizar los registros de webhooks en consecuencia.

#### Tunel con nombre (dominio persistente)

Para produccion, usa un tunel con nombre con un hostname estable:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
mode = "named"

# The tunnel token obtained from `cloudflared tunnel create`.
# Can also be set via CLOUDFLARE_TUNNEL_TOKEN environment variable.
token = "eyJhIjoiNjY..."

# The public hostname that routes to this tunnel.
# Must be configured in the Cloudflare dashboard or via cloudflared CLI.
hostname = "agent.example.com"
```

#### Crear un tunel con nombre

```bash
# 1. Authenticate cloudflared with your Cloudflare account
cloudflared tunnel login

# 2. Create a named tunnel
cloudflared tunnel create prx-agent
# Output: Created tunnel prx-agent with id <TUNNEL_ID>

# 3. Create a DNS record pointing to the tunnel
cloudflared tunnel route dns prx-agent agent.example.com

# 4. Get the tunnel token (for config.toml)
cloudflared tunnel token prx-agent
# Output: eyJhIjoiNjY...
```

### Referencia de configuracion

| Parametro | Tipo | Por defecto | Descripcion |
|-----------|------|-------------|-------------|
| `mode` | string | `"quick"` | `"quick"` para URLs aleatorias, `"named"` para hostnames persistentes |
| `token` | string | -- | Token del tunel con nombre (requerido para `mode = "named"`) |
| `hostname` | string | -- | Hostname publico para tunel con nombre |
| `cloudflared_path` | string | `"cloudflared"` | Ruta al binario `cloudflared` |
| `protocol` | string | `"auto"` | Protocolo de transporte: `"auto"`, `"quic"`, `"http2"` |
| `edge_ip_version` | string | `"auto"` | Version IP para conexiones de borde: `"auto"`, `"4"`, `"6"` |
| `retries` | integer | `5` | Numero de reintentos de conexion antes de rendirse |
| `grace_period_secs` | integer | `30` | Segundos a esperar antes de cerrar conexiones activas |
| `metrics_port` | integer | -- | Si se establece, exponer metricas de `cloudflared` en este puerto |
| `log_level` | string | `"info"` | Nivel de log de `cloudflared`: `"debug"`, `"info"`, `"warn"`, `"error"` |

### Acceso zero-trust

Cloudflare Access agrega una capa de identidad frente a tu tunel. Los usuarios deben autenticarse (via SSO, OTP por email o tokens de servicio) antes de alcanzar tu instancia PRX.

#### Configurar politicas de acceso

1. Navega al panel de Cloudflare Zero Trust
2. Crea una Aplicacion de Access para el hostname de tu tunel
3. Agrega una Politica de Access con los requisitos de identidad deseados

```
Cloudflare Access Policy Example:
  Application: agent.example.com
  Rule: Allow
  Include:
    - Email ends with: @yourcompany.com
    - Service Token: prx-webhook-token
```

Los tokens de servicio son utiles para remitentes automatizados de webhooks (GitHub, Slack) que no pueden realizar autenticacion interactiva. Configura el token en los headers de tu proveedor de webhooks:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### Verificaciones de salud

PRX monitorea la salud del Cloudflare Tunnel mediante:

1. Verificar que el proceso hijo `cloudflared` este en ejecucion
2. Enviar un HTTP GET a la URL publica y verificar una respuesta 2xx
3. Parsear las metricas de `cloudflared` (si `metrics_port` esta configurado) para el estado de conexion

Si el tunel se vuelve no saludable, PRX registra una advertencia e intenta reiniciar `cloudflared`. El reinicio sigue una estrategia de backoff exponencial: 5s, 10s, 20s, 40s, hasta un maximo de 5 minutos entre intentos.

### Logs y depuracion

stdout y stderr de `cloudflared` son capturados por `TunnelProcess` y escritos al log de PRX a nivel `DEBUG`. Para aumentar la verbosidad:

```toml
[tunnel.cloudflare]
log_level = "debug"
```

Mensajes de log comunes y sus significados:

| Mensaje de log | Significado |
|----------------|------------|
| `Connection registered` | Tunel establecido al borde de Cloudflare |
| `Retrying connection` | Conexion al borde caida, intentando reconexion |
| `Serve tunnel error` | Error fatal, el tunel se reiniciara |
| `Registered DNS record` | Ruta DNS creada exitosamente |

### Ejemplo: Configuracion completa de produccion

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"
health_check_interval_secs = 30
max_failures = 3

[tunnel.cloudflare]
mode = "named"
token = "${CLOUDFLARE_TUNNEL_TOKEN}"
hostname = "agent.mycompany.com"
protocol = "quic"
retries = 5
grace_period_secs = 30
log_level = "info"
```

```bash
# Set the token via environment variable
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjY..."

# Start PRX -- tunnel starts automatically
prx start
```

### Notas de seguridad

- El token del tunel otorga acceso completo al tunel con nombre. Almacenalo en el gestor de secretos de PRX o pasalo via variable de entorno. Nunca lo incluyas en el control de versiones.
- Los tuneles rapidos no soportan politicas de Access. Usa tuneles con nombre para produccion.
- `cloudflared` se ejecuta como un proceso hijo con los mismos permisos de usuario que PRX. Considera ejecutar PRX bajo una cuenta de servicio dedicada con privilegios minimos.
- Todo el trafico entre `cloudflared` y el borde de Cloudflare esta cifrado con TLS 1.3 o QUIC.

### Paginas relacionadas

- [Vision general de tuneles](/es/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [Vision general de seguridad](/es/prx/security/)
- [Gestion de secretos](/es/prx/security/#secrets)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel te permite exponer tu instancia PRX local a la internet publica a traves de la infraestructura de retransmision de Tailscale. A diferencia de un tunel tradicional que requiere una red de borde de terceros, Funnel aprovecha tu mesh de Tailscale existente -- haciendolo una excelente opcion cuando tus nodos PRX ya se comunican a traves de Tailscale.

### Vision general

Tailscale proporciona dos caracteristicas complementarias para la conectividad PRX:

| Caracteristica | Alcance | Caso de uso |
|----------------|---------|-------------|
| **Tailscale Serve** | Privado (solo tailnet) | Exponer PRX a otros dispositivos en tu red Tailscale |
| **Tailscale Funnel** | Publico (internet) | Exponer PRX a webhooks y servicios externos |

PRX usa Funnel para ingreso de webhooks y Serve para comunicacion nodo a nodo dentro de una tailnet.

#### Como funciona Funnel

```
External Service (GitHub, Telegram, etc.)
         │
         ▼ HTTPS
┌─────────────────────┐
│  Tailscale DERP Relay│
│  (Tailscale infra)   │
└────────┬────────────┘
         │ WireGuard
┌────────▼────────────┐
│  tailscaled          │
│  (your machine)      │
└────────┬────────────┘
         │ localhost
┌────────▼────────────┐
│  PRX Gateway         │
│  (127.0.0.1:8080)   │
└─────────────────────┘
```

El trafico llega a tu hostname MagicDNS de Tailscale (ej., `prx-host.tailnet-name.ts.net`), se enruta a traves de la red de retransmision DERP de Tailscale sobre WireGuard, y se reenvía al gateway PRX local.

### Prerequisitos

1. Tailscale instalado y autenticado en la maquina que ejecuta PRX
2. Tailscale Funnel habilitado para tu tailnet (requiere aprobacion del administrador)
3. El nodo Tailscale de la maquina debe tener la capacidad Funnel en la politica ACL

#### Instalar Tailscale

```bash
# Debian / Ubuntu
curl -fsSL https://tailscale.com/install.sh | sh

# macOS
brew install tailscale

# Authenticate
sudo tailscale up
```

#### Habilitar Funnel en la politica ACL

Funnel debe ser explicitamente permitido en la politica ACL de tu tailnet. Agrega lo siguiente a tu archivo ACL de Tailscale (via la consola de administracion):

```json
{
  "nodeAttrs": [
    {
      "target": ["autogroup:member"],
      "attr": ["funnel"]
    }
  ]
}
```

Esto otorga la capacidad Funnel a todos los miembros. Para un control mas estricto, reemplaza `autogroup:member` con usuarios o tags especificos:

```json
{
  "target": ["tag:prx-agent"],
  "attr": ["funnel"]
}
```

### Configuracion

#### Configuracion basica de Funnel

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
# Funnel exposes the service to the public internet.
# Set to false to use Serve (tailnet-only access).
funnel = true

# Port to expose via Funnel. Tailscale Funnel supports
# ports 443, 8443, and 10000.
port = 443

# HTTPS is mandatory for Funnel. Tailscale provisions
# a certificate automatically via Let's Encrypt.
```

#### Configuracion solo tailnet (Serve)

Para comunicacion privada nodo a nodo sin exposicion publica:

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
funnel = false
port = 443
```

### Referencia de configuracion

| Parametro | Tipo | Por defecto | Descripcion |
|-----------|------|-------------|-------------|
| `funnel` | boolean | `true` | `true` para Funnel publico, `false` para Serve solo tailnet |
| `port` | integer | `443` | Puerto publico (Funnel soporta 443, 8443, 10000) |
| `tailscale_path` | string | `"tailscale"` | Ruta al binario CLI `tailscale` |
| `hostname` | string | auto-detectado | Sobreescribir el hostname MagicDNS |
| `reset_on_stop` | boolean | `true` | Remover la configuracion Funnel/Serve cuando PRX se detiene |
| `background` | boolean | `true` | Ejecutar `tailscale serve` en modo background |

### Como PRX gestiona Tailscale

Cuando el tunel inicia, PRX ejecuta:

```bash
# For Funnel (public)
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# For Serve (private)
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

La flag `--bg` ejecuta serve/funnel en segundo plano dentro del daemon `tailscaled`. PRX no necesita mantener un proceso hijo vivo -- `tailscaled` maneja el reenvio.

Cuando PRX se detiene, limpia ejecutando:

```bash
tailscale funnel --https=443 off
# or
tailscale serve --https=443 off
```

Este comportamiento es controlado por el parametro `reset_on_stop`.

### URL publica

La URL publica para Funnel sigue el patron MagicDNS:

```
https://<machine-name>.<tailnet-name>.ts.net
```

Por ejemplo, si tu maquina se llama `prx-host` y tu tailnet es `example`, la URL es:

```
https://prx-host.example.ts.net
```

PRX detecta automaticamente este hostname parseando la salida de `tailscale status --json` y construye la URL publica completa.

### Verificaciones de salud

PRX monitorea el tunel Tailscale con dos verificaciones:

1. **Estado del daemon Tailscale** -- `tailscale status --json` debe reportar el nodo como conectado
2. **Alcanzabilidad de Funnel** -- HTTP GET a la URL publica debe retornar una respuesta 2xx

Si las verificaciones de salud fallan, PRX intenta reestablecer el Funnel ejecutando el comando `tailscale funnel` nuevamente. Si `tailscaled` mismo esta caido, PRX registra un error y deshabilita el tunel hasta que el daemon se recupere.

### Consideraciones de ACL

Las ACLs de Tailscale controlan que dispositivos pueden comunicarse y cuales pueden usar Funnel. Consideraciones clave para despliegues PRX:

#### Restringir Funnel a nodos PRX

Etiqueta tus maquinas PRX y restringe el acceso a Funnel:

```json
{
  "tagOwners": {
    "tag:prx-agent": ["autogroup:admin"]
  },
  "nodeAttrs": [
    {
      "target": ["tag:prx-agent"],
      "attr": ["funnel"]
    }
  ]
}
```

#### Permitir trafico nodo a nodo

Para despliegues PRX distribuidos, permite trafico entre nodos PRX:

```json
{
  "acls": [
    {
      "action": "accept",
      "src": ["tag:prx-agent"],
      "dst": ["tag:prx-agent:443"]
    }
  ]
}
```

### Solucion de problemas

| Sintoma | Causa | Resolucion |
|---------|-------|------------|
| "Funnel not available" | La politica ACL no tiene el atributo funnel | Agregar atributo `funnel` al nodo o usuario en ACL |
| Estado "not connected" | `tailscaled` no esta ejecutandose | Iniciar el daemon Tailscale: `sudo tailscale up` |
| Error de certificado | DNS no propagado | Esperar la propagacion MagicDNS (usualmente < 1 minuto) |
| Puerto ya en uso | Otro Serve/Funnel en el mismo puerto | Remover existente: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | El gateway PRX no esta escuchando | Verificar que `local_addr` coincida con la direccion de escucha de tu gateway |

### Paginas relacionadas

- [Vision general de tuneles](/es/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [Emparejamiento de nodos](/es/prx/nodes/#pairing)
- [Vision general de seguridad](/es/prx/security/)

---

## Integracion ngrok {#ngrok}

ngrok es un servicio de tuneles popular que crea ingreso seguro a tu instancia PRX local. Es la forma mas rapida de comenzar con webhooks e integraciones externas -- un solo comando te da una URL HTTPS publica apuntando a tu agente local.

### Vision general

ngrok es mas adecuado para:

- **Desarrollo y pruebas** -- obtener una URL publica en segundos sin configuracion de cuenta
- **Prototipado de webhooks** -- probar rapidamente integraciones con Telegram, Discord, GitHub o Slack
- **Demos y presentaciones** -- compartir una URL publica temporal para mostrar tu agente
- **Entornos donde Cloudflare o Tailscale no estan disponibles**

Para despliegues en produccion, considera [Cloudflare Tunnel](#cloudflare) o [Tailscale Funnel](#tailscale) que ofrecen mejor fiabilidad, dominios personalizados y controles de acceso zero-trust.

### Prerequisitos

1. CLI de ngrok instalado en la maquina que ejecuta PRX
2. Una cuenta de ngrok con un token de autenticacion (el nivel gratuito es suficiente)

#### Instalar ngrok

```bash
# Debian / Ubuntu (via snap)
sudo snap install ngrok

# macOS
brew install ngrok

# Binary download (all platforms)
# https://ngrok.com/download

# Authenticate (one-time setup)
ngrok config add-authtoken <YOUR_AUTH_TOKEN>
```

Obtener tu token de autenticacion desde el [panel de ngrok](https://dashboard.ngrok.com/get-started/your-authtoken).

### Configuracion

#### Configuracion basica

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
# Auth token. Can also be set via NGROK_AUTHTOKEN environment variable.
# If omitted, ngrok uses the token from its local config file.
authtoken = ""

# Region for the tunnel endpoint.
# Options: "us", "eu", "ap", "au", "sa", "jp", "in"
region = "us"
```

#### Dominio personalizado (planes de pago)

Los planes de pago de ngrok soportan dominios personalizados persistentes:

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Custom domain (requires ngrok paid plan)
domain = "agent.example.com"

# Alternatively, use a static ngrok subdomain (free on some plans)
# subdomain = "my-prx-agent"
```

#### Dominio reservado

Para URLs estables en el nivel gratuito, ngrok ofrece dominios reservados:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# Reserved domain assigned by ngrok (e.g., "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### Referencia de configuracion

| Parametro | Tipo | Por defecto | Descripcion |
|-----------|------|-------------|-------------|
| `authtoken` | string | -- | Token de autenticacion de ngrok |
| `region` | string | `"us"` | Region del tunel: `"us"`, `"eu"`, `"ap"`, `"au"`, `"sa"`, `"jp"`, `"in"` |
| `domain` | string | -- | Dominio personalizado o dominio reservado (funcion de pago) |
| `subdomain` | string | -- | Subdominio fijo en `ngrok-free.app` |
| `ngrok_path` | string | `"ngrok"` | Ruta al binario `ngrok` |
| `inspect` | boolean | `true` | Habilitar el panel de inspeccion de ngrok (localhost:4040) |
| `log_level` | string | `"info"` | Nivel de log de ngrok: `"debug"`, `"info"`, `"warn"`, `"error"` |
| `metadata` | string | -- | Cadena de metadatos arbitrarios adjunta a la sesion del tunel |
| `basic_auth` | string | -- | HTTP Basic Auth en formato `user:password` |
| `ip_restrictions` | list | `[]` | Lista de rangos CIDR permitidos (ej., `["203.0.113.0/24"]`) |
| `circuit_breaker` | float | -- | Umbral de tasa de error (0.0-1.0) para activar el circuit breaker |
| `compression` | boolean | `false` | Habilitar compresion de respuestas |

### Como PRX gestiona ngrok

Cuando el tunel inicia, PRX genera ngrok como un proceso hijo:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

PRX luego consulta la API local de ngrok (`http://127.0.0.1:4040/api/tunnels`) para obtener la URL publica asignada. Esta URL se almacena y se usa para el registro de webhooks y la configuracion de canales.

#### Extraccion de URL

ngrok expone una API local en el puerto 4040. PRX consulta este endpoint con un timeout:

```
GET http://localhost:4040/api/tunnels
```

La respuesta contiene la URL publica:

```json
{
  "tunnels": [
    {
      "public_url": "https://abc123.ngrok-free.app",
      "config": {
        "addr": "http://localhost:8080"
      }
    }
  ]
}
```

Si la API no esta disponible dentro de `startup_timeout_secs`, PRX recurre a parsear stdout para la URL.

### Limitaciones del nivel gratuito

El nivel gratuito de ngrok tiene varias limitaciones a tener en cuenta:

| Limitacion | Nivel gratuito | Impacto en PRX |
|------------|----------------|----------------|
| Tuneles concurrentes | 1 | Solo una instancia PRX por cuenta ngrok |
| Conexiones por minuto | 40 | Puede limitar webhooks de alto trafico |
| Dominios personalizados | No disponible | La URL cambia en cada reinicio |
| Restricciones de IP | No disponible | No se pueden restringir IPs de origen |
| Ancho de banda | Limitado | Las transferencias de archivos grandes pueden ser limitadas |
| Pagina intersticial | Mostrada en primera visita | Puede interferir con algunos proveedores de webhooks |

La pagina intersticial (la pagina de advertencia del navegador de ngrok) no afecta el trafico de API/webhooks -- solo aparece para solicitudes iniciadas por el navegador. Sin embargo, algunos proveedores de webhooks pueden rechazar respuestas que la incluyan. Usa un plan de pago o un backend diferente para produccion.

### Panel de inspeccion de ngrok

Cuando `inspect = true` (el valor por defecto), ngrok ejecuta un panel web local en `http://localhost:4040`. Este panel proporciona:

- **Inspector de solicitudes** -- ver todas las solicitudes entrantes con headers, cuerpo y respuesta
- **Replay** -- reproducir cualquier solicitud para depuracion
- **Estado del tunel** -- salud de la conexion, region y URL publica

Esto es invaluable para depurar integraciones de webhooks durante el desarrollo.

### Consideraciones de seguridad

- **Proteccion del token de autenticacion** -- el token de autenticacion de ngrok otorga acceso de creacion de tuneles a tu cuenta. Almacenalo en el gestor de secretos de PRX o pasalo via la variable de entorno `NGROK_AUTHTOKEN`.
- **Las URLs del nivel gratuito son publicas** -- cualquier persona con la URL puede alcanzar tu agente. Usa `basic_auth` o `ip_restrictions` (pago) para restringir el acceso.
- **Rotacion de URL** -- las URLs del nivel gratuito cambian al reiniciar. Si los proveedores de webhooks cachean la URL anterior, fallaran al entregar eventos. Usa dominios reservados o un backend diferente para URLs estables.
- **Terminacion TLS** -- ngrok termina TLS en su borde. El trafico entre ngrok y tu PRX local viaja a traves de la infraestructura de ngrok.
- **Inspeccion de datos** -- el panel de inspeccion de ngrok muestra cuerpos de solicitudes/respuestas. Deshabilitalo en produccion con `inspect = false` si se transmiten datos sensibles.

### Patron de integracion de webhooks

Un patron comun para desarrollo: iniciar PRX con ngrok, registrar la URL del webhook y probar:

```bash
# 1. Start PRX (tunnel starts automatically)
prx start

# 2. PRX logs the public URL
# [INFO] Tunnel started: https://abc123.ngrok-free.app

# 3. Register the webhook URL with your service
# Telegram: https://abc123.ngrok-free.app/webhook/telegram
# GitHub:   https://abc123.ngrok-free.app/webhook/github

# 4. Inspect requests at http://localhost:4040
```

### Comparacion con otros backends

| Caracteristica | ngrok | Cloudflare Tunnel | Tailscale Funnel |
|----------------|-------|-------------------|------------------|
| Tiempo de configuracion | Segundos | Minutos | Minutos |
| Dominio personalizado | Pago | Gratis (con zona) | Solo MagicDNS |
| Zero-trust | No | Si (Access) | Si (ACLs) |
| Nivel gratuito | Si (limitado) | Si | Si (personal) |
| Panel de inspeccion | Si | No | No |
| Listo para produccion | Planes de pago | Si | Si |

### Solucion de problemas

| Sintoma | Causa | Resolucion |
|---------|-------|------------|
| "authentication failed" | Token de autenticacion invalido o faltante | Ejecutar `ngrok config add-authtoken <token>` |
| URL no detectada | La API de ngrok no responde en :4040 | Verificar que el puerto 4040 no este en uso por otro proceso |
| "tunnel session limit" | El nivel gratuito permite 1 tunel | Detener otras sesiones ngrok o actualizar |
| Webhooks retornan 502 | El gateway PRX no esta escuchando | Verificar que `local_addr` coincida con tu gateway |
| Pagina intersticial mostrada | Advertencia del navegador del nivel gratuito | Usar `--domain` o actualizar a plan de pago |
| Desconexiones aleatorias | Limites de conexion del nivel gratuito | Actualizar o cambiar a Cloudflare/Tailscale |

### Paginas relacionadas

- [Vision general de tuneles](/es/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [Vision general de seguridad](/es/prx/security/)
