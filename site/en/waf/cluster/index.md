---
title: Cluster Mode Overview
description: WAF cluster mode for horizontal scaling. QUIC-based inter-node communication, Raft-inspired leader election, automatic rule/config synchronization, and mTLS certificate management.
---
# Cluster Mode

WAF supports multi-node cluster deployments for horizontal scaling and high availability. Cluster mode uses QUIC-based inter-node communication, Raft-inspired leader election, and automatic synchronization of rules, configuration, and security events across all nodes.

::: info
Cluster mode is fully opt-in. By default, WAF runs in standalone mode with zero cluster overhead. Enable it by adding a `[cluster]` section to your configuration.
:::

## Architecture

A WAF cluster consists of one **main** node and one or more **worker** nodes:

```mermaid
graph TB
    subgraph Cluster["WAF Cluster"]
        MAIN["Main Node (node-a)<br/>Leader Election + Config Source"]
        WORKER1["Worker Node (node-b)<br/>Traffic Processing"]
        WORKER2["Worker Node (node-c)<br/>Traffic Processing"]
    end

    DB["PostgreSQL<br/>(Shared or Replicated)"]

    MAIN <-->|QUIC + mTLS| WORKER1
    MAIN <-->|QUIC + mTLS| WORKER2
    MAIN --> DB
    WORKER1 --> DB
    WORKER2 --> DB
```

### Node Roles

| Role | Description |
|------|-------------|
| `main` | Holds the authoritative configuration and rule set. Pushes updates to workers. Participates in leader election. |
| `worker` | Processes traffic and applies the WAF pipeline. Receives configuration and rule updates from the main node. Pushes security events back to main. |
| `auto` | Participates in Raft-inspired leader election. Any node can become the main. |

## What Gets Synchronized

| Data | Direction | Interval |
|------|-----------|----------|
| Rules | Main to Workers | Every 10s (configurable) |
| Configuration | Main to Workers | Every 30s (configurable) |
| Security Events | Workers to Main | Every 5s or 100 events (whichever comes first) |
| Statistics | Workers to Main | Every 10s |

## Inter-Node Communication

All cluster communication uses QUIC (via Quinn) over UDP with mutual TLS (mTLS):

- **Port:** `16851` (default)
- **Encryption:** mTLS with auto-generated or pre-provisioned certificates
- **Protocol:** Custom binary protocol over QUIC streams
- **Connection:** Persistent with automatic reconnection

## Leader Election

When `role = "auto"` is configured, nodes use a Raft-inspired election protocol:

| Parameter | Default | Description |
|-----------|---------|-------------|
| `timeout_min_ms` | `150` | Minimum election timeout (random range) |
| `timeout_max_ms` | `300` | Maximum election timeout (random range) |
| `heartbeat_interval_ms` | `50` | Main to worker heartbeat interval |
| `phi_suspect` | `8.0` | Phi accrual failure detector suspect threshold |
| `phi_dead` | `12.0` | Phi accrual failure detector dead threshold |

When the main node becomes unreachable, workers wait for a random timeout within the configured range before initiating an election. The first node to receive a majority of votes becomes the new main.

## Health Monitoring

The cluster health checker runs on every node and monitors peer connectivity:

```toml
[cluster.health]
check_interval_secs   = 5    # Health check frequency
max_missed_heartbeats = 3    # Mark peer as unhealthy after N misses
```

Unhealthy nodes are excluded from the cluster until they recover and re-synchronize.

## Certificate Management

Cluster nodes authenticate each other using mTLS certificates:

- **Auto-generate mode:** The main node generates a CA certificate and signs node certificates automatically on first startup. Worker nodes receive their certificates during the join process.
- **Pre-provisioned mode:** Certificates are generated offline and distributed to each node before startup.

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

## Next Steps

- [Cluster Deployment](#deployment) -- Step-by-step multi-node setup guide
- [Configuration Reference](/en/waf/configuration/#reference) -- All cluster configuration keys
- [Troubleshooting](/en/waf/troubleshooting/) -- Common cluster issues

---

## Cluster Deployment {#deployment}

This guide walks through deploying a three-node WAF cluster with one main node and two worker nodes.

### Prerequisites

- Three servers (or Docker hosts) with network connectivity on UDP port `16851`
- PostgreSQL 16+ accessible from all nodes (shared or replicated)
- WAF binary installed on each node (or Docker images available)

### Step 1: Generate Cluster Certificates

Generate the CA and node certificates using the cert-init container or manually with OpenSSL.

**Using Docker Compose (recommended):**

The repository includes a `docker-compose.cluster.yml` file that handles certificate generation:

```bash
# Generate certificates
docker compose -f docker-compose.cluster.yml run --rm cert-init
```

This creates certificates in a shared volume:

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

**Using auto_generate:**

Alternatively, set `auto_generate = true` on the main node. Worker nodes will receive certificates during the join process:

```toml
[cluster.crypto]
auto_generate = true
```

### Step 2: Configure the Main Node

Create `configs/cluster-node-a.toml`:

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

### Step 3: Configure Worker Nodes

Create `configs/cluster-node-b.toml` (and similarly for node-c):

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

### Step 4: Start the Cluster

**With Docker Compose:**

```bash
docker compose -f docker-compose.cluster.yml up -d
```

**Manually:**

Start nodes in order: database first, then main, then workers:

```bash
# On each node
prx-waf -c /etc/waf/config.toml run
```

### Step 5: Verify the Cluster

Check cluster status from any node:

```bash
# Via the admin UI — navigate to the Cluster dashboard

# Via the API
curl -H "Authorization: Bearer $TOKEN" http://node-a:9527/api/cluster/status
```

Expected response:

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

### Load Balancer Integration

Place an external load balancer (e.g., HAProxy, Nginx, or a cloud LB) in front of the cluster to distribute client traffic across all nodes:

```
                    ┌──── node-a (main)   :80/:443
Client → LB ───────┼──── node-b (worker) :80/:443
                    └──── node-c (worker) :80/:443
```

Each node independently processes traffic through the WAF pipeline. The main node is also a traffic-processing node -- it is not limited to coordination duties.

::: tip
Use the `/health` endpoint for load balancer health checks:
```
GET http://node-a/health → 200 OK
```
:::

### Scaling the Cluster

To add a new worker node:

1. Generate a certificate for the new node (or use `auto_generate`)
2. Configure the new node with `seeds = ["node-a:16851"]`
3. Start the node -- it will automatically join the cluster and synchronize

To remove a node, simply stop it. The cluster health checker will detect the departure and exclude it from synchronization.

### Next Steps

- [Cluster Mode Overview](/en/waf/cluster/) -- Architecture and synchronization details
- [Configuration Reference](/en/waf/configuration/#reference) -- All cluster configuration keys
- [Troubleshooting](/en/waf/troubleshooting/) -- Common cluster deployment issues
