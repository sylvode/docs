---
title: Remote Nodes
description: Overview of PRX remote node system for distributed agent execution across machines.
---
# Remote Nodes

PRX supports distributed agent execution through remote nodes. A node is a PRX instance running on a separate machine that can be paired with a controller for delegated task execution.

## Overview

The node system enables:

- **Distributed execution** -- run agent tasks on remote machines
- **Specialized environments** -- nodes with GPU access, specific tools, or network locations
- **Load distribution** -- spread agent workload across multiple machines
- **Headless operation** -- nodes run as daemons without a local user interface

## Architecture

```
┌──────────────┐         ┌──────────────┐
│  Controller  │◄──────► │   Node A     │
│  (primary)   │         │  (GPU host)  │
│              │         └──────────────┘
│              │         ┌──────────────┐
│              │◄──────► │   Node B     │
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

## Related Pages

- [Node Pairing](#pairing)
- [Communication Protocol](#protocol)
- [Security Pairing](/en/prx/security/policy-engine#pairing)

---

## Node Pairing {#pairing}

Before a node can receive tasks from a controller, they must be paired. Pairing establishes mutual trust through cryptographic identity verification.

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

### Managing Nodes

```bash
# On the controller
prx node list              # List paired nodes
prx node status <node-id>  # Check node status
prx node unpair <node-id>  # Remove node pairing

# On the node
prx node pair              # Enter pairing mode
prx node info              # Show node identity
```

### Related Pages

- [Nodes Overview](/en/prx/nodes/)
- [Communication Protocol](#protocol)
- [Device Pairing](/en/prx/security/policy-engine#pairing)

---

## Node Communication Protocol {#protocol}

PRX nodes communicate using an encrypted, authenticated protocol over TCP. This page describes the wire format and message types.

### Transport

- **Protocol**: TCP with TLS 1.3 (mutual authentication via paired keys)
- **Serialization**: Length-prefixed MessagePack frames
- **Compression**: Optional LZ4 frame compression

### Message Types

| Type | Direction | Description |
|------|-----------|-------------|
| `TaskRequest` | Controller -> Node | Assign a task to the node |
| `TaskResult` | Node -> Controller | Return task execution result |
| `StatusQuery` | Controller -> Node | Request node status |
| `StatusReport` | Node -> Controller | Report node health and capacity |
| `Heartbeat` | Bidirectional | Keepalive and latency measurement |
| `Cancel` | Controller -> Node | Cancel a running task |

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

### Related Pages

- [Nodes Overview](/en/prx/nodes/)
- [Node Pairing](#pairing)
