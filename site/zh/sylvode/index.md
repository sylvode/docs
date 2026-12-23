---
title: Sylvode 概览
description: Sylvode 是开源项目管理平台，内置治理中心、通用业务表单、WASM 插件、协作式 Flow 页面以及面向 AI 代理的 MCP 服务器。使用 Rust (Axum + SeaORM)、SvelteKit 和 PostgreSQL 构建。
---
# Sylvode

> Sylvode 原名 OpenPR。改名项和兼容窗口请参阅[从 OpenPR 迁移](/zh/sylvode/getting-started/installation#migrating-from-openpr)。

**Sylvode** 是一个开源、可自托管的项目管理平台，专为需要透明治理、AI 辅助工作流和完全掌控项目数据的团队而设计。它把 Issue 跟踪、Sprint、看板和治理中心——提案、投票、信任分、否决与升级——与通用业务表单引擎、WASM 插件以及 Flow（由页面、导航器和 Collection 组成的协作空间）整合在一起。

后端使用 **Rust**（Axum + SeaORM）编写，前端使用 **SvelteKit**，数据存放在 **PostgreSQL** 中。Sylvode 在 `/api/v1` 下提供 REST API，并内置 MCP 服务器，提供 189 个工具和三种传输方式（HTTP、stdio、SSE），让 Claude、Codex、Cursor 等 AI 助手可以直接在其中工作。

## 为什么选择 Sylvode？

- **可自托管、可审计。** 项目数据保留在你自己的基础设施上，治理操作会写入审计日志。
- **治理内置。** 提案、投票规则、决策记录、信任分、否决、升级、申诉和影响评审都是带有 REST 端点的核心模块。
- **AI 原生。** 工作区 Bot Token、AI 参与者、AI 任务分派和 MCP 服务器让代理与人读写同一份数据，且每次 Bot 调用都归属到发起调用的那个 Bot。
- **单一配置文件。** `api`、`worker` 和 `mcp-server` 三个二进制从 TOML 文件读取全部设置，不读取任何环境变量。

## 核心功能

| 类别 | 功能 |
|----------|----------|
| **项目管理** | 工作区、项目、Issue（工作项）、看板、Sprint、标签、评论、文件上传、活动流、通知、搜索 |
| **治理** | 提案、投票规则、决策记录、否决与升级、信任分与申诉、提案模板、影响评审、审计日志 |
| **业务数据** | 通用表单 v2（`sv.field_contract.v2`，共 44 种字段类型，含 12 种行业字段与加密 `secret` 字段）、记录、视图、权限与 `typed_json` 导出；9 个内置 `v2.0.0` `sv.industry.v1` 行业包；WASM 插件与官方插件索引（`sylvode/plugins`） |
| **Flow** | 协作式页面、导航器和带记录的 Collection，按工作区启用 |
| **AI 集成** | 工作区 Bot Token（`opr_` 前缀）、AI 参与者、AI 任务、`sylvode-runner`、MCP 服务器（189 个工具，3 种传输方式）、HMAC 签名的 Webhook |
| **认证** | JWT 访问令牌与刷新令牌、Bot Token、系统角色（`admin`、`user`）、工作区角色（`owner`、`admin`、`member`） |
| **部署** | Docker Compose 或 Podman、PostgreSQL 16、前端之前可使用任意反向代理 |

## 架构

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

图中端口是随附的 `docker-compose.yml` 默认在 `127.0.0.1` 上发布的主机端口。`sylvode` CLI 的 Flow 命令直接调用 API，工作区命令则经由 MCP 工具层调用。

## 技术栈

| 层级 | 技术 |
|-------|-----------|
| **后端** | Rust（2024 edition）、Axum、SeaORM、PostgreSQL 16 |
| **前端** | SvelteKit 2、Svelte 5、Tailwind CSS 4，使用 Bun 构建 |
| **MCP** | 基于 HTTP、stdio 和 SSE 的 JSON-RPC 2.0 |
| **认证** | JWT（访问 + 刷新）和工作区 Bot Token（`opr_`） |
| **部署** | Docker Compose 或 Podman，前端镜像内置 nginx |

## 快速开始

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh` 首次运行时会生成配置文件，构建 release 二进制，并用 `docker compose` 启动整套服务。当它报告所有服务均有响应后，各服务发布在：

- 前端：`http://localhost:3000`
- API：`http://localhost:8081`
- MCP 服务器：`http://localhost:8090`

Web 界面没有注册页面。第一个账号（会成为系统管理员）需要按[快速上手](/zh/sylvode/getting-started/installation#quickstart)中的方法通过 API 创建。

所有部署方式请参阅[安装指南](/zh/sylvode/getting-started/installation)。

## 文档目录

| 章节 | 说明 |
|---------|-------------|
| [安装](/zh/sylvode/getting-started/installation) | Docker Compose、Podman 和源码构建 |
| [快速上手](/zh/sylvode/getting-started/installation#quickstart) | 首个管理员、工作区、项目和 Issue |
| [从 OpenPR 迁移](/zh/sylvode/getting-started/installation#migrating-from-openpr) | 改名项、兼容窗口与升级步骤 |
| [工作区管理](/zh/sylvode/workspace/) | 工作区、项目、成员和 Bot Token |
| [Issue 与跟踪](/zh/sylvode/issues/) | Issue、工作流状态、Sprint 和标签 |
| [治理中心](/zh/sylvode/governance/) | 提案、投票、决策和信任分 |
| [REST API](/zh/sylvode/api/) | 认证、端点和响应格式 |
| [MCP 服务器](/zh/sylvode/mcp-server/) | 传输方式、认证、工具和资源 |
| [CLI](/zh/sylvode/cli/) | `sylvode` 命令行工具 |
| [配置参考](/zh/sylvode/configuration/) | TOML 配置文件 |
| [部署](/zh/sylvode/deployment/#docker) | Docker 和生产环境部署 |
| [故障排除](/zh/sylvode/troubleshooting/) | 常见问题与解决方案 |

## 相关项目

| 仓库 | 说明 |
|------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Sylvode 核心平台（本项目） |
| [plugins](https://github.com/sylvode/plugins) | Sylvode 官方公开插件索引 |
| [prx](https://github.com/sylvode/prx) | AI 智能体运行时 |
| [memory](https://github.com/sylvode/memory) | 面向编码代理的本地优先 MCP 记忆 |

## 项目信息

- **许可证：** MIT OR Apache-2.0
- **语言：** Rust（2024 edition）
- **仓库：** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Rust 工具链：** 由 `rust-toolchain.toml` 固定为 1.100.1
- **前端：** SvelteKit，使用 Bun 构建
