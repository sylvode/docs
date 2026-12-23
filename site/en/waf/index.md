---
title: WAF Overview
description: WAF is a high-performance Web Application Firewall built on Pingora. Multi-phase detection pipeline with YAML rules, OWASP CRS, ModSecurity import, CrowdSec integration, WASM plugins, cluster mode, and a Vue 3 admin UI.
---
# WAF

**WAF** (`v0.4.2`) is a production-ready Web Application Firewall proxy built on [Pingora](https://github.com/cloudflare/pingora) (Cloudflare's Rust HTTP proxy library). It combines a 16-phase attack detection pipeline, a Rhai scripting engine, OWASP CRS support, ModSecurity rule import, CrowdSec integration, sandboxed WASM plugins, multi-tenant isolation, and a Vue 3 admin UI into a single deployable binary (`prx-waf`).

::: info Drop-in Upgrade Compatibility
The compiled binary (`prx-waf`), workspace CLI crate (`prx-waf`), systemd unit (`prx-waf.service`), Helm chart name, and environment variable prefixes (`PRXWAF_*`, `PRX_WAF_*`) retain their `prx-waf` identifiers for drop-in upgrade compatibility.
:::

WAF is designed for DevOps engineers, security teams, and platform operators who need a fast, transparent, and extensible WAF -- one that can proxy millions of requests, detect OWASP Top 10 attacks, auto-renew TLS certificates, scale horizontally with cluster mode, and integrate with external threat intelligence feeds -- all without relying on proprietary cloud WAF services.

## Why WAF?

Traditional WAF products are proprietary, expensive, and difficult to customize. WAF takes a different approach:

- **Open and auditable.** Every detection rule, threshold, and scoring mechanism is visible in source code. No hidden data collection, no vendor lock-in.
- **Multi-phase defense.** 16 sequential detection phases ensure that if one check misses an attack, subsequent phases catch it.
- **Rust-first performance.** Built on Pingora, WAF achieves near line-rate throughput with minimal latency overhead on commodity hardware.
- **Extensible by design.** YAML rules, Rhai scripts, WASM plugins, and ModSecurity rule import make WAF easy to adapt to any application stack.

## Key Features

<div class="vp-features">

- **Pingora Reverse Proxy** -- HTTP/1.1, HTTP/2, and HTTP/3 via QUIC (Quinn). Weighted round-robin load balancing across upstream backends.

- **16-Phase Detection Pipeline** -- IP allowlist/blocklist, CC/DDoS rate limiting, scanner detection, bot detection, SQLi, XSS, RCE, directory traversal, custom rules, OWASP CRS, sensitive data detection, anti-hotlinking, and CrowdSec integration.

- **YAML Rule Engine** -- Declarative YAML rules with 11 operators, 12 request fields, paranoia levels 1-4, and hot-reload without downtime.

- **OWASP CRS Support** -- 310+ rules converted from the OWASP ModSecurity Core Rule Set v4, covering SQLi, XSS, RCE, LFI, RFI, scanner detection, and more.

- **CrowdSec Integration** -- Bouncer mode (decision cache from LAPI), AppSec mode (remote HTTP inspection), and log pusher for community threat intelligence.

- **Cluster Mode** -- QUIC-based inter-node communication, Raft-inspired leader election, automatic rule/config/event synchronization, and mTLS certificate management.

- **Vue 3 Admin UI & Auth Hardening** -- JWT authentication with password-hash revocation (`401` on stale tokens after password changes), OIDC sign-in (`/api/auth/oidc/*`), TOTP two-factor authentication (`/api/account/totp/*`), per-site RBAC, real-time WebSocket monitoring, and `Idempotency-Key` payload-hash `409 Conflict` enforcement.

- **Sandboxed WASM Plugins** -- Run WebAssembly plugins on the live request path after mandatory platform checks with site bindings, memory/fuel/epoch limits, and explicit `fail_open` or `fail_closed` policies.

- **Multi-Tenant Isolation & Operations** -- Tenant-scoped data isolation, tenant cache purge (`DELETE /api/cache/tenant/{tenant_id}`), rule pack source management (`GET /api/rule-packs/sources`), unified change operation receipts (`GET /api/operations`, `GET /api/operations/{id}`) with outbox reconciliation, and split liveness (`GET /health`) / readiness (`GET /ready`) probes.

- **SSL/TLS Automation** -- Let's Encrypt via ACME v2 (instant-acme), automatic certificate renewal, per-SNI live certificate reload, and HTTP/3 QUIC support.

</div>

## Architecture

WAF is organized as a 7-crate Cargo workspace:

| Crate | Role |
|-------|------|
| `prx-waf` | Binary: CLI entry point, server bootstrap |
| `gateway` | Pingora proxy, HTTP/3, SSL automation, caching, tunnels |
| `waf-engine` | Detection pipeline, rules engine, checks, plugins, CrowdSec |
| `waf-storage` | PostgreSQL layer (sqlx), migrations, models |
| `waf-api` | Axum REST API, JWT/TOTP auth, WebSocket, static UI |
| `waf-common` | Shared types: RequestCtx, WafDecision, HostConfig, config |
| `waf-cluster` | Cluster consensus, QUIC transport, rule sync, certificate management |

### Request Flow

```mermaid
graph TB
    CLIENT["Client Request"]

    subgraph Proxy["Pingora Listener"]
        LISTEN["TCP / TLS / QUIC"]
    end

    subgraph Pipeline["WAF Detection Pipeline (16 Phases)"]
        P1["Phase 1-4: IP Allowlist/Blocklist"]
        P5["Phase 5: CC/DDoS Rate Limiting"]
        P6["Phase 6: Scanner Detection"]
        P7["Phase 7: Bot Detection"]
        P8["Phase 8: SQL Injection"]
        P9["Phase 9: XSS"]
        P10["Phase 10: RCE / Command Injection"]
        P11["Phase 11: Directory Traversal"]
        P12["Phase 12: Custom Rules (Rhai + JSON DSL)"]
        P13["Phase 13: OWASP CRS"]
        P14["Phase 14: Sensitive Data Detection"]
        P15["Phase 15: Anti-Hotlinking"]
        P16["Phase 16: CrowdSec Bouncer + AppSec"]
    end

    UPSTREAM["Host Router + Upstream<br/>Weighted Round-Robin"]

    CLIENT --> LISTEN
    LISTEN --> P1
    P1 --> P5
    P5 --> P6
    P6 --> P7
    P7 --> P8
    P8 --> P9
    P9 --> P10
    P10 --> P11
    P11 --> P12
    P12 --> P13
    P13 --> P14
    P14 --> P15
    P15 --> P16
    P16 --> UPSTREAM
```

## Quick Install

Prebuilt multi-arch (`linux/amd64`, `linux/arm64`) container images are published to `ghcr.io/sylvode/waf`:

```bash
git clone https://github.com/sylvode/waf
cd waf
cp .env.example .env
# Set JWT_SECRET, MASTER_KEY, POSTGRES_PASSWORD, and PRXWAF_DB_PASSWORD in .env
docker compose up -d          # pulls ghcr.io/sylvode/waf:latest
```

Pin a specific release in production:

```bash
PRX_WAF_VERSION=v0.4.2 docker compose up -d
```

Admin UI: `http://localhost:16827` (Docker Compose maps host `16827` to container `9527`; bare-metal default is `http://localhost:9527`).

See the [Installation Guide](/en/waf/getting-started/installation) for container verification, source builds, and systemd setup.

## Documentation Sections

| Section | Description |
|---------|-------------|
| [Installation](/en/waf/getting-started/installation) | Install WAF via Docker, Cargo, or source build |
| [Quick Start](/en/waf/getting-started/installation#quickstart) | Get WAF protecting your app in 5 minutes |
| [Rule Engine](/en/waf/rules/) | How the YAML rule engine works |
| [YAML Syntax](/en/waf/rules/#yaml-syntax) | Complete YAML rule schema reference |
| [Built-in Rules](/en/waf/rules/#builtin-rules) | OWASP CRS, ModSecurity, CVE patches |
| [Custom Rules](/en/waf/rules/#custom-rules) | Write your own detection rules |
| [Gateway](/en/waf/gateway/) | Pingora reverse proxy overview |
| [Reverse Proxy](/en/waf/gateway/#reverse-proxy) | Backend routing and load balancing |
| [SSL/TLS](/en/waf/gateway/#ssl-tls) | HTTPS, Let's Encrypt, HTTP/3 |
| [Cluster Mode](/en/waf/cluster/) | Multi-node deployment overview |
| [Cluster Deployment](/en/waf/cluster/#deployment) | Step-by-step cluster setup |
| [Admin UI](/en/waf/admin-ui/) | Vue 3 management dashboard |
| [Configuration](/en/waf/configuration/) | Configuration overview |
| [Configuration Reference](/en/waf/configuration/#reference) | Every TOML key documented |
| [CLI Reference](/en/waf/cli/) | All CLI commands and subcommands |
| [Troubleshooting](/en/waf/troubleshooting/) | Common issues and solutions |

## Project Info

- **Version:** `v0.4.2`
- **Binary / Service:** `prx-waf` / `prx-waf.service` (env prefixes `PRXWAF_*`, `PRX_WAF_*`)
- **Container Image:** `ghcr.io/sylvode/waf`
- **License:** MIT OR Apache-2.0
- **Language:** Rust (2024 edition)
- **Repository:** [github.com/sylvode/waf](https://github.com/sylvode/waf)
- **Minimum Rust:** 1.95
- **Admin UI:** Vue 3 + Tailwind CSS
- **Database:** PostgreSQL 16+
