---
title: Descripción General del Gateway
description: "El gateway de proxy inverso basado en Pingora de WAF. HTTP/1.1, HTTP/2, HTTP/3 vía QUIC, balanceo de carga, caché de respuestas, túneles WebSocket y automatización SSL."
---
# Gateway

WAF está construido sobre [Pingora](https://github.com/cloudflare/pingora), la biblioteca HTTP proxy de Cloudflare en Rust. El gateway gestiona todo el tráfico entrante, enruta las solicitudes a los backends ascendentes y aplica el pipeline de detección WAF antes de reenviar.

## Soporte de Protocolos

| Protocolo | Estado | Notas |
|-----------|--------|-------|
| HTTP/1.1 | Compatible | Predeterminado |
| HTTP/2 | Compatible | Actualización automática vía ALPN |
| HTTP/3 (QUIC) | Opcional | Vía biblioteca Quinn, requiere config `[http3]` |
| WebSocket | Compatible | Proxy full duplex |

## Características Principales

### Balanceo de Carga

WAF distribuye el tráfico entre los backends ascendentes usando balanceo de carga round-robin ponderado. Cada entrada de host puede especificar múltiples servidores ascendentes con pesos relativos:

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
guard_status = true
```

Los hosts también pueden gestionarse vía la interfaz de administración o la API REST en `/api/hosts`.

### Caché de Respuestas

El gateway incluye una caché LRU en memoria basada en moka para reducir la carga en los servidores ascendentes:

```toml
[cache]
enabled          = true
max_size_mb      = 256       # Maximum cache size
default_ttl_secs = 60        # Default TTL for cached responses
max_ttl_secs     = 3600      # Maximum TTL cap
```

La caché respeta los encabezados HTTP de caché estándar (`Cache-Control`, `Expires`, `ETag`, `Last-Modified`) y admite la invalidación de caché vía la API de administración.

### Túneles Inversos

WAF puede crear túneles inversos basados en WebSocket (similar a Cloudflare Tunnels) para exponer servicios internos sin abrir puertos de entrada en el firewall:

```bash
# List active tunnels
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/tunnels

# Create a tunnel
curl -X POST -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"internal-api","target":"http://192.168.1.10:3000"}' \
  http://localhost:9527/api/tunnels
```

### Anti-Hotlinking

El gateway admite protección contra hotlinking basada en Referer por host. Cuando está habilitado, las solicitudes sin un encabezado Referer válido del dominio configurado son bloqueadas. Esto se configura por host en la interfaz de administración o vía la API.

## Arquitectura

```mermaid
graph LR
    CLIENT["Cliente"] --> LISTEN["Listener Pingora<br/>TCP / TLS / QUIC"]
    LISTEN --> WAF["Motor WAF<br/>16 Fases"]
    WAF -->|pasar| CACHE{"Caché<br/>¿Impacto?"}
    CACHE -->|impacto| RESP["Respuesta"]
    CACHE -->|fallo| LB["Balanceador de Carga<br/>Round-Robin Ponderado"]
    LB --> UP1["Ascendente 1"]
    LB --> UP2["Ascendente 2"]
    LB --> UP3["Ascendente N"]
    UP1 --> RESP
    UP2 --> RESP
    UP3 --> RESP
```

## Próximos Pasos

- [Proxy Inverso](#reverse-proxy) -- Configuración detallada del enrutamiento de backend y balanceo de carga
- [SSL/TLS](#ssl-tls) -- HTTPS, Let's Encrypt y configuración de HTTP/3
- [Referencia de Configuración](/es/waf/configuration/#reference) -- Todas las claves de configuración del gateway

---

## Configuración del Proxy Inverso {#reverse-proxy}

WAF actúa como proxy inverso, reenviando las solicitudes de los clientes a los servidores backend ascendentes después de pasar por el pipeline de detección WAF. Esta página cubre el enrutamiento de hosts, el balanceo de carga y la configuración del proxy.

### Configuración de Hosts

Cada dominio protegido requiere una entrada de host que mapea las solicitudes entrantes a un backend ascendente. Los hosts pueden configurarse de tres maneras:

#### Vía Archivo de Configuración TOML

```toml
[[hosts]]
host        = "example.com"
port        = 80
remote_host = "10.0.0.1"
remote_port = 8080
ssl         = false
guard_status = true
```

#### Vía Interfaz de Administración

1. Navega a **Hosts** en la barra lateral
2. Haz clic en **Agregar Host**
3. Completa los detalles del host
4. Haz clic en **Guardar**

#### Vía API REST

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "10.0.0.1",
    "remote_port": 8080,
    "ssl": false,
    "guard_status": true
  }'
```

### Campos del Host

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `host` | `string` | Sí | El nombre de dominio a coincidir (p. ej., `example.com`) |
| `port` | `integer` | Sí | Puerto en el que escuchar (generalmente `80` o `443`) |
| `remote_host` | `string` | Sí | IP o nombre de host del backend ascendente |
| `remote_port` | `integer` | Sí | Puerto del backend ascendente |
| `ssl` | `boolean` | No | Si el ascendente usa HTTPS (predeterminado: `false`) |
| `guard_status` | `boolean` | No | Habilitar protección WAF para este host (predeterminado: `true`) |

### Balanceo de Carga

WAF usa balanceo de carga round-robin ponderado entre los backends ascendentes. Cuando se configuran múltiples backends para un host, el tráfico se distribuye proporcionalmente a sus pesos.

::: info
Múltiples backends ascendentes por host pueden configurarse vía la interfaz de administración o la API. El archivo de configuración TOML admite entradas de host con un solo backend.
:::

### Encabezados de Solicitud

WAF agrega automáticamente encabezados de proxy estándar a las solicitudes reenviadas:

| Encabezado | Valor |
|------------|-------|
| `X-Real-IP` | Dirección IP original del cliente |
| `X-Forwarded-For` | IP del cliente (añadida a la cadena existente) |
| `X-Forwarded-Proto` | `http` o `https` |
| `X-Forwarded-Host` | Valor original del encabezado Host |

### Límite de Tamaño del Cuerpo de la Solicitud

El tamaño máximo del cuerpo de la solicitud está controlado por la configuración de seguridad:

```toml
[security]
max_request_body_bytes = 10485760  # 10 MB
```

Las solicitudes que superan este límite son rechazadas con una respuesta 413 Payload Too Large antes de llegar al pipeline WAF.

### Gestión de Hosts

#### Listar Todos los Hosts

```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/hosts
```

#### Actualizar un Host

```bash
curl -X PUT http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"guard_status": false}'
```

#### Eliminar un Host

```bash
curl -X DELETE http://localhost:9527/api/hosts/1 \
  -H "Authorization: Bearer $TOKEN"
```

### Reglas Basadas en IP

WAF admite reglas de lista blanca y lista negra basadas en IP que se evalúan en las Fases 1-4 del pipeline de detección:

```bash
# Add an IP allowlist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "10.0.0.0/8", "action": "allow"}'

# Add an IP blocklist rule
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.50", "action": "block"}'
```

### Próximos Pasos

- [SSL/TLS](#ssl-tls) -- Habilitar HTTPS con Let's Encrypt
- [Descripción General del Gateway](/es/waf/gateway/) -- Caché de respuestas y túneles inversos
- [Referencia de Configuración](/es/waf/configuration/#reference) -- Todas las claves de configuración del proxy

---

## Configuración SSL/TLS {#ssl-tls}

WAF admite gestión automática de certificados TLS vía Let's Encrypt (ACME v2), configuración manual de certificados y HTTP/3 vía QUIC. Esta página cubre toda la configuración relacionada con HTTPS.

### Certificados Automáticos (Let's Encrypt)

WAF usa la biblioteca `instant-acme` para obtener y renovar certificados TLS automáticamente desde Let's Encrypt. Cuando un host está configurado con SSL habilitado, WAF:

1. Responde a los desafíos ACME HTTP-01 en el puerto 80
2. Obtiene un certificado de Let's Encrypt
3. Almacena el certificado en la base de datos
4. Renueva automáticamente antes de la expiración

::: tip
Para que los certificados automáticos funcionen, el puerto 80 debe ser accesible desde internet para la validación del desafío ACME HTTP-01.
:::

### Certificados Manuales

Para entornos donde ACME automático no es adecuado, configura los certificados manualmente:

```toml
[http3]
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

También puedes cargar certificados vía la interfaz de administración:

1. Navega a **Certificados SSL** en la barra lateral
2. Haz clic en **Cargar Certificado**
3. Proporciona la cadena de certificados (PEM) y la clave privada (PEM)
4. Asocia el certificado con un host

O vía la API:

```bash
curl -X POST http://localhost:9527/api/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -F "cert=@/path/to/cert.pem" \
  -F "key=@/path/to/key.pem" \
  -F "host=example.com"
```

### Listener TLS

WAF escucha tráfico HTTPS en la dirección TLS configurada:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"      # HTTP
listen_addr_tls = "0.0.0.0:443"     # HTTPS
```

### HTTP/3 (QUIC)

WAF admite HTTP/3 vía la biblioteca Quinn QUIC. Habilítalo en la configuración:

```toml
[http3]
enabled     = true
listen_addr = "0.0.0.0:443"
cert_pem    = "/etc/waf/tls/cert.pem"
key_pem     = "/etc/waf/tls/key.pem"
```

::: warning
HTTP/3 requiere un certificado TLS válido. Las rutas de cert y key deben proporcionarse cuando HTTP/3 está habilitado. Los certificados automáticos de Let's Encrypt también son compatibles con HTTP/3.
:::

HTTP/3 se ejecuta sobre UDP en el mismo puerto que HTTPS (443). Los clientes que admiten QUIC se actualizarán automáticamente, mientras que otros recurrirán a HTTP/2 o HTTP/1.1 sobre TCP.

### Redirección HTTPS

Para redirigir todo el tráfico HTTP a HTTPS, configura tus hosts con el puerto 80 (HTTP) y el puerto 443 (HTTPS). WAF redirigirá automáticamente las solicitudes HTTP a sus equivalentes HTTPS cuando SSL está configurado para un host.

### Almacenamiento de Certificados

Todos los certificados (automáticos y manuales) se almacenan en la base de datos PostgreSQL. La tabla `certificates` (migración `0003`) contiene:

- Cadena de certificados (PEM)
- Clave privada (cifrada con AES-256-GCM)
- Nombre de dominio
- Fecha de expiración
- Información de cuenta ACME (para renovación automática)

::: info
Las claves privadas se cifran en reposo usando AES-256-GCM. La clave de cifrado se deriva de la configuración. Nunca almacenes claves privadas sin cifrar en la base de datos.
:::

### Docker con HTTPS

Al ejecutar en Docker, mapea el puerto 443 para el tráfico TLS:

```yaml
# docker-compose.yml
services:
  waf:
    ports:
      - "80:80"
      - "443:443"
      - "9527:9527"
```

Para HTTP/3, también mapea el puerto UDP:

```yaml
    ports:
      - "80:80"
      - "443:443/tcp"
      - "443:443/udp"  # HTTP/3 QUIC
      - "9527:9527"
```

### Mejores Prácticas

1. **Siempre usa HTTPS en producción.** HTTP solo debe servir desafíos ACME y redirigir a HTTPS.

2. **Habilita HTTP/3** para clientes que lo admiten. QUIC proporciona un establecimiento de conexión más rápido y mejor rendimiento en redes con pérdidas.

3. **Usa certificados automáticos** cuando sea posible. Los certificados de Let's Encrypt son gratuitos, de confianza para todos los navegadores y son renovados automáticamente por WAF.

4. **Restringe el acceso a la API de administración.** La API de administración solo debe ser accesible desde redes de confianza:

```toml
[security]
admin_ip_allowlist = ["10.0.0.0/8", "172.16.0.0/12"]
```

### Próximos Pasos

- [Proxy Inverso](#reverse-proxy) -- Enrutamiento de backend y configuración de hosts
- [Descripción General del Gateway](/es/waf/gateway/) -- Caché de respuestas y túneles
- [Modo Clúster](/es/waf/cluster/) -- TLS multi-nodo con certificados mTLS
