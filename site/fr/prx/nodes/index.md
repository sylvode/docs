---
title: Noeuds distants
description: Apercu du systeme de noeuds distants de PRX pour l'execution distribuee d'agents sur plusieurs machines.
---
# Noeuds distants

PRX prend en charge l'execution distribuee d'agents via des noeuds distants. Un noeud est une instance PRX s'executant sur une machine separee qui peut etre appairee avec un controleur pour l'execution deleguee de taches.

## Apercu

Le systeme de noeuds permet :

- **Execution distribuee** -- executer des taches d'agent sur des machines distantes
- **Environnements specialises** -- noeuds avec acces GPU, outils specifiques ou emplacements reseau
- **Distribution de charge** -- repartir la charge de travail de l'agent sur plusieurs machines
- **Fonctionnement headless** -- les noeuds s'executent comme daemons sans interface utilisateur locale

## Architecture

```
┌──────────────┐         ┌──────────────┐
│  Controleur  │◄──────► │   Noeud A    │
│  (principal) │         │  (hote GPU)  │
│              │         └──────────────┘
│              │         ┌──────────────┐
│              │◄──────► │   Noeud B    │
│              │         │  (staging)   │
└──────────────┘         └──────────────┘
```

## Configuration

```toml
[node]
mode = "controller"  # "controller" | "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"  # "static" | "mdns"
peers = ["192.168.1.101:3121"]
```

## Pages associees

- [Appairage de noeuds](#pairing)
- [Protocole de communication](#protocol)
- [Appairage securise](/fr/prx/security/policy-engine#pairing)

---

## Nonde Pairing {#pairing}

Before a node can receive tasks depuis un controller, they doit etre paired. Pairing establishes mutual trust through cryptographic identity verification.

### Pairing Process

1. Start the node in pairing mode: `prx node pair`
2. The node displays a pairing code (6-digit PIN)
3. On the controller, initiate pairing: `prx pair add --address <node-ip>:3121`
4. Enter the pairing code when prompted
5. Both sides exchange and verify Ed25519 public keys

### Configuration

```toml
[node.pairing]
auto_accept = false
pairing_timeout_secs = 120
max_paired_controllers = 3
```

### Managing Nondes

```bash
# On the controller
prx node list              # List paired nodes
prx node status <node-id>  # Check node status
prx node unpair <node-id>  # Remove node pairing

# On the node
prx node pair              # Enter pairing mode
prx node info              # Show node identity
```

### Voir aussi Pages

- [Nondes Overview](/fr/prx/nodes/)
- [Communication Protocol](#protocol)
- [Device Pairing](/fr/prx/security/policy-engine#pairing)

---

## Nonde Communication Protocol {#protocol}

PRX nodes communicate using an encrypted, authenticated protocol over TCP. Cette page decrit the wire format and message types.

### Transport

- **Protocol**: TCP with TLS 1.3 (mutual authentication via paired keys)
- **Serialization**: Length-prefixed MessagePack frames
- **Compression**: Optionnel LZ4 frame compression

### Message Types

| Type | Direction | Description |
|------|-----------|-------------|
| `TaskRequest` | Controller -> Nonde | Assign a task vers le node |
| `TaskResult` | Nonde -> Controller | Retour task execution result |
| `StatusQuery` | Controller -> Nonde | Request node status |
| `StatusReport` | Nonde -> Controller | Report node health and capacity |
| `Heartbeat` | Bidirectional | Keepalive and latency measurement |
| `Cancel` | Controller -> Nonde | Cancel a running task |

### Configuration

```toml
[node.protocol]
tls_version = "1.3"
compression = "lz4"  # "lz4" | "none"
max_frame_size_kb = 4096
heartbeat_interval_secs = 15
connection_timeout_secs = 10
```

### Connection Lifecycle

1. **Connect** -- TCP connection established
2. **TLS handshake** -- mutual authentication with paired keys
3. **Protocol negotiation** -- agree on version and compression
4. **Active** -- exchange messages
5. **Graceful close** -- send disconnect message and close

### Voir aussi Pages

- [Nondes Overview](/fr/prx/nodes/)
- [Nonde Pairing](#pairing)
