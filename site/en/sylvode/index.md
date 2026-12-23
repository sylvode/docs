---
title: Sylvode Overview
description: Sylvode is an open-source project management platform with built-in governance, universal business forms, WASM plugins, collaborative Flow pages, and an MCP server for AI agents. Built with Rust (Axum + SeaORM), SvelteKit, and PostgreSQL.
---
# Sylvode

> Sylvode was formerly named OpenPR. See [Migrating from OpenPR](/en/sylvode/getting-started/installation#migrating-from-openpr) for the renamed names and the compatibility window.

**Sylvode** is an open-source, self-hosted project management platform for teams that want transparent governance, AI-assisted workflows, and full control over their project data. It combines issue tracking, sprints, a kanban board, and a governance center -- proposals, voting, trust scores, veto and escalation -- with a universal business-form engine, WASM plugins, and Flow, a collaborative space of pages, navigators and Collections.

The backend is written in **Rust** (Axum + SeaORM), the frontend in **SvelteKit**, and data lives in **PostgreSQL**. Sylvode exposes a REST API under `/api/v1` and a built-in MCP server with 189 tools over three transports (HTTP, stdio, SSE), so AI assistants such as Claude, Codex or Cursor can work in it directly.

## Why Sylvode?

- **Self-hosted and auditable.** Your project data stays on your infrastructure, and governance actions are written to an audit log.
- **Governance built in.** Proposals, voting rules, decision records, trust scores, vetoes, escalations, appeals and impact reviews are core modules with REST endpoints.
- **AI-native.** Workspace bot tokens, AI participants, AI task dispatch and an MCP server let agents read and write the same data as people, and every bot call is attributed to the bot that made it.
- **One configuration file.** The `api`, `worker` and `mcp-server` binaries read every setting from a TOML file and no environment variables.

## Key Features

| Category | Features |
|----------|----------|
| **Project management** | Workspaces, projects, issues (work items), kanban board, sprints, labels, comments, file uploads, activity feed, notifications, search |
| **Governance** | Proposals, voting rules, decision records, veto and escalation, trust scores and appeals, proposal templates, impact reviews, audit logs |
| **Business data** | Universal Forms v2 (`sv.field_contract.v2`, 44 field types including 12 industry types and encrypted `secret` fields), records, views, permissions, `typed_json` export; 9 built-in `v2.0.0` `sv.industry.v1` packages; WASM plugins & public plugin index (`sylvode/plugins`) |
| **Flow** | Collaborative pages, navigators and Collections with records, enabled per workspace |
| **AI integration** | Workspace bot tokens (`opr_` prefix), AI participants, AI tasks, `sylvode-runner`, MCP server (189 tools, 3 transports), HMAC-signed webhooks |
| **Authentication** | JWT access and refresh tokens, bot tokens, system roles (`admin`, `user`), workspace roles (`owner`, `admin`, `member`) |
| **Deployment** | Docker Compose or Podman, PostgreSQL 16, any reverse proxy in front of the frontend |

## Architecture

```mermaid
graph TB
    subgraph Client["Clients"]
        BROWSER["Browser"]
        AI["AI assistants<br/>Claude / Codex / Cursor"]
        CLI["sylvode CLI / scripts"]
    end

    subgraph Frontend["frontend (published :3000)"]
        SVELTE["SvelteKit SPA on nginx<br/>proxies /api to the API"]
    end

    subgraph Backend["Backend services"]
        API["api (published :8081)<br/>Rust · Axum · SeaORM"]
        MCP["mcp-server (published :8090)<br/>HTTP · stdio · SSE"]
        WORKER["worker<br/>background pipelines"]
    end

    subgraph Data["Data"]
        PG["PostgreSQL 16"]
        FS["Upload storage<br/>local directory or S3"]
    end

    BROWSER --> SVELTE
    AI --> MCP
    CLI --> API

    SVELTE --> API
    MCP --> API
    WORKER --> PG

    API --> PG
    API --> FS
```

The ports shown are the host ports the bundled `docker-compose.yml` publishes on `127.0.0.1` by default. The `sylvode` CLI talks to the API directly for its Flow commands and through the MCP tool layer for its workspace commands.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Rust (edition 2024), Axum, SeaORM, PostgreSQL 16 |
| **Frontend** | SvelteKit 2, Svelte 5, Tailwind CSS 4, built with Bun |
| **MCP** | JSON-RPC 2.0 over HTTP, stdio and SSE |
| **Auth** | JWT (access + refresh) and workspace bot tokens (`opr_`) |
| **Deployment** | Docker Compose or Podman, nginx in the frontend image |

## Quick Start

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh` generates the configuration files on first run, builds the release binaries and starts the stack with `docker compose`. Once it reports that all services answer, they are published at:

- Frontend: `http://localhost:3000`
- API: `http://localhost:8081`
- MCP server: `http://localhost:8090`

The web UI has no sign-up page. Create the first account, which becomes the system administrator, with the API as shown in the [Quick Start](/en/sylvode/getting-started/installation#quickstart).

See the [Installation Guide](/en/sylvode/getting-started/installation) for all deployment methods.

## Documentation Sections

| Section | Description |
|---------|-------------|
| [Installation](/en/sylvode/getting-started/installation) | Docker Compose, Podman and source builds |
| [Quick Start](/en/sylvode/getting-started/installation#quickstart) | First admin, workspace, project and issues |
| [Migrating from OpenPR](/en/sylvode/getting-started/installation#migrating-from-openpr) | Renamed names, compatibility window and upgrade steps |
| [Workspace Management](/en/sylvode/workspace/) | Workspaces, projects, members and bot tokens |
| [Issues & Tracking](/en/sylvode/issues/) | Issues, workflow states, sprints and labels |
| [Governance Center](/en/sylvode/governance/) | Proposals, voting, decisions and trust scores |
| [REST API](/en/sylvode/api/) | Authentication, endpoints and response format |
| [MCP Server](/en/sylvode/mcp-server/) | Transports, authentication, tools and resources |
| [CLI](/en/sylvode/cli/) | The `sylvode` command-line tool |
| [Configuration](/en/sylvode/configuration/) | The TOML configuration file |
| [Deployment](/en/sylvode/deployment/#docker) | Docker and production deployment |
| [Troubleshooting](/en/sylvode/troubleshooting/) | Common issues and solutions |

## Related Projects

| Repository | Description |
|------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Sylvode core platform (this project) |
| [plugins](https://github.com/sylvode/plugins) | Official Sylvode public plugin index |
| [prx](https://github.com/sylvode/prx) | AI agent runtime |
| [memory](https://github.com/sylvode/memory) | Local-first MCP memory for coding agents |

## Project Info

- **License:** MIT OR Apache-2.0
- **Language:** Rust (edition 2024)
- **Repository:** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Rust toolchain:** pinned to 1.100.1 by `rust-toolchain.toml`
- **Frontend:** SvelteKit, built with Bun
