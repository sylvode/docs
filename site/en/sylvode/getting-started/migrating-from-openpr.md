---
title: Migrating from OpenPR
description: Sylvode was formerly named OpenPR. This page lists every renamed name, the names that stay unchanged, the deprecation warnings, the conflict rules, and the upgrade sequence.
---

# Migrating from OpenPR

Sylvode was formerly named **OpenPR**. The product, its command-line tool, configuration files, compose variables, MCP resource URIs, release archives, protocol headers and the companion webhook service now carry the Sylvode name. Your data does not move: the REST API, MCP tool names, database objects and plugin ABI keep their existing identifiers, and no database or data-directory rename is required.

## Compatibility window

- Every old name listed below **keeps working throughout the 1.x series** and goes through the same code path as its new name.
- Starting with **v1.0**, using an old name produces a **deprecation warning** that names the old name, its replacement, and the earliest removal version.
- Old names will be removed **no earlier than v2.0**, and only after a separate, accepted removal decision. v1.0 removes nothing.

Where the warning appears:

| Old name used | Where | Warning text |
|---|---|---|
| `mcp-server <command>` for any command except `serve` | stderr, once per process | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | none | The executable name of the server is a stable service label and does not warn on any transport. |
| `config/openpr.toml` found by default discovery | one `warn` log line per process in `api`, `worker`, `mcp-server` and `sylvode` | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `config/openpr.compose.toml` or `config/openpr.compose.mcp.toml` selected by `scripts/start.sh` | stderr, once per file per run | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `OPENPR_*` or `MCP_SERVER_PORT` compose variable read by `scripts/start.sh` | stderr, once per variable per run | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://` MCP resource URI | the `resources/read` result | `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` next to `_meta.canonical_uri`, on every transport |

The example texts show one command, file or variable; the real line names the one you used. Only subcommand names appear in the CLI warning, never argument values. An explicit `--config config/openpr.toml` does not warn. A `sylvode://` read carries no `_meta.deprecation`, the resource body is unchanged, and list endpoints return only `sylvode://` URIs.

A warning never changes standard output or an exit code, and a failure to print a warning never fails the command.

## What was renamed

### Product entry points

| Old name | New name |
|---|---|
| `mcp-server` used as a CLI (`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | `sylvode` with the same commands; standard output and exit codes are identical under both names |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml` (default discovery) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG` (compose variables) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP resource URIs | `sylvode://` |
| `openpr-<target>` release archives | `sylvode-<target>` (the `openpr-<target>` archive contains the same binaries) |
| Repository `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`; GitHub redirects the old URL for clones, fetches and web links, so existing clones keep working. Run `git remote set-url origin https://github.com/sylvode/sylvode.git` to point a clone at the new URL |

The compose variables above are read only by `docker compose` and `scripts/start.sh`: `api`, `worker` and `mcp-server` read no environment variables at all and take every setting from the TOML configuration file. Application settings that older releases took from environment variables, such as the database URL, the JWT secret and the MCP server's API URL, bot token and workspace, are keys of that file now; see the [Configuration Reference](../configuration/).

The Flow commands (`features`, `objects`, `collections`, `records`, `collab`, `deliveries`) exist only under `sylvode`, and `serve` exists only under `mcp-server`.

### Webhook service

| Old name | New name |
|---|---|
| Display name OpenPR Webhook | Sylvode Webhook |
| Executable `openpr-webhook` | `sylvode-webhook` |
| Image `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook` (same digest) |
| Archive `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| Inbound signature header `X-OpenPR-Signature` | `X-Sylvode-Signature` (or `X-Webhook-Signature`) |
| Environment variable `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG` target `openpr_webhook` | `sylvode_webhook` |
| Service `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

Each legacy webhook name writes one deprecation line to stderr per process when it is used. See [Sylvode Webhook](/en/sylvode-webhook/) for details.

### Protocol headers

| Surface | New identifier | Compatibility |
|---|---|---|
| MCP-to-API attribution headers | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | `mcp-server` also sends `X-OpenPR-MCP-Tool` and `X-OpenPR-MCP-Surface` with the same values throughout 1.x, so a new `mcp-server` attributes correctly against an older API; the API accepts either set alone. |
| Attachment package download headers | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | The API also returns `X-OpenPR-Attachment-Count` and `X-OpenPR-Attachment-File-Count` with the same values. |
| Outbound webhook `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | The old token stays in the comment part. See [the behaviour change](#user-agent) below. |

## What stays the same

These are stable identifiers. They are not renamed and there is no plan to remove them:

- The REST API prefix `/api/v1` and its schema identifiers
- MCP tool names and their input and output schemas
- Database, role, table and column names and the migration history, for example the `openpr` database and role
- The plugin ABI: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version` and `openpr-plugin-v1.wit`
- The bot token prefix `opr_`
- The compose service labels `api`, `worker`, `mcp-server` and `frontend`, and the compose network name `openpr-network`
- The `mcp-server serve` service executable
- `OPENPR_TEST_DATABASE_URL`, a development and CI variable
- The webhook repository `https://github.com/sylvode/sylvode`

## Conflict rules

When old and new inputs disagree, Sylvode refuses to guess:

- **Both configuration files present.** If `config/sylvode.toml` and `config/openpr.toml` both exist, startup fails. Pass `--config <path>` to select one explicitly while you keep both.
- **Conflicting compose variables.** If a `SYLVODE_*` variable and its old counterpart are both set to different values, `scripts/start.sh` stops with an error. Equal values are accepted.
- **Conflicting attribution headers.** If the canonical and the legacy header of one field, or repeated occurrences of either, carry different values, the API refuses the request with envelope code `401` instead of picking one.
- **Conflicting webhook signature headers.** Sylvode Webhook refuses a request with `401` when its signature headers carry different signatures, even if one of them is valid.
- **Conflicting safe-mode variables.** Sylvode Webhook refuses to start when `SYLVODE_WEBHOOK_SAFE_MODE` and `OPENPR_WEBHOOK_SAFE_MODE` disagree.

## Behaviour change: webhook User-Agent {#user-agent}

The `User-Agent` header can carry only one value, so it cannot be sent under both names. Outbound webhooks now send:

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

The `request_headers` stored with each delivery record carry the same value.

- Receivers that search for `OpenPR-Webhook/1.0` **anywhere** in the header keep working.
- Receivers that compare the header **exactly** with `OpenPR-Webhook/1.0`, or check that it **starts with** `OpenPR-Webhook/`, stop matching. Update them to accept `Sylvode-Webhook/` before you upgrade the sender.

## Upgrade sequence

1. Back up the database and the existing configuration.
2. Install the new binaries. Existing `mcp-server` invocations and the old configuration file keep working; they now print the deprecation warnings above.
3. Replace `mcp-server <command>` with `sylvode <command>` in scripts. The output and exit codes are identical.
4. Copy the old configuration to the Sylvode file name (for example `config/openpr.toml` to `config/sylvode.toml`), compare the two, then remove or archive the old file before relying on default discovery.
5. Move compose variables to their `SYLVODE_*` names without defining conflicting values. No data-directory or database rename is required.
6. Update webhook receivers that match the `User-Agent` exactly or as a prefix.
7. Read MCP resources through `sylvode://` URIs.

Rolling back to the previous release is safe: it keeps every old name, and it ignores the new headers, the warnings and `_meta.deprecation`.
