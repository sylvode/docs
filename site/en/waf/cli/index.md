---
title: CLI Command Reference
description: Complete reference for all prx-waf CLI commands and subcommands in v0.4.2, including zero-downtime upgrades, declarative config, DR backup/restore, cluster, GeoIP, community, rules, CrowdSec, and bot management.
---
# CLI Command Reference

The `prx-waf` binary (`v0.4.2`) provides commands for server lifecycle, zero-downtime socket handover, rule and rule-pack operations, GeoIP, community sharing, cluster management, declarative configuration, disaster recovery, controlled upgrades, and runtime diagnostics.

::: info Binary & Environment Compatibility
The binary name (`prx-waf`), systemd unit (`prx-waf.service`), and environment variable prefixes (`PRXWAF_*`, `PRX_WAF_*`) are retained for drop-in upgrade compatibility.
:::

## Global Options

| Flag | Default | Description |
|------|---------|-------------|
| `-c, --config <FILE>` | `configs/default.toml` | Path to the TOML configuration file |
| `-V, --version` | -- | Print workspace version and build commit SHA |
| `-h, --help` | -- | Print CLI help |

```bash
prx-waf -c /etc/waf/config.toml <COMMAND>
```

## Server & Lifecycle Commands

| Command | Description |
|---------|-------------|
| `prx-waf run` | Start the reverse proxy + management API (blocks forever) |
| `prx-waf run --upgrade` | Take listening sockets over from a running `prx-waf` without dropping connections (send `SIGQUIT` to the predecessor once ready) |
| `prx-waf migrate` | Run database migrations only |
| `prx-waf migrate-check-tenants` | Verify tenant ownership readiness across database tables before or after enabling multi-tenant mode |
| `prx-waf seed-admin` | Create the default admin user (`admin` with `$ADMIN_PASSWORD` or a generated 24-char password printed once) |
| `prx-waf connector --url <WS> --upstream <URL> [--token <TOK>]` | Run a reverse-tunnel origin connector dialing `/ws/tunnel` |
| `prx-waf info [--format text\|json]` | Print the version, commit, CRS counts, Lane 2 mode, and five-state capability manifest |
| `prx-waf --version` | Print version and build commit (`v0.4.2`) |

```bash
# Start the server
prx-waf -c configs/default.toml run

# Zero-downtime binary or config handover
prx-waf -c configs/default.toml run --upgrade
# Then signal the running predecessor: kill -QUIT <OLD_PID>

# Run migrations before first start
prx-waf -c configs/default.toml migrate

# Verify multi-tenant readiness
prx-waf -c configs/default.toml migrate-check-tenants

# Create admin user
prx-waf -c configs/default.toml seed-admin

# Inspect version and capability manifest
prx-waf --version
prx-waf -c configs/default.toml info --format json
```

::: tip
For first-time setup, run `migrate` and `seed-admin` before `run`. Subsequent starts only need `run` -- migrations are checked automatically.
:::

## Rule Management

Commands for managing detection rules. All rule commands operate on the configured rules directory.

| Command | Description |
|---------|-------------|
| `prx-waf rules list` | List all loaded rules |
| `prx-waf rules list --category <CAT>` | Filter rules by category |
| `prx-waf rules list --source <SRC>` | Filter rules by source |
| `prx-waf rules info <RULE-ID>` | Show detailed information about a rule |
| `prx-waf rules enable <RULE-ID>` | Enable a disabled rule |
| `prx-waf rules disable <RULE-ID>` | Disable a rule |
| `prx-waf rules reload` | Hot-reload all rules from disk |
| `prx-waf rules validate <PATH>` | Validate a rule file for correctness |
| `prx-waf rules import <PATH\|URL>` | Verify and stage a signed rule pack (prints diff; requires `rules approve`) |
| `prx-waf rules packs` | Show active rule pack, canary, installed packs, and history |
| `prx-waf rules approve <DIGEST>` | Activate an installed signed rule pack without restart |
| `prx-waf rules canary <DIGEST> [--percent N] [--site CODE]` | Run an installed pack on a traffic percentage or specific site |
| `prx-waf rules promote` / `abort` / `rollback` | Promote canary, abort canary, or roll back to the previous approved pack |
| `prx-waf rules export [--format yaml\|json] [--host CODE]` | Export current enforced rule set |
| `prx-waf rules update [SOURCE]` | Fetch latest signed rule packs from approved sources |
| `prx-waf rules search <QUERY>` | Search rules by ID, name, category, or source file |
| `prx-waf rules stats` | Display rule statistics |

### Examples

```bash
# List all SQL injection rules
prx-waf rules list --category sqli

# List OWASP CRS rules
prx-waf rules list --source owasp

# Show details for a specific rule
prx-waf rules info CRS-942100

# Disable a rule causing false positives
prx-waf rules disable CRS-942100

# Hot-reload after editing rules
prx-waf rules reload

# Validate custom rules before deploying
prx-waf rules validate rules/custom/myapp.yaml

# Import rules from a URL
prx-waf rules import https://example.com/rules/custom.yaml

# Export all rules as YAML
prx-waf rules export --format yaml > all-rules.yaml

# View statistics
prx-waf rules stats
```

## Rule Source Management

Commands for managing remote rule sources.

| Command | Description |
|---------|-------------|
| `prx-waf sources list` | List configured rule sources |
| `prx-waf sources add <NAME> <URL>` | Add a remote rule source |
| `prx-waf sources remove <NAME>` | Remove a rule source |
| `prx-waf sources update [NAME]` | Fetch latest from a specific source (or all) |
| `prx-waf sources sync` | Synchronize all remote sources |

### Examples

```bash
# List all sources
prx-waf sources list

# Add a custom source
prx-waf sources add my-rules https://example.com/rules/latest.yaml

# Sync all sources
prx-waf sources sync

# Update a specific source
prx-waf sources update owasp-crs
```

## CrowdSec Integration

Commands for managing the CrowdSec threat intelligence integration.

| Command | Description |
|---------|-------------|
| `prx-waf crowdsec status` | Show CrowdSec integration status |
| `prx-waf crowdsec decisions` | List active decisions from LAPI |
| `prx-waf crowdsec test` | Test LAPI connectivity |
| `prx-waf crowdsec setup` | Interactive CrowdSec setup wizard |

### Examples

```bash
# Check integration status
prx-waf crowdsec status

# List active block/captcha decisions
prx-waf crowdsec decisions

# Test connectivity to CrowdSec LAPI
prx-waf crowdsec test

# Run the setup wizard
prx-waf crowdsec setup
```

## Bot Detection

Commands for managing bot detection rules.

| Command | Description |
|---------|-------------|
| `prx-waf bot list` | List known bot signatures |
| `prx-waf bot add <PATTERN> [--action ACTION]` | Add a bot detection pattern |
| `prx-waf bot remove <PATTERN>` | Remove a bot detection pattern |
| `prx-waf bot test <USER-AGENT>` | Test a user-agent against bot rules |

### Examples

```bash
# List all bot signatures
prx-waf bot list

# Add a new bot pattern
prx-waf bot add "(?i)my-bad-bot" --action block

# Add a bot pattern in log-only mode
prx-waf bot add "(?i)suspicious-crawler" --action log

# Test a user-agent string
prx-waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# Remove a bot pattern
prx-waf bot remove "(?i)my-bad-bot"
```

## GeoIP Database Management

Manage local GeoIP `.xdb` databases used for geo-filtering and event enrichment.

| Command | Description |
|---------|-------------|
| `prx-waf geoip download` | Download GeoIP `.xdb` files from upstream (initial setup or forced refresh) |
| `prx-waf geoip update` | Check for updates and download newer `.xdb` files if available |
| `prx-waf geoip status` | Show current `.xdb` file paths, sizes, and modification timestamps |

```bash
prx-waf geoip download
prx-waf geoip update
prx-waf geoip status
```

## Community Threat Intelligence

Manage optional community threat intelligence sharing.

| Command | Description |
|---------|-------------|
| `prx-waf community status` | Show community integration status |
| `prx-waf community enroll` | Enroll this node with the community server |
| `prx-waf community test` | Test connectivity to the community server |

```bash
prx-waf community status
prx-waf community enroll
prx-waf community test
```

## Cluster Management

Inspect cluster configuration, issue mTLS certificates, and manage nodes. Write actions print or call the Main node's admin API (`PRX_WAF_ADMIN_TOKEN`).

| Command | Description |
|---------|-------------|
| `prx-waf cluster status [--token <JWT>]` | Show cluster config and live policy sync view (`GET /api/cluster/policy`) |
| `prx-waf cluster nodes` | List configured cluster nodes and roles |
| `prx-waf cluster token generate [--ttl 24h]` | Generate a cluster join token |
| `prx-waf cluster promote <NODE-ID>` | Promote a node to Main |
| `prx-waf cluster demote <NODE-ID>` | Demote a node to Worker |
| `prx-waf cluster remove <NODE-ID>` | Remove a node from the cluster |
| `prx-waf cluster cert-init [--nodes ...] [--output-dir /certs]` | Generate offline cluster CA and per-node mTLS certificates |

```bash
prx-waf cluster status
prx-waf cluster nodes
prx-waf cluster token generate --ttl 24h
prx-waf cluster cert-init --nodes node-a,node-b,node-c --output-dir ./certs
```

## Declarative Configuration (`apply`, `diff`, `export`)

Manage sites, backends, rate limits, API policies, custom rules, rule overrides, and semantic policies through three-way declarative YAML or JSON files via the admin API (`PRX_WAF_ADMIN_TOKEN`).

| Command | Description |
|---------|-------------|
| `prx-waf apply -f <FILE\|DIR> [--prune] [--dry-run] [--rewrite-secrets]` | Idempotently apply declarative configuration files |
| `prx-waf diff -f <FILE\|DIR> [--format text\|json] [--prune] [--exit-code]` | Show drift between live state and declared files (`--exit-code` exits `2` on drift) |
| `prx-waf export [--format yaml\|json]` | Export live configuration as a declarative document (secrets masked) |

```bash
# Export current live config
prx-waf export --format yaml > waf-config.yaml

# Preview drift in CI (exit 2 when out of sync)
prx-waf diff -f waf-config.yaml --exit-code

# Apply changes idempotently
prx-waf apply -f waf-config.yaml --dry-run
prx-waf apply -f waf-config.yaml
```

## Disaster Recovery, Erasure Ledger & Controlled Upgrades

Take consistent snapshots with SHA-256 manifests, pair backups with the monotonic erasure ledger, and run preflight-checked upgrades with rollback support.

| Command | Description |
|---------|-------------|
| `prx-waf backup -o <DIR> [--include-events] [--skip-files] [--config-only\|--events-only]` | Create a consistent backup snapshot (DB, rule packs, cluster certs, SHA-256 manifest) |
| `prx-waf restore -i <DIR> [--replace] [--allow-migrate] [--allow-other-master-key] [--skip-files] [--dry-run] [--config-only\|--events-only] [--erasure-ledger <FILE>] [--require-erasure-watermark]` | Verify digests and restore a backup in a single transaction (stop WAF nodes first) |
| `prx-waf erasure-export [-o <FILE>]` | Export the monotonic erasure ledger and watermark JSON for pairing with `--erasure-ledger` during restores |
| `prx-waf upgrade preflight` | Inspect pending migrations, canonical route conflicts, and tenant readiness |
| `prx-waf upgrade run --backup-dir <DIR> [--allow-route-conflicts]` | Take a pre-upgrade backup, apply pending migrations, and record the upgrade run |
| `prx-waf upgrade rollback --run-id <UUID>` | Roll back a recorded upgrade run from its stored backup |

```bash
# Take a backup and export the erasure ledger
prx-waf -c configs/default.toml backup -o /var/backups/waf-2026-12-23 --include-events
prx-waf -c configs/default.toml erasure-export -o /var/backups/erasure-ledger.json

# Dry-run restore with erasure ledger replay
prx-waf -c configs/default.toml restore -i /var/backups/waf-2026-12-23 \
  --erasure-ledger /var/backups/erasure-ledger.json \
  --require-erasure-watermark \
  --dry-run

# Controlled upgrade workflow
prx-waf -c configs/default.toml upgrade preflight
prx-waf -c configs/default.toml upgrade run --backup-dir /var/backups/pre-upgrade
```

## Version & Capability Manifest

Use `prx-waf --version` to print the version and commit SHA, and `prx-waf info` to inspect the five-state capability manifest (OWASP CRS pack counts, Lane 2 semantic rule status, protocol support, and feature availability):

```bash
prx-waf --version
prx-waf -c configs/default.toml info
prx-waf -c configs/default.toml info --format json
```

## Usage Patterns

### First-Time Setup

```bash
# 1. Run migrations
prx-waf -c configs/default.toml migrate

# 2. Create admin user
prx-waf -c configs/default.toml seed-admin

# 3. Start the server
prx-waf -c configs/default.toml run
```

### Rule Maintenance Workflow

```bash
# 1. Check for upstream rule updates
prx-waf rules update

# 2. Validate after update
prx-waf rules validate rules/

# 3. Review changes
prx-waf rules stats

# 4. Hot-reload
prx-waf rules reload
```

### CrowdSec Integration Setup

```bash
# 1. Run the setup wizard
prx-waf crowdsec setup

# 2. Test connectivity
prx-waf crowdsec test

# 3. Verify decisions are flowing
prx-waf crowdsec decisions
```

## Next Steps

- [Quick Start](/en/waf/getting-started/installation#quickstart) -- Get started with WAF
- [Rule Engine](/en/waf/rules/) -- Understand the detection pipeline
- [Configuration Reference](/en/waf/configuration/#reference) -- All configuration keys
