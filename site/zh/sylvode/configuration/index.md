---
title: 配置参考
description: Sylvode 从一个 TOML 文件（config/sylvode.toml）读取全部设置，不读取任何环境变量。本页是各配置段、compose 配置文件、compose 变量和日志的参考。
---
# 配置参考

**一个 TOML 文件，没有环境变量。** `api`、`worker`、`mcp-server` 和 `sylvode` 这几个二进制都从同一个配置文件读取全部设置，完全不读取任何环境变量。

- 路径由 `--config <PATH>` 指定，默认是相对于进程工作目录的 `config/sylvode.toml`。
- 新文件不存在时会改用遗留的 `config/openpr.toml`，并输出弃用警告。如果两者同时存在，启动会失败，直到用 `--config` 选定其中一个。
- 文件缺失属于启动错误。这些二进制绝不会自行编造数据库 URL 或签名密钥。
- 未知的键会被拒绝，因此拼错的设置会导致启动失败，而不是被悄悄忽略。
- 所有出现的值都会在启动时进行格式校验；某个必填值是否必须出现，由需要它的那个二进制决定。因此仅部署 MCP 时不需要 `[database]` 和 `[auth]` 段。校验会在一条错误中报告所有问题。

仓库中的 `config/sylvode.example.toml` 是带注释的参考文件：

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

仍包含 `replace_with_` 的值、空字符串以及未展开的 `${...}` 模板都会被拒绝。

## 配置段

| 段 | 读取方 | 键（括号内为默认值） |
|---------|---------|--------------------------------|
| `[server]` | api, worker | `app_name`（二进制名称）、`bind_addr`（各二进制有自己的默认值；API 监听 `0.0.0.0:8081`） |
| `[database]` | api, worker | `url`（**必填**；包含密码的完整 URL，从不写入日志）、`max_connections`（`20`）、`min_connections`（`2`）、`connect_timeout_seconds`（`5`）、`idle_timeout_seconds`（`30`）、`acquire_timeout_seconds`（`5`） |
| `[auth]` | api, worker | `jwt_secret`（**必填**；至少 16 个字符，建议 64 个十六进制字符）、`access_ttl_seconds`（`1296000`，15 天）、`refresh_ttl_seconds`（`1728000`，20 天）、`default_author_id`（可选；真实且非 nil 的用户 UUID）、`allow_insecure_cookies`（`false`；仅当 `server.bind_addr` 是回环地址时才接受） |
| `[logging]` | 全部 | `filter`（`tracing` 指令；默认 `<service>=info,tower_http=info`）、`format` -- `json` 或 `text`（`json`）、`output` -- `stderr` 或 `stdout`（`stderr`） |
| `[storage]` | api, worker | `backend` -- `local` 或 `s3`（`local`）、`dir`（`./uploads`）；`[storage.s3]` 含 `endpoint`、`bucket`、`region`（`us-east-1`）、`access_key_id`、`secret_access_key`、`session_token`，仅在 `backend = "s3"` 时需要 |
| `[audit]` | worker | `operation_log_retention_days`（`30`，范围 `1` 到 `3650`） |
| `[migrations]` | api | `replay`（`false`）、`continue_on_error`（`false`）；迁移执行器的应急开关，需有意开启并在用完后关闭 |
| `[outbound]` | api, worker | `allowed_hosts` -- 由 `"host"` 或 `"host:port"` 字符串组成的数组（`[]`）、`allow_private`（`false`） |
| `[flow]` | api, worker | `dispatch_max_attempts`（`10`）、`collab_allowed_origins` -- 允许发起实时协作会话的 `scheme://host[:port]` 源组成的数组（`[]`） |
| `[forms.secrets]` | api, worker | 可选的只写 `secret` 表单字段密钥环：`active_key`、`keys`（密钥 ID 到 64 位十六进制 32 字节密钥的映射）、`allow_plain_http`（`false`）、`allow_missing_keys`（`false`） |
| `[packages]` | api | 可选的包存储与公开插件索引：`builtin_public_key`、`builtin_dir`、`index_sources`（默认指向官方 `https://github.com/sylvode/plugins`）、`index_refresh_secs`（`3600`）、`index_download_hosts`（`[]`） |
| `[mcp]` | mcp-server, sylvode | `api_url`（`http://localhost:8081`）、`bot_token`（`opr_` 前缀；stdio 传输和 CLI **必填**，`http` 和 `sse` 不使用）、`workspace_id`（**必填**；真实且非 nil 的 UUID）、`transport` -- `stdio`、`http` 或 `sse`（`stdio`）、`bind_addr`（`127.0.0.1:8090`） |

生成签名密钥：

```bash
openssl rand -hex 32
```

轮换 `auth.jwt_secret` 会使所有已签发的访问令牌和刷新令牌失效。

::: warning 已退役的键
`mcp.auth_token`（MCP 服务器旧的共享入站密钥）已被移除。仍包含该键的文件会在启动时被拒绝：请删除这一行。HTTP 和 SSE 调用方现在使用各自的 Bot Token 认证（参见 [MCP 服务器](/zh/sylvode/mcp-server/#authentication)）。
:::

### 示例：API 和 Worker

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### 示例：仅 MCP 服务器

完整的仅 MCP 配置只有三行：

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url` 必须能从 MCP 服务器运行的位置访问：在宿主机上是 `http://localhost:8081`，在 compose 网络内部是 `http://api:8080`。

### 加密表单字段密钥环（`[forms.secrets]`） {#forms-secrets}

未配置 `[forms.secrets]` 时，表单 Schema 无法添加 `secret` 字段。配置后，`secret` 字段值通过按密钥 ID 派生的 HKDF-SHA256 数据密钥进行 AES-256-GCM 封装，独立于记录正文保存，不会出现在记录读取、事件、导出或日志中。

```toml
[forms.secrets]
active_key = "k2026a"
keys = { k2026a = "<openssl rand -hex 32 生成的 64 位十六进制密钥>" }
allow_plain_http = false
allow_missing_keys = false
```

- 每个密钥必须是 64 位十六进制字符表示的 32 字节随机数，且不能与 `auth.jwt_secret` 相同。请与 PostgreSQL 分开备份密钥环，密钥丢失将导致对应加密值无法解密。
- `allow_plain_http` 默认为 `false`：除本地/测试环境显式开启外，写入和查看 `secret` 字段要求 HTTPS（或受信任代理传入的 `X-Forwarded-Proto: https`）。
- `allow_missing_keys` 默认为 `false`：若数据库中的记录引用了 `keys` 中缺失的密钥 ID，API 启动时会直接拒绝。

### 公开插件索引（`[packages]`） {#packages}

`[packages]` 用于配置内置包验签和公开插件索引（默认指向官方 [sylvode/plugins](https://github.com/sylvode/plugins) 仓库）：

```toml
[packages]
# builtin_public_key = "<base64url Ed25519 公钥>"
# builtin_dir = "/etc/sylvode/packages"
index_sources = [{ id = "official", url = "https://raw.githubusercontent.com/sylvode/plugins/main/index.json" }]
index_refresh_secs = 3600
index_download_hosts = []
```

- 设置 `index_sources = []` 可关闭公开插件索引。每个索引源经由 `[outbound]` 规则通过 HTTPS 拉取（最长 15 秒、不跟随重定向、最大 8 MiB）。
- `index_refresh_secs` 控制刷新间隔（`300` 至 `86400`，默认 `3600`）。
- `index_download_hosts` 可选，用于将插件包下载限制在指定的精确 DNS 主机名列表内。

### 出站请求 {#outbound-requests}

Webhook 和 AI 任务投递会在配置端点时校验一次，并在每次投递前再次校验。主机解析到回环、私有、链路本地或其他内部地址的端点会被拒绝，且不会跟随重定向。`outbound.allowed_hosts` 列出豁免项，按字面且不区分大小写匹配；通配符、URL 和路径会在启动时被拒绝。`outbound.allow_private = true` 会关闭该检查，仅适用于你自己掌控的封闭网络。

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## 命令行覆盖

配置文件是唯一的设置来源，但少数命令行参数可以覆盖它：

| 二进制 | 参数 |
|--------|-------|
| `api` | `--config`、`--build-info`（以 JSON 打印构建来源信息后退出） |
| `worker` | `--config`、`--concurrency`（默认 `4`；每次轮询的批量大小倍数） |
| `mcp-server` | `--config`、`--api-url`、`--bot-token`、`--workspace-id`、`--format`；`serve` 另加 `--transport`、`--bind-addr`；`doctor` 检查宿主机前置条件；`service` 管理 `systemd`/`launchd` 服务 |
| `sylvode` | `--config`、`--api-url`、`--bot-token`、`--format`；工作区命令另加 `--workspace-id` |

在命令行上传入的令牌可被本机其他进程读取；请把密钥保存在文件中。

## Docker Compose 配置文件 {#docker-compose-files}

`scripts/start.sh` 为 compose 栈生成两个配置文件，并分别以只读方式挂载到对应容器的 `/app/config/sylvode.toml`：

| 文件 | 挂载到 | 内容 |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`、指向 `postgres` 服务的 `[database]`、随机生成的 `[auth] jwt_secret`、`[logging]`、`[storage] dir = "/app/uploads"`、`[migrations]`、`[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | 仅含 `[logging]` 和 `[mcp]`，其中 `api_url = "http://api:8080"`；没有数据库 URL，也没有签名密钥 |

这两个文件都包含生成的密钥。它们以 `644` 权限写入，以便容器用户读取；请改为保护部署目录，并且绝不要提交它们。

compose 文件以 `--transport http --bind-addr 0.0.0.0:8090` 运行 MCP 服务器，这些参数会覆盖文件中的设置。

`scripts/start.sh` 在启动栈之前，会按它已知的键校验这两个文件（`bash scripts/start.sh --check-config` 只执行校验）。它的检查目前尚不接受 `[flow]` 段或 `auth.allow_insecure_cookies`，因此使用了它们的 compose 配置文件会在这一检查中失败，尽管二进制本身接受它们。

## Docker Compose 变量 {#docker-compose-variables}

`.env` 只由 `docker compose` 和 PostgreSQL 镜像读取，它不是应用配置。

| 变量 | 默认值 | 用途 |
|----------|---------|---------|
| `POSTGRES_PASSWORD` | 由 `scripts/start.sh` 生成 | PostgreSQL 初始化密码；必须与 `database.url` 中的密码一致 |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | 端口发布到的宿主机网络接口 |
| `SYLVODE_API_PORT` | `8081` | 对外发布的 API 端口（容器端口 `8080`） |
| `SYLVODE_FRONTEND_PORT` | `3000` | 对外发布的前端端口（容器端口 `80`） |
| `SYLVODE_MCP_PORT` | `8090` | 对外发布的 MCP 端口 |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`；`scripts/start.sh` 会让它与 Debian 宿主机匹配 | `Dockerfile.prebuilt` 的运行时基础镜像；其 glibc 版本必须不低于宿主机 |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt` 直接提供已有的 `frontend/build`，而不进行构建 |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | 要挂载的配置文件；由 `scripts/start.sh` 设置 |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | `connectors` profile 中可选的 `webhook` 服务；该镜像名从 0.3.3 之后的首个 Sylvode Webhook 版本起才存在，参见 [Docker 部署](/zh/sylvode/deployment/#webhook) |
| `SYLVODE_COMPOSE_STAGED` | `0` | 设为 `1` 时，`scripts/start.sh` 会逐个启动服务（适用于 podman-compose） |

`scripts/start.sh` 仍会读取遗留的 `OPENPR_*` 和 `MCP_SERVER_PORT` 名称，并输出弃用警告；参见[从 OpenPR 迁移](/zh/sylvode/getting-started/installation#migrating-from-openpr)。

## 日志

`[logging]` 取代了 `RUST_LOG`：日志级别是配置文件的一部分，而不是外部 shell 环境的一部分。

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter` 接收 `tracing-subscriber` 指令，并在启动时校验。MCP 服务器的 stdio 传输使用 stdout 传送 JSON-RPC，因此它始终把日志写到 stderr，并报告 `output = "stdout"` 已被覆盖。

## 下一步

- [Docker 部署](/zh/sylvode/deployment/#docker) -- compose 栈
- [生产环境部署](/zh/sylvode/deployment/#production) -- 反向代理、密钥和备份
- [安装](/zh/sylvode/getting-started/installation) -- 入门指南
