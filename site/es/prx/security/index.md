---
title: Seguridad
description: Vision general del modelo de seguridad de PRX que cubre motor de politicas, sandbox, gestion de secretos y modelo de amenazas.
---
# Seguridad

La seguridad es una preocupacion fundamental en PRX. Como framework de agentes autonomos, PRX debe controlar cuidadosamente que acciones pueden realizar los agentes, a que datos pueden acceder y como interactuan con sistemas externos.

## Capas de seguridad

PRX implementa defensa en profundidad a traves de multiples capas de seguridad:

| Capa | Componente | Proposito |
|------|-----------|----------|
| Politica | [Motor de politicas](/es/prx/security/policy-engine) | Reglas declarativas para acceso a herramientas y flujo de datos |
| Aislamiento | [Sandbox](#sandbox) | Aislamiento de proceso/contenedor para ejecucion de herramientas |
| Autenticacion | [Emparejamiento](/es/prx/security/policy-engine#pairing) | Emparejamiento de dispositivos y verificacion de identidad |
| Secretos | [Gestion de secretos](#secrets) | Almacenamiento seguro para claves API y credenciales |

## Configuracion

```toml
[security]
sandbox_backend = "bubblewrap"  # "docker" | "firejail" | "bubblewrap" | "landlock" | "none"
require_tool_approval = true
max_tool_calls_per_turn = 10

[security.policy]
default_action = "deny"
```

## Modelo de amenazas

El [modelo de amenazas](#threat-model) de PRX considera entradas adversariales, inyeccion de prompts, abuso de herramientas y exfiltracion de datos como vectores de amenaza principales.

## Paginas relacionadas

- [Motor de politicas](/es/prx/security/policy-engine)
- [Emparejamiento](/es/prx/security/policy-engine#pairing)
- [Sandbox](#sandbox)
- [Gestion de secretos](#secrets)
- [Modelo de amenazas](#threat-model)

---

## Modelo de amenazas {#threat-model}

Esta pagina documenta el modelo de amenazas de PRX -- el conjunto de amenazas que consideramos, nuestras suposiciones de seguridad y las mitigaciones implementadas.

### Categorias de amenazas

#### 1. Inyeccion de prompts

**Amenaza**: Contenido adversarial en la entrada del usuario o datos recuperados manipula al agente para realizar acciones no deseadas.

**Mitigaciones**:
- Flujo de aprobacion de llamadas a herramientas
- El motor de politicas restringe las acciones disponibles
- Sanitizacion de entrada para patrones de inyeccion conocidos

#### 2. Abuso de herramientas

**Amenaza**: El agente usa herramientas de formas no previstas (ej., leer archivos sensibles, realizar solicitudes de red no autorizadas).

**Mitigaciones**:
- Aislamiento sandbox para ejecucion de herramientas
- Motor de politicas con reglas de denegar-por-defecto
- Limitacion de tasa por herramienta
- Registro de auditoria de todas las llamadas a herramientas

#### 3. Exfiltracion de datos

**Amenaza**: Datos sensibles del sistema local se envian a servicios externos via contexto LLM o llamadas a herramientas.

**Mitigaciones**:
- Lista blanca de red en sandbox
- Filtrado de contenido para patrones sensibles (claves API, contrasenas)
- Reglas de politica que restringen el flujo de datos

#### 4. Cadena de suministro

**Amenaza**: Plugins maliciosos o dependencias comprometen al agente.

**Mitigaciones**:
- Sandbox WASM para plugins
- Manifiestos de permisos de plugins
- Auditoria de dependencias (cargo audit)

### Suposiciones de seguridad

- El sistema operativo del host es de confianza
- Los proveedores LLM gestionan las claves API de forma segura
- El usuario es responsable de revisar las acciones del agente cuando se requiere aprobacion

### Reportar vulnerabilidades

Si descubres una vulnerabilidad de seguridad, por favor reportala a `soc@sylvode.org`.

### Paginas relacionadas

- [Vision general de seguridad](/es/prx/security/)
- [Motor de politicas](/es/prx/security/policy-engine)
- [Sandbox](#sandbox)

---

## Sandbox {#sandbox}

El sandbox de PRX proporciona aislamiento de procesos y sistema de archivos para la ejecucion de herramientas. Cuando un agente llama a una herramienta que ejecuta comandos externos, el sandbox asegura que el comando se ejecute en un entorno restringido.

### Backends de sandbox

PRX soporta multiples backends de sandbox:

| Backend | Plataforma | Nivel de aislamiento | Sobrecarga |
|---------|-----------|---------------------|-----------|
| **Docker** | Linux, macOS | Contenedor completo | Alta |
| **Bubblewrap** | Linux | Namespace + seccomp | Baja |
| **Firejail** | Linux | Namespace + seccomp | Baja |
| **Landlock** | Linux (5.13+) | LSM del kernel | Minima |
| **None** | Todas | Sin aislamiento | Ninguna |

### Configuracion

```toml
[security.sandbox]
backend = "bubblewrap"

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]
```

### Como funciona

1. El agente solicita una llamada a herramienta (ej., ejecucion de comando de shell)
2. El motor de politicas verifica si la llamada esta permitida
3. El sandbox envuelve la ejecucion en el backend configurado
4. La herramienta se ejecuta con acceso restringido al sistema de archivos y red
5. Los resultados se capturan y devuelven al agente

### Paginas relacionadas

- [Vision general de seguridad](/es/prx/security/)
- [Motor de politicas](/es/prx/security/policy-engine)
- [Trabajador de sesion](/es/prx/agent/runtime#session-worker)

---

## Gestion de secretos {#secrets}

PRX proporciona almacenamiento seguro para datos sensibles como claves API, tokens y credenciales. Los secretos se cifran en reposo y se acceden a traves de una API controlada.

### Vision general

El sistema de secretos:

- Cifra secretos en reposo usando AES-256-GCM
- Deriva claves de cifrado de una contrasena maestra o el llavero del sistema
- Proporciona inyeccion de variables de entorno para ejecucion de herramientas
- Soporta rotacion y expiracion de secretos

### Almacenamiento

Los secretos se almacenan en un archivo cifrado en `~/.local/share/prx/secrets.enc`. La clave de cifrado se deriva de:

1. Llavero del sistema (preferido, cuando esta disponible)
2. Contrasena maestra (prompt interactivo)
3. Variable de entorno `PRX_MASTER_KEY` (para automatizacion)

### Configuracion

```toml
[security.secrets]
store_path = "~/.local/share/prx/secrets.enc"
key_derivation = "argon2id"
auto_rotate_days = 90
```

### Comandos CLI

```bash
prx secret set OPENAI_API_KEY      # Establecer un secreto (solicita el valor)
prx secret get OPENAI_API_KEY      # Recuperar un secreto
prx secret list                    # Listar nombres de secretos (no valores)
prx secret delete OPENAI_API_KEY   # Eliminar un secreto
prx secret rotate                  # Rotar la clave maestra
```

### Paginas relacionadas

- [Vision general de seguridad](/es/prx/security/)
- [Autenticacion](/es/prx/auth/)
