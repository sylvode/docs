---
title: Descripción General de la Inteligencia de Amenazas
description: "Arquitectura de la base de datos de firmas de SD incluyendo firmas de hash, reglas YARA, feeds de IOC e integración con ClamAV."
---
# Descripción General de la Inteligencia de Amenazas

SD agrega inteligencia de amenazas de múltiples fuentes de código abierto y comunitarias en una base de datos local unificada. Este enfoque multicapa garantiza una cobertura amplia -- desde hashes de malware conocido hasta reglas de patrones conductuales e indicadores de compromiso de red.

## Categorías de Firmas

SD organiza la inteligencia de amenazas en cuatro categorías:

| Categoría | Fuentes | Cantidad | Velocidad de Búsqueda | Almacenamiento |
|-----------|---------|----------|----------------------|----------------|
| **Firmas de Hash** | 7 fuentes | Millones de SHA-256/MD5 | O(1) vía LMDB | ~500 MB |
| **Reglas YARA** | 8 fuentes | Más de 38.800 reglas | Coincidencia de patrones | ~15 MB |
| **Feeds de IOC** | 5 fuentes | Más de 585.000 indicadores | Trie / mapa hash | ~25 MB |
| **Base de Datos ClamAV** | 1 fuente | Más de 11.000.000 firmas | Motor ClamAV | ~300 MB |

### Firmas de Hash

La capa de detección más rápida. Cada archivo se hashea al escanear y se verifica contra una base de datos LMDB local que contiene hashes de archivos maliciosos conocidos:

- **abuse.ch MalwareBazaar** -- Hashes SHA-256 de muestras de malware recientes (ventana de 48h)
- **abuse.ch URLhaus** -- Hashes SHA-256 de archivos distribuidos vía URLs maliciosas
- **abuse.ch Feodo Tracker** -- Hashes SHA-256 de troyanos bancarios (Emotet, Dridex, TrickBot)
- **abuse.ch ThreatFox** -- IOCs SHA-256 de contribuciones comunitarias
- **abuse.ch SSL Blacklist** -- Huellas SHA-1 de certificados SSL maliciosos
- **VirusShare** -- Más de 20.000.000 de hashes MD5 (disponible con actualización `--full`)
- **Lista de bloqueo integrada** -- Hashes codificados para el archivo de prueba EICAR, WannaCry, NotPetya, Emotet

### Reglas YARA

Reglas de coincidencia de patrones que identifican malware por patrones de código, cadenas y estructura en lugar de hashes exactos. Esto detecta variantes y familias de malware:

- **Reglas integradas** -- 64 reglas seleccionadas para ransomware, troyanos, puertas traseras, rootkits, mineros, webshells
- **Yara-Rules/rules** -- Reglas mantenidas por la comunidad para Emotet, TrickBot, CobaltStrike, Mirai, LockBit
- **Neo23x0/signature-base** -- Reglas de alta calidad para APT29, Lazarus, minería de criptomonedas, webshells
- **ReversingLabs YARA** -- Reglas de código abierto de calidad comercial para troyanos, ransomware, puertas traseras
- **ESET IOC** -- Reglas de seguimiento de APT para Turla, Interception y otras amenazas avanzadas
- **InQuest** -- Reglas especializadas para documentos maliciosos (OLE, exploits DDE)
- **Elastic Security** -- Reglas de detección del equipo de investigación de amenazas de Elastic
- **Google GCTI** -- Reglas YARA de Google Cloud Threat Intelligence

### Feeds de IOC

Indicadores de compromiso de red para detectar conexiones a infraestructura maliciosa conocida:

- **IPsum** -- Lista de reputación de IPs maliciosas agregada (puntuación de múltiples fuentes)
- **FireHOL** -- Listas de bloqueo de IP seleccionadas en múltiples niveles de amenaza
- **Emerging Threats** -- Reglas Suricata/Snort convertidas a IOCs de IP/dominio
- **SANS ISC** -- Feeds diarios de IPs sospechosas del Internet Storm Center
- **URLhaus** -- URLs maliciosas activas para phishing y distribución de malware

### Base de Datos ClamAV

Integración opcional con la base de datos de virus ClamAV, que proporciona el conjunto de firmas de código abierto más grande:

- **main.cvd** -- Firmas de virus principales
- **daily.cvd** -- Firmas actualizadas diariamente
- **bytecode.cvd** -- Firmas de detección de bytecode

## Estructura del Directorio de Datos

Todos los datos de firmas se almacenan bajo `~/.sd/signatures/`:

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5 (--full only)
    custom.lmdb               # User-imported hashes
  yara/
    builtin/                  # Built-in rules (shipped with binary)
    community/                # Downloaded community rules
    custom/                   # User-written custom rules
    compiled.yarc             # Pre-compiled rule cache
  ioc/
    ipsum.dat                 # IPsum IP reputation
    firehol.dat               # FireHOL blocklists
    et_compromised.dat        # Emerging Threats IPs
    sans_isc.dat              # SANS ISC suspicious IPs
    urlhaus_urls.dat          # URLhaus malicious URLs
  clamav/
    main.cvd                  # ClamAV main signatures
    daily.cvd                 # ClamAV daily updates
    bytecode.cvd              # ClamAV bytecode sigs
  metadata.json               # Update timestamps and version info
```

::: tip
Usa `sd info` para ver el estado actual de todas las bases de datos de firmas, incluyendo recuentos de fuentes, tiempos de última actualización y uso de disco.
:::

## Consultar el Estado de Firmas

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## Próximos Pasos

- [Actualizar Firmas](#update) -- mantener tus bases de datos al día
- [Fuentes de Firmas](#sources) -- información detallada sobre cada fuente
- [Importar Hashes](#import) -- agregar tus propias listas de bloqueo de hashes
- [Reglas YARA Personalizadas](#custom-rules) -- escribir e implementar reglas personalizadas

---

## Actualizar Firmas {#update}

El comando `sd update` descarga las últimas firmas de amenazas de todas las fuentes configuradas. Las actualizaciones regulares son críticas -- aparecen nuevas muestras de malware cada pocos minutos, y una base de datos de firmas desactualizada deja brechas en la protección.

### Uso

```bash
sd update [OPTIONS]
```

### Opciones

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--check-only` | | `false` | Verificar actualizaciones disponibles sin descargar |
| `--force` | `-f` | `false` | Forzar la re-descarga de todas las firmas, ignorando la caché |
| `--source` | `-s` | todos | Actualizar solo una categoría de fuente específica: `hashes`, `yara`, `ioc`, `clamav` |
| `--full` | | `false` | Incluir conjuntos de datos grandes (más de 20M de hashes MD5 de VirusShare) |
| `--server-url` | | oficial | URL del servidor de actualización personalizado |
| `--no-verify` | | `false` | Omitir la verificación de firmas Ed25519 (no recomendado) |
| `--timeout` | `-t` | `300` | Tiempo de espera de descarga por fuente en segundos |
| `--parallel` | `-p` | `4` | Número de descargas paralelas |
| `--quiet` | `-q` | `false` | Suprimir la salida de progreso |

### Cómo Funcionan las Actualizaciones

#### Flujo de Actualización

```
sd update
  1. Fetch metadata.json from update server
  2. Compare local versions with remote versions
  3. For each outdated source:
     a. Download incremental diff (or full file if no diff available)
     b. Verify Ed25519 signature
     c. Apply to local database
  4. Recompile YARA rules
  5. Update local metadata.json
```

#### Actualizaciones Incrementales

SD usa actualizaciones incrementales para minimizar el ancho de banda:

| Tipo de Fuente | Método de Actualización | Tamaño Típico |
|---------------|------------------------|---------------|
| Bases de datos de hash | Delta diff (adiciones + eliminaciones) | 50-200 KB |
| Reglas YARA | Parches estilo Git | 10-50 KB |
| Feeds de IOC | Reemplazo completo (archivos pequeños) | 1-5 MB |
| ClamAV | Actualizaciones incrementales cdiff | 100-500 KB |

Cuando las actualizaciones incrementales no están disponibles (primera instalación, corrupción o `--force`), se descargan las bases de datos completas.

#### Verificación de Firma Ed25519

Cada archivo descargado se verifica contra una firma Ed25519 antes de ser aplicado. Esto protege contra:

- **Manipulación** -- los archivos modificados son rechazados
- **Corrupción** -- las descargas incompletas se detectan
- **Ataques de reproducción** -- las firmas antiguas no pueden reproducirse (validación de marca de tiempo)

La clave pública de firma está integrada en el binario `sd` en tiempo de compilación.

::: warning
Nunca uses `--no-verify` en producción. La verificación de firmas existe para prevenir ataques a la cadena de suministro a través de servidores de actualización comprometidos o ataques de intermediario.
:::

### Verificar Actualizaciones

Para ver qué actualizaciones están disponibles sin descargar:

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### Servidor de Actualización Personalizado

Para entornos sin conexión a internet o organizaciones que ejecutan un espejo privado:

```bash
sd update --server-url https://signatures.internal.corp/sd
```

Establece el servidor permanentemente en `config.toml`:

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
Usa la herramienta `sd-mirror` para configurar un espejo de firmas local. Consulta la [guía de autoalojamiento](https://github.com/Sylvode/sd-signatures) para más detalles.
:::

### Alternativa con Script de Shell

Para sistemas donde `sd` no está instalado, usa el script de shell incluido:

```bash
# Standard update (hashes + YARA)
./tools/update-signatures.sh

# Full update including VirusShare
./tools/update-signatures.sh --full

# Update only hashes
./tools/update-signatures.sh --source hashes

# Update only YARA rules
./tools/update-signatures.sh --source yara
```

### Ejemplos

```bash
# Standard update
sd update

# Force full re-download of everything
sd update --force

# Update only YARA rules
sd update --source yara

# Full update with VirusShare (large download)
sd update --full

# Quiet mode for cron jobs
sd update --quiet

# Check what's available first
sd update --check-only

# Use a custom server with increased parallelism
sd update --server-url https://mirror.example.com --parallel 8
```

### Automatizar Actualizaciones

#### Con sd daemon

El demonio gestiona las actualizaciones automáticamente. Configura el intervalo:

```bash
sd daemon start --update-hours 4
```

#### Con cron

```bash
# Update signatures every 6 hours
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### Con temporizador systemd

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### Próximos Pasos

- [Fuentes de Firmas](#sources) -- detalles sobre cada fuente de inteligencia de amenazas
- [Importar Hashes](#import) -- agregar listas de bloqueo de hashes personalizadas
- [Demonio](/es/sd/realtime/#daemon) -- actualizaciones automáticas en segundo plano
- [Descripción General de la Inteligencia de Amenazas](/es/sd/signatures/) -- descripción general de la arquitectura de la base de datos

---

## Fuentes de Firmas {#sources}

SD agrega inteligencia de amenazas de más de 20 fuentes de código abierto y comunitarias. Esta página proporciona información detallada sobre cada fuente, su cobertura, frecuencia de actualización y tipo de datos.

### Fuentes de abuse.ch

El proyecto abuse.ch proporciona varios feeds de amenazas de alta calidad y disponibles libremente:

| Fuente | Tipo de Datos | Contenido | Frecuencia de Actualización | Licencia |
|--------|--------------|-----------|---------------------------|----------|
| **MalwareBazaar** | SHA-256 | Muestras de malware enviadas por investigadores de todo el mundo. Ventana de 48 horas de las últimas entregas. | Cada 5 minutos | CC0 |
| **URLhaus** | SHA-256 | Hashes de archivos asociados con URLs que distribuyen malware. Cubre descargas drive-by, cargas útiles de phishing y drops de kits de exploits. | Cada hora | CC0 |
| **Feodo Tracker** | SHA-256 | Troyanos bancarios y cargadores: Emotet, Dridex, TrickBot, QakBot, BazarLoader, IcedID. | Cada 5 minutos | CC0 |
| **ThreatFox** | SHA-256 | IOCs enviados por la comunidad que abarcan múltiples familias de malware. Incluye hashes de archivos, dominios e IPs. | Cada hora | CC0 |
| **SSL Blacklist** | SHA-1 (cert) | Huellas SHA-1 de certificados SSL usados por servidores C2 de botnets. Se usa para la coincidencia de IOC de red. | Diaria | CC0 |

::: tip
Todos los feeds de abuse.ch están disponibles sin registro ni claves API. SD los descarga directamente desde los endpoints de la API pública.
:::

### VirusShare

| Campo | Detalles |
|-------|----------|
| **Tipo de Datos** | Hashes MD5 |
| **Cantidad** | Más de 20.000.000 |
| **Contenido** | Uno de los repositorios de hashes de malware público más grandes. Contiene hashes MD5 organizados en archivos de lista numerados (VirusShare_00000.md5 hasta VirusShare_00500+.md5). |
| **Frecuencia de Actualización** | Nuevos archivos de lista añadidos periódicamente |
| **Acceso** | Gratuito (requiere el indicador `--full` debido al tamaño de la descarga) |
| **Licencia** | Gratuito para uso no comercial |

::: warning
La descarga completa de VirusShare es de aproximadamente 500 MB y tarda un tiempo significativo en importarse. Usa `sd update --full` para incluirlo, o `sd update` para actualizaciones estándar sin VirusShare.
:::

### Fuentes de Reglas YARA

| Fuente | Cantidad de Reglas | Área de Enfoque | Calidad |
|--------|-------------------|-----------------|---------|
| **Reglas Integradas** | 64 | Ransomware, troyanos, puertas traseras, rootkits, mineros, webshells en Linux, macOS, Windows | Seleccionadas por el equipo de SD |
| **Yara-Rules/rules** | Comunidad | Emotet, TrickBot, CobaltStrike, Mirai, LockBit, APTs | Mantenido por la comunidad |
| **Neo23x0/signature-base** | Alto volumen | APT29, Lazarus Group, minería de criptomonedas, webshells, familias de ransomware | Alta calidad, Florian Roth |
| **ReversingLabs YARA** | Calidad comercial | Troyanos, ransomware, puertas traseras, herramientas de hackeo, exploits | Profesional, código abierto |
| **Elastic Security** | Creciente | Reglas de detección de endpoints para amenazas en Windows, Linux, macOS | Equipo de investigación de Elastic |
| **Google GCTI** | Selectivo | Reglas de alta confianza de Google Cloud Threat Intelligence | Muy alta calidad |
| **ESET IOC** | Selectivo | Seguimiento de APTs: Turla, Interception, InvisiMole y otras amenazas avanzadas | Enfocado en APTs |
| **InQuest** | Especializado | Documentos maliciosos: exploits OLE, inyección DDE, malware basado en macros | Específico de documentos |

#### Categorías de Reglas YARA

El conjunto de reglas combinado cubre estas categorías de malware:

| Categoría | Familias de Ejemplo | Cobertura de Plataforma |
|-----------|--------------------|-----------------------|
| Ransomware | WannaCry, LockBit, Conti, REvil, Akira, BlackCat | Windows, Linux |
| Troyanos | Emotet, TrickBot, QakBot, Agent Tesla, RedLine | Windows |
| Puertas traseras | CobaltStrike, Metasploit, ShadowPad, PlugX | Multiplataforma |
| Rootkits | Reptile, Diamorphine, Horse Pill | Linux |
| Mineros | XMRig, variantes de CCMiner | Multiplataforma |
| Webshells | China Chopper, WSO, b374k, c99, r57 | Multiplataforma |
| APTs | APT29, Lazarus, Turla, Sandworm, OceanLotus | Multiplataforma |
| Exploits | EternalBlue, PrintNightmare, cargas útiles de Log4Shell | Multiplataforma |
| Herramientas de hackeo | Mimikatz, Rubeus, BloodHound, Impacket | Windows |
| Documentos | Macros maliciosas de Office, exploits PDF, exploits RTF | Multiplataforma |

### Fuentes de Feeds de IOC

| Fuente | Tipo de Indicador | Cantidad | Contenido | Frecuencia de Actualización |
|--------|------------------|----------|-----------|---------------------------|
| **IPsum** | Direcciones IP | 150.000+ | Reputación de IPs maliciosas agregada de más de 50 listas de bloqueo. Puntuación de múltiples niveles (nivel 1-8 según el número de listas que citan la IP). | Diaria |
| **FireHOL** | Direcciones IP | 200.000+ | Listas de bloqueo de IP seleccionadas organizadas por nivel de amenaza (nivel 1 hasta nivel 4). Los niveles más altos tienen criterios de inclusión más estrictos. | Cada 6 horas |
| **Emerging Threats** | Direcciones IP | 100.000+ | IPs extraídas de reglas IDS Suricata y Snort. Cubre C2 de botnets, escaneos, fuerza bruta, intentos de exploits. | Diaria |
| **SANS ISC** | Direcciones IP | 50.000+ | IPs sospechosas de la red de sensores DShield del Internet Storm Center. | Diaria |
| **URLhaus (URLs)** | URLs | 85.000+ | URLs maliciosas activas usadas para distribución de malware, phishing y entrega de exploits. | Cada hora |

### Base de Datos ClamAV

| Campo | Detalles |
|-------|----------|
| **Tipo de Datos** | Firmas en múltiples formatos (hash, bytecode, regex, lógico) |
| **Cantidad** | Más de 11.000.000 de firmas |
| **Archivos** | `main.cvd` (núcleo), `daily.cvd` (actualizaciones diarias), `bytecode.cvd` (reglas bytecode) |
| **Contenido** | La base de datos de firmas de virus de código abierto más grande. Cubre virus, troyanos, gusanos, phishing, PUAs. |
| **Frecuencia de Actualización** | Varias veces al día |
| **Acceso** | Gratuito vía freshclam o descarga directa |

Para habilitar la integración con ClamAV:

```bash
# Import ClamAV databases
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

Consulta [Importar Hashes](#import) para instrucciones detalladas de importación de ClamAV.

### Configuración de Fuentes

Habilita o deshabilita fuentes individuales en `config.toml`:

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # Enable with sd update --full
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # Enable after importing ClamAV DBs
```

### Próximos Pasos

- [Actualizar Firmas](#update) -- descargar y actualizar todas las fuentes
- [Importar Hashes](#import) -- agregar hashes personalizados y bases de datos ClamAV
- [Reglas YARA Personalizadas](#custom-rules) -- escribir tus propias reglas de detección
- [Descripción General de la Inteligencia de Amenazas](/es/sd/signatures/) -- arquitectura y disposición del directorio de datos

---

## Importar Hashes {#import}

SD te permite importar listas de bloqueo de hashes personalizadas y bases de datos de firmas ClamAV para extender la cobertura de detección con tu propia inteligencia de amenazas o listas de bloqueo organizacionales.

### Importar Hashes Personalizados

#### Uso

```bash
sd import [OPTIONS] <FILE>
```

#### Opciones

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--format` | `-f` | detección automática | Formato de hash: `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | nombre de archivo | Etiqueta para el conjunto importado |
| `--replace` | | `false` | Reemplazar entradas existentes con la misma etiqueta |
| `--dry-run` | | `false` | Validar archivo sin importar |
| `--quiet` | `-q` | `false` | Suprimir salida de progreso |

#### Formatos de Archivo de Hash Admitidos

SD acepta varios formatos comunes:

**Lista simple** -- un hash por línea:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**Hash con etiqueta** -- hash seguido de un espacio y descripción opcional:

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**Formato CSV** -- separado por comas con encabezados:

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**Líneas de comentario** -- las líneas que comienzan con `#` se ignoran:

```
# Custom blocklist - updated 2026-03-21
# Source: internal threat hunting team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
El formato de hash se detecta automáticamente según la longitud: 32 caracteres = MD5, 40 caracteres = SHA-1, 64 caracteres = SHA-256. Usa `--format` para anular si la detección falla.
:::

#### Ejemplos de Importación

```bash
# Import a SHA-256 blocklist
sd import threat_hashes.txt

# Import with explicit format and label
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# Dry run to validate file
sd import --dry-run suspicious_hashes.csv

# Replace an existing import set
sd import --replace --label "daily-feed" today_hashes.txt
```

#### Salida de Importación

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### Importar Bases de Datos ClamAV

#### Uso

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### Opciones

| Indicador | Corto | Predeterminado | Descripción |
|-----------|-------|----------------|-------------|
| `--type` | `-t` | detección automática | Tipo de base de datos: `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | Suprimir salida de progreso |

#### Formatos ClamAV Admitidos

| Formato | Extensión | Descripción |
|---------|-----------|-------------|
| **CVD** | `.cvd` | Base de Datos de Virus ClamAV (comprimida, firmada) |
| **CLD** | `.cld` | Base de Datos Local ClamAV (actualizaciones incrementales) |
| **HDB** | `.hdb` | Base de datos de hashes MD5 (texto plano) |
| **HSB** | `.hsb` | Base de datos de hashes SHA-256 (texto plano) |
| **NDB** | `.ndb` | Formato de firma extendido (basado en cuerpo) |

::: warning
Los archivos CVD/CLD pueden ser muy grandes. El archivo `main.cvd` solo contiene más de 6 millones de firmas y requiere aproximadamente 300 MB de espacio en disco después de la importación.
:::

#### Ejemplos de Importación de ClamAV

```bash
# Import the main ClamAV database
sd import-clamav /var/lib/clamav/main.cvd

# Import the daily update database
sd import-clamav /var/lib/clamav/daily.cvd

# Import a plain-text hash database
sd import-clamav custom_sigs.hdb

# Import an SHA-256 hash database
sd import-clamav my_hashes.hsb
```

#### Configurar la Integración con ClamAV

Para usar firmas ClamAV con SD:

1. Instala freshclam (actualizador de ClamAV):

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. Descarga las bases de datos:

```bash
sudo freshclam
```

3. Importa en SD:

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. Habilita ClamAV en la configuración:

```toml
[signatures.sources]
clamav = true
```

### Gestionar Hashes Importados

Ver los conjuntos de hashes importados:

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

Eliminar un conjunto importado:

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### Próximos Pasos

- [Reglas YARA Personalizadas](#custom-rules) -- escribir reglas de detección basadas en patrones
- [Fuentes de Firmas](#sources) -- todas las fuentes de inteligencia de amenazas disponibles
- [Actualizar Firmas](#update) -- mantener las bases de datos al día
- [Descripción General de la Inteligencia de Amenazas](/es/sd/signatures/) -- arquitectura de la base de datos

---

## Reglas YARA Personalizadas {#custom-rules}

YARA es un lenguaje de coincidencia de patrones diseñado para la detección de malware. SD soporta la carga de reglas YARA personalizadas junto con sus reglas integradas y comunitarias, lo que te permite crear lógica de detección adaptada a tu panorama de amenazas específico.

### Ubicación del Archivo de Reglas

Coloca las reglas YARA personalizadas en el directorio `~/.sd/yara/`:

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD carga todos los archivos `.yar` y `.yara` de este directorio al inicio y durante las actualizaciones de firmas. Las reglas se compilan en una caché optimizada (`compiled.yarc`) para un escaneo rápido.

::: tip
Los subdirectorios son compatibles. Organiza las reglas por categoría para una gestión más sencilla:
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### Sintaxis de Reglas YARA

Una regla YARA consta de tres secciones: **meta**, **strings** y **condition**.

#### Estructura Básica de Regla

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### Elementos de Sintaxis Clave

| Elemento | Sintaxis | Descripción |
|----------|---------|-------------|
| Cadenas hex | `{ 4D 5A ?? 00 }` | Patrones de bytes con comodines (`??`) |
| Cadenas de texto | `"text" ascii` | Cadenas ASCII simples |
| Cadenas anchas | `"text" wide` | Cadenas codificadas en UTF-16LE |
| Sin distinción de mayúsculas | `"text" nocase` | Coincide independientemente del caso |
| Regex | `/pattern/` | Patrones de expresión regular |
| Etiquetas | `rule Name : tag1 tag2` | Etiquetas de categorización |
| Tamaño de archivo | `filesize < 1MB` | Condición sobre el tamaño del archivo |
| Punto de entrada | `entrypoint` | Offset del punto de entrada PE/ELF |
| En offset | `$str at 0x100` | Cadena en un offset específico |
| En rango | `$str in (0..1024)` | Cadena dentro de un rango de bytes |
| Conteo | `#str > 3` | Número de ocurrencias de cadena |

#### Niveles de Severidad

SD lee el campo meta `severity` para determinar la clasificación de amenazas:

| Severidad | Veredicto SD |
|-----------|-----------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (no establecido) | SUSPICIOUS |

### Reglas de Ejemplo

#### Detectar un Script Sospechoso

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### Detectar Mineros de Criptomonedas

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### Detectar Webshells

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### Probar Reglas

Valida tus reglas antes de implementarlas:

```bash
# Compile-check a rule file (syntax validation)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# Test a rule against a specific file
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# Test all custom rules against a directory of samples
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# Dry-run scan using only custom rules
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
Siempre prueba las nuevas reglas contra un conjunto de archivos conocidos como limpios para verificar falsos positivos antes de implementarlas en el monitoreo de producción.
:::

### Recargar Reglas

Después de agregar o modificar reglas, recarga sin reiniciar el demonio:

```bash
# Recompile and reload rules
sd yara reload

# If running as daemon, send SIGHUP
kill -HUP $(cat ~/.sd/sd.pid)
```

### Contribuir Reglas

Comparte tus reglas con la comunidad de SD:

1. Haz un fork del repositorio [sd-signatures](https://github.com/Sylvode/sd-signatures)
2. Agrega tu regla al directorio de categoría apropiado
3. Incluye campos `meta` completos (author, description, severity, reference)
4. Prueba tanto con muestras maliciosas como con archivos limpios
5. Envía un pull request con hashes de muestra para validación

### Próximos Pasos

- [Fuentes de Firmas](#sources) -- fuentes de reglas YARA comunitarias y de terceros
- [Importar Hashes](#import) -- agregar listas de bloqueo basadas en hash
- [Actualizar Firmas](#update) -- mantener todas las reglas al día
- [Descripción General de la Inteligencia de Amenazas](/es/sd/signatures/) -- arquitectura completa de firmas
