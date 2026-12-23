---
title: PRX Overview
description: PRX is a self-evolving AI agent framework written in Rust. 19 channels, 9 LLM providers, 46+ tools, WASM plugins, and a 3-layer self-evolution system.
---
# PRX

**PRX** is a high-performance, self-evolving AI agent runtime written in Rust. It connects large language models to 19 messaging platforms, provides 46+ built-in tools, supports WASM plugin extensions, and autonomously improves its own behavior through a 3-layer self-evolution system.

PRX is designed for developers and teams who need a single, unified agent that works across every messaging platform they use -- from Telegram and Discord to Slack, WhatsApp, Signal, iMessage, DingTalk, Lark, and more -- while maintaining production-grade security, observability, and reliability.

## Why PRX?

Most AI agent frameworks focus on a single integration point or require extensive glue code to connect different services. PRX takes a different approach:

- **One binary, every channel.** A single `prx` binary connects to all 19 messaging platforms simultaneously. No separate bots, no microservice sprawl.
- **Self-evolving.** PRX autonomously refines its memory, prompts, and strategies based on interaction feedback -- with safety rollback at every layer.
- **Rust-first performance.** 177K lines of Rust deliver low latency, minimal memory footprint, and zero-GC pauses. The daemon runs comfortably on a Raspberry Pi.
- **Extensible by design.** WASM plugins, MCP tool integration, and a trait-based architecture make PRX easy to extend without forking.

## Key Features

<div class="vp-features">

- **20+ Messaging Channels** -- Ramflux E2EE bridge (`group.peers`, `@mention`, A2UI surfaces), Telegram, Discord, Slack, WhatsApp, Signal, iMessage, Matrix, Email, Lark, DingTalk, QQ, IRC, Mattermost, Nextcloud Talk, LINQ, Wacli, CLI, and Terminal.

- **10+ LLM Providers** -- Local **Tensvode** (`tv` / `tv-train`), Anthropic Claude, OpenAI, Google Gemini, GitHub Copilot, Ollama, AWS Bedrock, GLM (Zhipu), OpenAI Codex, OpenRouter, plus any OpenAI-compatible endpoint.

- **60+ Built-in Tools & 1M-Context Deferred Loading** -- Autonomous engineering toolchain (`task_plan`, `code_outline`, `git_inspect`, `build_diagnostics`, `code_search`, `find_files`, `sessions_spawn` / `spawn_batch`), shell, browser automation, MCP, and `capability_search` deferred tool discovery for 1M-context efficiency.

- **3-Layer Self-Evolution & Auto-Distill** -- L1 memory, L2 prompt, and L3 strategy evolution alongside hands-free turn-end `auto-distill`, `prx evolution autopilot-tick`, scientific `prx research`, and `prx skydive` edge control.

- **WASM Plugin System** -- Extend PRX with WebAssembly components across 6 plugin worlds: tool, middleware, hook, cron, provider, and storage. Full PDK with 47 host functions.

- **LLM Router** -- Intelligent model selection via heuristic scoring (capability, Elo, cost, latency), KNN semantic routing, and Automix confidence-based escalation.

- **Production Security** -- 4-level autonomy control, policy engine, sandbox isolation (Docker/Firejail/Bubblewrap/Landlock), ChaCha20 secret store, pairing authentication.

- **Observability** -- OpenTelemetry tracing, Prometheus metrics, structured logging, and a built-in web console.

</div>

## Architecture

```mermaid
graph TB
    subgraph Channels["Messaging Channels"]
        TG[Telegram]
        DC[Discord]
        SL[Slack]
        WA[WhatsApp]
        SIG[Signal]
        iM[iMessage]
        MX[Matrix]
        EM[Email]
        LK[Lark]
        DT[DingTalk]
        MORE[+ 9 more]
    end

    subgraph Core["PRX Core"]
        RT[Agent Runtime]
        LOOP[Agent Loop]
        SEC[Security Policy]
        CFG[Config Hot-Reload]
    end

    subgraph Providers["LLM Providers"]
        AN[Anthropic]
        OA[OpenAI]
        GE[Gemini]
        OL[Ollama]
        BR[Bedrock]
        CP[Copilot]
        OR[OpenRouter]
    end

    subgraph Router["LLM Router"]
        HR[Heuristic]
        KNN[KNN Semantic]
        AM[Automix]
    end

    subgraph Tools["46+ Tools"]
        SH[Shell]
        FS[File I/O]
        BW[Browser]
        WS[Web Search]
        GT[Git]
        MCP[MCP]
        SUB[Sub-agents]
        CRON[Cron]
    end

    subgraph Memory["Memory System"]
        MD[Markdown]
        SQ[SQLite]
        PG[PostgreSQL]
        EMB[Embeddings]
    end

    subgraph Evolution["Self-Evolution"]
        L1[L1: Memory]
        L2[L2: Prompt]
        L3[L3: Strategy]
    end

    subgraph Plugins["WASM Plugins"]
        PW[Plugin Worlds]
        PDK[PDK]
    end

    GW[Gateway HTTP/WS]

    Channels --> RT
    RT --> LOOP
    LOOP --> Router
    Router --> Providers
    LOOP --> Tools
    LOOP --> Memory
    LOOP --> Evolution
    LOOP --> Plugins
    RT --> SEC
    RT --> CFG
    GW --> RT
```

## Quick Install

Install the verified prebuilt release binary (recommended):

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | sh
```

Or install via Cargo (the `openprx` crate name is preserved for backward compatibility):

```bash
cargo install openprx
```

Initialize configuration or start chatting immediately:

```bash
# Interactive setup wizard
prx init --interactive

# Or zero-config instant start
prx go --from-env ANTHROPIC_API_KEY
```

See the [Installation Guide](/en/prx/getting-started/installation) for all methods including Docker and building from source.

## Documentation Sections

| Section | Description |
|---------|-------------|
| [Installation](/en/prx/getting-started/installation) | Install PRX on Linux, macOS, or Windows WSL2 |
| [Quick Start](/en/prx/getting-started/quickstart) | Get PRX running in 5 minutes |
| [Initial Setup](/en/prx/getting-started/quickstart#onboarding) | Configure your LLM provider and initial settings (`prx init`) |
| [Channels](/en/prx/channels/) | Connect to Telegram, Discord, Slack, and 16 more platforms |
| [Providers](/en/prx/providers/) | Configure Anthropic, OpenAI, Gemini, Ollama, and more |
| [Tools](/en/prx/tools/) | 46+ built-in tools for shell, browser, git, memory, and more |
| [Self-Evolution](/en/prx/self-evolution/) | L1/L2/L3 autonomous improvement system |
| [Plugins (WASM)](/en/prx/plugins/) | Extend PRX with WebAssembly components |
| [Configuration](/en/prx/config/) | Full config reference and hot-reload |
| [Security](/en/prx/security/) | Policy engine, sandbox, secrets, threat model |
| [CLI Reference](/en/prx/cli/) | Complete command reference for the `prx` binary |

## Project Info

- **License:** MIT OR Apache-2.0
- **Language:** Rust (2024 edition)
- **Repository:** [github.com/sylvode/prx](https://github.com/sylvode/prx)
- **Minimum Rust:** 1.100.1
