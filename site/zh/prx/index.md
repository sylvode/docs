---
title: PRX 概述
description: PRX 是一个用 Rust 编写的自进化 AI 助手框架，支持 19 个消息渠道、9 个 LLM 提供商、46+ 工具、WASM 插件和三层自进化系统。
---
# PRX — 自进化 AI 助手框架

PRX 是一个用 Rust 从零构建的 **自进化 AI 助手框架**（177K LOC），旨在成为你跨所有通讯平台的统一 AI 助手基座。它不只是一个聊天机器人 —— 它是一个完整的 Agent 运行时，能够自主学习、记忆、推理、行动，并随着使用不断进化。

## 为什么选择 PRX

现有的 AI 助手方案普遍面临三个问题：

1. **平台碎片化** — 每个聊天平台都要写一套 bot，逻辑分散、维护成本高
2. **能力封闭** — 大多数方案只是 LLM 的薄封装，无法扩展工具、记忆和行为
3. **静态不进化** — 部署后行为固定，无法根据用户反馈和使用模式自我改进

PRX 通过统一的 Agent 架构、插件化设计和三层自进化系统解决了这些问题。

## 核心特性

### 20+ 消息渠道与 Ramflux 端到端加密

一次配置，覆盖 Ramflux E2EE（支持 `group.peers` 成员名册、`@mention` 协作与 A2UI 富交互表面）、Telegram、Discord、Slack、WhatsApp、Signal、iMessage、Matrix、飞书、钉钉、邮件、IRC、Mattermost、Wacli 等渠道。

### 10+ LLM 提供商与本地 Tensvode

内置 **Tensvode** 本地纯 Rust 推理后端（`--provider tensvode`）、Anthropic (Claude)、OpenAI、Google Gemini、GitHub Copilot、Ollama、AWS Bedrock、GLM（智谱）、OpenAI Codex、OpenRouter，以及任意 OpenAI 兼容端点，并通过 LLM 路由器自动选择最优模型。

### 60+ 内置工具与 1M 上下文延迟加载

提供自主工程工具链（`task_plan`、`code_outline`、`git_inspect`、`build_diagnostics`、`code_search`、`find_files`、`sessions_spawn` / `spawn_batch`）、Shell、浏览器自动化、MCP 集成，以及面向 1M 上下文的 `capability_search` 按需工具发现机制。

### 三层自进化、Auto-Distill 与科研/边缘控制

- **L1 记忆 / L2 提示词 / L3 策略进化** — 带安全边界与自动回滚
- **回合结束 `auto-distill` 与 `autopilot-tick`** — 自动脱敏沉淀运维经验与失败教训，并执行留出集回归门禁
- **`prx research` 与 `prx skydive`** — 支持预注册科研流水线（含 `tv.tune.event.v1`）与 `tv-tcp/v1` / `aura-companion/v1` 边缘控制桥接

### WASM 插件系统

基于 WebAssembly Component Model 的插件架构，支持 6 种插件类型（工具/中间件/钩子/定时/提供商/存储），47 个宿主函数，完整的 PDK 开发套件。

### 生产级安全

策略引擎、4 种沙箱后端（Docker/Firejail/Bubblewrap/Landlock）、ChaCha20 加密密钥存储、配对认证、速率限制、4 级安全自治模式。

## 架构总览

```mermaid
graph TB
    subgraph 消息渠道
        TG[Telegram]
        DC[Discord]
        SL[Slack]
        WA[WhatsApp]
        MX[Matrix]
        FS[飞书]
        DD[钉钉]
        MORE[...共 19 个]
    end

    subgraph 网关层
        GW[Gateway — Axum HTTP/WS]
        MW[中间件链]
    end

    subgraph Agent 运行时
        LOOP[Agent 循环]
        TOOLS[工具集 — 46+]
        MEM[记忆系统]
        SUB[子代理]
    end

    subgraph LLM 层
        ROUTER[LLM 路由器]
        AN[Anthropic]
        OA[OpenAI]
        GE[Gemini]
        OL[Ollama]
        MORE_LLM[...共 9 个]
    end

    subgraph 进化引擎
        L1[L1 记忆进化]
        L2[L2 提示词进化]
        L3[L3 策略进化]
    end

    subgraph 扩展
        WASM[WASM 插件]
        MCP[MCP 服务器]
        CRON[定时调度 Xin]
    end

    TG & DC & SL & WA & MX & FS & DD & MORE --> GW
    GW --> MW --> LOOP
    LOOP --> TOOLS
    LOOP --> MEM
    LOOP --> SUB
    LOOP --> ROUTER
    ROUTER --> AN & OA & GE & OL & MORE_LLM
    LOOP --> L1 & L2 & L3
    LOOP --> WASM & MCP & CRON
```

## 快速安装

```bash
# 下载校验后的预编译发布二进制（推荐）
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | sh

# 或通过 Cargo 安装（crate 名保留为 openprx 以保证向后兼容）
cargo install openprx

# 验证
prx --version
```

安装完成后，运行初始化向导或零配置即时启动：

```bash
# 交互式初始化
prx init --interactive

# 或零配置直接对话
prx go --from-env ANTHROPIC_API_KEY
```

详细安装步骤请参阅 [安装指南](/zh/prx/getting-started/installation)。

## 文档导航

| 章节 | 说明 |
|------|------|
| [安装](/zh/prx/getting-started/installation) | 多种安装方式、平台说明 |
| [快速开始](/zh/prx/getting-started/quickstart) | 5 分钟从零到对话 |
| [初始化配置](/zh/prx/getting-started/quickstart#onboarding) | `prx init` 详解 |
| [消息渠道](/zh/prx/channels/) | 19 个渠道的配置与使用 |
| [LLM 提供商](/zh/prx/providers/) | 9 个提供商的接入方式 |
| [工具](/zh/prx/tools/) | 46+ 内置工具文档 |
| [记忆系统](/zh/prx/memory/) | 4 种存储后端与向量搜索 |
| [自进化](/zh/prx/self-evolution/) | L1/L2/L3 三层自进化系统 |
| [插件 (WASM)](/zh/prx/plugins/) | WebAssembly 插件开发指南 |
| [安全](/zh/prx/security/) | 策略引擎、沙箱、密钥管理 |
| [配置参考](/zh/prx/config/) | 完整配置项说明 |
| [CLI 参考](/zh/prx/cli/) | 所有命令行命令详解 |

## 项目信息

- **语言**: Rust `1.100.1+` (2024 edition)
- **许可证**: MIT OR Apache-2.0 双许可
- **仓库**: [github.com/sylvode/prx](https://github.com/sylvode/prx)
- **组织**: [Sylvode](https://github.com/sylvode)
