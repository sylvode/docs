# 安装指南

Sylvode Webhook 以发布归档包、容器镜像和源码三种形式提供。每种形式都包含两个可执行文件：`sylvode-webhook` 和旧名称的 `openpr-webhook`。后者运行的是同一个程序，每个进程会在 stderr 输出一行弃用提示（v2.0 之前不会移除）。

## 前置要求

- 一个正在运行、能向本服务发送 Webhook 投递的 Sylvode 实例
- 如需从源码构建：支持 2024 edition 的 Rust 工具链（Rust 1.85 或更新版本）

## 发布归档包

每个版本都会为以下平台发布 `sylvode-webhook-<platform>.tar.gz`，并附带对应的 `.sha256` 文件：

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

每个归档包都同时包含 `sylvode-webhook` 和 `openpr-webhook` 两个可执行文件。同一归档包还会以 `openpr-webhook-<platform>.tar.gz` 的名称发布，并带有各自的 `.sha256`。请从[发布页面](https://github.com/sylvode/sylvode/releases)下载。

## 容器镜像

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

镜像以非 root 用户运行 `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`，并暴露端口 `9090`；配置中的 `listen` 地址必须使用该端口并绑定 `0.0.0.0`，才能从容器外部访问。镜像中还包含 `/app/openpr-webhook`，并以旧名称 `ghcr.io/sylvode/openpr-webhook` 发布，digest 相同。镜像没有设置 `ENTRYPOINT`，因此 compose 中的 `command` 会替换整个启动命令。

Sylvode 仓库的 `docker-compose.yml` 将本服务以 `webhook` 的名称收录在可选的 compose profile `connectors` 下。它使用镜像 `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`，运行 `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`，把由 `SYLVODE_WEBHOOK_CONFIG` 指定的文件（默认为 `./config/sylvode-webhook.example.toml`）以只读方式挂载到 `/etc/sylvode-webhook/config.toml`，并发布在 `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}` 上：

```bash
docker compose --profile connectors up -d webhook
```

该示例文件改名前叫 `./config/openpr-webhook.example.toml`；这个文件已不存在，因此仍指向它的 `SYLVODE_WEBHOOK_CONFIG` 必须更新。通过 `scripts/start.sh` 启动时，它仍接受遗留变量 `OPENPR_WEBHOOK_IMAGE`、`OPENPR_WEBHOOK_CONFIG` 和 `OPENPR_WEBHOOK_PORT` 作为已弃用的替代写法，并输出警告；遗留变量与规范变量取值不同时会被拒绝。该镜像名从何时起可用、启动前需要修改示例配置中的哪些内容，见 [Docker 部署](/zh/sylvode/deployment/docker#webhook)。

## 从源码构建

克隆仓库并以 release 模式构建：

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

可执行文件生成于 `target/release/sylvode-webhook` 和 `target/release/openpr-webhook`。

### 依赖

Sylvode Webhook 基于以下核心库构建：

| Crate | 用途 |
|-------|------|
| `axum` 0.8 | HTTP 服务框架 |
| `tokio` 1 | 异步运行时 |
| `reqwest` 0.12 (rustls) | 用于 Webhook 转发、Signal API 和回调的 HTTP 客户端 |
| `hmac` 0.12 + `sha2` 0.10 | HMAC-SHA256 签名 |
| `toml` 0.8 | 配置文件解析 |
| `tokio-tungstenite` 0.28 | 隧道使用的 WebSocket 客户端 |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | 日志 |

## 配置文件

创建 `config.toml` 文件。服务在启动时读取一次。完整字段说明请参阅[配置参考](../configuration/index.md)；仓库中带注释的 `config.example.toml` 可作为起点。

最小示例：

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

`[server]` 和 `[security]` 必须同时存在，否则服务拒绝启动。

## 运行

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

`sylvode-webhook --help` 输出的用法说明：

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

`sylvode-webhook --version` 输出名称和版本号，例如 `sylvode-webhook 0.3.9`。服务收到 `SIGINT` 或 `SIGTERM` 时会正常退出。

## 日志

日志写入 stdout。过滤规则来自 `RUST_LOG` 环境变量；本服务的日志 target 为 `sylvode_webhook`，默认过滤规则为 `sylvode_webhook=info`。

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

针对旧 target `openpr_webhook` 的指令仍然有效（会被改写为 `sylvode_webhook`），并在 stderr 输出一行弃用提示。如果某条旧指令与某条 `sylvode_webhook` 指令指向同一 target 但级别不同，启动时会被拒绝。

## 健康检查

服务运行期间，`GET /health` 返回 `200`，响应体为纯文本 `ok`：

```bash
curl http://localhost:9090/health
# ok
```

## 以服务方式运行

### 安装脚本（systemd / launchd）

仓库中的安装脚本会注册一个用户级服务：

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path` 默认依次查找 `./sylvode-webhook`、`./target/release/sylvode-webhook`（最后才尝试旧名称 `openpr-webhook`）。
- `--config-dir` 中必须包含 `config.toml`，并会作为工作目录；默认为当前目录。
- 在 Linux 上会安装 systemd 用户单元 `~/.config/systemd/user/sylvode-webhook.service`（用 `systemctl --user start|enable|stop sylvode-webhook` 管理，用 `journalctl --user -u sylvode-webhook -f` 查看日志）。
- 在 macOS 上会安装并加载 launch agent `dev.sylvode.webhook`（`~/Library/LaunchAgents/dev.sylvode.webhook.plist`），日志位于 `~/Library/Logs/sylvode-webhook.log` 和 `sylvode-webhook.error.log`。
- 已存在的旧版 `openpr-webhook.service` 或 `dev.openpr.webhook` 会以原名称原地更新；同时安装旧版和新版会报错。卸载脚本会移除这两个名称。

### 手写 systemd 单元

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## 下一步

- [快速上手](quickstart.md) -- 配置第一个代理并完成端到端测试
- [配置参考](../configuration/index.md) -- 完整的 TOML 配置字段说明
