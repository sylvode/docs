---
title: 工具概览
description: PRX 提供 46+ 内置工具，分为 12 个类别。工具是 Agent 在推理循环中可以调用的能力，用于与操作系统、网络、记忆和外部服务交互。
---
# 工具概览

工具（Tools）是 PRX Agent 在推理循环中可以调用的能力。当 LLM 决定需要执行某个动作——运行命令、读取文件、搜索网页、存储记忆——它会以结构化 JSON 参数调用相应的工具。PRX 执行工具、应用安全策略，然后将结果返回给 LLM 进行下一步推理。

PRX 内置 **46+ 工具**，涵盖 12 个类别，从基础文件 I/O 到浏览器自动化、多 Agent 委托和 MCP 协议集成。

## 工具架构

每个工具都实现 `Tool` trait：

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

每个工具提供参数的 JSON Schema，作为函数定义发送给 LLM。LLM 生成结构化调用，PRX 在执行前根据 Schema 验证参数。

## 工具注册表：`default_tools()` vs `all_tools()`

PRX 使用双层注册表系统：

### `default_tools()` — 最小核心（3 个工具）

用于轻量级或受限 Agent 的最小工具集。始终可用，无需额外配置：

| 工具 | 说明 |
|------|------|
| `shell` | Shell 命令执行，带沙箱隔离 |
| `file_read` | 读取文件内容（支持 ACL） |
| `file_write` | 写入文件内容 |

### `all_tools()` — 完整注册表（46+ 工具）

完整工具集，根据配置条件组装。工具按功能开关条件注册：

- **始终注册**：核心工具、记忆、定时任务、调度、Git、视觉、节点、推送通知、画布、代理配置、模式处理
- **条件注册**：浏览器（需 `browser.enabled`）、HTTP 请求（需 `http_request.enabled`）、网页搜索（需 `web_search.enabled`）、网页获取（需 `web_search.fetch_enabled` + `browser.allowed_domains`）、MCP（需 `mcp.enabled`）、Composio（需 API 密钥）、委托/Agent 列表（需定义 Agent 配置）

## 1M 上下文延迟工具加载（`capability_search`）

为在 1M 上下文模型与本地推理引擎上保持首轮提示词精简，PRX 通过 `~/.openprx/config.toml` 中的 `[tool_tiering]` 支持延迟工具发布：

- **自动延迟（默认，未设置 `defer_unlisted`）**：当可用工具 Schema 总量超过模型上下文窗口预算（自动延迟阈值上限为 `min(context_window / 4, 4096)` token，本地模型为 `1536` token）时，首轮仅发布核心工具、`always_include` 以及 `capability_search`，其余工具按需检索后动态注入后续回合。
- **强制延迟（`defer_unlisted = true`）**：始终仅暴露核心工具 + `always_include` + `capability_search`。
- **全量直出（`defer_unlisted = false`）**：无论上下文大小均直接发布所有已授权工具。

```toml
[tool_tiering]
always_include = ["task_plan", "build_diagnostics"]
always_exclude = []
channel_exclude = []
# defer_unlisted = true
```

## 自主工程工具链

除基础 Shell 与文件读写外，PRX 内置了一组纯 Rust 实现、支持并行只读调度（默认只读并发窗口 `8`）的工程工具：

| 工具 | 说明 |
|------|------|
| `task_plan` | 跨上下文压缩持久化的 DAG 任务规划器（`<workspace>/self/plans/active_plan.json` 或按子进程隔离的 `plan_id`），支持 `depends_on`、`verify_cmd`、`next`、`parallel_batch` 以及与 `xin` 的双向同步（`promote_to_xin` / `sync_from_xin`）。 |
| `code_outline` | 纯 Rust 结构化符号大纲提取（`fn`、`struct`、`enum`、`trait`、`impl`、`class`、`def`、`func`、`type`），返回精确 1-based 行号，自动跳过 `.git`、`target`、`node_modules`。 |
| `git_inspect` | 加固只读无锁（`--no-optional-locks`）Git 检查工具（`status`、`diff`、`log`、`show`、`branch`），剥离环境变量并限制输出在 32 KiB 内。 |
| `build_diagnostics` | 纯 Rust 编译器与测试诊断结构化解析器（支持 `cargo_json`、`rustc`、`tsc`、`pytest`、`go`、`auto`），对超大日志自动追踪尾部窗口并标注截断元信息。 |
| `code_search` / `find_files` | 纯 Rust 正则/字面量搜索与递归文件发现。 |
| `file_edit` | 原子 CAS 批量编辑（`edits: [...]`），不匹配时返回最接近行号窗口提示。 |
| `sessions_spawn`（`spawn_batch`） | 启动操作系统级隔离的子进程执行并行 DAG 扇出（`mode = "process"`），可通过 `prx tasks` 实时查看、引导或终止。 |

## 分类参考

### 核心（3 个工具）— 始终可用

基础工具，同时存在于 `default_tools()` 和 `all_tools()` 中。

| 工具 | 说明 |
|------|------|
| `shell` | 执行 Shell 命令，支持可配置的沙箱隔离（Landlock/Firejail/Bubblewrap/Docker）。60 秒超时，1MB 输出上限，环境变量已净化。 |
| `file_read` | 读取文件内容并验证路径。当启用记忆 ACL 时，阻止访问记忆 Markdown 文件以强制执行访问控制。 |
| `file_write` | 写入文件内容。受安全策略检查约束。 |

### 记忆（5 个工具）

长期记忆操作，用于存储、检索和管理 Agent 的持久化知识。

| 工具 | 说明 |
|------|------|
| `memory_store` | 在长期记忆中存储事实、偏好或笔记。支持分类：`core`（永久）、`daily`（会话）、`conversation`（对话上下文）或自定义分类。 |
| `memory_forget` | 从长期记忆中删除特定条目。 |
| `memory_get` | 按键检索特定记忆条目。启用 ACL 时支持访问控制。 |
| `memory_recall` | 按关键词或语义相似度回忆记忆。当 `memory.acl_enabled = true` 时此工具被禁用。 |
| `memory_search` | 对记忆条目进行全文搜索和向量搜索。启用 ACL 时支持访问控制。 |

### 定时任务 / 调度（9 个工具）

基于时间的任务自动化和 Xin 调度引擎。

| 工具 | 说明 |
|------|------|
| `cron` | 传统 cron 入口——创建或管理定时任务。 |
| `cron_add` | 添加新的 cron 任务，包含 cron 表达式、命令和可选描述。 |
| `cron_list` | 列出所有已注册的 cron 任务及其调度和状态。 |
| `cron_remove` | 按 ID 删除 cron 任务。 |
| `cron_update` | 更新现有 cron 任务的调度、命令或设置。 |
| `cron_run` | 立即手动触发一个 cron 任务。 |
| `cron_runs` | 查看 cron 任务的执行历史和日志。 |
| `schedule` | 使用自然语言时间表达式调度一次性或周期性任务。 |
| `xin` | Xin 调度引擎——支持依赖链和条件执行的高级任务调度。 |

### 浏览器 / 视觉（5 个工具）

网页自动化和图像处理。浏览器工具需要 `[browser] enabled = true`。

| 工具 | 说明 |
|------|------|
| `browser` | 全功能浏览器自动化，支持可插拔后端（agent-browser CLI、Rust 原生、computer-use 边车）。支持导航、表单填写、点击、截图和操作系统级操作。 |
| `browser_open` | 在浏览器中打开 URL。通过 `browser.allowed_domains` 限制域名。 |
| `screenshot` | 捕获当前屏幕或特定窗口的截图。 |
| `image` | 处理和转换图像（调整大小、裁剪、格式转换）。 |
| `image_info` | 从图像文件中提取元数据和尺寸信息。 |

### 网络（4 个工具）

HTTP 请求、网页搜索、网页获取和 MCP 协议集成。

| 工具 | 说明 |
|------|------|
| `http_request` | 发起 HTTP 请求访问 API。默认拒绝：仅 `allowed_domains` 中的域名可达。可配置超时和最大响应大小。 |
| `web_search_tool` | 通过 DuckDuckGo（免费，无需密钥）或 Brave Search（需 API 密钥）搜索网页。 |
| `web_fetch` | 获取并提取网页内容。需要同时设置 `web_search.fetch_enabled` 和 `browser.allowed_domains`。 |
| `mcp` | MCP（模型上下文协议）客户端——连接外部 MCP 服务器（stdio 或 HTTP 传输）并调用其工具。支持工作区本地 `mcp.json` 自动发现。 |

### 消息（2 个工具）

通过通信渠道发送消息。

| 工具 | 说明 |
|------|------|
| `message_send` | 向任何已配置的渠道和接收者发送消息（文本、媒体、语音）。自动路由到当前活跃渠道。 |
| `gateway` | 底层网关访问，通过 Axum HTTP/WebSocket 网关发送原始消息。 |

### 会话 / Agent（8 个工具）

多 Agent 编排：派生子 Agent、委托任务、管理并发会话。

| 工具 | 说明 |
|------|------|
| `sessions_spawn` | 派生一个异步子 Agent 在后台运行。立即返回运行 ID；完成后自动回报结果。支持 `history` 和 `steer` 操作。 |
| `sessions_send` | 向运行中的子 Agent 会话发送消息。 |
| `sessions_list` | 列出所有活跃的子 Agent 会话及状态。 |
| `sessions_history` | 查看子 Agent 运行的对话日志。 |
| `session_status` | 检查特定会话的状态。 |
| `subagents` | 管理子 Agent 池——列出、停止或检查子 Agent。 |
| `agents_list` | 列出所有已配置的委托 Agent 及其模型和能力。仅在配置中定义了 Agent 时注册。 |
| `delegate` | 将任务委托给指定的 Agent，该 Agent 拥有独立的提供商、模型和工具集。支持备用凭据和隔离的 Agent 循环。 |

### 远程设备（2 个工具）

与远程节点交互和推送通知。

| 工具 | 说明 |
|------|------|
| `nodes` | 在分布式部署中管理和通信远程 PRX 节点。 |
| `pushover` | 通过 Pushover 服务发送推送通知。 |

### Git（1 个工具）

版本控制操作。

| 工具 | 说明 |
|------|------|
| `git_operations` | 在工作区仓库中执行 Git 操作（status、diff、commit、push、pull、log、branch）。 |

### 配置（2 个工具）

运行时配置管理。

| 工具 | 说明 |
|------|------|
| `config_reload` | 热重载 PRX 配置文件，无需重启进程。 |
| `proxy_config` | 在运行时查看和修改代理/网络配置。 |

### 第三方集成（1 个工具）

外部平台连接器。

| 工具 | 说明 |
|------|------|
| `composio` | 通过 Composio 平台连接 250+ 应用和服务。需要 Composio API 密钥。 |

### 渲染（2 个工具）

内容生成和输出格式化。

| 工具 | 说明 |
|------|------|
| `canvas` | 渲染结构化内容（表格、图表、图示）用于视觉输出。 |
| `tts` | 文字转语音——将文本转换为语音消息并发送到当前对话。自动处理 MP3 生成、M4A 转换和投递。 |

### 管理（1 个工具）

内部模式和诊断。

| 工具 | 说明 |
|------|------|
| `schema` | JSON Schema 清理和规范化，用于跨提供商 LLM 兼容性。解析 `$ref`、展平联合类型、剥离不支持的关键字。 |

## 完整工具矩阵

| 工具 | 类别 | 默认 | 启用条件 |
|------|------|------|----------|
| `shell` | 核心 | 是 | 始终 |
| `file_read` | 核心 | 是 | 始终 |
| `file_write` | 核心 | 是 | 始终 |
| `memory_store` | 记忆 | -- | `all_tools()` |
| `memory_forget` | 记忆 | -- | `all_tools()` |
| `memory_get` | 记忆 | -- | `all_tools()` |
| `memory_recall` | 记忆 | -- | `all_tools()`，当 `memory.acl_enabled = true` 时禁用 |
| `memory_search` | 记忆 | -- | `all_tools()` |
| `cron` | 定时 | -- | `all_tools()` |
| `cron_add` | 定时 | -- | `all_tools()` |
| `cron_list` | 定时 | -- | `all_tools()` |
| `cron_remove` | 定时 | -- | `all_tools()` |
| `cron_update` | 定时 | -- | `all_tools()` |
| `cron_run` | 定时 | -- | `all_tools()` |
| `cron_runs` | 定时 | -- | `all_tools()` |
| `schedule` | 调度 | -- | `all_tools()` |
| `xin` | 调度 | -- | `all_tools()` |
| `browser` | 浏览器 | -- | `browser.enabled = true` |
| `browser_open` | 浏览器 | -- | `browser.enabled = true` |
| `screenshot` | 视觉 | -- | `all_tools()` |
| `image` | 视觉 | -- | `all_tools()` |
| `image_info` | 视觉 | -- | `all_tools()` |
| `http_request` | 网络 | -- | `http_request.enabled = true` |
| `web_search_tool` | 网络 | -- | `web_search.enabled = true` |
| `web_fetch` | 网络 | -- | `web_search.fetch_enabled = true` + `browser.allowed_domains` |
| `mcp` | 网络 | -- | `mcp.enabled = true` + 已定义服务器 |
| `message_send` | 消息 | -- | 渠道活跃（网关级注册） |
| `gateway` | 消息 | -- | `all_tools()` |
| `sessions_spawn` | 会话 | -- | `all_tools()` |
| `sessions_send` | 会话 | -- | `all_tools()` |
| `sessions_list` | 会话 | -- | `all_tools()` |
| `sessions_history` | 会话 | -- | `all_tools()` |
| `session_status` | 会话 | -- | `all_tools()` |
| `subagents` | 会话 | -- | `all_tools()` |
| `agents_list` | Agent | -- | 已定义 `[agents.*]` 配置 |
| `delegate` | Agent | -- | 已定义 `[agents.*]` 配置 |
| `nodes` | 远程 | -- | `all_tools()` |
| `pushover` | 远程 | -- | `all_tools()` |
| `git_operations` | Git | -- | `all_tools()` |
| `config_reload` | 配置 | -- | `all_tools()` |
| `proxy_config` | 配置 | -- | `all_tools()` |
| `composio` | 第三方 | -- | `composio.api_key` 已设置 |
| `canvas` | 渲染 | -- | `all_tools()` |
| `tts` | 渲染 | -- | 渠道活跃（网关级注册） |
| `schema` | 管理 | -- | 内部使用（Schema 规范化模块） |

## 启用和禁用工具

### 功能开关工具

许多工具通过各自的配置节启用。在 `config.toml` 中添加：

```toml
# ── 浏览器工具 ─────────────────────────────────────────────────
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# ── HTTP 请求工具 ──────────────────────────────────────────────
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# ── 网页搜索工具 ──────────────────────────────────────────────
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo"（免费）或 "brave"（需 API 密钥）
# brave_api_key = "..."
max_results = 5
timeout_secs = 10

# 同时启用网页获取，用于页面内容提取：
fetch_enabled = true
fetch_max_chars = 50000

# ── Composio 集成 ─────────────────────────────────────────────
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### 工具策略管道

对于细粒度控制，使用 `[security.tool_policy]` 配置节来允许、拒绝或监督单个工具或工具组：

```toml
[security.tool_policy]
# 默认策略："allow"、"deny" 或 "supervised"
default = "allow"

# 组级策略
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# 工具级覆盖（最高优先级）
[security.tool_policy.tools]
shell = "supervised"     # 执行前需要审批
gateway = "allow"
composio = "deny"        # 即使设置了 API 密钥也禁用 Composio
```

策略解析顺序（优先级从高到低）：
1. 工具级策略（`security.tool_policy.tools.<名称>`）
2. 组级策略（`security.tool_policy.groups.<组名>`）
3. 默认策略（`security.tool_policy.default`）

### 委托 Agent 工具限制

配置委托 Agent 时，可以限制其可访问的工具：

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "你是一个研究助手。"
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]
```

## MCP 工具集成

PRX 实现了 MCP（模型上下文协议）客户端，允许连接外部 MCP 服务器并将其工具暴露给 Agent。

### 配置

在 `config.toml` 中定义 MCP 服务器：

```toml
[mcp]
enabled = true

[mcp.servers.filesystem]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
transport = "stdio"

[mcp.servers.github]
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
transport = "stdio"
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_..." }

[mcp.servers.remote-api]
url = "https://mcp.example.com/sse"
transport = "streamable_http"
```

### 工作区本地 `mcp.json`

PRX 还会从工作区本地的 `mcp.json` 文件中发现 MCP 服务器，遵循与 VS Code 和 Claude Desktop 相同的格式：

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    }
  }
}
```

`mcp.json` 中的命令被限制在安全启动器白名单内：`npx`、`node`、`python`、`python3`、`uvx`、`uv`、`deno`、`bun`、`docker`、`cargo`、`go`、`ruby`、`php`、`dotnet`、`java`。

### 动态工具发现

MCP 工具在运行时通过 `tools/list` 协议方法发现。每个 MCP 服务器的工具带有命名空间，作为可调用函数暴露给 LLM。`mcp` 工具支持 `refresh()` 钩子，在每个 Agent 轮次前重新发现工具。

危险环境变量（`LD_PRELOAD`、`DYLD_INSERT_LIBRARIES`、`NODE_OPTIONS`、`PYTHONPATH` 等）会从 MCP 服务器进程中自动剥离。

## 安全：沙箱和 ACL

### 工具沙箱

`shell` 工具在可配置的沙箱内执行命令。PRX 支持 4 种沙箱后端加一个无操作回退：

```toml
[security.sandbox]
enabled = true           # None = 自动检测, true/false = 显式设置
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# 自定义 Firejail 参数（当 backend = "firejail" 时）
firejail_args = ["--net=none", "--noroot"]
```

| 后端 | 平台 | 隔离级别 | 说明 |
|------|------|----------|------|
| Landlock | Linux（内核 LSM） | 文件系统 | 内核原生，无额外依赖 |
| Firejail | Linux | 全面（网络、文件系统、PID） | 用户空间，广泛可用 |
| Bubblewrap | Linux, macOS | 基于命名空间 | 用户命名空间，轻量 |
| Docker | 任意 | 容器 | 完整容器隔离 |
| None | 任意 | 仅应用层 | 无操作系统级隔离 |

自动检测模式（`backend = "auto"`）按以下顺序探测可用后端：Landlock、Firejail、Bubblewrap、Docker，最后回退到 None 并发出警告。

### Shell 环境净化

`shell` 工具仅将严格白名单内的环境变量传递给子进程：`PATH`、`HOME`、`TERM`、`LANG`、`LC_ALL`、`LC_CTYPE`、`USER`、`SHELL`、`TMPDIR`。API 密钥、令牌和机密信息永远不会暴露。

### 记忆 ACL

当 `memory.acl_enabled = true` 时，对记忆操作执行访问控制：

- `file_read` 阻止访问记忆 Markdown 文件
- `memory_recall` 完全禁用（从工具注册表中移除）
- `memory_get` 和 `memory_search` 强制执行按主体的访问限制

### 安全策略

每个工具调用在执行前都会通过 `SecurityPolicy` 层。策略引擎可以：

- 根据工具策略规则阻止操作
- 对 `supervised` 工具要求主管审批
- 审计所有工具调用
- 执行速率限制和资源约束

```toml
[security.resources]
max_memory_mb = 512
max_cpu_percent = 80
max_open_files = 256
```

## 扩展：编写自定义工具

添加新工具的步骤：

1. 在 `src/tools/` 中创建新模块，实现 `Tool` trait
2. 在 `src/tools/mod.rs` 的 `all_tools_with_runtime_ext()` 中注册
3. 在 `mod.rs` 中添加 `pub mod` 和 `pub use` 条目

示例：

```rust
use super::traits::{Tool, ToolResult};
use async_trait::async_trait;
use serde_json::json;

pub struct MyTool { /* ... */ }

#[async_trait]
impl Tool for MyTool {
    fn name(&self) -> &str { "my_tool" }

    fn description(&self) -> &str {
        "执行某个有用的操作。"
    }

    fn parameters_schema(&self) -> serde_json::Value {
        json!({
            "type": "object",
            "properties": {
                "input": { "type": "string", "description": "输入值" }
            },
            "required": ["input"]
        })
    }

    async fn execute(&self, args: serde_json::Value) -> anyhow::Result<ToolResult> {
        let input = args["input"].as_str().unwrap_or_default();
        Ok(ToolResult {
            success: true,
            output: format!("已处理: {input}"),
            error: None,
        })
    }
}
```

详见 `AGENTS.md` 第 7.3 节完整的变更流程。

---

## Shell 命令执行 {#shell}

`shell` 是 PRX 的核心工具之一，属于 `default_tools()` 集合，始终可用且无需额外配置。它允许 Agent 在受控的沙箱环境中执行操作系统命令，是 Agent 与底层系统交互的主要入口。

Shell 工具的设计理念是"安全优先"。每次命令执行都经过环境变量净化、沙箱隔离、超时控制和输出限制四层防护，确保即使 LLM 生成了恶意或不当的命令，系统也不会受到损害。

作为 Agent 推理循环中使用频率最高的工具，`shell` 在性能和安全性之间做了精心的平衡。它支持从零依赖的内核级隔离（Landlock）到完整容器隔离（Docker）等多种沙箱后端，用户可以根据部署环境和安全需求自由选择。

### 配置

在 `config.toml` 中配置 shell 工具的沙箱行为：

```toml
[security.sandbox]
enabled = true           # None = 自动检测, true = 强制启用, false = 禁用
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# 自定义 Firejail 参数（仅当 backend = "firejail" 时生效）
firejail_args = ["--net=none", "--noroot", "--caps.drop=all"]

# Docker 沙箱参数（仅当 backend = "docker" 时生效）
docker_image = "prx-sandbox:latest"
docker_args = ["--network=none", "--read-only"]
```

使用工具策略对 shell 进行访问控制：

```toml
[security.tool_policy.tools]
shell = "supervised"     # "allow" | "deny" | "supervised"
```

当设置为 `supervised` 时，Agent 每次调用 shell 都需要用户审批后才能执行。

### 沙箱后端

PRX 支持四种沙箱后端加一个无操作回退：

| 后端 | 平台 | 隔离级别 | 依赖 | 说明 |
|------|------|----------|------|------|
| Landlock | Linux 5.13+ | 文件系统 | 无（内核 LSM） | 内核原生，零开销，无需 root |
| Firejail | Linux | 全面隔离 | firejail 包 | 网络、文件系统、PID 命名空间隔离 |
| Bubblewrap | Linux, macOS | 命名空间 | bubblewrap 包 | 用户命名空间隔离，轻量 |
| Docker | 任意 | 容器级 | Docker daemon | 完整容器隔离，最强安全性 |
| None | 任意 | 仅应用层 | 无 | 无 OS 级隔离，仅依赖 PRX 应用层限制 |

#### 自动检测顺序

当 `backend = "auto"` 时，PRX 按以下顺序探测可用后端：

1. **Landlock** — 检测内核是否支持 Landlock LSM
2. **Firejail** — 检测 `firejail` 二进制是否存在
3. **Bubblewrap** — 检测 `bwrap` 二进制是否存在
4. **Docker** — 检测 Docker daemon 是否运行
5. **None** — 所有后端不可用时回退，并输出警告日志

### 使用方法

Agent 通过 JSON 结构调用 shell 工具：

```json
{
  "tool": "shell",
  "arguments": {
    "command": "ls -la /home/user/projects",
    "timeout": 30
  }
}
```

在 CLI 交互中，Agent 会自动决定何时需要执行 shell 命令。例如：

```
用户: 查看当前目录下有哪些文件

Agent: 我来查看当前目录的内容。
[调用 shell: ls -la]
当前目录包含以下文件：
- config.toml (配置文件)
- src/ (源代码目录)
- Cargo.toml (项目清单)
...
```

#### 实际场景示例

```bash
# Agent 执行代码编译
shell: cargo build --release

# Agent 查看系统信息
shell: uname -a && free -h

# Agent 搜索文件内容
shell: grep -rn "TODO" src/

# Agent 运行测试
shell: cargo test -- --nocapture
```

### 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `command` | string | 是 | — | 要执行的 shell 命令 |
| `timeout` | integer | 否 | 60 | 命令超时时间（秒），最大 60 秒 |
| `working_dir` | string | 否 | 工作目录 | 命令执行的工作目录 |

#### 执行限制

| 限制项 | 值 | 说明 |
|--------|-----|------|
| 默认超时 | 60 秒 | 超时后进程被强制终止 |
| 输出上限 | 1 MB | 标准输出 + 标准错误的总大小 |
| 环境变量 | 白名单制 | 仅传递安全的系统变量 |

### 环境变量净化

Shell 工具对子进程的环境变量实施严格的白名单策略。只有以下变量会传递给命令：

| 变量 | 用途 |
|------|------|
| `PATH` | 可执行文件搜索路径 |
| `HOME` | 用户主目录 |
| `TERM` | 终端类型 |
| `LANG` | 语言区域设置 |
| `LC_ALL` | 区域设置覆盖 |
| `LC_CTYPE` | 字符分类区域 |
| `USER` | 当前用户名 |
| `SHELL` | 默认 shell |
| `TMPDIR` | 临时文件目录 |

以下类型的变量会被自动剥离，**永远不会**暴露给子进程：

- API 密钥和令牌（`*_API_KEY`、`*_TOKEN`、`*_SECRET`）
- 动态链接注入（`LD_PRELOAD`、`DYLD_INSERT_LIBRARIES`）
- 运行时劫持（`NODE_OPTIONS`、`PYTHONPATH`、`RUBYOPT`）
- 数据库凭据（`DATABASE_URL`、`REDIS_URL`）

### 安全性

#### 多层防护架构

Shell 工具的安全防护分为四个层次：

1. **安全策略层** — 每次调用前检查工具策略（allow/deny/supervised）
2. **环境净化层** — 剥离所有敏感环境变量
3. **沙箱隔离层** — OS 级进程隔离（文件系统、网络、PID）
4. **资源限制层** — 超时控制和输出大小限制

#### 攻击面分析

| 攻击向量 | 防御措施 |
|----------|----------|
| 命令注入 | LLM 生成的命令经安全策略审查 |
| 环境变量泄露 | 白名单制，仅传递系统变量 |
| 文件系统逃逸 | 沙箱限制可访问的目录 |
| 网络外联 | Firejail/Docker 支持网络隔离 |
| 资源耗尽 | 60 秒超时 + 1MB 输出上限 |
| 权限提升 | `--noroot`（Firejail）/ `--cap-drop`（Docker） |

#### 监督模式

在高安全性场景下，建议将 shell 设为 `supervised` 模式：

```toml
[security.tool_policy.tools]
shell = "supervised"
```

此模式下，Agent 每次调用 shell 都会暂停并等待人工审批。审批者可以看到完整的命令内容，决定是否允许执行。这对于生产环境或处理敏感数据时非常有用。

#### 资源约束

通过 `[security.resources]` 配置全局资源限制：

```toml
[security.resources]
max_memory_mb = 512      # 最大内存使用
max_cpu_percent = 80     # 最大 CPU 使用率
max_open_files = 256     # 最大打开文件数
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解
- [沙箱](/zh/prx/security/#sandbox) — 沙箱后端的深入配置
- [配置参考](/zh/prx/config/reference) — 完整的 config.toml 参考

---

## 文件操作 {#file-operations}

`file_read` 和 `file_write` 是 PRX 的核心工具，与 `shell` 一起组成 `default_tools()` 集合，始终可用且无需额外配置。它们为 Agent 提供结构化的文件读写能力，比通过 shell 执行 `cat` 或 `echo` 更安全、更可控。

文件操作工具内置路径验证，防止目录遍历攻击和非法文件访问。当启用记忆 ACL 时，`file_read` 会自动阻止对记忆 Markdown 文件的直接读取，强制 Agent 通过记忆工具的访问控制机制来获取记忆内容。

这两个工具的设计目标是为 LLM 提供一个安全、高效、可审计的文件系统接口。所有操作都经过安全策略层检查，支持审计日志和监督模式。

### 配置

文件操作工具作为核心工具始终启用，但可以通过安全策略控制其行为：

```toml
# 工具策略控制
[security.tool_policy.tools]
file_read = "allow"       # "allow" | "deny" | "supervised"
file_write = "supervised" # 写操作建议使用监督模式

# 记忆 ACL（影响 file_read 行为）
[memory]
acl_enabled = true        # 启用后 file_read 阻止访问记忆文件
```

委托 Agent 的文件权限控制：

```toml
[agents.code_reviewer]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
allowed_tools = ["file_read"]  # 仅允许读取，禁止写入
```

### 使用方法

#### file_read — 读取文件

Agent 通过 JSON 结构调用 file_read：

```json
{
  "tool": "file_read",
  "arguments": {
    "path": "/home/user/projects/src/main.rs",
    "encoding": "utf-8"
  }
}
```

典型交互场景：

```
用户: 看看 main.rs 的内容

Agent: 我来读取 main.rs 的内容。
[调用 file_read: /home/user/projects/src/main.rs]
文件内容如下：

fn main() {
    println!("Hello, PRX!");
}
```

#### file_write — 写入文件

```json
{
  "tool": "file_write",
  "arguments": {
    "path": "/home/user/projects/src/config.rs",
    "content": "pub const VERSION: &str = \"1.0.0\";\n",
    "create_dirs": true
  }
}
```

写入操作示例：

```
用户: 创建一个新的配置文件

Agent: 我来创建配置文件。
[调用 file_write: /home/user/projects/config/app.toml]
已成功创建配置文件 config/app.toml。
```

### 参数

#### file_read 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `path` | string | 是 | — | 要读取的文件路径（绝对路径或相对于工作目录） |
| `encoding` | string | 否 | `"utf-8"` | 文件编码 |
| `line_start` | integer | 否 | — | 起始行号（从 1 开始），用于读取大文件的部分内容 |
| `line_end` | integer | 否 | — | 结束行号，与 `line_start` 配合使用 |

#### file_write 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `path` | string | 是 | — | 要写入的文件路径 |
| `content` | string | 是 | — | 要写入的内容 |
| `create_dirs` | boolean | 否 | `false` | 是否自动创建不存在的父目录 |
| `append` | boolean | 否 | `false` | 是否追加到文件末尾而非覆盖 |
| `encoding` | string | 否 | `"utf-8"` | 文件编码 |

### 路径验证

文件操作工具对所有路径执行严格验证：

#### 验证规则

1. **路径规范化** — 解析 `..`、`.`、符号链接等，获取真实绝对路径
2. **目录遍历检查** — 确保规范化后的路径未逃逸出允许的范围
3. **权限检查** — 验证 PRX 进程是否有对应的读/写权限
4. **存在性检查** — `file_read` 要求文件存在；`file_write` 在 `create_dirs = false` 时要求父目录存在

#### 被阻止的路径模式

以下路径模式会被自动拒绝：

```
/etc/shadow               # 系统敏感文件
/proc/self/environ        # 进程环境变量
../../etc/passwd          # 目录遍历
/dev/sda                  # 设备文件
```

### 记忆 ACL 集成

当 `memory.acl_enabled = true` 时，`file_read` 工具会执行额外的访问控制：

```
file_read 请求
  │
  ├─ 路径验证
  │
  ├─ ACL 检查：路径是否指向记忆 Markdown 文件？
  │     是 → 拒绝访问，返回错误
  │     否 → 继续执行
  │
  └─ 读取文件并返回内容
```

记忆文件（通常存储在 `~/.openprx/memory/` 下的 `.md` 文件）包含 Agent 的长期记忆数据。ACL 机制确保 Agent 只能通过 `memory_get`、`memory_search` 等专用工具访问记忆，而不能绕过访问控制直接读取原始文件。

这防止了以下攻击场景：

- Agent 通过 `file_read` 直接读取其他 Agent 的私有记忆
- 恶意 prompt 诱导 Agent 读取并泄露记忆内容
- 绕过记忆搜索的访问权限限制

### 安全性

#### 安全策略集成

每次文件操作都通过 `SecurityPolicy` 层：

```toml
[security.tool_policy.tools]
file_read = "allow"         # 读操作通常可以放开
file_write = "supervised"   # 写操作建议监督审批
```

#### 写入风险控制

`file_write` 工具存在以下安全风险需要注意：

| 风险 | 说明 | 缓解措施 |
|------|------|----------|
| 覆盖重要文件 | LLM 可能覆盖配置或代码文件 | 使用 `supervised` 模式 |
| 写入可执行文件 | LLM 可能创建恶意脚本 | 配合沙箱使用 |
| 磁盘空间耗尽 | 写入大量数据 | 资源限制配置 |
| 路径遍历写入 | 写入系统目录 | 路径验证规则 |

#### 审计日志

所有文件操作都会记录在 PRX 的审计日志中：

```
[2024-01-15T10:30:45Z] tool=file_read path=/home/user/src/main.rs status=success bytes=1024
[2024-01-15T10:30:47Z] tool=file_write path=/home/user/src/config.rs status=success bytes=256
[2024-01-15T10:30:50Z] tool=file_read path=/home/user/.openprx/memory/core.md status=denied reason=acl
```

#### 委托 Agent 权限隔离

对于委托 Agent，建议仅授予必要的文件操作权限：

```toml
# 只读 Agent — 仅用于代码审查
[agents.reviewer]
allowed_tools = ["file_read"]

# 全功能 Agent — 需要读写
[agents.developer]
allowed_tools = ["file_read", "file_write", "shell"]
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [记忆工具](#memory) — 记忆存储、检索和 ACL 机制
- [Shell 命令执行](#shell) — Shell 工具的沙箱配置
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解

---

## Git 操作 {#git}

`git_operations` 工具为 PRX Agent 提供结构化的 Git 版本控制操作能力。与通过 `shell` 工具直接执行 `git` 命令不同，`git_operations` 提供了类型安全的参数接口和标准化的输出格式，使 Agent 能够更可靠地进行版本控制操作。

该工具支持 Git 的常用操作：查看仓库状态、比较差异、创建提交、推送和拉取远程变更、查看提交日志以及分支管理。所有操作都在工作区仓库的上下文中执行，Agent 无需关心仓库路径等底层细节。

`git_operations` 在 `all_tools()` 模式下始终可用，无需额外配置。但可以通过工具策略限制 Agent 的 Git 操作权限。

### 配置

`git_operations` 工具默认无需特殊配置。通过工具策略控制访问权限：

```toml
[security.tool_policy.tools]
git_operations = "allow"       # "allow" | "deny" | "supervised"
```

建议在不同场景下使用不同策略：

```toml
# 代码审查 Agent — 仅读操作，建议 allow
[agents.reviewer]
allowed_tools = ["file_read", "git_operations"]

# 开发 Agent — 需要写操作，建议 supervised
[agents.developer]
allowed_tools = ["file_read", "file_write", "shell", "git_operations"]
```

在工作区级别配置 Git 行为：

```toml
[workspace]
path = "/home/user/projects/my-repo"  # 工作区路径
git_auto_commit = false                # 是否自动提交变更
git_branch_prefix = "prx/"            # Agent 创建分支时的前缀
```

### 使用方法

#### 查看仓库状态

```json
{
  "tool": "git_operations",
  "arguments": {
    "action": "status"
  }
}
```

返回：

```json
{
  "branch": "main",
  "clean": false,
  "staged": ["src/main.rs"],
  "modified": ["src/config.rs", "Cargo.toml"],
  "untracked": ["src/new_module.rs"],
  "ahead": 2,
  "behind": 0
}
```

#### 查看差异

```json
{
  "tool": "git_operations",
  "arguments": {
    "action": "diff",
    "target": "src/main.rs"
  }
}
```

#### 暂存文件

```json
{
  "tool": "git_operations",
  "arguments": {
    "action": "add",
    "files": ["src/main.rs", "src/config.rs"]
  }
}
```

#### 创建提交

```json
{
  "tool": "git_operations",
  "arguments": {
    "action": "commit",
    "message": "fix: 修复配置文件解析错误\n\n修正了 TOML 解析器在处理嵌套表时的类型转换问题。"
  }
}
```

#### 推送到远程

```json
{
  "tool": "git_operations",
  "arguments": {
    "action": "push",
    "remote": "origin",
    "branch": "main"
  }
}
```

#### 拉取远程变更

```json
{
  "tool": "git_operations",
  "arguments": {
    "action": "pull",
    "remote": "origin",
    "branch": "main"
  }
}
```

#### 查看提交日志

```json
{
  "tool": "git_operations",
  "arguments": {
    "action": "log",
    "limit": 10
  }
}
```

#### 分支管理

```json
// 列出分支
{
  "tool": "git_operations",
  "arguments": {
    "action": "branch",
    "sub_action": "list"
  }
}

// 创建新分支
{
  "tool": "git_operations",
  "arguments": {
    "action": "branch",
    "sub_action": "create",
    "name": "feature/new-tool"
  }
}

// 切换分支
{
  "tool": "git_operations",
  "arguments": {
    "action": "branch",
    "sub_action": "checkout",
    "name": "feature/new-tool"
  }
}
```

### 参数

#### 通用参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 是 | 操作类型（见下表） |

#### 操作类型及参数

| 操作 | 说明 | 额外参数 |
|------|------|----------|
| `status` | 查看仓库状态 | 无 |
| `diff` | 查看差异 | `target`（文件路径或分支名）、`staged`（是否仅显示暂存区差异） |
| `add` | 暂存文件 | `files`（文件路径列表） |
| `commit` | 创建提交 | `message`（提交消息，必填） |
| `push` | 推送 | `remote`（远程名）、`branch`（分支名） |
| `pull` | 拉取 | `remote`（远程名）、`branch`（分支名） |
| `log` | 提交日志 | `limit`（数量上限）、`since`（起始日期）、`author`（作者过滤） |
| `branch` | 分支管理 | `sub_action`（`list`/`create`/`checkout`/`delete`）、`name`（分支名） |

#### diff 参数详情

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `target` | string | 否 | — | 比较目标（文件路径或分支名），省略时显示所有变更 |
| `staged` | boolean | 否 | `false` | 是否仅显示暂存区的差异 |

#### log 参数详情

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `limit` | integer | 否 | `20` | 返回的最大提交数 |
| `since` | string | 否 | — | 起始日期（ISO 8601 格式） |
| `author` | string | 否 | — | 按作者名过滤 |

#### branch 参数详情

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `sub_action` | string | 是 | `list`（列出）、`create`（创建）、`checkout`（切换）、`delete`（删除） |
| `name` | string | 条件 | 分支名（`create`/`checkout`/`delete` 时必填） |

### 典型工作流

#### Agent 辅助代码提交

```
用户: 提交当前的修改

Agent:
1. [git_operations: status]  → 查看哪些文件被修改
2. [git_operations: diff]    → 查看具体变更内容
3. 分析变更，生成提交消息
4. [git_operations: add]     → 暂存相关文件
5. [git_operations: commit]  → 创建提交
```

#### Agent 辅助代码审查

```
用户: 审查 feature/auth 分支的变更

Agent:
1. [git_operations: diff, target="main..feature/auth"]  → 查看分支差异
2. [git_operations: log, branch="feature/auth"]          → 查看提交历史
3. [file_read: 修改的文件]                                → 详细审查代码
4. 输出审查意见
```

### 安全性

#### 写操作风险

Git 的写操作（commit、push、branch delete）可能产生不可逆的影响。建议：

| 操作 | 风险级别 | 建议策略 |
|------|----------|----------|
| status / diff / log | 低 | `allow` |
| add | 低 | `allow` |
| commit | 中 | `supervised` |
| push | 高 | `supervised` |
| branch create | 低 | `allow` |
| branch delete | 高 | `supervised` |
| pull | 中 | `allow`（可能产生冲突） |

#### Force Push 防护

`git_operations` 工具不支持 `--force` 参数，从根本上防止 force push 导致的代码丢失。如果确实需要 force push，用户必须通过 `shell` 工具手动执行。

#### 凭据安全

Git 操作可能涉及远程仓库认证。PRX 使用系统的 Git 凭据管理（credential helper），不在命令行中传递密码或 token。环境变量净化确保 `GIT_TOKEN` 等变量不会泄露。

#### 审计追踪

所有 Git 操作都记录在 PRX 审计日志中：

```
[2024-01-15T10:30:00Z] tool=git_operations action=status branch=main
[2024-01-15T10:30:05Z] tool=git_operations action=add files=["src/main.rs"]
[2024-01-15T10:30:10Z] tool=git_operations action=commit message="fix: ..."
[2024-01-15T10:30:15Z] tool=git_operations action=push remote=origin branch=main
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [Shell 命令执行](#shell) — 直接执行 git 命令的替代方案
- [文件操作](#file-operations) — 文件读写工具
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解

---

## 记忆工具 {#memory}

记忆工具是 PRX Agent 持久化知识管理的核心。通过 5 个专用工具——`memory_store`、`memory_forget`、`memory_get`、`memory_recall`、`memory_search`——Agent 可以存储事实和偏好、按键检索特定记忆、通过语义相似度回忆相关知识，以及对记忆库进行全文搜索。

PRX 的记忆系统采用分类架构，将记忆划分为 `core`（核心/永久）、`daily`（会话/每日）、`conversation`（对话上下文）三个内置分类，同时支持用户自定义分类。不同分类的记忆具有不同的生命周期和访问策略。

当启用 ACL 时，记忆工具会执行严格的访问控制——限制哪些 Agent 或会话可以读取或修改特定记忆条目，防止跨 Agent 信息泄露。`memory_recall` 工具在 ACL 模式下会被完全禁用，因为其语义搜索特性难以精确控制访问边界。

### 配置

在 `config.toml` 中配置记忆系统：

```toml
[memory]
# 存储后端："markdown" | "sqlite" | "postgres"
backend = "markdown"

# 记忆文件路径（markdown 后端）
path = "~/.openprx/memory"

# ACL 访问控制
acl_enabled = false       # 启用后限制跨 Agent 记忆访问

# 向量嵌入（用于语义搜索）
[memory.embeddings]
enabled = true
provider = "ollama"       # "ollama" | "openai" | "local"
model = "nomic-embed-text"
dimensions = 768
```

记忆工具的策略控制：

```toml
[security.tool_policy.tools]
memory_store = "allow"
memory_forget = "supervised"  # 删除操作建议监督
memory_get = "allow"
memory_recall = "allow"
memory_search = "allow"
```

### 工具详解

#### memory_store — 存储记忆

将事实、偏好或笔记持久化到长期记忆中。

```json
{
  "tool": "memory_store",
  "arguments": {
    "key": "user_preference_language",
    "content": "用户偏好使用中文交流，技术术语保留英文。",
    "category": "core",
    "tags": ["preference", "language"]
  }
}
```

#### memory_forget — 删除记忆

从长期记忆中移除特定条目。

```json
{
  "tool": "memory_forget",
  "arguments": {
    "key": "outdated_api_endpoint"
  }
}
```

#### memory_get — 检索记忆

按键精确检索单个记忆条目。

```json
{
  "tool": "memory_get",
  "arguments": {
    "key": "user_preference_language"
  }
}
```

#### memory_recall — 回忆记忆

通过关键词或语义相似度模糊查找相关记忆。**注意：当 `memory.acl_enabled = true` 时此工具被禁用。**

```json
{
  "tool": "memory_recall",
  "arguments": {
    "query": "用户的编程语言偏好",
    "limit": 5
  }
}
```

#### memory_search — 搜索记忆

对记忆条目进行全文搜索和/或向量搜索。

```json
{
  "tool": "memory_search",
  "arguments": {
    "query": "项目部署",
    "category": "core",
    "limit": 10,
    "search_type": "hybrid"
  }
}
```

### 参数

#### memory_store 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `key` | string | 是 | — | 记忆条目的唯一标识符 |
| `content` | string | 是 | — | 记忆内容 |
| `category` | string | 否 | `"core"` | 分类：`core`、`daily`、`conversation` 或自定义 |
| `tags` | string[] | 否 | `[]` | 标签列表，用于过滤和检索 |
| `metadata` | object | 否 | `{}` | 附加元数据（键值对） |

#### memory_forget 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `key` | string | 是 | 要删除的记忆条目的键 |

#### memory_get 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `key` | string | 是 | 要检索的记忆条目的键 |

#### memory_recall 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `query` | string | 是 | — | 搜索查询（关键词或自然语言） |
| `limit` | integer | 否 | `5` | 返回结果数量上限 |

#### memory_search 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `query` | string | 是 | — | 搜索查询 |
| `category` | string | 否 | — | 按分类过滤 |
| `tags` | string[] | 否 | — | 按标签过滤 |
| `limit` | integer | 否 | `10` | 返回结果数量上限 |
| `search_type` | string | 否 | `"hybrid"` | 搜索类型：`text`（全文）、`vector`（向量）、`hybrid`（混合） |

### 记忆分类

| 分类 | 生命周期 | 用途 | 示例 |
|------|----------|------|------|
| `core` | 永久 | 用户偏好、长期知识、系统事实 | 用户偏好中文交流 |
| `daily` | 会话级 | 当天的上下文信息、临时备忘 | 今天的工作计划 |
| `conversation` | 对话级 | 当前对话的上下文 | 正在讨论的代码文件 |
| 自定义 | 用户定义 | 按项目或领域组织 | `project_alpha`、`research` |

#### 分类的存储结构

以 Markdown 后端为例，记忆按分类存储在不同文件中：

```
~/.openprx/memory/
├── core.md            # 永久记忆
├── daily.md           # 会话记忆
├── conversation.md    # 对话记忆
├── project_alpha.md   # 自定义分类
└── .embeddings/       # 向量嵌入缓存
    ├── core.bin
    └── daily.bin
```

### 安全性

#### ACL 访问控制

当 `memory.acl_enabled = true` 时，记忆系统强制执行访问控制：

| 工具 | ACL 行为 |
|------|----------|
| `memory_store` | 记录创建者信息，设置默认访问权限 |
| `memory_forget` | 仅允许创建者或管理员删除 |
| `memory_get` | 检查请求者是否有权访问该条目 |
| `memory_recall` | **完全禁用**（从工具注册表中移除） |
| `memory_search` | 搜索结果仅返回请求者有权访问的条目 |

ACL 禁用 `memory_recall` 的原因：语义相似度搜索的模糊性使其难以精确控制信息边界。攻击者可能通过构造特定查询来探测不应访问的记忆内容。

#### 文件读取保护

当 ACL 启用时，`file_read` 工具会阻止直接读取记忆文件：

```
# 以下操作会被拒绝
file_read: ~/.openprx/memory/core.md  → 拒绝（ACL 保护）

# Agent 必须通过记忆工具访问
memory_get: key="user_preference"  → 允许（经过 ACL 检查）
```

#### 多 Agent 记忆隔离

在多 Agent 场景下，ACL 确保每个 Agent 只能访问自己的记忆：

```
Agent-A (memory_get: key="secret") → 允许（自己的记忆）
Agent-B (memory_get: key="secret") → 拒绝（Agent-A 的记忆）
```

#### 敏感信息保护

建议不要在记忆中存储以下敏感信息：

- 密码和 API 密钥
- 私钥和证书
- 个人身份信息（PII）
- 金融账户信息

如果必须存储，建议使用自定义分类并配合 ACL 限制访问：

```json
{
  "tool": "memory_store",
  "arguments": {
    "key": "api_config",
    "content": "API 端点: https://api.example.com (密钥通过环境变量提供)",
    "category": "secrets",
    "tags": ["sensitive"]
  }
}
```

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [记忆系统概览](/zh/prx/memory/) — 记忆架构和后端选择
- [Markdown 后端](/zh/prx/memory/#markdown) — Markdown 存储后端详解
- [SQLite 后端](/zh/prx/memory/#sqlite) — SQLite 存储后端详解
- [向量嵌入](/zh/prx/memory/retrieval#embeddings) — 语义搜索和嵌入配置
- [文件操作](#file-operations) — file_read 的 ACL 集成说明

---

## 会话与代理 {#sessions}

会话和代理工具是 PRX 多 Agent 编排系统的核心。通过这些工具，一个 Agent 可以派生异步子 Agent、向运行中的子 Agent 发送消息、管理并发会话、将复杂任务委托给专门的 Agent。这是 PRX 实现"主进程规划、子进程执行"工作模式的基础。

PRX 的多 Agent 架构分为两层：**会话管理**（sessions_spawn/send/list/history 等）负责低层的进程生命周期和通信；**委托系统**（delegate/agents_list）提供高层的任务分配和 Agent 路由。两者协同工作，支持从简单的并行任务到复杂的依赖链和条件执行。

这组工具在 `all_tools()` 模式下注册。其中 `delegate` 和 `agents_list` 仅在 `config.toml` 中定义了 Agent 配置时才可用。

### 配置

#### 会话配置

```toml
[sessions]
max_concurrent = 10          # 最大并发子 Agent 数量
default_timeout_secs = 300   # 子 Agent 默认超时（5分钟）
history_retention = 100      # 保留的历史会话数量
auto_announce = true         # 子 Agent 完成后自动回报结果
```

#### 委托 Agent 定义

```toml
# 研究员 Agent
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "你是一个研究助手。负责搜索和整理信息。"
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

# 代码审查 Agent
[agents.code_reviewer]
provider = "openai"
model = "gpt-4o"
system_prompt = "你是一个代码审查专家。仔细检查代码质量和安全性。"
agentic = true
max_iterations = 5
allowed_tools = ["file_read", "shell"]

# 轻量级 Agent（使用更快的模型）
[agents.quick_helper]
provider = "openai"
model = "gpt-4o-mini"
system_prompt = "你是一个快速助手。简洁高效地完成任务。"
agentic = false
max_iterations = 3
allowed_tools = ["shell", "file_read"]
```

#### 工具策略

```toml
[security.tool_policy.groups]
sessions = "allow"         # 组级别允许所有会话工具

[security.tool_policy.tools]
delegate = "allow"         # 允许委托
sessions_spawn = "allow"   # 允许派生子 Agent
```

### 使用方法

#### sessions_spawn — 派生子 Agent

派生一个异步子 Agent 在后台运行，立即返回运行 ID：

```json
{
  "tool": "sessions_spawn",
  "arguments": {
    "task": "搜索最近一周关于 Rust async 的博客文章，整理一份摘要",
    "agent": "researcher",
    "notify": true
  }
}
```

返回：

```json
{
  "run_id": "sess_abc123",
  "status": "running",
  "message": "子 Agent 已启动，完成后会自动通知"
}
```

#### sessions_send — 向子 Agent 发消息

向运行中的子 Agent 发送补充指令或信息：

```json
{
  "tool": "sessions_send",
  "arguments": {
    "run_id": "sess_abc123",
    "message": "重点关注 Tokio 1.36 的变更"
  }
}
```

#### sessions_list — 列出会话

```json
{
  "tool": "sessions_list",
  "arguments": {}
}
```

返回：

```json
{
  "sessions": [
    {"run_id": "sess_abc123", "agent": "researcher", "status": "running", "elapsed": "45s"},
    {"run_id": "sess_def456", "agent": "code_reviewer", "status": "completed", "elapsed": "2m30s"}
  ]
}
```

#### sessions_history — 查看对话日志

```json
{
  "tool": "sessions_history",
  "arguments": {
    "run_id": "sess_abc123"
  }
}
```

#### delegate — 委托任务

将任务委托给指定的 Agent，同步等待结果：

```json
{
  "tool": "delegate",
  "arguments": {
    "agent": "code_reviewer",
    "task": "审查 src/tools/shell.rs 中的安全性问题，特别关注命令注入风险",
    "context": {
      "file": "src/tools/shell.rs"
    }
  }
}
```

#### agents_list — 列出可用 Agent

```json
{
  "tool": "agents_list",
  "arguments": {}
}
```

返回所有已配置的 Agent 及其能力：

```json
{
  "agents": [
    {
      "name": "researcher",
      "model": "claude-sonnet-4-20250514",
      "tools": ["web_search_tool", "web_fetch", "file_read", "memory_store"],
      "agentic": true
    },
    {
      "name": "code_reviewer",
      "model": "gpt-4o",
      "tools": ["file_read", "shell"],
      "agentic": true
    }
  ]
}
```

### 参数

#### sessions_spawn 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `task` | string | 是 | — | 子 Agent 要执行的任务描述 |
| `agent` | string | 否 | 默认 Agent | 使用的 Agent 名称（对应 `[agents.xxx]` 配置） |
| `notify` | boolean | 否 | `true` | 完成后是否自动通知主 Agent |
| `timeout` | integer | 否 | 配置值 | 超时秒数 |

#### sessions_send 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `run_id` | string | 是 | 目标子 Agent 的运行 ID |
| `message` | string | 是 | 要发送的消息 |

#### sessions_list 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `status` | string | 否 | — | 按状态过滤：`running`、`completed`、`failed` |

#### sessions_history 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `run_id` | string | 是 | 要查看历史的运行 ID |

#### delegate 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `agent` | string | 是 | — | 委托目标 Agent 名称 |
| `task` | string | 是 | — | 任务描述 |
| `context` | object | 否 | `{}` | 上下文信息（键值对） |

#### agents_list 参数

此工具无参数。

### 工作模式

#### 并行子 Agent

主 Agent 同时派生多个子 Agent 处理不同任务：

```
主 Agent
  ├─ sessions_spawn → 子 Agent A（搜索文档）
  ├─ sessions_spawn → 子 Agent B（审查代码）
  └─ sessions_spawn → 子 Agent C（运行测试）
      │
      ├─ 子 Agent A 完成 → 自动通知
      ├─ 子 Agent B 完成 → 自动通知
      └─ 子 Agent C 完成 → 自动通知
          │
          └─ 主 Agent 汇总结果
```

#### 同步委托

主 Agent 将任务委托给专门的 Agent，同步等待结果：

```
主 Agent → delegate(code_reviewer, "审查安全性") → 等待 → 获取结果 → 继续推理
```

#### 引导式交互

主 Agent 可以在子 Agent 运行过程中发送补充指令：

```
主 Agent → sessions_spawn(researcher, "调研 WASM 生态")
         → sessions_send(run_id, "重点关注 WASI Preview 2")
         → sessions_send(run_id, "对比 Wasmtime 和 Wasmer")
         → 子 Agent 完成 → 获取结果
```

### 安全性

#### 工具隔离

每个委托 Agent 只能使用 `allowed_tools` 中定义的工具。这确保了：

- 研究 Agent 不能执行 shell 命令
- 代码审查 Agent 不能修改文件
- 轻量 Agent 不能访问网络

```toml
[agents.researcher]
allowed_tools = ["web_search_tool", "web_fetch"]  # 仅搜索能力
```

#### 资源限制

子 Agent 受 `max_iterations` 限制，防止无限循环：

```toml
[agents.researcher]
max_iterations = 10   # 最多 10 次工具调用
```

全局并发限制防止资源耗尽：

```toml
[sessions]
max_concurrent = 10   # 最多 10 个并发子 Agent
```

#### 凭据隔离

委托 Agent 支持独立的 API 凭据（`fallback_credentials`），确保不同 Agent 使用不同的 API 密钥，避免凭据共享风险。

#### 信息流控制

子 Agent 完成后的结果会自动传回主 Agent（当 `auto_announce = true`）。但子 Agent 之间默认无法直接通信，所有信息必须经过主 Agent 中转。这种星型拓扑确保主 Agent 对信息流拥有完全控制权。

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [Agent 运行时](/zh/prx/agent/runtime) — Agent 执行模型详解
- [子 Agent](/zh/prx/agent/runtime#subagents) — 子 Agent 架构和生命周期
- [会话 Worker](/zh/prx/agent/runtime#session-worker) — 后台会话处理
- [安全策略](/zh/prx/security/policy-engine) — 工具策略管道详解

---

## 定时任务工具 {#cron-tools}

PRX 提供 9 个定时任务和调度工具，构成完整的时间驱动自动化体系。从传统的 cron 表达式到自然语言时间描述，从简单的周期执行到带依赖链的复杂工作流，这组工具让 Agent 能够在无人值守的情况下执行定期任务。

定时任务工具分为两个层次：**基础 cron 工具**（cron_add/list/remove/update/run/runs）提供标准的 cron 任务管理；**高级调度工具**（schedule/xin）提供自然语言调度和依赖链执行。两者在 `all_tools()` 模式下始终可用。

Xin 调度引擎是 PRX 的高级调度器，支持任务之间的依赖关系、条件执行、失败重试和并发控制。它适用于需要多步骤协作的复杂自动化场景。

### 配置

在 `config.toml` 中配置定时任务系统：

```toml
[cron]
enabled = true
storage = "sqlite"            # 任务存储后端："memory" | "sqlite" | "file"
storage_path = "~/.openprx/cron.db"

# 执行配置
max_concurrent_jobs = 5       # 最大并发执行任务数
default_timeout_secs = 300    # 默认任务超时（5分钟）
retry_on_failure = false      # 失败是否自动重试
max_retries = 3               # 最大重试次数

# Xin 调度引擎
[cron.xin]
enabled = true
dag_max_depth = 10            # 依赖链最大深度
```

工具策略控制：

```toml
[security.tool_policy.groups]
automation = "allow"           # 组级别允许自动化工具

[security.tool_policy.tools]
cron_add = "supervised"        # 添加定时任务需审批
cron_remove = "supervised"     # 删除定时任务需审批
cron_run = "allow"             # 手动触发允许
```

### 使用方法

#### cron_add — 添加定时任务

```json
{
  "tool": "cron_add",
  "arguments": {
    "name": "daily_report",
    "schedule": "0 9 * * *",
    "command": "生成今日工作报告并发送到 Telegram",
    "description": "每天早上 9 点生成并发送工作日报",
    "enabled": true
  }
}
```

Cron 表达式快速参考：

```
* * * * *
│ │ │ │ │
│ │ │ │ └── 星期（0-7，0和7都是周日）
│ │ │ └──── 月份（1-12）
│ │ └────── 日（1-31）
│ └──────── 小时（0-23）
└────────── 分钟（0-59）

常用表达式：
  0 9 * * *        每天 9:00
  0 */2 * * *      每 2 小时
  0 9 * * 1-5      工作日 9:00
  */5 * * * *      每 5 分钟
  0 0 1 * *        每月 1 号 0:00
```

#### cron_list — 列出定时任务

```json
{
  "tool": "cron_list",
  "arguments": {}
}
```

返回：

```json
{
  "jobs": [
    {
      "id": "job_001",
      "name": "daily_report",
      "schedule": "0 9 * * *",
      "description": "每天早上 9 点生成并发送工作日报",
      "enabled": true,
      "last_run": "2024-01-15T09:00:02Z",
      "next_run": "2024-01-16T09:00:00Z",
      "status": "idle"
    }
  ]
}
```

#### cron_remove — 删除定时任务

```json
{
  "tool": "cron_remove",
  "arguments": {
    "id": "job_001"
  }
}
```

#### cron_update — 更新定时任务

```json
{
  "tool": "cron_update",
  "arguments": {
    "id": "job_001",
    "schedule": "0 8 * * 1-5",
    "description": "工作日早上 8 点发送日报"
  }
}
```

#### cron_run — 手动触发

```json
{
  "tool": "cron_run",
  "arguments": {
    "id": "job_001"
  }
}
```

#### cron_runs — 查看执行历史

```json
{
  "tool": "cron_runs",
  "arguments": {
    "id": "job_001",
    "limit": 10
  }
}
```

返回：

```json
{
  "runs": [
    {
      "run_id": "run_abc123",
      "started_at": "2024-01-15T09:00:02Z",
      "finished_at": "2024-01-15T09:00:45Z",
      "status": "success",
      "duration_ms": 43000
    },
    {
      "run_id": "run_def456",
      "started_at": "2024-01-14T09:00:01Z",
      "finished_at": "2024-01-14T09:01:30Z",
      "status": "failed",
      "error": "网络超时"
    }
  ]
}
```

#### schedule — 自然语言调度

```json
{
  "tool": "schedule",
  "arguments": {
    "task": "检查 GitHub 仓库的新 issue 并分类",
    "when": "every 30 minutes during business hours",
    "recurring": true
  }
}
```

支持的自然语言表达：

- `in 5 minutes` — 5 分钟后执行
- `tomorrow at 9am` — 明天早上 9 点
- `every hour` — 每小时
- `every weekday at 8:30` — 工作日 8:30
- `every 30 minutes during business hours` — 工作时间内每 30 分钟

#### xin — Xin 调度引擎

```json
{
  "tool": "xin",
  "arguments": {
    "action": "create_dag",
    "dag": {
      "name": "release_pipeline",
      "tasks": [
        {
          "id": "test",
          "command": "cargo test",
          "timeout": 300
        },
        {
          "id": "build",
          "command": "cargo build --release",
          "depends_on": ["test"],
          "timeout": 600
        },
        {
          "id": "deploy",
          "command": "发布到生产环境",
          "depends_on": ["build"],
          "condition": "build.exit_code == 0"
        }
      ]
    }
  }
}
```

### 参数

#### cron_add 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `name` | string | 是 | — | 任务名称 |
| `schedule` | string | 是 | — | Cron 表达式 |
| `command` | string | 是 | — | 要执行的命令或任务描述 |
| `description` | string | 否 | — | 任务说明 |
| `enabled` | boolean | 否 | `true` | 是否启用 |
| `timeout` | integer | 否 | 配置值 | 超时秒数 |

#### cron_update 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | string | 是 | 任务 ID |
| `schedule` | string | 否 | 新的 cron 表达式 |
| `command` | string | 否 | 新的命令 |
| `description` | string | 否 | 新的说明 |
| `enabled` | boolean | 否 | 是否启用 |

#### cron_remove / cron_run 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | string | 是 | 任务 ID |

#### cron_runs 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | string | 是 | — | 任务 ID |
| `limit` | integer | 否 | `20` | 返回记录数上限 |

#### schedule 参数

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `task` | string | 是 | — | 任务描述 |
| `when` | string | 是 | — | 自然语言时间表达 |
| `recurring` | boolean | 否 | `false` | 是否为周期性任务 |

#### xin 参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `action` | string | 是 | 操作类型：`create_dag`、`run_dag`、`status`、`cancel` |
| `dag` | object | 条件 | DAG 定义（`create_dag` 时必填） |
| `dag_id` | string | 条件 | DAG ID（`run_dag`、`status`、`cancel` 时必填） |

### Xin 调度引擎

Xin 是 PRX 内置的高级调度引擎，支持有向无环图（DAG）任务编排：

#### 核心特性

- **依赖链** — 任务可以声明对其他任务的依赖，自动按拓扑序执行
- **条件执行** — 任务可以根据前置任务的结果决定是否执行
- **并发控制** — 无依赖关系的任务自动并行执行
- **失败重试** — 支持配置重试次数和退避策略
- **超时控制** — 每个任务独立的超时设置

#### DAG 执行流程

```
test ─┐
      ├─→ build ─→ deploy
lint ─┘           ↑
                  │ (condition: build.success)
```

在上述 DAG 中：
1. `test` 和 `lint` 并行执行（无依赖）
2. `build` 等待 `test` 和 `lint` 都完成
3. `deploy` 仅在 `build` 成功时执行

### 安全性

#### 任务权限

定时任务以 PRX Agent 的权限执行，继承 Agent 的工具策略和沙箱配置。建议：

- 对 `cron_add` 和 `cron_remove` 设置 `supervised` 策略
- 限制定时任务可使用的工具范围
- 定期审查已注册的定时任务列表

#### 超时保护

所有定时任务都有超时限制，防止任务卡死或无限运行：

```toml
[cron]
default_timeout_secs = 300   # 默认 5 分钟
```

#### 并发限制

`max_concurrent_jobs` 防止过多任务同时执行导致资源耗尽。超过限制的任务会排队等待。

#### 审计日志

所有定时任务操作（创建、删除、执行、失败）都会记录在审计日志中，方便追溯和问题排查。

### 相关文档

- [工具概览](/zh/prx/tools/) — 所有工具的分类参考
- [定时任务系统](/zh/prx/cron/) — 定时任务架构概览
- [心跳检查](/zh/prx/cron/#heartbeat) — 系统心跳和健康检查
- [任务管理](/zh/prx/cron/#tasks) — 任务类型和执行策略
- [配置参考](/zh/prx/config/reference) — 完整 config.toml 参考
