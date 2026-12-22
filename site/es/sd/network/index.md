---
title: Proteccion de red
---

# Proteccion de red

---

## Bloqueo de Anuncios y Dominios Maliciosos {#adblock}

SD incluye un motor adblock integrado que bloquea anuncios, rastreadores y dominios maliciosos conocidos a nivel DNS escribiendo entradas en el archivo hosts del sistema (`/etc/hosts` en Linux/macOS, `C:\Windows\System32\drivers\etc\hosts` en Windows). Las listas de filtros se almacenan localmente en `~/.sd/adblock/` y admiten tanto la sintaxis de Adblock Plus (ABP) como el formato de archivo hosts.

### Cómo Funciona

Cuando habilitas adblock, SD:

1. Descarga las listas de filtros configuradas (EasyList, abuse.ch URLhaus, etc.)
2. Analiza las reglas ABP (`||domain.com^`) y las entradas de hosts (`0.0.0.0 domain.com`)
3. Escribe todos los dominios bloqueados en el archivo hosts del sistema, apuntándolos a `0.0.0.0`
4. Registra cada consulta de dominio bloqueada en `~/.sd/adblock/blocked_log.jsonl`

::: tip
Para el filtrado completo a nivel DNS con reenvío ascendente, combina adblock con el [proxy DNS](#dns-proxy). El proxy integra las reglas de adblock, los feeds de dominios IOC y las listas de bloqueo personalizadas en un único resolvedor.
:::

### Comandos

#### Habilitar Protección

Descarga las listas de filtros e instala el bloqueo DNS a través del archivo hosts. Requiere privilegios de root/administrador.

```bash
sudo sd adblock enable
```

Salida:

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### Deshabilitar Protección

Elimina todas las entradas de SD del archivo hosts. Las credenciales y las listas en caché se conservan.

```bash
sudo sd adblock disable
```

#### Sincronizar Listas de Filtros

Fuerza la nueva descarga de todas las listas de filtros configuradas. Si adblock está habilitado actualmente, el archivo hosts se actualiza automáticamente con las nuevas reglas.

```bash
sudo sd adblock sync
```

#### Ver Estadísticas

Muestra el estado actual, las listas cargadas, el recuento de reglas y el tamaño del registro de bloqueos.

```bash
sd adblock stats
```

Salida:

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### Verificar una URL o Dominio

Comprueba si una URL o dominio específico está bloqueado por las listas de filtros actuales.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

Si el dominio no está completamente calificado con un esquema, SD antepone automáticamente `https://`.

Salida:

```
BLOCKED ads.example.com -> Ads
```

o:

```
ALLOWED docs.example.com
```

#### Ver el Registro de Bloqueos

Muestra las entradas bloqueadas recientes del registro JSONL persistente. El indicador `--count` controla cuántas entradas mostrar (predeterminado: 50).

```bash
sd adblock log
sd adblock log --count 100
```

Cada entrada del registro contiene una marca de tiempo, dominio, URL, categoría y fuente.

#### Agregar una Lista de Filtros Personalizada

Agrega una lista de filtros de terceros o personalizada por nombre y URL. El indicador `--category` clasifica la lista (predeterminado: `unknown`).

Categorías disponibles: `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### Eliminar una Lista de Filtros

Elimina una lista de filtros previamente agregada por nombre.

```bash
sd adblock remove my-blocklist
```

### Listas de Filtros Predeterminadas

SD incluye las siguientes fuentes de filtros integradas:

| Lista | Categoría | Descripción |
|-------|-----------|-------------|
| EasyList | Anuncios | Lista de filtros de anuncios mantenida por la comunidad |
| EasyPrivacy | Rastreo | Protección contra rastreadores e identificación de huellas digitales |
| URLhaus Domains | Malware | Dominios de URLs maliciosas de abuse.ch |
| Malware Domains | Malware | Dominios conocidos de distribución de malware |

### Formato de Lista de Filtros

Las listas personalizadas pueden usar el formato de sintaxis Adblock Plus (ABP) o el formato de archivo hosts:

**Formato ABP:**

```
||ads.example.com^
||tracker.analytics.io^
```

**Formato hosts:**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

Las líneas que comienzan con `!`, `#` o `[` se tratan como comentarios y se ignoran.

### Estructura del Directorio de Datos

```
~/.sd/adblock/
  enabled           # Flag file (present when adblock is active)
  config.json       # Source list configuration
  blocked_log.jsonl # Persistent block log
  lists/            # Cached filter list files
```

::: warning
Habilitar y deshabilitar adblock modifica el archivo hosts de tu sistema. Siempre usa `sd adblock disable` para eliminar las entradas de forma limpia en lugar de editar el archivo hosts manualmente. El comando requiere privilegios de root/administrador.
:::

### Ejemplos

**Flujo completo de configuración:**

```bash
# Enable with default lists
sudo sd adblock enable

# Add a custom malware blocklist
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# Re-sync to download the new list
sudo sd adblock sync

# Verify a known malicious domain is blocked
sd adblock check malware-c2.example.com

# Check stats
sd adblock stats

# View recent blocks
sd adblock log --count 20
```

**Deshabilitar y limpiar:**

```bash
sudo sd adblock disable
```

### Próximos Pasos

- Configura el [Proxy DNS](#dns-proxy) para el filtrado completo a nivel DNS con reenvío ascendente
- Configura [Alertas por Webhook](../alerts/) para recibir notificaciones cuando se bloqueen dominios
- Explora la [Referencia de CLI](/es/sd/cli/) para la lista completa de comandos

---

## Proxy DNS {#dns-proxy}

El comando `sd dns-proxy` inicia un servidor proxy DNS local que intercepta las consultas DNS y las filtra a través de tres motores antes de reenviarlas a un resolvedor ascendente:

1. **Motor adblock** -- bloquea anuncios, rastreadores y dominios maliciosos de las listas de filtros
2. **Feed de dominios IOC** -- bloquea dominios de los indicadores de compromiso de inteligencia de amenazas
3. **Lista de bloqueo DNS personalizada** -- bloquea dominios de listas definidas por el usuario

Las consultas que coinciden con algún filtro reciben respuesta con `0.0.0.0` (NXDOMAIN). El resto de las consultas se reenvían al servidor DNS ascendente configurado. Cada consulta y su estado de resolución se registra en un archivo JSONL.

### Inicio Rápido

```bash
# Start the DNS proxy with defaults (listen 127.0.0.1:53, upstream 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
El proxy escucha en el puerto 53 de forma predeterminada, lo que requiere privilegios de root. Para pruebas sin privilegios, usa un puerto alto como `--listen 127.0.0.1:5353`.
:::

### Opciones del Comando

```bash
sd dns-proxy [OPTIONS]
```

| Opción | Predeterminado | Descripción |
|--------|----------------|-------------|
| `--listen` | `127.0.0.1:53` | Dirección y puerto en los que escuchar |
| `--upstream` | `8.8.8.8:53` | Servidor DNS ascendente al que reenviar las consultas no bloqueadas |
| `--log-path` | `/tmp/sd-dns.log` | Ruta para el archivo de registro JSONL de consultas |

### Ejemplos de Uso

#### Uso Básico

Inicia el proxy en la dirección predeterminada con Google DNS como ascendente:

```bash
sudo sd dns-proxy
```

Salida:

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### Dirección de Escucha y Ascendente Personalizados

Usa Cloudflare DNS como ascendente y escucha en un puerto personalizado:

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### Ruta de Registro Personalizada

Escribe los registros de consultas en una ubicación específica:

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### Combinación con Adblock

El proxy DNS carga automáticamente las listas de filtros adblock desde `~/.sd/adblock/`. Para obtener la mejor cobertura:

```bash
# Step 1: Enable and sync adblock lists
sudo sd adblock enable
sd adblock sync

# Step 2: Start the DNS proxy (it picks up adblock rules automatically)
sudo sd dns-proxy
```

El proxy lee las mismas listas de filtros en caché que usa `sd adblock`. Cualquier lista agregada mediante `sd adblock add` está automáticamente disponible para el proxy después de reiniciarlo.

### Configurar tu Sistema para Usar el Proxy

#### Linux (systemd-resolved)

Edita `/etc/systemd/resolved.conf`:

```ini
[Resolve]
DNS=127.0.0.1
```

Luego reinicia:

```bash
sudo systemctl restart systemd-resolved
```

#### Linux (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

Para revertir:

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
Redirigir todo el tráfico DNS al proxy local significa que si el proxy se detiene, la resolución DNS fallará hasta que restaures la configuración original o reinicies el proxy.
:::

### Formato del Registro

El proxy DNS escribe JSONL (un objeto JSON por línea) en la ruta de registro configurada. Cada entrada contiene:

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| Campo | Descripción |
|-------|-------------|
| `timestamp` | Marca de tiempo ISO 8601 de la consulta |
| `query` | El nombre de dominio consultado |
| `type` | Tipo de registro DNS (A, AAAA, CNAME, etc.) |
| `action` | `blocked` o `forwarded` |
| `filter` | Qué filtro coincidió: `adblock`, `ioc`, `blocklist`, o `null` |
| `upstream_ms` | Tiempo de ida y vuelta al DNS ascendente (null si está bloqueado) |

### Arquitectura

```
Client DNS Query (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> blocked? --> respond 0.0.0.0
  |  2. IOC domains  |---> blocked? --> respond 0.0.0.0
  |  3. DNS blocklist |---> blocked? --> respond 0.0.0.0
  |                  |
  |  Not blocked:    |
  |  Forward to      |---> upstream DNS (e.g. 8.8.8.8)
  |  upstream         |<--- response
  |                  |
  |  Log to JSONL    |
  +------------------+
        |
        v
  Client receives response
```

### Ejecutar como Servicio

Para ejecutar el proxy DNS como un servicio systemd persistente:

```bash
# Create a systemd unit file
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
Para una experiencia en segundo plano completamente gestionada, considera usar `sd daemon` en su lugar, que combina el monitoreo de archivos en tiempo real, actualizaciones automáticas de firmas y puede extenderse para incluir la funcionalidad del proxy DNS.
:::

### Próximos Pasos

- Configura las [listas de filtros Adblock](#adblock) para un bloqueo de dominios completo
- Configura el [Monitoreo en Tiempo Real](../realtime/) para protección del sistema de archivos junto al filtrado DNS
- Revisa la [Referencia de Configuración](/es/sd/configuration/#reference) para los ajustes relacionados con el proxy
