---
title: CLI Reference
description: The sylvode command-line tool -- Flow commands and workspace commands, global options, configuration, output formats and exit codes -- and the legacy mcp-server CLI names.
---
# CLI Reference

`sylvode` is the Sylvode command-line tool. It carries two families of commands:

- **Flow commands** -- `features`, `objects`, `collections`, `records`, `collab`, `deliveries` -- for Flow objects, Collections, records and collaboration diagnostics.
- **Workspace commands** -- `projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `forms`, `industry`, `tools` (11 command groups) -- for projects, issues, Universal Forms v2, industry actions and the rest of the workspace.

Every command connects to a running Sylvode API; the CLI keeps no local state. `sylvode` has no `serve`, `doctor`, or `service` command: those live on `mcp-server` (see [MCP Server](#mcp-server-operations) and [MCP Server](/en/sylvode/mcp-server/)).

## Installation

`sylvode` is a binary of the `mcp-server` package in the Sylvode repository:

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release` builds it together with the other binaries.

## Configuration

`sylvode` reads the `[mcp]` section of a Sylvode configuration file and no environment variables:

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

The file is `config/sylvode.toml` relative to the working directory unless `--config` names another one. A legacy `config/openpr.toml` is used when the new file is absent, with a deprecation warning on stderr; if both exist, the command fails until `--config` selects one.

The CLI presents its token through the `cli` transport, and a bot token only works on the transport surface it was created for. Create the token with `POST /api/v1/workspaces/{workspace_id}/bots` and `"transport_surface": "cli"`; see [Bot Tokens](/en/sylvode/workspace/#bot-tokens).

## Global Options

| Option | Description | Default |
|--------|-------------|---------|
| `--config <PATH>` | Configuration file | `config/sylvode.toml` (legacy `config/openpr.toml` fallback) |
| `--format <FORMAT>` | `json` (the stable machine contract) or `table` (a human display) | `json` |
| `--api-url <API_URL>` | Overrides `mcp.api_url` | -- |
| `--bot-token <BOT_TOKEN>` | Overrides `mcp.bot_token` | -- |

The workspace commands also accept `--workspace-id <WORKSPACE_ID>`, which overrides `mcp.workspace_id`. Prefer the configuration file for the token: a value passed in `argv` is readable by other local processes.

Run `sylvode <COMMAND> --help` for the options of a command. `sylvode` has no `--version` option.

## Output and Exit Codes

The two families keep different output conventions:

| | Flow commands | Workspace commands |
|---|---|---|
| `--format json` output | A compact `sylvode.cli.v1` envelope with `schema_version`, `ok`, `command`, `data` or `error`, and `request_id` | The tool's text as returned through the MCP tool layer (the pretty-printed API envelope), without a `sylvode.cli.v1` wrapper |
| Failure | Failure envelope on stdout | Message on stderr, stdout empty |
| Exit codes | The full table below | `0` success, `1` failure, `2` invalid arguments |
| Workspace selection | Per-command `--workspace <ID>` where a command needs one | Global `--workspace-id`, defaulting to `mcp.workspace_id` |
| Request path | REST API directly | Through the MCP tool layer, including its project policy checks and tool audit |

A Flow success and failure look like this:

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Flow command exit codes:

| Code | Meaning |
|-----:|---------|
| 0 | Success |
| 2 | Invalid local arguments, JSON or file; no request was sent |
| 3 | Not authenticated |
| 4 | Forbidden, or the feature or policy is disabled |
| 5 | Not found |
| 6 | Stale or conflicting state; read again and retry |
| 7 | Invalid protocol or remote payload |
| 8 | Quota, rate, size or complexity limit |
| 9 | Temporary failure (draining, network, contention); safe to retry |
| 10 | A verify or integrity command ran and found an inconsistency |
| 11 | Permanent server-side rejection; retrying does not help |

## Workspace Commands

| Command | Synopsis |
|---------|----------|
| `projects list` | List all projects in the workspace |
| `projects get <ID>` | Get a project by UUID |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | Create a project. The key may contain only uppercase letters and digits |
| `work-items list --project <PROJECT> [--state <STATE>]` | List work items in a project |
| `work-items get <ID>` | Get a work item by UUID or identifier (for example `PRX-42`) |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | Create a work item. `--state` defaults to `backlog`, `--priority` to `medium` |
| `work-items search --query <QUERY>` | Search work items |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | Update a work item |
| `comments list --work-item <WORK_ITEM>` | List comments on a work item |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | Create a comment |
| `labels list [--project <PROJECT>]` | List workspace labels, or the labels of one project |
| `sprints list --project <PROJECT>` | List sprints of a project |
| `search <QUERY>` | Global workspace search |
| `files upload --file <FILE>` | Upload a file from disk |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | List metadata-only bot operation records, newest first (`--limit` defaults to 50) |
| `forms types [--contract 1\|2] [--json]` | Fetch the Universal Forms field-type catalog (32 legacy types on contract 1, 44 types on contract 2) |
| `forms options --form-id <ID> [--field-id <FID>] [-q <QUERY>] [--parent-id <PID>] [--cursor <N>] [--limit <N>] [--contract 1\|2] [--input <PATH\|->] [--json]` | Query paginated selectable options for a form field |
| `forms records validate --form-id <ID> [--contract 1\|2] [--input <PATH\|->] [--require-valid] [--json]` | Dry-run validate form record values without writing |
| `forms records query --form-id <ID> [--contract 2] [--input <PATH\|->] [--json]` | Run a contract v2 typed filter, sort, `group_by`, and metrics query |
| `industry describe --project-id <ID> [--form-id <FID>] [--json]` | Describe enabled industry profiles and closed-set actions for a project |
| `industry preview --project-id <ID> [--input <PATH\|->] [--json]` | Preview a closed-set industry action and obtain a bound `preview_digest` |
| `industry request --project-id <ID> [--input <PATH\|->] [--json]` | Request execution or approval of a closed-set industry action |
| `industry install-preview [--workspace-id <ID>] [--input <PATH\|->] [--json]` | Preview installing a signed package into a workspace or project scope |
| `industry install-request [--workspace-id <ID>] [--input <PATH\|->] [--json]` | Submit a package installation request for human admin approval |
| `industry upgrade-request [--installation-id <ID>] [--input <PATH\|->] [--json]` | Request a new generation upgrade for an existing package installation |
| `tools call --name <NAME> [--args-json <JSON>]` | Call any MCP tool by name with a JSON object of arguments (default `{}`) |

`tools call` reaches every MCP tool, so it covers anything that has no dedicated subcommand. It goes through the same schema validation, policy and audit as any other tool call.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode forms types --contract 2 --json
sylvode forms options --form-id <form-uuid> --field-id <field-id>
sylvode industry describe --project-id <project-uuid>
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Flow Commands

Commands that change state take a required `--idempotency-key`; repeating a command with the same key replays the original result instead of applying it twice.

| Command | Synopsis |
|---------|----------|
| `features flow get` | `--workspace <ID>`; read `flow_enabled`, `default_member_level` and `authz_epoch` |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`; workspace admin only |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`; create a page, navigator or Collection |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`: `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`: `--kind <TYPE>`; `unlink`: `--relation <ID>`; both `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`: `--target-type <TYPE> --target <ID> [--display-file <FILE>]`; `unreference`: `--reference <ID>`; both `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`: `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`: `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`: `--collection <ID>`; both `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`; workspace health, lag and integrity summaries |
| `collab inspect <ID>` | Document metadata for one object; never raw bytes |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` or `--execute`, `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`; history-bearing package of one object |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

The `--help` output of each command is the authoritative list of its arguments.

## `mcp-server` Operations {#mcp-server-operations}

In addition to `mcp-server serve`, the `mcp-server` binary provides two host-side operational commands:

| Command | Synopsis |
|---------|----------|
| `mcp-server doctor [--json] [--cli <CLI>...] [--as-service]` | Check configuration, `tmux`, registered agent CLIs, runner availability, and API reachability |
| `mcp-server service install [--transport http\|sse] [--working-dir <DIR>] [--name <INST>] [--scope user\|system] [--user <USER>] [--no-start] [--dry-run]` | Render, enable, and start an OS-native service (`systemd` on Linux, `launchd` on macOS) |
| `mcp-server service uninstall\|start\|stop\|restart\|status [--name <INST>] [--scope user\|system]` | Manage the installed OS service |
| `mcp-server service logs [--name <INST>] [--scope user\|system] [-f] [-n <LINES>]` | Inspect or follow service logs |

## Legacy `mcp-server` CLI

The `mcp-server` executable still accepts the eleven workspace commands -- the same command definitions and handlers as `sylvode`, with byte-identical standard output and exit codes -- and prints one deprecation line on stderr per process:

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve`, `mcp-server doctor`, and `mcp-server service` do not warn. The Flow commands exist only under `sylvode`. The legacy CLI names are not removed before Sylvode v2.0; see [Migrating from OpenPR](/en/sylvode/getting-started/installation#migrating-from-openpr).

## Scripting Example

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## See Also

- [MCP Server](/en/sylvode/mcp-server/) -- The MCP tools the workspace commands call
- [Configuration](/en/sylvode/configuration/) -- The `[mcp]` section
- [API Reference](/en/sylvode/api/) -- REST API
