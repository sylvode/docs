---
title: CLI Command Reference
description: Complete reference for all WAF CLI commands and subcommands. Server management, rule operations, CrowdSec integration, and bot detection.
---
# CLI Command Reference

The `waf` command-line interface provides commands for server management, rule operations, CrowdSec integration, and bot detection.

## Global Options

| Flag | Default | Description |
|------|---------|-------------|
| `-c, --config <FILE>` | `configs/default.toml` | Path to the TOML configuration file |

```bash
waf -c /etc/waf/config.toml <COMMAND>
```

## Server Commands

| Command | Description |
|---------|-------------|
| `waf run` | Start the reverse proxy + management API (blocks forever) |
| `waf migrate` | Run database migrations only |
| `waf seed-admin` | Create the default admin user (admin/admin) |

```bash
# Start the server
waf -c configs/default.toml run

# Run migrations before first start
waf -c configs/default.toml migrate

# Create admin user
waf -c configs/default.toml seed-admin
```

::: tip
For first-time setup, run `migrate` and `seed-admin` before `run`. Subsequent starts only need `run` -- migrations are checked automatically.
:::

## Rule Management

Commands for managing detection rules. All rule commands operate on the configured rules directory.

| Command | Description |
|---------|-------------|
| `waf rules list` | List all loaded rules |
| `waf rules list --category <CAT>` | Filter rules by category |
| `waf rules list --source <SRC>` | Filter rules by source |
| `waf rules info <RULE-ID>` | Show detailed information about a rule |
| `waf rules enable <RULE-ID>` | Enable a disabled rule |
| `waf rules disable <RULE-ID>` | Disable a rule |
| `waf rules reload` | Hot-reload all rules from disk |
| `waf rules validate <PATH>` | Validate a rule file for correctness |
| `waf rules import <PATH\|URL>` | Import rules from a file or URL |
| `waf rules export [--format yaml]` | Export current rule set |
| `waf rules update` | Fetch latest rules from remote sources |
| `waf rules search <QUERY>` | Search rules by name or description |
| `waf rules stats` | Display rule statistics |

### Examples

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

## Rule Source Management

Commands for managing remote rule sources.

| Command | Description |
|---------|-------------|
| `waf sources list` | List configured rule sources |
| `waf sources add <NAME> <URL>` | Add a remote rule source |
| `waf sources remove <NAME>` | Remove a rule source |
| `waf sources update [NAME]` | Fetch latest from a specific source (or all) |
| `waf sources sync` | Synchronize all remote sources |

### Examples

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

## CrowdSec Integration

Commands for managing the CrowdSec threat intelligence integration.

| Command | Description |
|---------|-------------|
| `waf crowdsec status` | Show CrowdSec integration status |
| `waf crowdsec decisions` | List active decisions from LAPI |
| `waf crowdsec test` | Test LAPI connectivity |
| `waf crowdsec setup` | Interactive CrowdSec setup wizard |

### Examples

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

## Bot Detection

Commands for managing bot detection rules.

| Command | Description |
|---------|-------------|
| `waf bot list` | List known bot signatures |
| `waf bot add <PATTERN> [--action ACTION]` | Add a bot detection pattern |
| `waf bot remove <PATTERN>` | Remove a bot detection pattern |
| `waf bot test <USER-AGENT>` | Test a user-agent against bot rules |

### Examples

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

## Usage Patterns

### First-Time Setup

```bash
# 1. Run migrations
waf -c configs/default.toml migrate

# 2. Create admin user
waf -c configs/default.toml seed-admin

# 3. Start the server
waf -c configs/default.toml run
```

### Rule Maintenance Workflow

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

### CrowdSec Integration Setup

```bash
# 1. Run the setup wizard
waf crowdsec setup

# 2. Test connectivity
waf crowdsec test

# 3. Verify decisions are flowing
waf crowdsec decisions
```

## Next Steps

- [Quick Start](/en/waf/getting-started/installation#quickstart) -- Get started with WAF
- [Rule Engine](/en/waf/rules/) -- Understand the detection pipeline
- [Configuration Reference](/en/waf/configuration/#reference) -- All configuration keys
