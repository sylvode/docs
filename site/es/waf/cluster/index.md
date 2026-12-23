---
title: Descripción General del Modo Clúster
description: "Modo clúster de WAF para escalado horizontal. Comunicación entre nodos basada en QUIC, elección de líder inspirada en Raft, sincronización automática de reglas/configuración y gestión de certificados mTLS."
---
# Modo Clúster

WAF admite implementaciones de clúster multi-nodo para escalado horizontal y alta disponibilidad. El modo clúster usa comunicación entre nodos basada en QUIC, elección de líder inspirada en Raft y sincronización automática de reglas, configuración y eventos de seguridad en todos los nodos.

::: info
El modo clúster es completamente opcional. Por defecto, WAF se ejecuta en modo independiente sin sobrecarga de clúster. Habilítalo agregando una sección `[cluster]` a tu configuración.
:::

## Arquitectura

Un clúster de WAF consiste en un nodo **principal** y uno o más nodos **trabajadores**:

```mermaid
graph TB
    subgraph Cluster["Clúster WAF"]
        MAIN["Nodo Principal (node-a)<br/>Elección de Líder + Fuente de Configuración"]
        WORKER1["Nodo Trabajador (node-b)<br/>Procesamiento de Tráfico"]
        WORKER2["Nodo Trabajador (node-c)<br/>Procesamiento de Tráfico"]
    end

    DB["PostgreSQL<br/>(Compartido o Replicado)"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### Roles de los Nodos

| Rol | Descripción |
|-----|-------------|
| `main` | Mantiene la configuración y el conjunto de reglas autoritativo. Envía actualizaciones a los trabajadores. Participa en la elección de líder. |
| `worker` | Procesa el tráfico y aplica el pipeline WAF. Recibe actualizaciones de configuración y reglas del nodo principal. Envía eventos de seguridad al principal. |
| `auto` | Participa en la elección de líder inspirada en Raft. Cualquier nodo puede convertirse en el principal. |

## Qué Se Sincroniza

| Datos | Dirección | Intervalo |
|-------|-----------|-----------|
| Reglas | Principal a Trabajadores | Cada 10s (configurable) |
| Configuración | Principal a Trabajadores | Cada 30s (configurable) |
| Eventos de Seguridad | Trabajadores al Principal | Cada 5s o 100 eventos (lo que ocurra primero) |
| Estadísticas | Trabajadores al Principal | Cada 10s |

## Comunicación Entre Nodos

Toda la comunicación del clúster usa QUIC (vía Quinn) sobre UDP con TLS mutuo (mTLS):

- **Puerto:** `16851` (predeterminado)
- **Cifrado:** mTLS con certificados generados automáticamente o aprovisionados previamente
- **Protocolo:** Protocolo binario personalizado sobre flujos QUIC
- **Conexión:** Persistente con reconexión automática

## Elección de Líder

Cuando se configura `role = "auto"`, los nodos usan un protocolo de elección inspirado en Raft:

| Parámetro | Predeterminado | Descripción |
|-----------|----------------|-------------|
| `timeout_min_ms` | `150` | Tiempo de espera mínimo de elección (rango aleatorio) |
| `timeout_max_ms` | `300` | Tiempo de espera máximo de elección (rango aleatorio) |
| `heartbeat_interval_ms` | `50` | Intervalo de latido del principal a los trabajadores |
| `phi_suspect` | `8.0` | Umbral de sospecha del detector de fallos phi accrual |
| `phi_dead` | `12.0` | Umbral de muerte del detector de fallos phi accrual |

Cuando el nodo principal se vuelve inaccesible, los trabajadores esperan un tiempo de espera aleatorio dentro del rango configurado antes de iniciar una elección. El primer nodo en recibir una mayoría de votos se convierte en el nuevo principal.

## Monitoreo de Salud

El verificador de salud del clúster se ejecuta en cada nodo y monitorea la conectividad entre pares:

```toml
[cluster.health]
check_interval_secs   = 5    # Health check frequency
max_missed_heartbeats = 3    # Mark peer as unhealthy after N misses
```

Los nodos no saludables son excluidos del clúster hasta que se recuperan y vuelven a sincronizarse.

## Gestión de Certificados

Los nodos del clúster se autentican entre sí usando certificados mTLS:

- **Modo de generación automática:** El nodo principal genera un certificado CA y firma los certificados de los nodos automáticamente en el primer inicio. Los nodos trabajadores reciben sus certificados durante el proceso de unión.
- **Modo aprovisionado previamente:** Los certificados se generan sin conexión y se distribuyen a cada nodo antes del inicio.

```toml
[cluster.crypto]
ca_cert        = "/certs/cluster-ca.pem"
node_cert      = "/certs/node-a.pem"
node_key       = "/certs/node-a.key"
auto_generate  = true
ca_validity_days    = 3650   # 10 years
node_validity_days  = 365    # 1 year
renewal_before_days = 7      # Auto-renew 7 days before expiry
```

## Próximos Pasos

- [Implementación del Clúster](#deployment) -- Guía paso a paso de configuración multi-nodo
- [Referencia de Configuración](/es/waf/configuration/#reference) -- Todas las claves de configuración del clúster
- [Resolución de Problemas](/es/waf/troubleshooting/) -- Problemas comunes del clúster

---

## Implementación del Clúster {#deployment}

Esta guía explica cómo implementar un clúster de tres nodos WAF con un nodo principal y dos nodos trabajadores.

### Requisitos Previos

- Tres servidores (o hosts Docker) con conectividad de red en el puerto UDP `16851`
- PostgreSQL 16+ accesible desde todos los nodos (compartido o replicado)
- Binario de WAF instalado en cada nodo (o imágenes Docker disponibles)

### Paso 1: Generar Certificados del Clúster

Genera los certificados CA y de nodo usando el contenedor cert-init o manualmente con OpenSSL.

**Usando Docker Compose (recomendado):**

El repositorio incluye un archivo `docker-compose.cluster.yml` que maneja la generación de certificados:

```bash
# Generate certificates
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

Esto crea certificados en un volumen compartido:

```
cluster_certs/
├── cluster-ca.pem      # CA certificate
├── cluster-ca.key      # CA private key (main node only)
├── node-a.pem          # Main node certificate
├── node-a.key          # Main node private key
├── node-b.pem          # Worker node B certificate
├── node-b.key          # Worker node B private key
├── node-c.pem          # Worker node C certificate
└── node-c.key          # Worker node C private key
```

**Usando auto_generate:**

Alternativamente, establece `auto_generate = true` en el nodo principal. Los nodos trabajadores recibirán certificados durante el proceso de unión:

```toml
[cluster.crypto]
auto_generate = true
```

### Paso 2: Configurar el Nodo Principal

Crea `configs/cluster-node-a.toml`:

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-a"
role        = "main"
listen_addr = "0.0.0.0:16851"
seeds       = []                # Main has no seeds

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
ca_key    = "/certs/cluster-ca.key"   # Main holds the CA key
node_cert = "/certs/node-a.pem"
node_key  = "/certs/node-a.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5
stats_interval_secs        = 10
events_queue_size          = 10000

[cluster.election]
timeout_min_ms        = 150
timeout_max_ms        = 300
heartbeat_interval_ms = 50

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### Paso 3: Configurar los Nodos Trabajadores

Crea `configs/cluster-node-b.toml` (y de forma similar para node-c):

```toml
[proxy]
listen_addr     = "0.0.0.0:80"
listen_addr_tls = "0.0.0.0:443"

[api]
listen_addr = "0.0.0.0:9527"

[storage]
database_url    = "postgresql://prx_waf:prx_waf@postgres:5432/prx_waf"
max_connections = 20

[cluster]
enabled     = true
node_id     = "node-b"
role        = "worker"
listen_addr = "0.0.0.0:16851"
seeds       = ["node-a:16851"]    # Points to the main node

[cluster.crypto]
ca_cert   = "/certs/cluster-ca.pem"
node_cert = "/certs/node-b.pem"
node_key  = "/certs/node-b.key"
auto_generate = false

[cluster.sync]
rules_interval_secs        = 10
config_interval_secs       = 30
events_batch_size          = 100
events_flush_interval_secs = 5

[cluster.health]
check_interval_secs   = 5
max_missed_heartbeats = 3
```

### Paso 4: Iniciar el Clúster

**Con Docker Compose:**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**Manualmente:**

Inicia los nodos en orden: base de datos primero, luego el principal, luego los trabajadores:

```bash
# On each node
prx-waf -c /etc/waf/config.toml run
```

### Paso 5: Verificar el Clúster

Verifica el estado del clúster desde cualquier nodo:

```bash
# Via the admin UI — navigate to the Cluster dashboard

# Via the API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

Respuesta esperada:

```json
{
  "cluster_enabled": true,
  "node_id": "node-a",
  "role": "main",
  "peers": [
    {"node_id": "node-b", "role": "worker", "status": "healthy"},
    {"node_id": "node-c", "role": "worker", "status": "healthy"}
  ],
  "sync": {
    "last_rule_sync": "2026-03-21T10:00:00Z",
    "last_config_sync": "2026-03-21T10:00:00Z"
  }
}
```

### Integración con Balanceador de Carga

Coloca un balanceador de carga externo (p. ej., HAProxy, Nginx o un LB en la nube) frente al clúster para distribuir el tráfico de los clientes entre todos los nodos:

```
                    ┌──── node-a (main)   :80/:443
Client → LB ───────┼──── node-b (worker) :80/:443
                    └──── node-c (worker) :80/:443
```

Cada nodo procesa el tráfico de forma independiente a través del pipeline WAF. El nodo principal también es un nodo de procesamiento de tráfico -- no está limitado a tareas de coordinación.

::: tip
Usa el endpoint `/health` para las verificaciones de salud del balanceador de carga:
```
GET http://node-a/health → 200 OK
```
:::

### Escalar el Clúster

Para agregar un nuevo nodo trabajador:

1. Genera un certificado para el nuevo nodo (o usa `auto_generate`)
2. Configura el nuevo nodo con `seeds = ["node-a:16851"]`
3. Inicia el nodo -- se unirá automáticamente al clúster y se sincronizará

Para eliminar un nodo, simplemente detenlo. El verificador de salud del clúster detectará la salida y lo excluirá de la sincronización.

### Próximos Pasos

- [Descripción General del Modo Clúster](/es/waf/cluster/) -- Detalles de arquitectura y sincronización
- [Referencia de Configuración](/es/waf/configuration/#reference) -- Todas las claves de configuración del clúster
- [Resolución de Problemas](/es/waf/troubleshooting/) -- Problemas comunes de implementación del clúster
