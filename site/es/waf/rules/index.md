---
title: Descripción General del Motor de Reglas
description: "Cómo funciona el motor de reglas de WAF. Reglas declarativas basadas en YAML, múltiples fuentes de reglas, niveles de paranoia, recarga en caliente y el pipeline de detección de 16 fases."
---
# Motor de Reglas

WAF utiliza un motor de reglas declarativo basado en YAML para detectar y bloquear ataques web. Las reglas describen qué inspeccionar, cómo coincidir y qué acción tomar. El motor evalúa cada solicitud entrante contra todas las reglas habilitadas a través de 16 fases de detección secuenciales.

## Cómo Funcionan las Reglas

Cada regla consta de cuatro componentes clave:

1. **Campo** -- Qué parte de la solicitud inspeccionar (ruta, consulta, cuerpo, encabezados, etc.)
2. **Operador** -- Cómo coincidir el valor (regex, contains, detect_sqli, etc.)
3. **Valor** -- El patrón o umbral con el que coincidir
4. **Acción** -- Qué hacer cuando la regla coincide (block, log, allow)

```yaml
- id: "CUSTOM-001"
  name: "Block admin path from external IPs"
  category: "access-control"
  severity: "high"
  field: "path"
  operator: "regex"
  value: "(?i)^/admin"
  action: "block"
```

## Fuentes de Reglas

WAF incluye 398 reglas en cuatro categorías:

| Fuente | Archivos | Reglas | Descripción |
|--------|----------|--------|-------------|
| OWASP CRS | 21 | 310 | OWASP ModSecurity Core Rule Set v4 (convertido a YAML) |
| ModSecurity | 4 | 46 | Reglas comunitarias para reputación de IPs, DoS, filtración de datos |
| Parches CVE | 7 | 39 | Parches virtuales para Log4Shell, Spring4Shell, MOVEit, etc. |
| Personalizado | 1 | 3 | Plantillas de ejemplo para reglas específicas de la aplicación |

Además, WAF incluye más de 10 verificadores de detección integrados compilados en el binario:

- Inyección SQL (libinjection + regex)
- Cross-site scripting (libinjection + regex)
- Ejecución remota de código / inyección de comandos
- Inclusión de archivos local/remota
- Server-side request forgery (SSRF)
- Path/directory traversal
- Detección de escáneres (Nmap, Nikto, etc.)
- Detección de bots (bots maliciosos, rastreadores de IA, navegadores sin cabeza)
- Detección de violaciones de protocolo
- Detección de palabras sensibles (coincidencia multi-patrón Aho-Corasick)

## Formatos de Reglas

WAF admite tres formatos de archivos de reglas:

| Formato | Extensión | Descripción |
|---------|-----------|-------------|
| YAML | `.yaml`, `.yml` | Formato nativo de WAF (recomendado) |
| ModSecurity | `.conf` | Directivas SecRule (subconjunto básico: ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY) |
| JSON | `.json` | Array JSON de objetos de reglas |

Consulta [Sintaxis YAML](#yaml-syntax) para la referencia completa del esquema.

## Niveles de Paranoia

Cada regla declara un nivel de paranoia (1-4) que controla cuán agresivamente coincide. Los niveles más altos capturan más ataques pero aumentan el riesgo de falsos positivos.

| Nivel | Nombre | Descripción | Riesgo de Falsos Positivos |
|-------|--------|-------------|---------------------------|
| 1 | Predeterminado | Reglas de alta confianza, seguras para producción | Muy bajo |
| 2 | Recomendado | Mayor cobertura, riesgo mínimo de FP | Bajo |
| 3 | Agresivo | Heurísticas extensas, requiere ajuste | Moderado |
| 4 | Máximo | Todo, incluyendo patrones especulativos | Alto |

::: tip
Comienza con el nivel de paranoia 1 en producción. Monitorea los registros, ajusta las exclusiones y luego habilita gradualmente niveles más altos.
:::

## Recarga en Caliente

WAF observa el directorio `rules/` para cambios en archivos y recarga automáticamente las reglas cuando se crea, modifica o elimina un archivo. Los cambios surten efecto dentro de la ventana de debounce configurada (predeterminado: 500ms).

También puedes activar una recarga manual:

```bash
# Via CLI
prx-waf rules reload

# Via SIGHUP (Unix only)
kill -HUP $(pgrep waf)
```

Las recargas de reglas son atómicas -- el conjunto de reglas anterior continúa sirviendo tráfico hasta que el nuevo conjunto está completamente compilado y listo.

## Estructura de Directorios

```
rules/
├── owasp-crs/          # OWASP CRS v4 (21 files, 310 rules)
│   ├── sqli.yaml       # SQL injection (CRS 942xxx)
│   ├── xss.yaml        # Cross-site scripting (CRS 941xxx)
│   ├── rce.yaml        # Remote code execution (CRS 932xxx)
│   └── ...
├── modsecurity/        # ModSecurity community rules
├── cve-patches/        # CVE virtual patches (Log4Shell, Spring4Shell, etc.)
├── custom/             # Your application-specific rules
└── tools/              # Rule validation and sync utilities
```

## Próximos Pasos

- [Sintaxis YAML](#yaml-syntax) -- Referencia completa del esquema de reglas
- [Reglas Integradas](#builtin-rules) -- Cobertura detallada de OWASP CRS y parches CVE
- [Reglas Personalizadas](#custom-rules) -- Escribe tus propias reglas de detección

---

## Sintaxis de Reglas YAML {#yaml-syntax}

Esta página documenta el esquema completo de reglas YAML utilizado por WAF. Cada archivo de reglas sigue esta estructura.

### Estructura del Archivo

Cada archivo de reglas YAML tiene una sección de metadatos de nivel superior seguida de una lista de reglas:

```yaml
version: "1.0"                     # Schema version (required)
description: "Short description"   # Human-readable label (required)
source: "OWASP CRS v4.25.0"       # Origin of the rules (optional)
license: "Apache-2.0"             # SPDX license identifier (optional)

rules:
  - <rule>
  - <rule>
```

### Esquema de Regla

Cada regla en la lista `rules` tiene los siguientes campos:

```yaml
- id: "CRS-942100"              # Unique string ID (REQUIRED)
  name: "SQL injection attack"  # Short description (REQUIRED)
  category: "sqli"              # Category tag (REQUIRED)
  severity: "critical"          # Severity level (REQUIRED)
  paranoia: 1                   # Paranoia level 1-4 (optional, default: 1)
  field: "all"                  # Request field to inspect (REQUIRED)
  operator: "regex"             # Match operator (REQUIRED)
  value: "(?i)select.+from"     # Pattern or threshold (REQUIRED)
  action: "block"               # Action on match (REQUIRED)
  tags:                         # String tags (optional)
    - "owasp-crs"
    - "sqli"
  crs_id: 942100                # Original CRS numeric ID (optional)
  reference: "https://..."      # CVE or documentation link (optional)
```

#### Campos Requeridos

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | `string` | Identificador único en todos los archivos de reglas. Formato: `<PREFIJO>-<CATEGORÍA>-<NNN>` |
| `name` | `string` | Descripción breve legible (máximo ~120 caracteres) |
| `category` | `string` | Etiqueta de categoría para filtrado y generación de informes |
| `severity` | `string` | Uno de: `critical`, `high`, `medium`, `low`, `info`, `notice`, `warning`, `error`, `unknown` |
| `field` | `string` | Qué parte de la solicitud inspeccionar (consulta la Referencia de Campos) |
| `operator` | `string` | Cómo coincidir el valor (consulta la Referencia de Operadores) |
| `value` | `string` | Patrón, umbral o nombre de archivo de lista de palabras |
| `action` | `string` | Qué hacer cuando la regla coincide (consulta la Referencia de Acciones) |

#### Campos Opcionales

| Campo | Tipo | Predeterminado | Descripción |
|-------|------|----------------|-------------|
| `paranoia` | `integer` | `1` | Nivel de paranoia 1-4 |
| `tags` | `string[]` | `[]` | Etiquetas para filtrado y visualización en el panel |
| `crs_id` | `integer` | -- | ID numérico original de OWASP CRS |
| `reference` | `string` | -- | URL al CVE, artículo OWASP o justificación |

### Referencia de Campos

El valor de `field` determina qué parte de la solicitud HTTP se inspecciona:

| Campo | Inspecciona |
|-------|-------------|
| `path` | Ruta del URI de solicitud (sin cadena de consulta) |
| `query` | Cadena de consulta (todos los parámetros, decodificados) |
| `body` | Cuerpo de la solicitud (decodificado) |
| `headers` | Todos los encabezados de solicitud (pares nombre: valor) |
| `user_agent` | Solo el encabezado User-Agent |
| `cookies` | Cookies de la solicitud |
| `method` | Método HTTP (GET, POST, PUT, etc.) |
| `content_type` | Encabezado Content-Type |
| `content_length` | Valor Content-Length (para comparación numérica) |
| `path_length` | Longitud de la ruta del URI (para comparación numérica) |
| `query_arg_count` | Número de parámetros de consulta (para comparación numérica) |
| `all` | Todos los campos anteriores combinados |

### Referencia de Operadores

El valor de `operator` determina cómo se compara el `value` con el campo inspeccionado:

| Operador | Descripción | Formato del Valor |
|----------|-------------|-------------------|
| `regex` | Expresión regular compatible con PCRE | Patrón regex |
| `contains` | El campo contiene la cadena literal | Cadena literal |
| `equals` | El campo es exactamente igual al valor (sensible a mayúsculas) | Cadena literal |
| `not_in` | El valor del campo NO está en la lista | Lista separada por comas |
| `gt` | El valor del campo (numérico) es mayor que | Cadena numérica |
| `lt` | El valor del campo (numérico) es menor que | Cadena numérica |
| `ge` | El valor del campo (numérico) es mayor o igual que | Cadena numérica |
| `le` | El valor del campo (numérico) es menor o igual que | Cadena numérica |
| `detect_sqli` | Detección de inyección SQL vía libinjection | `"true"` o `""` |
| `detect_xss` | Detección de XSS vía libinjection | `"true"` o `""` |
| `pm_from_file` | Coincidencia de frases contra archivo de lista de palabras | Nombre de archivo en `owasp-crs/data/` |
| `pm` | Coincidencia de frases contra lista en línea | Frases separadas por comas |

### Referencia de Acciones

El valor de `action` determina qué ocurre cuando una regla coincide:

| Acción | Descripción |
|--------|-------------|
| `block` | Rechaza la solicitud con una respuesta 403 Forbidden |
| `log` | Permite la solicitud pero registra la coincidencia (modo de monitoreo) |
| `allow` | Permite explícitamente la solicitud (anula otras reglas) |
| `deny` | Alias de `block` |
| `redirect` | Redirige la solicitud (configuración específica del motor) |
| `drop` | Abandona silenciosamente la conexión |

::: tip
Comienza las nuevas reglas con `action: log` para monitorear falsos positivos antes de cambiar a `action: block`.
:::

### Convención de Espacio de Nombres de IDs

Los IDs de reglas deben seguir la convención de prefijos establecida:

| Directorio | Prefijo de ID | Ejemplo |
|------------|---------------|---------|
| `owasp-crs/` | `CRS-<número>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<CATEGORÍA>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<AÑO>-<CORTO>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<CATEGORÍA>-<NNN>` | `CUSTOM-API-001` |

### Ejemplo Completo

```yaml
version: "1.0"
description: "Application-specific access control rules"
source: "custom"
license: "Apache-2.0"

rules:
  - id: "CUSTOM-API-001"
    name: "Block access to internal admin API"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/internal/"
    action: "block"
    tags: ["custom", "access-control"]

  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client)"
    action: "log"
    tags: ["custom", "bot", "scanner"]

  - id: "CUSTOM-RATE-001"
    name: "Block requests with excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### Validación de Reglas

Valida tus archivos de reglas antes de implementar:

```bash
# Validate all rules
python rules/tools/validate.py rules/

# Validate a specific file
python rules/tools/validate.py rules/custom/myapp.yaml
```

El validador verifica:
- Los campos requeridos están presentes
- No hay IDs de reglas duplicados en todos los archivos
- Los valores de severidad y acción son válidos
- Los niveles de paranoia están en el rango 1-4
- Los regex compilan correctamente
- Los operadores numéricos no se usan con valores de cadena

### Próximos Pasos

- [Reglas Integradas](#builtin-rules) -- Explora las reglas OWASP CRS y los parches CVE
- [Reglas Personalizadas](#custom-rules) -- Escribe tus propias reglas paso a paso
- [Descripción General del Motor de Reglas](/es/waf/rules/) -- Cómo el pipeline de detección procesa las reglas

---

## Reglas Integradas {#builtin-rules}

WAF incluye 398 reglas precompiladas en tres categorías, más más de 10 verificadores de detección compilados en el binario. Juntos, proporcionan una cobertura completa del OWASP Top 10 y exploits de CVE conocidos.

### OWASP Core Rule Set (310 reglas)

Las reglas OWASP CRS son convertidas del [OWASP ModSecurity Core Rule Set v4](https://github.com/coreruleset/coreruleset) al formato YAML nativo de WAF. Cubren los vectores de ataque web más comunes:

| Archivo | IDs CRS | Reglas | Categoría |
|---------|---------|--------|-----------|
| `sqli.yaml` | 942xxx | ~87 | Inyección SQL |
| `xss.yaml` | 941xxx | ~41 | Cross-site scripting |
| `rce.yaml` | 932xxx | ~30 | Ejecución remota de código |
| `lfi.yaml` | 930xxx | ~20 | Inclusión de archivos local |
| `rfi.yaml` | 931xxx | ~12 | Inclusión de archivos remota |
| `php-injection.yaml` | 933xxx | ~18 | Inyección PHP |
| `java-injection.yaml` | 944xxx | ~15 | Inyección Java / Expression Language |
| `generic-attack.yaml` | 934xxx | ~12 | Node.js, SSI, división HTTP |
| `scanner-detection.yaml` | 913xxx | ~10 | Detección de UA de escáneres de seguridad |
| `protocol-enforcement.yaml` | 920xxx | ~15 | Conformidad con el protocolo HTTP |
| `protocol-attack.yaml` | 921xxx | ~10 | Contrabando de solicitudes, inyección CRLF |
| `multipart-attack.yaml` | 922xxx | ~8 | Evasión multipart |
| `method-enforcement.yaml` | 911xxx | ~5 | Lista de métodos HTTP permitidos |
| `session-fixation.yaml` | 943xxx | ~6 | Fijación de sesión |
| `web-shells.yaml` | 955xxx | ~8 | Detección de webshells |
| `response-*.yaml` | 950-956xxx | ~13 | Inspección de respuestas |

#### Archivos de Datos de Listas de Palabras

Las reglas OWASP CRS utilizan coincidencia de frases (`pm_from_file`) contra más de 20 archivos de listas de palabras almacenados en `rules/owasp-crs/data/`:

- `scanners-user-agents.data` -- Cadenas de user-agent de escáneres conocidos
- `lfi-os-files.data` -- Rutas de archivos de SO sensibles
- `sql-errors.data` -- Patrones de mensajes de error de bases de datos
- Y más

### Reglas Comunitarias de ModSecurity (46 reglas)

Reglas elaboradas manualmente para categorías de amenazas no cubiertas completamente por OWASP CRS:

| Archivo | Reglas | Categoría |
|---------|--------|-----------|
| `ip-reputation.yaml` | ~15 | Detección de IPs de bots/escáneres/proxies |
| `dos-protection.yaml` | ~12 | Patrones de solicitudes DoS y anormales |
| `data-leakage.yaml` | ~10 | Detección de filtración de PII y credenciales |
| `response-checks.yaml` | ~9 | Inspección del cuerpo de respuestas |

### Parches Virtuales CVE (39 reglas)

Reglas de detección dirigidas para CVEs de alto perfil. Actúan como parches virtuales, bloqueando intentos de exploits antes de que lleguen a las aplicaciones vulnerables:

| Archivo | CVE(s) | Descripción |
|---------|--------|-------------|
| `2021-log4shell.yaml` | CVE-2021-44228, CVE-2021-45046 | RCE de Apache Log4j vía búsqueda JNDI |
| `2022-spring4shell.yaml` | CVE-2022-22965, CVE-2022-22963 | RCE de Spring Framework |
| `2022-text4shell.yaml` | CVE-2022-42889 | RCE de Apache Commons Text |
| `2023-moveit.yaml` | CVE-2023-34362, CVE-2023-36934 | Inyección SQL en MOVEit Transfer |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | Detección de backdoor en XZ Utils |
| `2024-recent.yaml` | Varios | CVEs de alto perfil de 2024 |
| `2025-recent.yaml` | Varios | CVEs de alto perfil de 2025 |

::: tip
Las reglas de parches CVE están configuradas en el nivel de paranoia 1 por defecto, lo que significa que están activas en todas las configuraciones. Tienen tasas muy bajas de falsos positivos porque apuntan a cargas útiles de exploits específicas.
:::

### Verificadores de Detección Integrados

Además de las reglas YAML, WAF incluye verificadores de detección compilados en el binario. Estos se ejecutan en fases dedicadas del pipeline de detección:

| Fase | Verificador | Descripción |
|------|-------------|-------------|
| 1-4 | Lista Blanca/Negra de IPs | Filtrado de IPs basado en CIDR |
| 5 | Limitador de Velocidad CC/DDoS | Limitación de velocidad por ventana deslizante por IP |
| 6 | Detección de Escáneres | Huellas de escáneres de vulnerabilidades (Nmap, Nikto, etc.) |
| 7 | Detección de Bots | Bots maliciosos, rastreadores de IA, navegadores sin cabeza |
| 8 | Inyección SQL | libinjection + patrones regex |
| 9 | XSS | libinjection + patrones regex |
| 10 | RCE / Inyección de Comandos | Patrones de inyección de comandos de SO |
| 11 | Directory Traversal | Detección de path traversal (`../`) |
| 14 | Datos Sensibles | Detección multi-patrón Aho-Corasick de PII/credenciales |
| 15 | Anti-Hotlinking | Validación basada en Referer por host |
| 16 | CrowdSec | Decisiones bouncer + inspección AppSec |

### Actualizar Reglas

Las reglas pueden sincronizarse desde fuentes ascendentes usando las herramientas incluidas:

```bash
# Check for updates
python rules/tools/sync.py --check

# Sync OWASP CRS to a specific release
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/ --tag v4.10.0

# Sync to latest
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/

# Hot-reload after updating
prx-waf rules reload
```

### Estadísticas de Reglas

Ver las estadísticas actuales de reglas vía la CLI:

```bash
prx-waf rules stats
```

Ejemplo de salida:

```
Rule Statistics
===============
  OWASP CRS:    310 rules (21 files)
  ModSecurity:   46 rules (4 files)
  CVE Patches:   39 rules (7 files)
  Custom:         3 rules (1 file)
  ─────────────────────────
  Total:        398 rules (33 files)

  Enabled:      395
  Disabled:       3
  Paranoia 1:   280
  Paranoia 2:    78
  Paranoia 3:    30
  Paranoia 4:    10
```

### Próximos Pasos

- [Reglas Personalizadas](#custom-rules) -- Escribe tus propias reglas
- [Sintaxis YAML](#yaml-syntax) -- Referencia completa del esquema de reglas
- [Descripción General del Motor de Reglas](/es/waf/rules/) -- Cómo el pipeline evalúa las reglas

---

## Reglas Personalizadas {#custom-rules}

WAF facilita la escritura de reglas de detección personalizadas adaptadas a tu aplicación específica. Las reglas personalizadas se escriben en YAML y se colocan en el directorio `rules/custom/`.

### Primeros Pasos

1. Crea un nuevo archivo YAML en `rules/custom/`:

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. Edita el archivo siguiendo el [esquema de reglas YAML](#yaml-syntax).

3. Valida antes de implementar:

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. Las reglas se recargan automáticamente en caliente, o activa una recarga manual:

```bash
prx-waf rules reload
```

### Ejemplo: Bloquear Acceso a Rutas Internas

Prevenir el acceso externo a endpoints de API internos:

```yaml
version: "1.0"
description: "Block access to internal paths"

rules:
  - id: "CUSTOM-ACCESS-001"
    name: "Block internal API endpoints"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(internal|_debug|_profiler|actuator)/"
    action: "block"
    tags: ["custom", "access-control"]
```

### Ejemplo: Detectar User-Agents Sospechosos

Registrar solicitudes de herramientas automatizadas para monitoreo:

```yaml
  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client|curl/)"
    action: "log"
    tags: ["custom", "bot", "scanner"]
```

### Ejemplo: Limitar Velocidad por Parámetros de Consulta

Bloquear solicitudes con un número excesivo de parámetros de consulta (común en ataques DoS):

```yaml
  - id: "CUSTOM-DOS-001"
    name: "Block excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### Ejemplo: Bloquear Extensiones de Archivo Específicas

Prevenir el acceso a archivos de respaldo o configuración:

```yaml
  - id: "CUSTOM-FILE-001"
    name: "Block access to backup and config files"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)\\.(bak|backup|old|orig|sql|tar|gz|zip|7z|rar|conf|env|ini|log)$"
    action: "block"
    tags: ["custom", "access-control", "file-extension"]
```

### Ejemplo: Detectar Relleno de Credenciales

Detectar intentos rápidos de inicio de sesión (útil junto al limitador de velocidad integrado):

```yaml
  - id: "CUSTOM-AUTH-001"
    name: "Log login endpoint access for monitoring"
    category: "access-control"
    severity: "low"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(api/)?(login|signin|authenticate|auth/token)"
    action: "log"
    tags: ["custom", "authentication", "monitoring"]
```

### Ejemplo: Parche Virtual CVE

Crea un parche virtual rápido para una vulnerabilidad específica:

```yaml
  - id: "CUSTOM-CVE-001"
    name: "Virtual patch for MyApp RCE (CVE-2026-XXXXX)"
    category: "rce"
    severity: "critical"
    paranoia: 1
    field: "body"
    operator: "regex"
    value: "(?i)\\$\\{jndi:(ldap|rmi|dns)://[^}]+\\}"
    action: "block"
    tags: ["custom", "cve", "rce"]
    reference: "https://nvd.nist.gov/vuln/detail/CVE-2026-XXXXX"
```

### Usar Scripts Rhai para Lógica Compleja

Para reglas que requieren más que coincidencia de patrones, WAF admite scripting Rhai en la Fase 12:

```rhai
// rules/custom/scripts/geo-block.rhai
// Block requests from specific countries during maintenance
fn check(ctx) {
    let path = ctx.path;
    let country = ctx.geo_country;

    if path.starts_with("/maintenance") && country != "US" {
        return block("Maintenance mode: US-only access");
    }

    allow()
}
```

::: info
Los scripts Rhai se ejecutan en un entorno con sandbox. No pueden acceder al sistema de archivos, la red ni ningún recurso del sistema fuera del contexto de la solicitud.
:::

### Mejores Prácticas

1. **Comienza con `action: log`** -- Monitorea antes de bloquear para detectar falsos positivos temprano.

2. **Usa anclas regex específicas** -- Usa `^` y `$` para prevenir coincidencias parciales que causan falsos positivos.

3. **Establece niveles de paranoia apropiados** -- Si una regla puede coincidir con tráfico legítimo, establece paranoia en 2 o 3 en lugar de bloquear en el nivel 1.

4. **Usa grupos no capturadores** -- Usa `(?:...)` en lugar de `(...)` para mayor claridad y rendimiento.

5. **Agrega etiquetas descriptivas** -- Las etiquetas aparecen en la interfaz de administración y ayudan a filtrar eventos de seguridad.

6. **Incluye referencias** -- Agrega una URL de `reference` vinculando al CVE relevante, artículo OWASP o documentación interna.

7. **Prueba tu regex** -- Valida los patrones regex antes de implementar:

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **Valida antes de implementar** -- Siempre ejecuta el validador:

```bash
python rules/tools/validate.py rules/custom/
```

### Importar vía CLI

También puedes importar reglas desde archivos o URLs usando la CLI:

```bash
# Import from a local file
prx-waf rules import /path/to/rules.yaml

# Import from a URL
prx-waf rules import https://example.com/rules/custom.yaml

# Validate a rule file
prx-waf rules validate /path/to/rules.yaml
```

### Importar Reglas ModSecurity

Convierte las reglas ModSecurity `.conf` existentes al formato YAML de WAF:

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
El convertidor de ModSecurity admite un subconjunto básico de directivas SecRule (ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY). Las reglas complejas de ModSecurity con encadenamiento o scripts Lua no son compatibles y deben reescribirse manualmente.
:::

### Próximos Pasos

- [Sintaxis YAML](#yaml-syntax) -- Referencia completa del esquema de reglas
- [Reglas Integradas](#builtin-rules) -- Revisa las reglas existentes antes de escribir nuevas
- [Descripción General del Motor de Reglas](/es/waf/rules/) -- Comprende cómo se evalúan las reglas en el pipeline
