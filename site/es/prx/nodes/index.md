---
title: Nodos remotos
description: Vision general del sistema de nodos remotos de PRX para ejecucion distribuida del agente entre maquinas.
---
# Nodos remotos

PRX soporta ejecucion distribuida del agente a traves de nodos remotos. Un nodo es una instancia de PRX ejecutandose en una maquina separada que puede emparejarse con un controlador para la ejecucion delegada de tareas.

## Vision general

El sistema de nodos permite:

- **Ejecucion distribuida** -- ejecutar tareas del agente en maquinas remotas
- **Entornos especializados** -- nodos con acceso a GPU, herramientas especificas o ubicaciones de red
- **Distribucion de carga** -- repartir la carga de trabajo del agente entre multiples maquinas
- **Operacion sin cabeza** -- los nodos se ejecutan como daemons sin interfaz de usuario local

## Arquitectura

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

## Configuracion

```toml
[node]
mode = "controller"  # "controller" | "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"  # "static" | "mdns"
peers = ["192.168.1.101:3121"]
```

## Paginas relacionadas

- [Emparejamiento de nodos](#pairing)
- [Protocolo de comunicacion](#protocol)
- [Emparejamiento de seguridad](/es/prx/security/policy-engine#pairing)

---

## Emparejamiento de nodos {#pairing}

Antes de que un nodo pueda recibir tareas de un controlador, deben emparejarse. El emparejamiento establece confianza mutua a traves de verificacion de identidad criptografica.

### Proceso de emparejamiento

1. Iniciar el nodo en modo de emparejamiento: `prx node pair`
2. El nodo muestra un codigo de emparejamiento (PIN de 6 digitos)
3. En el controlador, iniciar el emparejamiento: `prx pair add --address <node-ip>:3121`
4. Ingresar el codigo de emparejamiento cuando se solicite
5. Ambos lados intercambian y verifican claves publicas Ed25519

### Configuracion

```toml
[node.pairing]
auto_accept = false
pairing_timeout_secs = 120
max_paired_controllers = 3
```

### Gestion de nodos

```bash
# On the controller
prx node list              # List paired nodes
prx node status <node-id>  # Check node status
prx node unpair <node-id>  # Remove node pairing

# On the node
prx node pair              # Enter pairing mode
prx node info              # Show node identity
```

### Paginas relacionadas

- [Vision general de nodos](/es/prx/nodes/)
- [Protocolo de comunicacion](#protocol)
- [Emparejamiento de dispositivos](/es/prx/security/policy-engine#pairing)

---

## Protocolo de comunicacion entre nodos {#protocol}

Los nodos PRX se comunican usando un protocolo cifrado y autenticado sobre TCP. Esta pagina describe el formato de trama y los tipos de mensaje.

### Transporte

- **Protocolo**: TCP con TLS 1.3 (autenticacion mutua via claves emparejadas)
- **Serializacion**: Tramas MessagePack con prefijo de longitud
- **Compresion**: Compresion de trama LZ4 opcional

### Tipos de mensaje

| Tipo | Direccion | Descripcion |
|------|-----------|-------------|
| `TaskRequest` | Controlador -> Nodo | Asignar una tarea al nodo |
| `TaskResult` | Nodo -> Controlador | Devolver resultado de ejecucion de tarea |
| `StatusQuery` | Controlador -> Nodo | Solicitar estado del nodo |
| `StatusReport` | Nodo -> Controlador | Informar salud y capacidad del nodo |
| `Heartbeat` | Bidireccional | Mantenimiento de conexion y medicion de latencia |
| `Cancel` | Controlador -> Nodo | Cancelar una tarea en ejecucion |

### Configuracion

```toml
[node.protocol]
tls_version = "1.3"
compression = "lz4"  # "lz4" | "none"
max_frame_size_kb = 4096
heartbeat_interval_secs = 15
connection_timeout_secs = 10
```

### Ciclo de vida de la conexion

1. **Conectar** -- se establece la conexion TCP
2. **Handshake TLS** -- autenticacion mutua con claves emparejadas
3. **Negociacion de protocolo** -- acordar version y compresion
4. **Activo** -- intercambiar mensajes
5. **Cierre elegante** -- enviar mensaje de desconexion y cerrar

### Paginas relacionadas

- [Vision general de nodos](/es/prx/nodes/)
- [Emparejamiento de nodos](#pairing)
