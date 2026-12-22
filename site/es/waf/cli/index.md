---
title: Referencia de Comandos CLI
description: "Referencia completa de todos los comandos y subcomandos CLI de WAF. Gestión del servidor, operaciones de reglas, integración con CrowdSec y detección de bots."
---
# Referencia de Comandos CLI

La interfaz de línea de comandos `waf` proporciona comandos para la gestión del servidor, operaciones de reglas, integración con CrowdSec y detección de bots.

## Opciones Globales

| Indicador | Predeterminado | Descripción |
|-----------|----------------|-------------|
| `-c, --config <FILE>` | `configs/default.toml` | Ruta al archivo de configuración TOML |

```bash
waf -c /etc/waf/config.toml <COMMAND>
```

## Comandos del Servidor

| Comando | Descripción |
|---------|-------------|
| `waf run` | Iniciar el proxy inverso + API de gestión (bloquea indefinidamente) |
| `waf migrate` | Ejecutar solo las migraciones de la base de datos |
| `waf seed-admin` | Crear el usuario administrador predeterminado (admin/admin) |

```bash
# Start the server
waf -c configs/default.toml run

# Run migrations before first start
waf -c configs/default.toml migrate

# Create admin user
waf -c configs/default.toml seed-admin
```

::: tip
Para la configuración inicial, ejecuta `migrate` y `seed-admin` antes de `run`. Los inicios posteriores solo necesitan `run` -- las migraciones se verifican automáticamente.
:::

## Gestión de Reglas

Comandos para gestionar las reglas de detección. Todos los comandos de reglas operan en el directorio de reglas configurado.

| Comando | Descripción |
|---------|-------------|
| `waf rules list` | Listar todas las reglas cargadas |
| `waf rules list --category <CAT>` | Filtrar reglas por categoría |
| `waf rules list --source <SRC>` | Filtrar reglas por fuente |
| `waf rules info <RULE-ID>` | Mostrar información detallada sobre una regla |
| `waf rules enable <RULE-ID>` | Habilitar una regla deshabilitada |
| `waf rules disable <RULE-ID>` | Deshabilitar una regla |
| `waf rules reload` | Recargar en caliente todas las reglas desde el disco |
| `waf rules validate <PATH>` | Validar un archivo de reglas por su corrección |
| `waf rules import <PATH\|URL>` | Importar reglas desde un archivo o URL |
| `waf rules export [--format yaml]` | Exportar el conjunto de reglas actual |
| `waf rules update` | Obtener las últimas reglas de fuentes remotas |
| `waf rules search <QUERY>` | Buscar reglas por nombre o descripción |
| `waf rules stats` | Mostrar estadísticas de reglas |

### Ejemplos

```bash
# List all SQL injection rules
waf rules list --category sqli

# List OWASP CRS rules
waf rules list --source owasp

# Show details for a specific rule
waf rules info CRS-942100

# Disable a rule causing false positives
waf rules disable CRS-942100

# Hot-reload after editing rules
waf rules reload

# Validate custom rules before deploying
waf rules validate rules/custom/myapp.yaml

# Import rules from a URL
waf rules import https://example.com/rules/custom.yaml

# Export all rules as YAML
waf rules export --format yaml > all-rules.yaml

# View statistics
waf rules stats
```

## Gestión de Fuentes de Reglas

Comandos para gestionar fuentes de reglas remotas.

| Comando | Descripción |
|---------|-------------|
| `waf sources list` | Listar las fuentes de reglas configuradas |
| `waf sources add <NAME> <URL>` | Agregar una fuente de reglas remota |
| `waf sources remove <NAME>` | Eliminar una fuente de reglas |
| `waf sources update [NAME]` | Obtener la última versión de una fuente específica (o todas) |
| `waf sources sync` | Sincronizar todas las fuentes remotas |

### Ejemplos

```bash
# List all sources
waf sources list

# Add a custom source
waf sources add my-rules https://example.com/rules/latest.yaml

# Sync all sources
waf sources sync

# Update a specific source
waf sources update owasp-crs
```

## Integración con CrowdSec

Comandos para gestionar la integración de inteligencia de amenazas de CrowdSec.

| Comando | Descripción |
|---------|-------------|
| `waf crowdsec status` | Mostrar el estado de la integración con CrowdSec |
| `waf crowdsec decisions` | Listar las decisiones activas de LAPI |
| `waf crowdsec test` | Probar la conectividad con LAPI |
| `waf crowdsec setup` | Asistente interactivo de configuración de CrowdSec |

### Ejemplos

```bash
# Check integration status
waf crowdsec status

# List active block/captcha decisions
waf crowdsec decisions

# Test connectivity to CrowdSec LAPI
waf crowdsec test

# Run the setup wizard
waf crowdsec setup
```

## Detección de Bots

Comandos para gestionar las reglas de detección de bots.

| Comando | Descripción |
|---------|-------------|
| `waf bot list` | Listar las firmas de bots conocidos |
| `waf bot add <PATTERN> [--action ACTION]` | Agregar un patrón de detección de bots |
| `waf bot remove <PATTERN>` | Eliminar un patrón de detección de bots |
| `waf bot test <USER-AGENT>` | Probar un user-agent contra las reglas de bots |

### Ejemplos

```bash
# List all bot signatures
waf bot list

# Add a new bot pattern
waf bot add "(?i)my-bad-bot" --action block

# Add a bot pattern in log-only mode
waf bot add "(?i)suspicious-crawler" --action log

# Test a user-agent string
waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# Remove a bot pattern
waf bot remove "(?i)my-bad-bot"
```

## Patrones de Uso

### Configuración Inicial

```bash
# 1. Run migrations
waf -c configs/default.toml migrate

# 2. Create admin user
waf -c configs/default.toml seed-admin

# 3. Start the server
waf -c configs/default.toml run
```

### Flujo de Mantenimiento de Reglas

```bash
# 1. Check for upstream rule updates
waf rules update

# 2. Validate after update
waf rules validate rules/

# 3. Review changes
waf rules stats

# 4. Hot-reload
waf rules reload
```

### Configuración de la Integración con CrowdSec

```bash
# 1. Run the setup wizard
waf crowdsec setup

# 2. Test connectivity
waf crowdsec test

# 3. Verify decisions are flowing
waf crowdsec decisions
```

## Próximos Pasos

- [Inicio Rápido](/es/waf/getting-started/installation#quickstart) -- Comenzar con WAF
- [Motor de Reglas](/es/waf/rules/) -- Comprender el pipeline de detección
- [Referencia de Configuración](/es/waf/configuration/#reference) -- Todas las claves de configuración
