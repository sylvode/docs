---
title: Solucion de problemas
description: Problemas comunes y soluciones para PRX, incluyendo herramientas de diagnostico y FAQ.
---
# Solucion de problemas

Esta seccion cubre problemas comunes encontrados al ejecutar PRX y como resolverlos.

## Diagnostico rapido

Ejecuta el comando doctor integrado para una verificacion de salud completa:

```bash
prx doctor
```

Esto verifica:

- Validez del archivo de configuracion
- Conectividad y autenticacion de proveedores
- Dependencias del sistema
- Espacio en disco y permisos
- Estado del daemon activo

## Problemas comunes

### El daemon no inicia

**Sintomas**: `prx daemon` se cierra inmediatamente o falla al enlazar.

**Soluciones**:
- Verifica si otra instancia esta en ejecucion: `prx daemon status`
- Verifica que el puerto este disponible: `ss -tlnp | grep 3120`
- Revisa los logs: `prx daemon logs`
- Valida la configuracion: `prx config check`

### La autenticacion del proveedor falla

**Sintomas**: Errores "Unauthorized" o "Invalid API key".

**Soluciones**:
- Verifica tu clave API: `prx auth status`
- Re-autentica: `prx auth login <provider>`
- Verifica las variables de entorno: `env | grep API_KEY`

### Alto uso de memoria

**Sintomas**: El proceso PRX consume memoria excesiva.

**Soluciones**:
- Reduce las sesiones concurrentes: configura `[agent.limits] max_concurrent_sessions`
- Habilita la higiene de memoria: `prx memory compact`
- Verifica sesiones de larga duracion: `prx session list`

### La ejecucion de herramientas se cuelga

**Sintomas**: El agente parece atascado durante la ejecucion de herramientas.

**Soluciones**:
- Verifica la configuracion del sandbox
- Verifica que las dependencias de herramientas esten instaladas
- Establece un timeout: `[agent] session_timeout_secs = 300`
- Cancela la sesion: `prx session cancel <id>`

## Obtener ayuda

- Consulta la pagina de [Diagnosticos](#diagnostics) para procedimientos de diagnostico detallados
- Abre un issue en GitHub: `https://github.com/sylvode/prx/issues`
- Unete al Discord de la comunidad para ayuda en tiempo real

## Paginas relacionadas

- [Diagnosticos](#diagnostics)

---

## Diagnosticos {#diagnostics}

Esta pagina cubre procedimientos de diagnostico avanzados para investigar problemas de PRX que no se resuelven con los pasos basicos de solucion de problemas.

### Comandos de diagnostico

#### prx doctor

La verificacion de salud completa:

```bash
prx doctor
```

La salida incluye:
- Resultados de validacion de configuracion
- Pruebas de conectividad de proveedores
- Verificaciones de dependencias del sistema
- Resumen de uso de recursos

#### prx debug

Habilita el registro a nivel debug para trazas detalladas de operacion:

```bash
PRX_LOG=debug prx daemon
```

O configuralo en el archivo de configuracion:

```toml
[observability]
log_level = "debug"
```

#### prx info

Muestra informacion del sistema:

```bash
prx info
```

Muestra:
- Version de PRX e informacion de compilacion
- SO y arquitectura
- Proveedores configurados y su estado
- Tipo y tamano del backend de memoria
- Conteo y estado de plugins

### Analisis de logs

Los logs de PRX son JSON estructurado (cuando `log_format = "json"`). Campos clave a buscar:

| Campo | Descripcion |
|-------|-------------|
| `level` | Nivel de log (debug, info, warn, error) |
| `target` | Ruta del modulo Rust |
| `session_id` | ID de sesion asociado |
| `provider` | Proveedor LLM involucrado |
| `duration_ms` | Duracion de la operacion |
| `error` | Detalles del error (si aplica) |

### Diagnosticos de red

Prueba la conectividad de proveedores:

```bash
# Probar API de Anthropic
prx provider test anthropic

# Probar todos los proveedores configurados
prx provider test --all

# Verificar red desde el sandbox
prx sandbox test-network
```

### Perfilado de rendimiento

Habilita el endpoint de metricas y usa Prometheus/Grafana para analisis de rendimiento:

```toml
[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"
```

Metricas clave a monitorear:
- `prx_llm_request_duration_seconds` -- latencia LLM
- `prx_sessions_active` -- sesiones concurrentes
- `prx_memory_usage_bytes` -- consumo de memoria

### Paginas relacionadas

- [Vision general de solucion de problemas](/es/prx/troubleshooting/)
- [Observabilidad](/es/prx/observability/)
- [Metricas Prometheus](/es/prx/observability/#prometheus)
