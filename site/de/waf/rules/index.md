---
title: Regel-Engine Übersicht
description: "Funktionsweise der WAF Regel-Engine. YAML-basierte deklarative Regeln, mehrere Regelquellen, Paranoia-Stufen, Hot-Reload und die 16-Phasen-Erkennungspipeline."
---
# Regel-Engine

WAF verwendet eine deklarative, YAML-basierte Regel-Engine, um Web-Angriffe zu erkennen und zu blockieren. Regeln beschreiben, was zu inspizieren ist, wie zu übereinstimmen ist und welche Aktion zu ergreifen ist. Die Engine evaluiert jede eingehende Anfrage gegen alle aktivierten Regeln über 16 sequenzielle Erkennungsphasen.

## Funktionsweise von Regeln

Jede Regel besteht aus vier Schlüsselkomponenten:

1. **Feld** -- Welcher Teil der Anfrage zu inspizieren ist (Pfad, Query, Body, Header usw.)
2. **Operator** -- Wie der Wert übereinstimmt (regex, contains, detect_sqli usw.)
3. **Wert** -- Das Muster oder der Schwellenwert, gegen den übereinstimmt wird
4. **Aktion** -- Was zu tun ist, wenn die Regel übereinstimmt (block, log, allow)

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

## Regelquellen

WAF wird mit 398 Regeln in vier Kategorien ausgeliefert:

| Quelle | Dateien | Regeln | Beschreibung |
|--------|---------|--------|-------------|
| OWASP CRS | 21 | 310 | OWASP ModSecurity Core Rule Set v4 (nach YAML konvertiert) |
| ModSecurity | 4 | 46 | Community-Regeln für IP-Reputation, DoS, Datenleck |
| CVE-Patches | 7 | 39 | Zielgerichtete virtuelle Patches für Log4Shell, Spring4Shell, MOVEit usw. |
| Benutzerdefiniert | 1 | 3 | Beispielvorlagen für anwendungsspezifische Regeln |

Zusätzlich enthält WAF 10+ in die Binärdatei kompilierte Erkennungsprüfer:

- SQL-Injection (libinjection + Regex)
- Cross-Site-Scripting (libinjection + Regex)
- Remote Code Execution / Befehlsinjektion
- Lokale/Remote File Inclusion
- Server-Side Request Forgery (SSRF)
- Pfad-/Verzeichnis-Traversal
- Scanner-Erkennung (Nmap, Nikto usw.)
- Bot-Erkennung (bösartige Bots, KI-Crawler, Headless Browser)
- Protokollverletzungserkennung
- Sensible Worterkennung (Aho-Corasick Multi-Muster-Matching)

## Regelformate

WAF unterstützt drei Regeldatei-Formate:

| Format | Erweiterung | Beschreibung |
|--------|-------------|-------------|
| YAML | `.yaml`, `.yml` | Natives WAF-Format (empfohlen) |
| ModSecurity | `.conf` | SecRule-Direktiven (grundlegende Teilmenge: ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY) |
| JSON | `.json` | JSON-Array von Regelobjekten |

Vollständige Schemareferenz finden Sie unter [YAML-Syntax](#yaml-syntax).

## Paranoia-Stufen

Jede Regel deklariert eine Paranoia-Stufe (1-4), die steuert, wie aggressiv sie übereinstimmt. Höhere Stufen erfassen mehr Angriffe, erhöhen aber das Risiko für Falsch-Positive.

| Stufe | Name | Beschreibung | Falsch-Positiv-Risiko |
|-------|------|-------------|----------------------|
| 1 | Standard | Hochvertrauenswürdige Regeln, produktionssicher | Sehr niedrig |
| 2 | Empfohlen | Breitere Abdeckung, geringes FP-Risiko | Niedrig |
| 3 | Aggressiv | Umfangreiche Heuristiken, erfordert Abstimmung | Moderat |
| 4 | Maximum | Alles, einschließlich spekulativer Muster | Hoch |

::: tip
Mit Paranoia-Stufe 1 in der Produktion beginnen. Protokolle überwachen, Ausschlüsse abstimmen, dann schrittweise höhere Stufen aktivieren.
:::

## Hot-Reload

WAF überwacht das `rules/`-Verzeichnis auf Dateiänderungen und lädt Regeln automatisch neu, wenn eine Datei erstellt, geändert oder gelöscht wird. Änderungen werden innerhalb des konfigurierten Entprell-Fensters (Standard: 500ms) wirksam.

Manuellen Reload auslösen:

```bash
# Via CLI
prx-waf rules reload

# Via SIGHUP (nur Unix)
kill -HUP $(pgrep waf)
```

Regel-Reloads sind atomar -- das alte Regelset bedient weiterhin Traffic, bis das neue Set vollständig kompiliert und bereit ist.

## Verzeichnis-Layout

```
rules/
├── owasp-crs/          # OWASP CRS v4 (21 Dateien, 310 Regeln)
│   ├── sqli.yaml       # SQL-Injection (CRS 942xxx)
│   ├── xss.yaml        # Cross-Site-Scripting (CRS 941xxx)
│   ├── rce.yaml        # Remote Code Execution (CRS 932xxx)
│   └── ...
├── modsecurity/        # ModSecurity Community-Regeln
├── cve-patches/        # CVE virtuelle Patches (Log4Shell, Spring4Shell usw.)
├── custom/             # Ihre anwendungsspezifischen Regeln
└── tools/              # Regelvalidierungs- und Synchronisierungs-Dienstprogramme
```

## Nächste Schritte

- [YAML-Syntax](#yaml-syntax) -- Vollständige Regelschema-Referenz
- [Eingebaute Regeln](#builtin-rules) -- Detaillierte Abdeckung von OWASP CRS und CVE-Patches
- [Benutzerdefinierte Regeln](#custom-rules) -- Eigene Erkennungsregeln schreiben

---

## YAML-Regel-Syntax {#yaml-syntax}

Diese Seite dokumentiert das vollständige YAML-Regelschema, das von WAF verwendet wird. Jede Regeldatei folgt dieser Struktur.

### Dateistruktur

Jede YAML-Regeldatei hat einen übergeordneten Metadatenabschnitt, gefolgt von einer Liste von Regeln:

```yaml
version: "1.0"                     # Schema-Version (erforderlich)
description: "Short description"   # Lesbares Label (erforderlich)
source: "OWASP CRS v4.25.0"       # Ursprung der Regeln (optional)
license: "Apache-2.0"             # SPDX-Lizenzkennung (optional)

rules:
  - <rule>
  - <rule>
```

### Regelschema

Jede Regel in der `rules`-Liste hat die folgenden Felder:

```yaml
- id: "CRS-942100"              # Eindeutige String-ID (ERFORDERLICH)
  name: "SQL injection attack"  # Kurze Beschreibung (ERFORDERLICH)
  category: "sqli"              # Kategorie-Tag (ERFORDERLICH)
  severity: "critical"          # Schweregrad (ERFORDERLICH)
  paranoia: 1                   # Paranoia-Stufe 1-4 (optional, Standard: 1)
  field: "all"                  # Zu inspizierendes Anfragefeld (ERFORDERLICH)
  operator: "regex"             # Übereinstimmungsoperator (ERFORDERLICH)
  value: "(?i)select.+from"     # Muster oder Schwellenwert (ERFORDERLICH)
  action: "block"               # Aktion bei Übereinstimmung (ERFORDERLICH)
  tags:                         # String-Tags (optional)
    - "owasp-crs"
    - "sqli"
  crs_id: 942100                # Ursprüngliche numerische CRS-ID (optional)
  reference: "https://..."      # CVE- oder Dokumentationslink (optional)
```

#### Erforderliche Felder

| Feld | Typ | Beschreibung |
|------|-----|-------------|
| `id` | `string` | Eindeutiger Bezeichner über alle Regeldateien. Format: `<PRÄFIX>-<KATEGORIE>-<NNN>` |
| `name` | `string` | Kurze lesbare Beschreibung (max ~120 Zeichen) |
| `category` | `string` | Kategorie-Tag für Filterung und Berichterstattung |
| `severity` | `string` | Eines von: `critical`, `high`, `medium`, `low`, `info`, `notice`, `warning`, `error`, `unknown` |
| `field` | `string` | Welcher Teil der Anfrage zu inspizieren ist (siehe Feldreferenz) |
| `operator` | `string` | Wie der Wert übereinstimmt (siehe Operatorreferenz) |
| `value` | `string` | Muster, Schwellenwert oder Wordlist-Dateiname |
| `action` | `string` | Was zu tun ist, wenn die Regel übereinstimmt (siehe Aktionsreferenz) |

#### Optionale Felder

| Feld | Typ | Standard | Beschreibung |
|------|-----|---------|-------------|
| `paranoia` | `integer` | `1` | Paranoia-Stufe 1-4 |
| `tags` | `string[]` | `[]` | Tags für Filterung und Dashboard-Anzeige |
| `crs_id` | `integer` | -- | Ursprüngliche numerische OWASP CRS-ID |
| `reference` | `string` | -- | URL zu CVE, OWASP-Artikel oder Begründung |

### Feldreferenz

Der `field`-Wert bestimmt, welcher Teil der HTTP-Anfrage inspiziert wird:

| Feld | Inspiziert |
|------|------------|
| `path` | Anfrage-URI-Pfad (ohne Query-String) |
| `query` | Query-String (alle Parameter, dekodiert) |
| `body` | Anfrage-Body (dekodiert) |
| `headers` | Alle Anfrage-Header (Name: Wert-Paare) |
| `user_agent` | Nur User-Agent-Header |
| `cookies` | Anfrage-Cookies |
| `method` | HTTP-Methode (GET, POST, PUT usw.) |
| `content_type` | Content-Type-Header |
| `content_length` | Content-Length-Wert (für numerischen Vergleich) |
| `path_length` | Länge des URI-Pfads (für numerischen Vergleich) |
| `query_arg_count` | Anzahl der Query-Parameter (für numerischen Vergleich) |
| `all` | Alle oben genannten Felder kombiniert |

### Operatorreferenz

Der `operator`-Wert bestimmt, wie der `value` gegen das inspizierte Feld übereinstimmt:

| Operator | Beschreibung | Wertformat |
|----------|-------------|-----------|
| `regex` | PCRE-kompatibler regulärer Ausdruck | Regex-Muster |
| `contains` | Feld enthält den wörtlichen String | Wörtlicher String |
| `equals` | Feld entspricht exakt dem Wert (Groß-/Kleinschreibung sensitiv) | Wörtlicher String |
| `not_in` | Feldwert ist NICHT in der Liste | Kommagetrennte Liste |
| `gt` | Feldwert (numerisch) ist größer als | Zahlen-String |
| `lt` | Feldwert (numerisch) ist kleiner als | Zahlen-String |
| `ge` | Feldwert (numerisch) ist größer als oder gleich | Zahlen-String |
| `le` | Feldwert (numerisch) ist kleiner als oder gleich | Zahlen-String |
| `detect_sqli` | SQL-Injection-Erkennung via libinjection | `"true"` oder `""` |
| `detect_xss` | XSS-Erkennung via libinjection | `"true"` oder `""` |
| `pm_from_file` | Phrasen-Matching gegen Wordlist-Datei | Dateiname in `owasp-crs/data/` |
| `pm` | Phrasen-Matching gegen Inline-Liste | Kommagetrennte Phrasen |

### Aktionsreferenz

Der `action`-Wert bestimmt, was passiert, wenn eine Regel übereinstimmt:

| Aktion | Beschreibung |
|--------|-------------|
| `block` | Anfrage mit 403 Forbidden-Antwort ablehnen |
| `log` | Anfrage erlauben, aber Übereinstimmung protokollieren (Überwachungsmodus) |
| `allow` | Anfrage explizit erlauben (überschreibt andere Regeln) |
| `deny` | Alias für `block` |
| `redirect` | Anfrage umleiten (Engine-spezifische Konfiguration) |
| `drop` | Verbindung stillschweigend trennen |

::: tip
Neue Regeln mit `action: log` beginnen, um auf Falsch-Positive zu überwachen, bevor auf `action: block` gewechselt wird.
:::

### ID-Namespace-Konvention

Regel-IDs sollten der etablierten Präfix-Konvention folgen:

| Verzeichnis | ID-Präfix | Beispiel |
|-------------|-----------|---------|
| `owasp-crs/` | `CRS-<Nummer>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<KATEGORIE>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<JAHR>-<KURZ>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<KATEGORIE>-<NNN>` | `CUSTOM-API-001` |

### Vollständiges Beispiel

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

### Regelvalidierung

Regeldateien vor der Bereitstellung validieren:

```bash
# Alle Regeln validieren
python rules/tools/validate.py rules/

# Bestimmte Datei validieren
python rules/tools/validate.py rules/custom/myapp.yaml
```

Der Validierer prüft auf:
- Alle erforderlichen Felder sind vorhanden
- Keine doppelten Regel-IDs über alle Dateien
- Schweregrad- und Aktionswerte sind gültig
- Paranoia-Stufen liegen im Bereich 1-4
- Regexe kompilieren korrekt
- Numerische Operatoren werden nicht mit String-Werten verwendet

### Nächste Schritte

- [Eingebaute Regeln](#builtin-rules) -- OWASP CRS und CVE-Patch-Regeln erkunden
- [Benutzerdefinierte Regeln](#custom-rules) -- Schritt-für-Schritt eigene Regeln schreiben
- [Regel-Engine Übersicht](/de/waf/rules/) -- Funktionsweise der Erkennungspipeline mit Regeln

---

## Eingebaute Regeln {#builtin-rules}

WAF wird mit 398 vorgefertigten Regeln in drei Kategorien ausgeliefert, plus 10+ in die Binärdatei kompilierte Erkennungsprüfer. Zusammen bieten sie umfassende Abdeckung der OWASP Top 10 und bekannter CVE-Exploits.

### OWASP Core Rule Set (310 Regeln)

Die OWASP CRS-Regeln werden aus dem [OWASP ModSecurity Core Rule Set v4](https://github.com/coreruleset/coreruleset) in das native YAML-Format von WAF konvertiert. Sie decken die häufigsten Web-Angriffsvektoren ab:

| Datei | CRS-IDs | Regeln | Kategorie |
|-------|---------|--------|-----------|
| `sqli.yaml` | 942xxx | ~87 | SQL-Injection |
| `xss.yaml` | 941xxx | ~41 | Cross-Site-Scripting |
| `rce.yaml` | 932xxx | ~30 | Remote Code Execution |
| `lfi.yaml` | 930xxx | ~20 | Local File Inclusion |
| `rfi.yaml` | 931xxx | ~12 | Remote File Inclusion |
| `php-injection.yaml` | 933xxx | ~18 | PHP-Injection |
| `java-injection.yaml` | 944xxx | ~15 | Java / Expression Language Injection |
| `generic-attack.yaml` | 934xxx | ~12 | Node.js, SSI, HTTP-Splitting |
| `scanner-detection.yaml` | 913xxx | ~10 | Sicherheitsscanner UA-Erkennung |
| `protocol-enforcement.yaml` | 920xxx | ~15 | HTTP-Protokoll-Compliance |
| `protocol-attack.yaml` | 921xxx | ~10 | Request-Smuggling, CRLF-Injection |
| `multipart-attack.yaml` | 922xxx | ~8 | Multipart-Bypass |
| `method-enforcement.yaml` | 911xxx | ~5 | HTTP-Methoden-Allowlist |
| `session-fixation.yaml` | 943xxx | ~6 | Session Fixation |
| `web-shells.yaml` | 955xxx | ~8 | Web-Shell-Erkennung |
| `response-*.yaml` | 950-956xxx | ~13 | Antwortinspektion |

#### Wordlist-Datendateien

Die OWASP CRS-Regeln verwenden Phrasen-Matching (`pm_from_file`) gegen 20+ Wordlist-Dateien, die in `rules/owasp-crs/data/` gespeichert sind:

- `scanners-user-agents.data` -- Bekannte Scanner-User-Agent-Strings
- `lfi-os-files.data` -- Sensible OS-Dateipfade
- `sql-errors.data` -- Datenbankfehlermeldungsmuster
- Und mehr

### ModSecurity Community-Regeln (46 Regeln)

Handgefertigte Regeln für Bedrohungskategorien, die vom OWASP CRS nicht vollständig abgedeckt werden:

| Datei | Regeln | Kategorie |
|-------|--------|-----------|
| `ip-reputation.yaml` | ~15 | Bot/Scanner/Proxy-IP-Erkennung |
| `dos-protection.yaml` | ~12 | DoS und abnormale Anfragemuster |
| `data-leakage.yaml` | ~10 | PII- und Anmeldedaten-Leck-Erkennung |
| `response-checks.yaml` | ~9 | Antwortkörper-Inspektion |

### CVE-Virtuelle Patches (39 Regeln)

Gezielte Erkennungsregeln für hochkarätige CVEs. Diese fungieren als virtuelle Patches und blockieren Exploit-Versuche, bevor sie anfällige Anwendungen erreichen:

| Datei | CVE(s) | Beschreibung |
|-------|--------|-------------|
| `2021-log4shell.yaml` | CVE-2021-44228, CVE-2021-45046 | Apache Log4j RCE via JNDI-Lookup |
| `2022-spring4shell.yaml` | CVE-2022-22965, CVE-2022-22963 | Spring Framework RCE |
| `2022-text4shell.yaml` | CVE-2022-42889 | Apache Commons Text RCE |
| `2023-moveit.yaml` | CVE-2023-34362, CVE-2023-36934 | MOVEit Transfer SQL-Injection |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | XZ Utils Backdoor-Erkennung |
| `2024-recent.yaml` | Verschiedene | Hochkarätige CVEs 2024 |
| `2025-recent.yaml` | Verschiedene | Hochkarätige CVEs 2025 |

::: tip
CVE-Patch-Regeln sind standardmäßig auf Paranoia-Stufe 1 gesetzt, was bedeutet, dass sie in allen Konfigurationen aktiv sind. Sie haben sehr niedrige Falsch-Positiv-Raten, da sie auf spezifische Exploit-Payloads abzielen.
:::

### Eingebaute Erkennungsprüfer

Zusätzlich zu den YAML-Regeln enthält WAF in die Binärdatei kompilierte Erkennungsprüfer. Diese laufen in dedizierten Phasen der Erkennungspipeline:

| Phase | Prüfer | Beschreibung |
|-------|--------|-------------|
| 1-4 | IP-Allowlist/Blocklist | CIDR-basierte IP-Filterung |
| 5 | CC/DDoS-Ratenbegrenzer | Gleitfenster-Ratenbegrenzung pro IP |
| 6 | Scanner-Erkennung | Sicherheitsscanner-Fingerprints (Nmap, Nikto usw.) |
| 7 | Bot-Erkennung | Bösartige Bots, KI-Crawler, Headless Browser |
| 8 | SQL-Injection | libinjection + Regex-Muster |
| 9 | XSS | libinjection + Regex-Muster |
| 10 | RCE / Befehlsinjektion | OS-Befehlsinjektionsmuster |
| 11 | Verzeichnis-Traversal | Pfad-Traversal-Erkennung (`../`) |
| 14 | Sensible Daten | Aho-Corasick Multi-Muster PII/Anmeldedaten-Erkennung |
| 15 | Anti-Hotlinking | Referer-basierte Validierung pro Host |
| 16 | CrowdSec | Bouncer-Entscheidungen + AppSec-Inspektion |

### Regeln aktualisieren

Regeln können mit den enthaltenen Tools aus Upstream-Quellen synchronisiert werden:

```bash
# Auf Updates prüfen
python rules/tools/sync.py --check

# OWASP CRS auf ein bestimmtes Release synchronisieren
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/ --tag v4.10.0

# Auf neueste Version synchronisieren
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/

# Nach dem Update Hot-Reload auslösen
prx-waf rules reload
```

### Regelstatistiken

Aktuelle Regelstatistiken via CLI anzeigen:

```bash
prx-waf rules stats
```

Beispielausgabe:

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

### Nächste Schritte

- [Benutzerdefinierte Regeln](#custom-rules) -- Eigene Regeln schreiben
- [YAML-Syntax](#yaml-syntax) -- Vollständige Regelschema-Referenz
- [Regel-Engine Übersicht](/de/waf/rules/) -- Wie die Pipeline Regeln auswertet

---

## Benutzerdefinierte Regeln {#custom-rules}

WAF macht es einfach, benutzerdefinierte Erkennungsregeln zu schreiben, die auf Ihre spezifische Anwendung zugeschnitten sind. Benutzerdefinierte Regeln werden in YAML geschrieben und im Verzeichnis `rules/custom/` abgelegt.

### Erste Schritte

1. Eine neue YAML-Datei in `rules/custom/` erstellen:

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. Datei entsprechend dem [YAML-Regelschema](#yaml-syntax) bearbeiten.

3. Vor der Bereitstellung validieren:

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. Regeln werden automatisch hot-reloaded, oder manuellen Reload auslösen:

```bash
prx-waf rules reload
```

### Beispiel: Zugriff auf interne Pfade blockieren

Externen Zugriff auf interne API-Endpunkte verhindern:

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

### Beispiel: Verdächtige User-Agents erkennen

Anfragen von automatisierten Tools zur Überwachung protokollieren:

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

### Beispiel: Ratenbegrenzung nach Query-Parametern

Anfragen mit einer übermäßigen Anzahl von Query-Parametern blockieren (häufig bei DoS-Angriffen):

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

### Beispiel: Bestimmte Dateierweiterungen blockieren

Zugriff auf Backup- oder Konfigurationsdateien verhindern:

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

### Beispiel: Credential Stuffing erkennen

Schnelle Login-Versuche erkennen (nützlich neben dem eingebauten Ratenbegrenzer):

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

### Beispiel: CVE-Virtueller Patch

Einen schnellen virtuellen Patch für eine spezifische Schwachstelle erstellen:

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

### Rhai-Skripte für komplexe Logik verwenden

Für Regeln, die mehr als Mustererkennung erfordern, unterstützt WAF Rhai-Skripting in Phase 12:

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
Rhai-Skripte laufen in einer Sandbox-Umgebung. Sie können nicht auf das Dateisystem, das Netzwerk oder Systemressourcen außerhalb des Anfragekontexts zugreifen.
:::

### Best Practices

1. **Mit `action: log` beginnen** -- Vor dem Blockieren überwachen, um Falsch-Positive frühzeitig zu erkennen.

2. **Spezifische Regex-Anker verwenden** -- `^` und `$` verwenden, um Teiltreffer zu verhindern, die Falsch-Positive verursachen.

3. **Angemessene Paranoia-Stufen setzen** -- Wenn eine Regel legitimen Traffic treffen könnte, Paranoia auf 2 oder 3 setzen anstatt auf Stufe 1 zu blockieren.

4. **Nicht-erfassende Gruppen verwenden** -- `(?:...)` statt `(...)` für Klarheit und Performance.

5. **Beschreibende Tags hinzufügen** -- Tags erscheinen in der Admin-UI und helfen beim Filtern von Sicherheitsereignissen.

6. **Referenzen einbeziehen** -- Eine `reference`-URL hinzufügen, die auf den relevanten CVE, OWASP-Artikel oder die interne Dokumentation verweist.

7. **Regex testen** -- Regex-Muster vor der Bereitstellung validieren:

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **Vor der Bereitstellung validieren** -- Den Validierer immer ausführen:

```bash
python rules/tools/validate.py rules/custom/
```

### Via CLI importieren

Regeln können auch aus Dateien oder URLs mit der CLI importiert werden:

```bash
# Aus einer lokalen Datei importieren
prx-waf rules import /path/to/rules.yaml

# Aus einer URL importieren
prx-waf rules import https://example.com/rules/custom.yaml

# Eine Regeldatei validieren
prx-waf rules validate /path/to/rules.yaml
```

### ModSecurity-Regeln importieren

Vorhandene ModSecurity `.conf`-Regeln in das WAF YAML-Format konvertieren:

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
Der ModSecurity-Konverter unterstützt eine grundlegende Teilmenge von SecRule-Direktiven (ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY). Komplexe ModSecurity-Regeln mit Verkettung oder Lua-Skripten werden nicht unterstützt und müssen manuell neu geschrieben werden.
:::

### Nächste Schritte

- [YAML-Syntax](#yaml-syntax) -- Vollständige Regelschema-Referenz
- [Eingebaute Regeln](#builtin-rules) -- Vorhandene Regeln überprüfen, bevor neue geschrieben werden
- [Regel-Engine Übersicht](/de/waf/rules/) -- Verstehen, wie Regeln in der Pipeline ausgewertet werden
