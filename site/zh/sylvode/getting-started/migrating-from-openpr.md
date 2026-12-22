---
title: 从 OpenPR 迁移
description: Sylvode 原名 OpenPR。本页列出所有改名项、保持不变的名称、弃用警告、冲突规则以及升级顺序。
---

# 从 OpenPR 迁移

Sylvode 原名 **OpenPR**。产品本身、命令行工具、配置文件、compose 变量、MCP 资源 URI、发布归档、协议请求头以及配套的 Webhook 服务现在都使用 Sylvode 名称。你的数据不需要迁移：REST API、MCP 工具名、数据库对象和插件 ABI 保留原有标识，也不需要重命名数据库或数据目录。

## 兼容窗口

- 下文列出的所有旧名称在**整个 1.x 系列中继续可用**，与对应的新名称走同一条代码路径。
- 自 **v1.0** 起，使用旧名称会产生**弃用警告**，警告中写明旧名称、替代名称和最早移除版本。
- 旧名称的移除**不早于 v2.0**，并且必须另有一份获得通过的移除决策。v1.0 不移除任何名称。

警告出现的位置：

| 使用的旧名称 | 位置 | 警告文本 |
|---|---|---|
| 除 `serve` 以外的任意 `mcp-server <command>` | stderr，每个进程一次 | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | 无 | 服务器的可执行名是稳定的服务标签，在任何传输方式下都不告警。 |
| 默认发现到 `config/openpr.toml` | `api`、`worker`、`mcp-server` 和 `sylvode` 中每个进程一行 `warn` 日志 | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh` 选用了 `config/openpr.compose.toml` 或 `config/openpr.compose.mcp.toml` | stderr，每次运行每个文件一次 | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh` 读到 `OPENPR_*` 或 `MCP_SERVER_PORT` compose 变量 | stderr，每次运行每个变量一次 | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://` MCP 资源 URI | `resources/read` 的结果 | 在 `_meta.canonical_uri` 旁附带 `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}`，所有传输方式均如此 |

示例文本只展示了某一个命令、文件或变量；实际输出的那一行会写出你所用的那个。CLI 警告中只出现子命令名，从不出现参数值。显式传入 `--config config/openpr.toml` 不告警。读取 `sylvode://` 时不带 `_meta.deprecation`，资源正文不变，list 端点只返回 `sylvode://` URI。

警告从不改变标准输出或退出码，警告打印失败也不会导致命令失败。

## 改名项

### 产品入口

| 旧名称 | 新名称 |
|---|---|
| 作为 CLI 使用的 `mcp-server`（`projects`、`work-items`、`comments`、`labels`、`sprints`、`search`、`files`、`operation-logs`、`tools`） | 提供相同命令的 `sylvode`；两个名称下的标准输出和退出码完全一致 |
| `config/openpr.toml`、`config/openpr.compose.toml`、`config/openpr.compose.mcp.toml`（默认发现） | `config/sylvode.toml`、`config/sylvode.compose.toml`、`config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`、`OPENPR_API_PORT`、`OPENPR_FRONTEND_PORT`、`MCP_SERVER_PORT`、`OPENPR_RUNTIME_BASE`、`OPENPR_FRONTEND_DOCKERFILE`、`OPENPR_WEBHOOK_PORT`、`OPENPR_WEBHOOK_IMAGE`、`OPENPR_WEBHOOK_CONFIG`（compose 变量） | `SYLVODE_BIND_HOST`、`SYLVODE_API_PORT`、`SYLVODE_FRONTEND_PORT`、`SYLVODE_MCP_PORT`、`SYLVODE_RUNTIME_BASE`、`SYLVODE_FRONTEND_DOCKERFILE`、`SYLVODE_WEBHOOK_PORT`、`SYLVODE_WEBHOOK_IMAGE`、`SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP 资源 URI | `sylvode://` |
| `openpr-<target>` 发布归档 | `sylvode-<target>`（`openpr-<target>` 归档包含相同的二进制） |
| 仓库 `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`；GitHub 会为克隆、拉取和网页链接重定向旧 URL，因此现有克隆可以继续使用。运行 `git remote set-url origin https://github.com/sylvode/sylvode.git` 将克隆指向新 URL |

上述 compose 变量只由 `docker compose` 和 `scripts/start.sh` 读取：`api`、`worker` 和 `mcp-server` 完全不读取环境变量，所有设置都来自 TOML 配置文件。旧版本从环境变量读取的应用设置，例如数据库 URL、JWT 密钥以及 MCP 服务器的 API URL、Bot Token 和工作区，现在都是该文件中的键；参见[配置参考](../configuration/)。

Flow 命令（`features`、`objects`、`collections`、`records`、`collab`、`deliveries`）只存在于 `sylvode` 下，`serve` 只存在于 `mcp-server` 下。

### Webhook 服务

| 旧名称 | 新名称 |
|---|---|
| 显示名称 OpenPR Webhook | Sylvode Webhook |
| 可执行文件 `openpr-webhook` | `sylvode-webhook` |
| 镜像 `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook`（摘要相同） |
| 归档 `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| 入站签名请求头 `X-OpenPR-Signature` | `X-Sylvode-Signature`（或 `X-Webhook-Signature`） |
| 环境变量 `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG` target `openpr_webhook` | `sylvode_webhook` |
| 服务 `openpr-webhook.service` / launch agent `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

每个旧的 Webhook 名称在被使用时，每个进程会向 stderr 写一行弃用提示。详情参见 [Sylvode Webhook](/zh/sylvode-webhook/)。

### 协议请求头

| 位置 | 新标识 | 兼容方式 |
|---|---|---|
| MCP 到 API 的归因请求头 | `X-Sylvode-MCP-Tool`、`X-Sylvode-MCP-Surface` | 整个 1.x 期间 `mcp-server` 还会同时发送值相同的 `X-OpenPR-MCP-Tool` 和 `X-OpenPR-MCP-Surface`，因此新版 `mcp-server` 对接旧版 API 时也能正确归因；API 单独接受任意一套。 |
| 附件包下载响应头 | `X-Sylvode-Attachment-Count`、`X-Sylvode-Attachment-File-Count` | API 还会同时返回值相同的 `X-OpenPR-Attachment-Count` 和 `X-OpenPR-Attachment-File-Count`。 |
| 出站 Webhook 的 `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | 旧标记保留在注释部分。见下文的[行为变化](#user-agent)。 |

## 保持不变的名称

以下是稳定标识，不改名，也没有移除计划：

- REST API 前缀 `/api/v1` 及其 schema 标识
- MCP 工具名及其输入输出 schema
- 数据库、角色、表、列名称以及迁移历史，例如名为 `openpr` 的数据库和角色
- 插件 ABI：`openpr_alloc`、`openpr_invoke`、`openpr_plugin_abi_version` 和 `openpr-plugin-v1.wit`
- Bot Token 前缀 `opr_`
- compose 服务标签 `api`、`worker`、`mcp-server` 和 `frontend`，以及 compose 网络名 `openpr-network`
- 服务可执行文件 `mcp-server serve`
- 开发与 CI 变量 `OPENPR_TEST_DATABASE_URL`
- Webhook 仓库 `https://github.com/sylvode/sylvode`

## 冲突规则

当新旧输入不一致时，Sylvode 拒绝猜测：

- **两个配置文件同时存在。** 如果 `config/sylvode.toml` 和 `config/openpr.toml` 都存在，启动失败。在两者并存期间，用 `--config <path>` 显式选择其中一个。
- **compose 变量冲突。** 如果某个 `SYLVODE_*` 变量和对应的旧变量都已设置且值不同，`scripts/start.sh` 报错退出。值相同则接受。
- **归因请求头冲突。** 如果同一字段的规范请求头和旧请求头，或其中任一请求头的重复出现携带了不同的值，API 会以信封码 `401` 拒绝请求，而不是任选其一。
- **Webhook 签名请求头冲突。** 当签名请求头携带不同的签名时，即使其中一个有效，Sylvode Webhook 也会以 `401` 拒绝请求。
- **安全模式变量冲突。** 当 `SYLVODE_WEBHOOK_SAFE_MODE` 与 `OPENPR_WEBHOOK_SAFE_MODE` 不一致时，Sylvode Webhook 拒绝启动。

## 行为变化：Webhook User-Agent {#user-agent}

`User-Agent` 请求头只能有一个值，无法以新旧两个名称同时发送。出站 Webhook 现在发送：

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

每条投递记录中保存的 `request_headers` 也携带相同的值。

- 在请求头中**任意位置**查找 `OpenPR-Webhook/1.0` 的接收方继续可用。
- 将请求头与 `OpenPR-Webhook/1.0` **精确比较**，或检查其是否**以** `OpenPR-Webhook/` **开头**的接收方将不再匹配。请在升级发送方之前，把这些接收方改为接受 `Sylvode-Webhook/`。

## 升级顺序

1. 备份数据库和现有配置。
2. 安装新的二进制。现有的 `mcp-server` 调用和旧配置文件继续可用，只是现在会打印上文所述的弃用警告。
3. 在脚本中把 `mcp-server <command>` 替换为 `sylvode <command>`。输出和退出码完全一致。
4. 把旧配置复制为 Sylvode 文件名（例如从 `config/openpr.toml` 复制为 `config/sylvode.toml`），对比两者，然后在依赖默认发现之前删除或归档旧文件。
5. 把 compose 变量迁移到对应的 `SYLVODE_*` 名称，不要定义互相冲突的值。不需要重命名数据目录或数据库。
6. 更新那些精确匹配或按前缀匹配 `User-Agent` 的 Webhook 接收方。
7. 通过 `sylvode://` URI 读取 MCP 资源。

回滚到上一个版本是安全的：它保留所有旧名称，并会忽略新的请求头、警告和 `_meta.deprecation`。
