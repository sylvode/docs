---
title: Descripción General del Motor de Detección
description: "Cómo funciona el pipeline de detección multicapa de SD. Coincidencia de hashes, reglas YARA-X, análisis heurístico, inferencia ML e integración con VirusTotal."
---
# Motor de Detección

SD usa un pipeline de detección multicapa para identificar malware. Cada capa usa una técnica diferente y se ejecutan en secuencia de más rápida a más exhaustiva. Este enfoque de defensa en profundidad garantiza que incluso si una capa no detecta una amenaza, las capas posteriores puedan atraparla.

## Descripción General del Pipeline

El pipeline de detección procesa cada archivo a través de hasta cinco capas:

```mermaid
graph LR
    FILE["Archivo"] --> L1["Capa 1<br/>Coincidencia de Hash"]
    L1 -->|fallo| L2["Capa 2<br/>Reglas YARA-X"]
    L1 -->|acierto| AGG["Agregación<br/>de Resultados"]
    L2 -->|fallo| L3["Capa 3<br/>Heurísticas"]
    L2 -->|acierto| AGG
    L3 -->|fallo| L4["Capa 4<br/>Inferencia ML"]
    L3 -->|acierto| AGG
    L4 -->|fallo| L5["Capa 5<br/>VirusTotal"]
    L4 -->|acierto| AGG
    L5 --> AGG
```

## Resumen de Capas

| Capa | Motor | Velocidad | Cobertura | Requerida |
|------|-------|-----------|-----------|-----------|
| **Capa 1** | Coincidencia de Hash LMDB | ~1 microsegundo/archivo | Malware conocido (coincidencia exacta) | Sí (predeterminado) |
| **Capa 2** | Escaneo de Reglas YARA-X | ~0,3 ms/archivo | Basado en patrones (más de 38.800 reglas) | Sí (predeterminado) |
| **Capa 3** | Análisis Heurístico | ~1-5 ms/archivo | Indicadores conductuales por tipo de archivo | Sí (predeterminado) |
| **Capa 4** | Inferencia ML ONNX | ~10-50 ms/archivo | Malware nuevo/polimórfico | Opcional (`prx-sd-heuristic` (`onnx`)) |
| **Capa 5** | API VirusTotal | ~200-500 ms/archivo | Consenso de 70+ proveedores | Opcional (`--features virustotal`) |

## Capa 1: Coincidencia de Hash

La capa más rápida. SD calcula el hash SHA-256 de cada archivo y lo busca en una base de datos LMDB que contiene hashes conocidos de malware. LMDB proporciona tiempo de búsqueda O(1) con I/O mapeado en memoria, haciendo que esta capa sea prácticamente gratuita en términos de rendimiento.

**Fuentes de datos:**
- abuse.ch MalwareBazaar (últimas 48 horas, actualizado cada 5 minutos)
- abuse.ch URLhaus (actualizaciones por hora)
- abuse.ch Feodo Tracker (Emotet/Dridex/TrickBot, cada 5 minutos)
- abuse.ch ThreatFox (plataforma de compartición de IOC)
- VirusShare (más de 20M de hashes MD5, actualización opcional `--full`)
- Lista de bloqueo integrada (EICAR, WannaCry, NotPetya, Emotet y más)

Una coincidencia de hash resulta en un veredicto inmediato de `MALICIOUS`. Las capas restantes se omiten para ese archivo.

Consulta [Coincidencia de Hash](#hash-matching) para más detalles.

## Capa 2: Reglas YARA-X

Si no se encuentra ninguna coincidencia de hash, el archivo se escanea contra más de 38.800 reglas YARA usando el motor YARA-X (la reescritura en Rust de nueva generación de YARA). Las reglas detectan malware haciendo coincidir patrones de bytes, cadenas y condiciones estructurales dentro del contenido de los archivos.

**Fuentes de reglas:**
- 64 reglas integradas (ransomware, troyanos, puertas traseras, rootkits, mineros, webshells)
- Yara-Rules/rules (mantenido por la comunidad, GitHub)
- Neo23x0/signature-base (reglas de alta calidad para APT y malware común)
- ReversingLabs YARA (reglas de código abierto de calidad comercial)
- ESET IOC (seguimiento de amenazas persistentes avanzadas)
- InQuest (malware en documentos: OLE, DDE, macros maliciosas)

Una coincidencia de regla YARA resulta en un veredicto `MALICIOUS` con el nombre de la regla incluido en el informe.

Consulta [Reglas YARA](#yara-rules) para más detalles.

## Capa 3: Análisis Heurístico

Los archivos que pasan las verificaciones de hash y YARA se analizan usando heurísticas conscientes del tipo de archivo. SD identifica el tipo de archivo mediante detección de número mágico y aplica verificaciones específicas:

| Tipo de Archivo | Verificaciones Heurísticas |
|----------------|--------------------------|
| PE (Windows) | Entropía de secciones, importaciones de API sospechosas, detección de empaquetadores, anomalías de marcas de tiempo |
| ELF (Linux) | Entropía de secciones, referencias a LD_PRELOAD, persistencia en cron/systemd, patrones de backdoor SSH |
| Mach-O (macOS) | Entropía de secciones, inyección de dylib, persistencia en LaunchAgent, acceso a Keychain |
| Office (docx/xlsx) | Macros VBA, campos DDE, enlaces de plantilla externa, activadores de ejecución automática |
| PDF | JavaScript incrustado, acciones Launch, acciones URI, flujos ofuscados |

Cada verificación contribuye a una puntuación acumulativa:

| Puntuación | Veredicto |
|------------|-----------|
| 0 - 29 | **Limpio** |
| 30 - 59 | **Sospechoso** -- revisión manual recomendada |
| 60 - 100 | **Malicioso** -- amenaza de alta confianza |

Consulta [Análisis Heurístico](#heuristics) para más detalles.

## Capa 4: Inferencia ML (Opcional)

Cuando se compila con la característica `ml`, SD puede ejecutar archivos a través de un modelo de aprendizaje automático ONNX entrenado en millones de muestras de malware. Esta capa es particularmente efectiva para detectar malware nuevo y polimórfico que evade la detección basada en firmas.

```bash
# Build with ML support
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

El modelo ML se ejecuta localmente usando ONNX Runtime. No se requiere conexión a la nube.

::: tip Cuándo Usar ML
La inferencia ML agrega latencia (~10-50 ms por archivo). Habilítala para escaneos específicos de archivos o directorios sospechosos, en lugar de escaneos de disco completo donde las primeras tres capas proporcionan cobertura suficiente.
:::

## Capa 5: VirusTotal (Opcional)

Cuando se compila con la característica `virustotal` y se configura con una clave API, SD puede enviar hashes de archivos a VirusTotal para obtener consenso de más de 70 proveedores de antivirus.

```bash
# Build with VirusTotal support
cargo build --release --features virustotal

# Configure API key
sd config set virustotal.api_key "YOUR_API_KEY"
```

::: warning Límites de Tasa
La API gratuita de VirusTotal permite 4 solicitudes por minuto y 500 por día. SD respeta estos límites automáticamente. Esta capa es mejor usarla como paso de confirmación final, no para escaneo masivo.
:::

## Agregación de Resultados

Cuando un archivo se escanea a través de múltiples capas, el veredicto final se determina por la **severidad más alta** encontrada en todas las capas:

```
MALICIOUS > SUSPICIOUS > CLEAN
```

Si la Capa 1 devuelve `MALICIOUS`, el archivo se reporta como malicioso independientemente de lo que otras capas puedan decir. Si la Capa 3 devuelve `SUSPICIOUS` y ninguna otra capa devuelve `MALICIOUS`, el archivo se reporta como sospechoso.

El informe de escaneo incluye detalles de cada capa que produjo un hallazgo, dando al analista contexto completo.

## Deshabilitar Capas

Para casos de uso especializados, se pueden deshabilitar capas individuales:

```bash
# Hash-only scan (fastest, known threats only)
sd scan /path --no-yara --no-heuristics

# Skip heuristics (hash + YARA only)
sd scan /path --no-heuristics
```

## Próximos Pasos

- [Coincidencia de Hash](#hash-matching) -- Análisis profundo de la base de datos de hashes LMDB
- [Reglas YARA](#yara-rules) -- Fuentes de reglas y gestión de reglas personalizadas
- [Análisis Heurístico](#heuristics) -- Verificaciones conductuales conscientes del tipo de archivo
- [Tipos de Archivo Admitidos](#file-types) -- Matriz de formatos de archivo y detección mágica

---

## Coincidencia de Hash {#hash-matching}

La coincidencia de hash es la primera y más rápida capa en el pipeline de detección de SD. Para cada archivo escaneado, SD calcula un hash criptográfico y lo busca en una base de datos local de hashes conocidos de malware. Una coincidencia significa que el archivo es una copia exacta, byte por byte, de una muestra de malware conocida.

### Cómo Funciona

1. **Cálculo del hash** -- SD calcula el hash SHA-256 del archivo. Para búsquedas en VirusShare, también se calcula el hash MD5.
2. **Búsqueda en LMDB** -- El hash se verifica contra la base de datos LMDB usando un árbol B+ mapeado en memoria. Esto proporciona tiempo de búsqueda promedio O(1).
3. **Recuperación de metadatos** -- Si se encuentra una coincidencia, se devuelven los metadatos asociados (fuente, familia de malware, fecha de primer avistamiento).
4. **Veredicto** -- Una coincidencia de hash produce inmediatamente un veredicto `MALICIOUS` y las capas de detección restantes se omiten.

#### Rendimiento

| Operación | Tiempo |
|-----------|--------|
| Cálculo SHA-256 (archivo de 1 KB) | ~2 microsegundos |
| Cálculo SHA-256 (archivo de 10 MB) | ~15 milisegundos |
| Búsqueda en LMDB | ~0,5 microsegundos |
| Total por archivo (archivo pequeño, acierto de hash) | ~3 microsegundos |

LMDB usa archivos mapeados en memoria, por lo que la caché de páginas del sistema operativo mantiene las partes frecuentemente accedidas de la base de datos en RAM. En un sistema con suficiente memoria, las búsquedas son prácticamente gratuitas.

### Tipos de Hash Admitidos

| Tipo de Hash | Tamaño | Uso |
|-------------|--------|-----|
| **SHA-256** | 256 bits (64 caracteres hex) | Hash primario para todas las búsquedas. Usado por los feeds de abuse.ch y la lista de bloqueo integrada. |
| **MD5** | 128 bits (32 caracteres hex) | Usado para compatibilidad con la base de datos VirusShare. Se calcula solo cuando hay datos de VirusShare presentes. |

::: warning Limitaciones de MD5
MD5 está criptográficamente roto y es susceptible a ataques de colisión. SD usa MD5 solo por compatibilidad con versiones anteriores de la base de datos VirusShare. SHA-256 es el hash primario para todas las demás fuentes.
:::

### Fuentes de Datos

SD agrega firmas de hash de múltiples feeds de inteligencia de amenazas:

| Fuente | Tipo de Hash | Gratuito | Contenido | Frecuencia de Actualización |
|--------|-------------|----------|-----------|---------------------------|
| abuse.ch MalwareBazaar | SHA-256 | Sí | Muestras de malware recientes de 48h | Cada 5 minutos |
| abuse.ch URLhaus | SHA-256 | Sí | Archivos de malware de URLs maliciosas | Cada hora |
| abuse.ch Feodo Tracker | SHA-256 | Sí | Troyanos bancarios (Emotet, Dridex, TrickBot) | Cada 5 minutos |
| abuse.ch ThreatFox | SHA-256 | Sí | Plataforma de compartición de IOC comunitaria | Cada hora |
| VirusShare | MD5 | Sí | Más de 20M de hashes de malware (histórico) | Periódico |
| Lista de bloqueo integrada | SHA-256 | Incluido | EICAR, WannaCry, NotPetya, Emotet, etc. | Con lanzamientos |

#### Cobertura Total de Hashes

| Modo de Actualización | Hashes | Tamaño de la Base de Datos |
|----------------------|--------|--------------------------|
| Estándar (`sd update`) | ~28.000 SHA-256 | ~5 MB |
| Completo (`sd update --full`) | ~28.000 SHA-256 + más de 20M MD5 | ~800 MB |

### Actualizar la Base de Datos de Hashes

#### Actualización Estándar

Obtiene los últimos hashes SHA-256 de todos los feeds de abuse.ch:

```bash
sd update
```

Esto se ejecuta automáticamente cuando SD se instala por primera vez y puede programarse con cron o `sd service` para actualizaciones continuas.

#### Actualización Completa

Incluye la base de datos completa de MD5 de VirusShare:

```bash
sd update --full
```

::: tip Cuándo Usar el Modo Completo
La base de datos de VirusShare contiene más de 20M de hashes MD5 históricos de años anteriores. Es útil para investigaciones forenses y escaneos exhaustivos, pero agrega ~800 MB a la base de datos. Para protección diaria, la actualización estándar es suficiente.
:::

#### Importación Manual de Hashes

Importa listas de hashes personalizadas desde archivos de texto (un hash por línea):

```bash
sd import my_hashes.txt
```

El comando de importación detecta automáticamente el tipo de hash (SHA-256 o MD5) según la longitud de la cadena. También puedes especificar metadatos:

```bash
sd import my_hashes.txt --source "internal-ir" --family "custom-trojan"
```

### Base de Datos LMDB

SD almacena los hashes en [LMDB](http://www.lmdb.tech/doc/) (Lightning Memory-Mapped Database), elegida por sus propiedades:

| Propiedad | Beneficio |
|-----------|-----------|
| I/O mapeado en memoria | Lecturas sin copia, sin sobrecarga de serialización |
| Estructura de árbol B+ | Búsquedas amortizadas O(1) |
| Transacciones ACID | Lecturas concurrentes seguras durante actualizaciones |
| Resistente a fallos | Copia en escritura previene corrupción |
| Tamaño compacto | Almacenamiento eficiente de claves de hash |

La base de datos se almacena en `~/.local/share/sd/signatures.lmdb` de forma predeterminada. La ruta puede personalizarse:

```toml
# ~/.config/sd/config.toml
[database]
path = "/opt/sd/signatures.lmdb"
```

### Verificar el Estado de la Base de Datos

Ver las estadísticas actuales de la base de datos de hashes:

```bash
sd info
```

```
SD Signature Database
=========================
SHA-256 hashes:  28,428
MD5 hashes:      0 (run 'sd update --full' for VirusShare)
YARA rules:      38,800
Database path:   /home/user/.local/share/sd/signatures.lmdb
Database size:   4.8 MB
Last updated:    2026-03-21 10:00:00 UTC
```

### Cómo la Coincidencia de Hash Encaja en el Pipeline

La coincidencia de hash está diseñada como la primera línea de defensa porque:

- **Velocidad** -- A ~3 microsegundos por archivo, añade una sobrecarga insignificante. Se pueden verificar un millón de archivos limpios en menos de 3 segundos.
- **Cero falsos positivos** -- Una coincidencia SHA-256 es una garantía criptográfica de que el archivo es idéntico a una muestra de malware conocida.
- **Cortocircuito** -- Cuando se encuentra una coincidencia de hash, el análisis YARA y heurístico se omiten por completo, ahorrando tiempo de procesamiento significativo.

La limitación de la coincidencia de hash es que solo detecta **copias exactas** de muestras conocidas. Una modificación de un solo byte produce un hash diferente y evade esta capa. Por eso existen las capas YARA y heurísticas como defensas posteriores.

### Próximos Pasos

- [Reglas YARA](#yara-rules) -- Detección basada en patrones para variantes y familias
- [Análisis Heurístico](#heuristics) -- Detección conductual para amenazas desconocidas
- [Descripción General del Motor de Detección](/es/sd/detection/) -- Cómo funcionan todas las capas juntas
- [Escaneo de Archivos y Directorios](/es/sd/scanning/#file-scan) -- Usando la coincidencia de hash en la práctica

---

## Reglas YARA {#yara-rules}

Las reglas YARA son la segunda capa en el pipeline de detección de SD. Mientras que la coincidencia de hash detecta copias exactas de malware conocido, las reglas YARA detectan **familias**, **variantes** y **patrones de comportamiento** de malware haciendo coincidir secuencias de bytes, cadenas y condiciones estructurales dentro de los archivos.

SD incluye más de 38.800 reglas YARA agregadas de 8 fuentes y usa el motor **YARA-X** -- la reescritura en Rust de nueva generación de YARA que proporciona mayor rendimiento, seguridad y compatibilidad.

### Motor YARA-X

SD usa [YARA-X](https://github.com/VirusTotal/yara-x) en lugar de la biblioteca YARA tradicional basada en C. Ventajas clave:

| Característica | YARA (C) | YARA-X (Rust) |
|---------------|----------|---------------|
| Lenguaje | C | Rust (memoria segura) |
| Rendimiento | Bueno | 2-5x más rápido en conjuntos grandes de reglas |
| Compatibilidad de reglas | Línea base | Compatibilidad total con versiones anteriores + nuevas características |
| Seguridad de hilos | Requiere manejo cuidadoso | Seguro por diseño |
| Soporte de módulos | Módulos integrados | Modular, extensible |

### Fuentes de Reglas

SD agrega reglas de 8 fuentes:

| Fuente | Reglas | Contenido | Cobertura de Plataforma |
|--------|--------|-----------|------------------------|
| **Reglas integradas** | 64 | Ransomware, troyanos, puertas traseras, rootkits, mineros, webshells | Linux + macOS + Windows |
| **Yara-Rules/rules** (GitHub) | ~12.400 | Emotet, TrickBot, CobaltStrike, Mirai, LockBit | Multiplataforma |
| **Neo23x0/signature-base** | ~8.200 | APT29, Lazarus, minería de criptomonedas, webshells, ransomware | Multiplataforma |
| **ReversingLabs YARA** | ~9.500 | Troyanos, ransomware, puertas traseras, herramientas de hackeo | Windows + Linux |
| **ESET IOC** | ~3.800 | Turla, Interception, amenazas persistentes avanzadas | Multiplataforma |
| **InQuest** | ~4.836 | Documentos maliciosos OLE/DDE, cargas útiles de macros | Multiplataforma |
| **JPCERT/CC** | ~500+ | Amenazas dirigidas a Asia-Pacífico | Multiplataforma |
| **Personalizadas/importadas** | Variable | Reglas proporcionadas por el usuario | Cualquiera |

**Total: más de 38.800 reglas** (después de deduplicación)

### Reglas Integradas

Las 64 reglas integradas están compiladas en el binario de SD y siempre están disponibles, incluso sin descargar conjuntos de reglas externos. Cubren las categorías de amenazas más prevalentes:

| Categoría | Reglas | Ejemplos |
|-----------|--------|---------|
| Ransomware | 12 | WannaCry, LockBit, Conti, REvil, BlackCat, Ryuk |
| Troyanos | 10 | Emotet, TrickBot, Dridex, QakBot |
| Puertas traseras | 8 | Cobalt Strike Beacon, Metasploit Meterpreter, shells inversos |
| Rootkits | 6 | Reptile, Diamorphine, Jynx2 (Linux) |
| Criptomineros | 6 | XMRig, CGMiner, configuraciones de minería oculta |
| Webshells | 8 | China Chopper, WSO, B374K, shells PHP/ASP/JSP |
| RATs | 6 | njRAT, DarkComet, AsyncRAT, Quasar |
| Exploits | 4 | EternalBlue, PrintNightmare, cargas útiles de Log4Shell |
| Firmas de prueba | 4 | Variantes del archivo de prueba EICAR |

### Proceso de Coincidencia de Reglas

Cuando un archivo llega a la Capa 2, YARA-X lo procesa de la siguiente manera:

1. **Compilación de reglas** -- Al inicio, todas las reglas se compilan en una representación interna optimizada. Esto ocurre una vez y se almacena en caché en memoria.
2. **Extracción de átomos** -- YARA-X extrae secuencias cortas de bytes (átomos) de los patrones de reglas para construir un índice de búsqueda. Esto permite un prefiltrado rápido.
3. **Escaneo** -- El contenido del archivo se escanea contra el índice de átomos. Solo se evalúan completamente las reglas con átomos coincidentes.
4. **Evaluación de condiciones** -- Para cada regla candidata, se evalúa la condición completa (lógica booleana, recuentos de cadenas, verificaciones de estructura de archivos).
5. **Resultado** -- Las reglas coincidentes se recopilan y el archivo se marca como `MALICIOUS` con los nombres de las reglas incluidos en el informe.

#### Rendimiento

| Métrica | Valor |
|---------|-------|
| Compilación de reglas (38.800 reglas) | ~2 segundos (una vez al inicio) |
| Tiempo de escaneo por archivo | ~0,3 milisegundos promedio |
| Uso de memoria (reglas compiladas) | ~150 MB |
| Rendimiento | ~3.000 archivos/segundo/hilo |

### Actualizar Reglas YARA

Las reglas se actualizan junto con las firmas de hash:

```bash
# Update everything (hashes + YARA rules)
sd update

# Update only YARA rules
sd update --source yara
```

El proceso de actualización:

1. Descarga archivos de reglas de cada fuente
2. Valida la sintaxis de reglas con YARA-X
3. Deduplica reglas por nombre y hash de contenido
4. Compila el conjunto combinado de reglas
5. Reemplaza atómicamente el conjunto de reglas activo

::: tip Actualizaciones Sin Tiempo de Inactividad
Las actualizaciones de reglas son atómicas. El nuevo conjunto de reglas se compila y valida antes de reemplazar el activo. Si la compilación falla (p. ej., por un error de sintaxis en una regla comunitaria), el conjunto de reglas existente permanece activo.
:::

### Reglas Personalizadas

Puedes agregar tus propias reglas YARA colocando archivos `.yar` o `.yara` en el directorio de reglas personalizadas:

```bash
# Default custom rules directory
~/.config/sd/rules/
```

Ejemplo de regla personalizada:

```yara
rule custom_webshell_detector {
    meta:
        description = "Detects custom PHP webshell variant"
        author = "Security Team"
        severity = "high"

    strings:
        $eval = "eval(base64_decode(" ascii
        $system = "system($_" ascii
        $exec = "exec($_" ascii

    condition:
        filesize < 100KB and
        ($eval or $system or $exec)
}
```

Después de agregar reglas personalizadas, recarga el conjunto de reglas:

```bash
sd reload-rules
```

O reinicia el demonio monitor para recoger los cambios automáticamente.

### Directorios de Reglas

| Directorio | Fuente | Comportamiento de Actualización |
|------------|--------|-------------------------------|
| `~/.local/share/sd/rules/builtin/` | Compilado en el binario | Actualizado con lanzamientos |
| `~/.local/share/sd/rules/community/` | Descargado de fuentes | Actualizado por `sd update` |
| `~/.config/sd/rules/` | Reglas personalizadas del usuario | Manual, nunca se sobrescriben |

### Verificar Reglas

Verifica el recuento de reglas actualmente cargadas y las fuentes:

```bash
sd info
```

```
YARA Rules
==========
Built-in:        64
Community:       38,736
Custom:          12
Total compiled:  38,812
Rule sources:    8
Last updated:    2026-03-21 10:00:00 UTC
```

Lista las reglas que coinciden con una palabra clave específica:

```bash
sd rules list --filter "ransomware"
```

### Próximos Pasos

- [Análisis Heurístico](#heuristics) -- Detección conductual para archivos que evaden firmas
- [Coincidencia de Hash](#hash-matching) -- La capa de detección más rápida
- [Descripción General del Motor de Detección](/es/sd/detection/) -- Cómo funcionan todas las capas juntas
- [Tipos de Archivo Admitidos](#file-types) -- Qué formatos de archivo atacan las reglas YARA

---

## Análisis Heurístico {#heuristics}

El análisis heurístico es la tercera capa en el pipeline de detección de SD. Mientras que la coincidencia de hash y las reglas YARA dependen de firmas y patrones conocidos, las heurísticas analizan las **propiedades estructurales y conductuales** de un archivo para detectar amenazas que nunca se han visto antes -- incluyendo malware de día cero, implantes personalizados y muestras altamente ofuscadas.

### Cómo Funciona

SD primero identifica el tipo de archivo usando detección de número mágico, luego aplica un conjunto de verificaciones heurísticas específicas para ese formato de archivo. Cada verificación que se activa agrega puntos a una puntuación acumulativa. La puntuación final determina el veredicto.

#### Mecanismo de Puntuación

| Rango de Puntuación | Veredicto | Significado |
|--------------------|-----------|-------------|
| 0 - 29 | **Limpio** | No se detectaron indicadores sospechosos significativos |
| 30 - 59 | **Sospechoso** | Se detectaron algunas anomalías; se recomienda revisión manual |
| 60 - 100 | **Malicioso** | Amenaza de alta confianza; múltiples indicadores fuertes |

Las puntuaciones son aditivas. Un archivo con una anomalía menor (p. ej., entropía ligeramente alta) puede puntuar 15, mientras que un archivo que combina alta entropía, importaciones de API sospechosas y firmas de empaquetador puntuaría 75+.

### Análisis PE (Ejecutable de Windows)

Las heurísticas PE apuntan a ejecutables de Windows (.exe, .dll, .scr, .sys):

| Verificación | Puntos | Descripción |
|-------------|--------|-------------|
| Alta entropía de sección | 10-25 | Secciones con entropía > 7,0 indican empaquetado o cifrado |
| Importaciones de API sospechosas | 5-20 | APIs como `VirtualAllocEx`, `WriteProcessMemory`, `CreateRemoteThread` |
| Firmas de empaquetador conocidas | 15-25 | Encabezados de UPX, Themida, VMProtect, ASPack, PECompact detectados |
| Anomalía de marca de tiempo | 5-10 | Marca de tiempo de compilación en el futuro o antes del año 2000 |
| Anomalía de nombre de sección | 5-10 | Nombres de sección no estándar (`.rsrc` reemplazado, cadenas aleatorias) |
| Anomalía de recursos | 5-15 | Archivos PE incrustados en recursos, secciones de recursos cifradas |
| Anomalía de tabla de importaciones | 10-15 | Muy pocas importaciones (empaquetado), o combinaciones de importaciones sospechosas |
| Firma digital | -10 | La firma Authenticode válida reduce la puntuación |
| Callbacks TLS | 10 | Entradas de callback TLS anti-depuración |
| Datos de superposición | 5-10 | Datos significativos añadidos después de la estructura PE |

#### Ejemplo de Hallazgos PE

```
Heuristic Analysis: updater.exe
Score: 72/100 [MALICIOUS]

Findings:
  [+25] Section '.text' entropy: 7.91 (likely packed or encrypted)
  [+15] Packer detected: UPX 3.96
  [+12] Suspicious API imports: VirtualAllocEx, WriteProcessMemory,
        CreateRemoteThread, NtUnmapViewOfSection
  [+10] Section name anomaly: '.UPX0', '.UPX1' (non-standard)
  [+10] Compilation timestamp: 2089-01-01 (future date)
```

### Análisis ELF (Ejecutable de Linux)

Las heurísticas ELF apuntan a binarios Linux y objetos compartidos:

| Verificación | Puntos | Descripción |
|-------------|--------|-------------|
| Alta entropía de sección | 10-25 | Secciones con entropía > 7,0 |
| Referencias a LD_PRELOAD | 15-20 | Cadenas que referencian `LD_PRELOAD` o `/etc/ld.so.preload` |
| Persistencia en cron | 10-15 | Referencias a `/etc/crontab`, `/var/spool/cron`, directorios cron |
| Persistencia en systemd | 10-15 | Referencias a rutas de unidades systemd, `systemctl enable` |
| Indicadores de backdoor SSH | 15-20 | Rutas de `authorized_keys` modificadas, cadenas de configuración `sshd` |
| Anti-depuración | 10-15 | `ptrace(PTRACE_TRACEME)`, verificaciones de `/proc/self/status` |
| Operaciones de red | 5-10 | Creación de socket sin procesar, vinculaciones de puertos sospechosas |
| Auto-eliminación | 10 | `unlink` de la propia ruta del binario después de la ejecución |
| Binario sin símbolos + alta entropía | 10 | Binario sin símbolos con alta entropía sugiere malware empaquetado |
| Redirección a `/dev/null` | 5 | Redirigir salida a `/dev/null` (comportamiento de demonio) |

#### Ejemplo de Hallazgos ELF

```
Heuristic Analysis: .cache/systemd-helper
Score: 65/100 [MALICIOUS]

Findings:
  [+20] LD_PRELOAD reference: /etc/ld.so.preload manipulation
  [+15] Cron persistence: writes to /var/spool/cron/root
  [+15] SSH backdoor: modifies /root/.ssh/authorized_keys
  [+10] Self-deletion: unlinks /tmp/.cache/systemd-helper
  [+5]  Network: creates raw socket
```

### Análisis Mach-O (Ejecutable de macOS)

Las heurísticas Mach-O apuntan a binarios macOS, bundles y binarios universales:

| Verificación | Puntos | Descripción |
|-------------|--------|-------------|
| Alta entropía de sección | 10-25 | Secciones con entropía > 7,0 |
| Inyección de dylib | 15-20 | Referencias a `DYLD_INSERT_LIBRARIES`, carga sospechosa de dylib |
| Persistencia en LaunchAgent/Daemon | 10-15 | Referencias a `~/Library/LaunchAgents`, `/Library/LaunchDaemons` |
| Acceso a Keychain | 10-15 | Llamadas a la API de Keychain, uso del comando `security` |
| Evasión de Gatekeeper | 10-15 | Cadenas `xattr -d com.apple.quarantine` |
| Evasión de privacidad TCC | 10-15 | Referencias a la base de datos TCC, abuso de la API de accesibilidad |
| Anti-análisis | 10 | Verificaciones `sysctl` para depuradores, cadenas de detección de VM |
| Anomalía de firma de código | 5-10 | Binario firmado de forma ad-hoc o sin firmar |

#### Ejemplo de Hallazgos Mach-O

```
Heuristic Analysis: com.apple.helper
Score: 55/100 [SUSPICIOUS]

Findings:
  [+20] Dylib injection: DYLD_INSERT_LIBRARIES manipulation
  [+15] LaunchAgent persistence: writes to ~/Library/LaunchAgents/
  [+10] Keychain access: SecKeychainFindGenericPassword calls
  [+10] Unsigned binary: no code signature present
```

### Análisis de Documentos Office

Las heurísticas de Office apuntan a formatos de Microsoft Office (.doc, .docx, .xls, .xlsx, .ppt):

| Verificación | Puntos | Descripción |
|-------------|--------|-------------|
| Macros VBA presentes | 10-15 | Macros de ejecución automática (`AutoOpen`, `Document_Open`, `Workbook_Open`) |
| Macro con ejecución de shell | 20-30 | `Shell()`, `WScript.Shell`, invocación de `PowerShell` en macros |
| Campos DDE | 15-20 | Campos de Intercambio Dinámico de Datos que ejecutan comandos |
| Enlace de plantilla externa | 10-15 | Inyección de plantilla remota vía `attachedTemplate` |
| VBA ofuscado | 10-20 | Código de macro altamente ofuscado (Chr(), abuso de concatenación de cadenas) |
| Objetos OLE incrustados | 5-10 | Ejecutables o scripts incrustados como objetos OLE |
| Metadatos sospechosos | 5 | Campos de autor con cadenas en base64 o patrones inusuales |

#### Ejemplo de Hallazgos Office

```
Heuristic Analysis: Q3_Report.xlsm
Score: 60/100 [MALICIOUS]

Findings:
  [+15] VBA macro with AutoOpen trigger
  [+25] Macro executes: Shell("powershell -enc JABjAGwA...")
  [+10] Obfuscated VBA: 47 Chr() calls, string concatenation abuse
  [+10] External template: https://evil.example.com/template.dotm
```

### Análisis de PDF

Las heurísticas PDF apuntan a documentos PDF:

| Verificación | Puntos | Descripción |
|-------------|--------|-------------|
| JavaScript incrustado | 15-25 | JavaScript en acciones `/JS` o `/JavaScript` |
| Acción Launch | 20-25 | Acción `/Launch` que ejecuta comandos del sistema |
| Acción URI | 5-10 | Acciones URI sospechosas que apuntan a patrones maliciosos conocidos |
| Flujos ofuscados | 10-15 | Múltiples capas de codificación (FlateDecode + ASCII85 + hex) |
| Archivos incrustados | 5-10 | Archivos ejecutables incrustados como adjuntos |
| Envío de formularios | 5-10 | Formularios que envían datos a URLs externas |
| AcroForm con JavaScript | 15 | Formularios interactivos con JavaScript incrustado |

#### Ejemplo de Hallazgos PDF

```
Heuristic Analysis: shipping_label.pdf
Score: 45/100 [SUSPICIOUS]

Findings:
  [+20] Embedded JavaScript: 3 /JS actions found
  [+15] Obfuscated stream: triple-encoded FlateDecode chain
  [+10] Embedded file: invoice.exe (PE executable)
```

### Referencia de Hallazgos Comunes

La siguiente tabla lista los hallazgos heurísticos más frecuentemente activados en todos los tipos de archivo:

| Hallazgo | Severidad | Tipos de Archivo | Tasa de Falsos Positivos |
|---------|-----------|-----------------|--------------------------|
| Sección de alta entropía | Media | PE, ELF, Mach-O | Baja-Media (recursos de juegos, datos comprimidos) |
| Detección de empaquetador | Alta | PE | Muy baja |
| Macro de ejecución automática | Alta | Office | Baja (algunas macros legítimas) |
| Manipulación LD_PRELOAD | Alta | ELF | Muy baja |
| JavaScript incrustado | Media-Alta | PDF | Baja |
| Importaciones de API sospechosas | Media | PE | Media (las herramientas de seguridad activan esto) |
| Auto-eliminación | Alta | ELF | Muy baja |

::: tip Reducir Falsos Positivos
Si un archivo legítimo activa alertas heurísticas, puedes agregarlo a la lista de permitidos por hash SHA-256:
```bash
sd allowlist add /path/to/legitimate/file
```
Los archivos en la lista de permitidos omiten el análisis heurístico pero aún se verifican contra las bases de datos de hashes y YARA.
:::

### Próximos Pasos

- [Tipos de Archivo Admitidos](#file-types) -- Matriz de tipos de archivo completa y detalles de detección mágica
- [Reglas YARA](#yara-rules) -- Detección basada en patrones que complementa las heurísticas
- [Coincidencia de Hash](#hash-matching) -- La capa de detección más rápida
- [Descripción General del Motor de Detección](/es/sd/detection/) -- Cómo funcionan todas las capas juntas

---

## Tipos de Archivo Admitidos {#file-types}

SD identifica los tipos de archivo usando detección de número mágico (examinando los primeros bytes de un archivo) en lugar de depender de las extensiones de archivo. Esto garantiza una identificación precisa incluso cuando los archivos son renombrados o tienen extensiones faltantes.

### Matriz de Tipos de Archivo

La siguiente tabla muestra todos los tipos de archivo admitidos y qué capas de detección se aplican a cada uno:

| Tipo de Archivo | Extensiones | Bytes Mágicos | Hash | YARA | Heurísticas | Recursión en Archivos Comprimidos |
|----------------|-------------|---------------|------|------|-------------|----------------------------------|
| **PE (Windows)** | .exe, .dll, .sys, .scr, .ocx | `4D 5A` (MZ) | Sí | Sí | Sí | -- |
| **ELF (Linux)** | .so, .o, (sin ext) | `7F 45 4C 46` | Sí | Sí | Sí | -- |
| **Mach-O (macOS)** | .dylib, .bundle, (sin ext) | `FE ED FA CE/CF` o `CE FA ED FE/CF` | Sí | Sí | Sí | -- |
| **Binario Universal** | (sin ext) | `CA FE BA BE` | Sí | Sí | Sí | -- |
| **PDF** | .pdf | `25 50 44 46` (%PDF) | Sí | Sí | Sí | -- |
| **Office (OLE)** | .doc, .xls, .ppt | `D0 CF 11 E0` | Sí | Sí | Sí | -- |
| **Office (OOXML)** | .docx, .xlsx, .pptx | `50 4B 03 04` (ZIP) + `[Content_Types].xml` | Sí | Sí | Sí | Extraído |
| **ZIP** | .zip | `50 4B 03 04` | Sí | Sí | Limitado | Recursivo |
| **7-Zip** | .7z | `37 7A BC AF 27 1C` | Sí | Sí | Limitado | Recursivo |
| **tar** | .tar | `75 73 74 61 72` en offset 257 | Sí | Sí | Limitado | Recursivo |
| **gzip** | .gz, .tgz | `1F 8B` | Sí | Sí | Limitado | Recursivo |
| **bzip2** | .bz2 | `42 5A 68` (BZh) | Sí | Sí | Limitado | Recursivo |
| **xz** | .xz | `FD 37 7A 58 5A 00` | Sí | Sí | Limitado | Recursivo |
| **RAR** | .rar | `52 61 72 21` (Rar!) | Sí | Sí | Limitado | Recursivo |
| **CAB** | .cab | `4D 53 43 46` (MSCF) | Sí | Sí | Limitado | Recursivo |
| **ISO** | .iso | `43 44 30 30 31` en offset 32769 | Sí | Sí | Limitado | Recursivo |
| **Script shell** | .sh, .bash | `23 21` (#!) | Sí | Sí | Patrón | -- |
| **Python** | .py, .pyc | Texto / `42 0D 0D 0A` | Sí | Sí | Patrón | -- |
| **JavaScript** | .js, .mjs | Detección de texto | Sí | Sí | Patrón | -- |
| **PowerShell** | .ps1, .psm1 | Detección de texto | Sí | Sí | Patrón | -- |
| **VBScript** | .vbs, .vbe | Detección de texto | Sí | Sí | Patrón | -- |
| **Batch** | .bat, .cmd | Detección de texto | Sí | Sí | Patrón | -- |
| **Java** | .class, .jar | `CA FE BA BE` / ZIP | Sí | Sí | Limitado | .jar recursivo |
| **WebAssembly** | .wasm | `00 61 73 6D` | Sí | Sí | Limitado | -- |
| **DEX (Android)** | .dex | `64 65 78 0A` (dex\n) | Sí | Sí | Limitado | -- |
| **APK (Android)** | .apk | ZIP + `AndroidManifest.xml` | Sí | Sí | Limitado | Recursivo |

#### Leyenda de Capas de Detección

| Capa | Significado |
|------|-------------|
| **Hash** | Hash SHA-256/MD5 verificado contra la base de datos de firmas |
| **YARA** | Conjunto completo de reglas YARA aplicado al contenido del archivo |
| **Heurísticas: Sí** | Análisis heurístico completo específico por tipo de archivo (ver [Heurísticas](#heuristics)) |
| **Heurísticas: Limitado** | Solo verificaciones básicas de entropía y estructura |
| **Heurísticas: Patrón** | Coincidencia de patrones basada en texto para comandos sospechosos y ofuscación |
| **Recursión en Archivos Comprimidos** | Los contenidos se extraen y cada archivo se escanea individualmente |

### Detección de Número Mágico

SD lee los primeros 8192 bytes de cada archivo para determinar su tipo. Este enfoque es más confiable que la detección basada en extensiones:

```
File: invoice.pdf.exe
Extension suggests: PDF
Magic bytes: 4D 5A → PE executable
SD identifies: PE (correct)
```

::: warning Discrepancia de Extensión
Cuando la extensión de archivo no coincide con el número mágico detectado, SD agrega una nota al informe de escaneo. Las discrepancias de extensión son una técnica común de ingeniería social (p. ej., `photo.jpg.exe`).
:::

#### Prioridad de Detección Mágica

Cuando múltiples firmas podrían coincidir (p. ej., magia ZIP para .zip y .docx), SD usa inspección más profunda:

1. Leer bytes mágicos en offset 0
2. Si es ambiguo (p. ej., ZIP), inspeccionar la estructura interna
3. Para formatos basados en ZIP, verificar `[Content_Types].xml` (OOXML), `META-INF/MANIFEST.MF` (JAR), `AndroidManifest.xml` (APK)
4. Volver al tipo de contenedor genérico

### Escaneo Recursivo de Archivos Comprimidos

Cuando SD encuentra un archivo comprimido (ZIP, 7z, tar, gzip, RAR, etc.), extrae los contenidos a un directorio temporal y escanea cada archivo individualmente a través del pipeline de detección completo.

#### Profundidad de Recursión

| Ajuste | Predeterminado | Descripción |
|--------|----------------|-------------|
| `max_archive_depth` | 5 | Niveles máximos de anidamiento para archivos comprimidos dentro de archivos comprimidos |
| `max_archive_files` | 10.000 | Archivos máximos a extraer de un único archivo comprimido |
| `max_archive_size_mb` | 500 | Tamaño total máximo extraído antes de detenerse |

Estos límites previenen el agotamiento de recursos por zip bombs y archivos comprimidos profundamente anidados.

```toml
# ~/.config/sd/config.toml
[scanning]
max_archive_depth = 5
max_archive_files = 10000
max_archive_size_mb = 500
```

::: warning Zip Bombs
SD detecta zip bombs (archivos comprimidos con índices de compresión extremos) y detiene la extracción antes de consumir espacio en disco o memoria excesivos. La detección de una zip bomb se reporta como `SUSPICIOUS` en los resultados del escaneo.
:::

#### Archivos Comprimidos Protegidos con Contraseña

SD no puede extraer archivos comprimidos protegidos con contraseña. Estos se reportan como `skipped` en los resultados del escaneo con una nota sobre el cifrado. El archivo comprimido en sí todavía se verifica contra las bases de datos de hash y YARA.

### Detección de Scripts

Para archivos de script basados en texto (shell, Python, JavaScript, PowerShell, VBScript, batch), SD aplica heurísticas basadas en patrones:

| Patrón | Puntos | Descripción |
|--------|--------|-------------|
| Cadenas ofuscadas | 10-20 | Comandos codificados en base64, concatenación de cadenas excesiva |
| Descarga + ejecución | 15-25 | `curl/wget` canalizado a `bash/sh`, `Invoke-WebRequest` + `Invoke-Expression` |
| Shell inverso | 20-30 | Patrones de shell inverso conocidos (`/dev/tcp`, `nc -e`, `bash -i`) |
| Acceso a credenciales | 10-15 | Lectura de `/etc/shadow`, almacenes de credenciales del navegador, keychain |
| Mecanismos de persistencia | 10-15 | Agregar trabajos cron, servicios systemd, claves de registro |

### Archivos No Admitidos

Los archivos que no coinciden con ningún número mágico conocido aún se verifican contra las bases de datos de hash y YARA. El análisis heurístico no se aplica a tipos de archivo desconocidos. Ejemplos comunes:

- Datos binarios sin procesar
- Formatos propietarios sin números mágicos públicos
- Archivos cifrados (a menos que se reconozca el formato contenedor)

Estos archivos aparecen como `type: unknown` en los informes de escaneo y reciben solo escaneo de hash + YARA.

### Próximos Pasos

- [Análisis Heurístico](#heuristics) -- Verificaciones heurísticas detalladas por tipo de archivo
- [Reglas YARA](#yara-rules) -- Reglas que apuntan a estructuras específicas de formato de archivo
- [Escaneo de Archivos y Directorios](/es/sd/scanning/#file-scan) -- Escanear archivos en la práctica
- [Descripción General del Motor de Detección](/es/sd/detection/) -- Cómo funcionan todas las capas juntas
