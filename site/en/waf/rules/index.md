---
title: Rule Engine Overview
description: How the WAF rule engine works. YAML-based declarative rules, multiple rule sources, paranoia levels, hot-reload, and the 16-phase detection pipeline.
---
# Rule Engine

WAF uses a declarative, YAML-based rule engine to detect and block web attacks. Rules describe what to inspect, how to match, and what action to take. The engine evaluates every incoming request against all enabled rules across 16 sequential detection phases.

## How Rules Work

Each rule consists of four key components:

1. **Field** -- Which part of the request to inspect (path, query, body, headers, etc.)
2. **Operator** -- How to match the value (regex, contains, detect_sqli, etc.)
3. **Value** -- The pattern or threshold to match against
4. **Action** -- What to do when the rule matches (block, log, allow)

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

## Rule Sources

WAF ships with 398 rules across four categories:

| Source | Files | Rules | Description |
|--------|-------|-------|-------------|
| OWASP CRS | 21 | 310 | OWASP ModSecurity Core Rule Set v4 (converted to YAML) |
| ModSecurity | 4 | 46 | Community rules for IP reputation, DoS, data leakage |
| CVE Patches | 7 | 39 | Targeted virtual patches for Log4Shell, Spring4Shell, MOVEit, etc. |
| Custom | 1 | 3 | Example templates for application-specific rules |

Additionally, WAF includes 10+ built-in detection checkers compiled into the binary:

- SQL injection (libinjection + regex)
- Cross-site scripting (libinjection + regex)
- Remote code execution / command injection
- Local/remote file inclusion
- Server-side request forgery (SSRF)
- Path/directory traversal
- Scanner detection (Nmap, Nikto, etc.)
- Bot detection (malicious bots, AI crawlers, headless browsers)
- Protocol violation detection
- Sensitive word detection (Aho-Corasick multi-pattern matching)

## Rule Formats

WAF supports three rule file formats:

| Format | Extension | Description |
|--------|-----------|-------------|
| YAML | `.yaml`, `.yml` | Native WAF format (recommended) |
| ModSecurity | `.conf` | SecRule directives (basic subset: ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY) |
| JSON | `.json` | JSON array of rule objects |

See [YAML Syntax](#yaml-syntax) for the complete schema reference.

## Paranoia Levels

Each rule declares a paranoia level (1-4) that controls how aggressively it matches. Higher levels catch more attacks but increase false positive risk.

| Level | Name | Description | False Positive Risk |
|-------|------|-------------|---------------------|
| 1 | Default | High-confidence rules, production-safe | Very low |
| 2 | Recommended | Broader coverage, minor FP risk | Low |
| 3 | Aggressive | Extensive heuristics, requires tuning | Moderate |
| 4 | Maximum | Everything, including speculative patterns | High |

::: tip
Start with paranoia level 1 in production. Monitor logs, tune exclusions, then gradually enable higher levels.
:::

## Hot-Reload

WAF watches the `rules/` directory for file changes and automatically reloads rules when a file is created, modified, or deleted. Changes take effect within the configured debounce window (default: 500ms).

You can also trigger a reload manually:

```bash
# Via CLI
prx-waf rules reload

# Via SIGHUP (Unix only)
kill -HUP $(pgrep waf)
```

Rule reloads are atomic -- the old rule set continues to serve traffic until the new set is fully compiled and ready.

## Directory Layout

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

## Next Steps

- [YAML Syntax](#yaml-syntax) -- Complete rule schema reference
- [Built-in Rules](#builtin-rules) -- Detailed coverage of OWASP CRS and CVE patches
- [Custom Rules](#custom-rules) -- Write your own detection rules

---

## YAML Rule Syntax {#yaml-syntax}

This page documents the complete YAML rule schema used by WAF. Every rule file follows this structure.

### File Structure

Each YAML rule file has a top-level metadata section followed by a list of rules:

```yaml
version: "1.0"                     # Schema version (required)
description: "Short description"   # Human-readable label (required)
source: "OWASP CRS v4.25.0"       # Origin of the rules (optional)
license: "Apache-2.0"             # SPDX license identifier (optional)

rules:
  - <rule>
  - <rule>
```

### Rule Schema

Each rule in the `rules` list has the following fields:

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

#### Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `string` | Unique identifier across all rule files. Format: `<PREFIX>-<CATEGORY>-<NNN>` |
| `name` | `string` | Short human-readable description (max ~120 chars) |
| `category` | `string` | Category tag for filtering and reporting |
| `severity` | `string` | One of: `critical`, `high`, `medium`, `low`, `info`, `notice`, `warning`, `error`, `unknown` |
| `field` | `string` | Which part of the request to inspect (see Field Reference) |
| `operator` | `string` | How to match the value (see Operator Reference) |
| `value` | `string` | Pattern, threshold, or wordlist filename |
| `action` | `string` | What to do when the rule matches (see Action Reference) |

#### Optional Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `paranoia` | `integer` | `1` | Paranoia level 1-4 |
| `tags` | `string[]` | `[]` | Tags for filtering and dashboard display |
| `crs_id` | `integer` | -- | Original OWASP CRS numeric ID |
| `reference` | `string` | -- | URL to CVE, OWASP article, or rationale |

### Field Reference

The `field` value determines which part of the HTTP request is inspected:

| Field | Inspects |
|-------|----------|
| `path` | Request URI path (without query string) |
| `query` | Query string (all parameters, decoded) |
| `body` | Request body (decoded) |
| `headers` | All request headers (name: value pairs) |
| `user_agent` | User-Agent header only |
| `cookies` | Request cookies |
| `method` | HTTP method (GET, POST, PUT, etc.) |
| `content_type` | Content-Type header |
| `content_length` | Content-Length value (for numeric comparison) |
| `path_length` | Length of the URI path (for numeric comparison) |
| `query_arg_count` | Number of query parameters (for numeric comparison) |
| `all` | All of the above fields combined |

### Operator Reference

The `operator` value determines how the `value` is matched against the inspected field:

| Operator | Description | Value Format |
|----------|-------------|--------------|
| `regex` | PCRE-compatible regular expression | Regex pattern |
| `contains` | Field contains the literal string | Literal string |
| `equals` | Field exactly equals value (case-sensitive) | Literal string |
| `not_in` | Field value is NOT in the list | Comma-separated list |
| `gt` | Field value (numeric) is greater than | Number string |
| `lt` | Field value (numeric) is less than | Number string |
| `ge` | Field value (numeric) is greater than or equal | Number string |
| `le` | Field value (numeric) is less than or equal | Number string |
| `detect_sqli` | SQL injection detection via libinjection | `"true"` or `""` |
| `detect_xss` | XSS detection via libinjection | `"true"` or `""` |
| `pm_from_file` | Phrase-match against wordlist file | Filename in `owasp-crs/data/` |
| `pm` | Phrase-match against inline list | Comma-separated phrases |

### Action Reference

The `action` value determines what happens when a rule matches:

| Action | Description |
|--------|-------------|
| `block` | Reject the request with a 403 Forbidden response |
| `log` | Allow the request but log the match (monitoring mode) |
| `allow` | Explicitly allow the request (overrides other rules) |
| `deny` | Alias for `block` |
| `redirect` | Redirect the request (engine-specific configuration) |
| `drop` | Silently drop the connection |

::: tip
Start new rules with `action: log` to monitor for false positives before switching to `action: block`.
:::

### ID Namespace Convention

Rule IDs should follow the established prefix convention:

| Directory | ID Prefix | Example |
|-----------|-----------|---------|
| `owasp-crs/` | `CRS-<number>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<CATEGORY>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<YEAR>-<SHORT>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<CATEGORY>-<NNN>` | `CUSTOM-API-001` |

### Complete Example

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

### Rule Validation

Validate your rule files before deploying:

```bash
# Validate all rules
python rules/tools/validate.py rules/

# Validate a specific file
python rules/tools/validate.py rules/custom/myapp.yaml
```

The validator checks for:
- Required fields are present
- No duplicate rule IDs across all files
- Severity and action values are valid
- Paranoia levels are in range 1-4
- Regexes compile correctly
- Numeric operators are not used with string values

### Next Steps

- [Built-in Rules](#builtin-rules) -- Explore the OWASP CRS and CVE patch rules
- [Custom Rules](#custom-rules) -- Write your own rules step by step
- [Rule Engine Overview](/en/waf/rules/) -- How the detection pipeline processes rules

---

## Built-in Rules {#builtin-rules}

WAF ships with 398 pre-built rules across three categories, plus 10+ detection checkers compiled into the binary. Together, they provide comprehensive coverage of the OWASP Top 10 and known CVE exploits.

### OWASP Core Rule Set (310 rules)

The OWASP CRS rules are converted from the [OWASP ModSecurity Core Rule Set v4](https://github.com/coreruleset/coreruleset) into WAF's native YAML format. They cover the most common web attack vectors:

| File | CRS IDs | Rules | Category |
|------|---------|-------|----------|
| `sqli.yaml` | 942xxx | ~87 | SQL injection |
| `xss.yaml` | 941xxx | ~41 | Cross-site scripting |
| `rce.yaml` | 932xxx | ~30 | Remote code execution |
| `lfi.yaml` | 930xxx | ~20 | Local file inclusion |
| `rfi.yaml` | 931xxx | ~12 | Remote file inclusion |
| `php-injection.yaml` | 933xxx | ~18 | PHP injection |
| `java-injection.yaml` | 944xxx | ~15 | Java / Expression Language injection |
| `generic-attack.yaml` | 934xxx | ~12 | Node.js, SSI, HTTP splitting |
| `scanner-detection.yaml` | 913xxx | ~10 | Security scanner UA detection |
| `protocol-enforcement.yaml` | 920xxx | ~15 | HTTP protocol compliance |
| `protocol-attack.yaml` | 921xxx | ~10 | Request smuggling, CRLF injection |
| `multipart-attack.yaml` | 922xxx | ~8 | Multipart bypass |
| `method-enforcement.yaml` | 911xxx | ~5 | HTTP method allowlist |
| `session-fixation.yaml` | 943xxx | ~6 | Session fixation |
| `web-shells.yaml` | 955xxx | ~8 | Web shell detection |
| `response-*.yaml` | 950-956xxx | ~13 | Response inspection |

#### Wordlist Data Files

The OWASP CRS rules use phrase-match (`pm_from_file`) against 20+ wordlist files stored in `rules/owasp-crs/data/`:

- `scanners-user-agents.data` -- Known scanner user-agent strings
- `lfi-os-files.data` -- Sensitive OS file paths
- `sql-errors.data` -- Database error message patterns
- And more

### ModSecurity Community Rules (46 rules)

Hand-crafted rules for threat categories not fully covered by the OWASP CRS:

| File | Rules | Category |
|------|-------|----------|
| `ip-reputation.yaml` | ~15 | Bot/scanner/proxy IP detection |
| `dos-protection.yaml` | ~12 | DoS and abnormal request patterns |
| `data-leakage.yaml` | ~10 | PII and credential leak detection |
| `response-checks.yaml` | ~9 | Response body inspection |

### CVE Virtual Patches (39 rules)

Targeted detection rules for high-profile CVEs. These act as virtual patches, blocking exploit attempts before they reach vulnerable applications:

| File | CVE(s) | Description |
|------|--------|-------------|
| `2021-log4shell.yaml` | CVE-2021-44228, CVE-2021-45046 | Apache Log4j RCE via JNDI lookup |
| `2022-spring4shell.yaml` | CVE-2022-22965, CVE-2022-22963 | Spring Framework RCE |
| `2022-text4shell.yaml` | CVE-2022-42889 | Apache Commons Text RCE |
| `2023-moveit.yaml` | CVE-2023-34362, CVE-2023-36934 | MOVEit Transfer SQL injection |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | XZ Utils backdoor detection |
| `2024-recent.yaml` | Various | 2024 high-profile CVEs |
| `2025-recent.yaml` | Various | 2025 high-profile CVEs |

::: tip
CVE patch rules are set to paranoia level 1 by default, meaning they are active in all configurations. They have very low false positive rates because they target specific exploit payloads.
:::

### Built-in Detection Checkers

In addition to YAML rules, WAF includes detection checkers compiled into the binary. These run in dedicated phases of the detection pipeline:

| Phase | Checker | Description |
|-------|---------|-------------|
| 1-4 | IP Allowlist/Blocklist | CIDR-based IP filtering |
| 5 | CC/DDoS Rate Limiter | Sliding-window rate limiting per IP |
| 6 | Scanner Detection | Vulnerability scanner fingerprints (Nmap, Nikto, etc.) |
| 7 | Bot Detection | Malicious bots, AI crawlers, headless browsers |
| 8 | SQL Injection | libinjection + regex patterns |
| 9 | XSS | libinjection + regex patterns |
| 10 | RCE / Command Injection | OS command injection patterns |
| 11 | Directory Traversal | Path traversal (`../`) detection |
| 14 | Sensitive Data | Aho-Corasick multi-pattern PII/credential detection |
| 15 | Anti-Hotlinking | Referer-based validation per host |
| 16 | CrowdSec | Bouncer decisions + AppSec inspection |

### Updating Rules

Rules can be synced from upstream sources using the included tools:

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

### Rule Statistics

View current rule statistics via the CLI:

```bash
prx-waf rules stats
```

Example output:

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

### Next Steps

- [Custom Rules](#custom-rules) -- Write your own rules
- [YAML Syntax](#yaml-syntax) -- Complete rule schema reference
- [Rule Engine Overview](/en/waf/rules/) -- How the pipeline evaluates rules

---

## Custom Rules {#custom-rules}

WAF makes it straightforward to write custom detection rules tailored to your specific application. Custom rules are written in YAML and placed in the `rules/custom/` directory.

### Getting Started

1. Create a new YAML file in `rules/custom/`:

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. Edit the file following the [YAML rule schema](#yaml-syntax).

3. Validate before deploying:

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. Rules are hot-reloaded automatically, or trigger a manual reload:

```bash
prx-waf rules reload
```

### Example: Block Access to Internal Paths

Prevent external access to internal API endpoints:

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

### Example: Detect Suspicious User-Agents

Log requests from automated tools for monitoring:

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

### Example: Rate Limit by Query Parameters

Block requests with an excessive number of query parameters (common in DoS attacks):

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

### Example: Block Specific File Extensions

Prevent access to backup or configuration files:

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

### Example: Detect Credential Stuffing

Detect rapid-fire login attempts (useful alongside the built-in rate limiter):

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

### Example: CVE Virtual Patch

Create a quick virtual patch for a specific vulnerability:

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

### Using Rhai Scripts for Complex Logic

For rules that require more than pattern matching, WAF supports Rhai scripting in Phase 12:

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
Rhai scripts run in a sandboxed environment. They cannot access the filesystem, network, or any system resources outside the request context.
:::

### Best Practices

1. **Start with `action: log`** -- Monitor before blocking to catch false positives early.

2. **Use specific regex anchors** -- Use `^` and `$` to prevent partial matches that cause false positives.

3. **Set appropriate paranoia levels** -- If a rule might match legitimate traffic, set paranoia to 2 or 3 instead of blocking at level 1.

4. **Use non-capturing groups** -- Use `(?:...)` instead of `(...)` for clarity and performance.

5. **Add descriptive tags** -- Tags appear in the admin UI and help with filtering security events.

6. **Include references** -- Add a `reference` URL linking to the relevant CVE, OWASP article, or internal documentation.

7. **Test your regex** -- Validate regex patterns before deploying:

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **Validate before deploying** -- Always run the validator:

```bash
python rules/tools/validate.py rules/custom/
```

### Importing via CLI

You can also import rules from files or URLs using the CLI:

```bash
# Import from a local file
prx-waf rules import /path/to/rules.yaml

# Import from a URL
prx-waf rules import https://example.com/rules/custom.yaml

# Validate a rule file
prx-waf rules validate /path/to/rules.yaml
```

### Importing ModSecurity Rules

Convert existing ModSecurity `.conf` rules to WAF YAML format:

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
The ModSecurity converter supports a basic subset of SecRule directives (ARGS, REQUEST_HEADERS, REQUEST_URI, REQUEST_BODY). Complex ModSecurity rules with chaining or Lua scripts are not supported and need to be rewritten manually.
:::

### Next Steps

- [YAML Syntax](#yaml-syntax) -- Complete rule schema reference
- [Built-in Rules](#builtin-rules) -- Review existing rules before writing new ones
- [Rule Engine Overview](/en/waf/rules/) -- Understand how rules are evaluated in the pipeline
