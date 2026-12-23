---
title: CLI 命令参考
description: sylvode 命令行工具：Flow 命令与工作区命令、全局参数、配置、输出格式和退出码，以及遗留的 mcp-server CLI 名称。
---
# CLI 命令参考

`sylvode` 是 Sylvode 的命令行工具，包含两类命令：

- **Flow 命令** -- `features`、`objects`、`collections`、`records`、`collab`、`deliveries` -- 用于 Flow 对象、Collection、记录和协作诊断。
- **工作区命令** -- `projects`、`work-items`、`comments`、`labels`、`sprints`、`search`、`files`、`operation-logs`、`forms`、`industry`、`tools`（共 11 个命令组） -- 用于项目、Issue、通用表单 v2、行业动作及工作区中的其他内容。

每条命令都连接到一个正在运行的 Sylvode API；CLI 不保存任何本地状态。`sylvode` 没有 `serve`、`doctor` 或 `service` 命令：这些命令位于 `mcp-server` 二进制上（参见 [`mcp-server` 运维命令](#mcp-server-operations) 与 [MCP 服务器](/zh/sylvode/mcp-server/)）。

## 安装

`sylvode` 是 Sylvode 仓库中 `mcp-server` 包的一个二进制：

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release` 会把它与其他二进制一起构建。

## 配置

`sylvode` 读取 Sylvode 配置文件中的 `[mcp]` 段，不读取任何环境变量：

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

除非用 `--config` 指定其他文件，否则使用相对于当前工作目录的 `config/sylvode.toml`。新文件不存在时会改用遗留的 `config/openpr.toml`，并在 stderr 上输出弃用警告；如果两者同时存在，命令会失败，直到用 `--config` 选定其中一个。

CLI 通过 `cli` 传输方式出示令牌，而 Bot Token 只能在创建时指定的传输面上使用。请使用 `POST /api/v1/workspaces/{workspace_id}/bots` 并带上 `"transport_surface": "cli"` 创建令牌；参见 [Bot Token](/zh/sylvode/workspace/#bot-tokens)。

## 全局参数

| 参数 | 说明 | 默认值 |
|--------|-------------|---------|
| `--config <PATH>` | 配置文件 | `config/sylvode.toml`（回退到遗留的 `config/openpr.toml`） |
| `--format <FORMAT>` | `json`（稳定的机器契约）或 `table`（供人阅读的显示） | `json` |
| `--api-url <API_URL>` | 覆盖 `mcp.api_url` | -- |
| `--bot-token <BOT_TOKEN>` | 覆盖 `mcp.bot_token` | -- |

工作区命令还接受 `--workspace-id <WORKSPACE_ID>`，用于覆盖 `mcp.workspace_id`。令牌最好放在配置文件中：通过 `argv` 传入的值可被本机其他进程读取。

运行 `sylvode <COMMAND> --help` 查看某条命令的参数。`sylvode` 没有 `--version` 参数。

## 输出与退出码

两类命令遵循不同的输出约定：

| | Flow 命令 | 工作区命令 |
|---|---|---|
| `--format json` 输出 | 紧凑的 `sylvode.cli.v1` 包装，含 `schema_version`、`ok`、`command`、`data` 或 `error`，以及 `request_id` | 经 MCP 工具层返回的工具文本（格式化后的 API 包装），不带 `sylvode.cli.v1` 外层 |
| 失败 | 失败包装输出到 stdout | 消息输出到 stderr，stdout 为空 |
| 退出码 | 见下方完整表格 | `0` 成功，`1` 失败，`2` 参数无效 |
| 工作区选择 | 需要工作区的命令各自使用 `--workspace <ID>` | 全局 `--workspace-id`，默认取 `mcp.workspace_id` |
| 请求路径 | 直接调用 REST API | 经过 MCP 工具层，包括其项目策略检查和工具审计 |

Flow 命令的成功与失败输出如下：

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Flow 命令退出码：

| 退出码 | 含义 |
|-----:|---------|
| 0 | 成功 |
| 2 | 本地参数、JSON 或文件无效；未发送请求 |
| 3 | 未认证 |
| 4 | 禁止访问，或功能/策略已禁用 |
| 5 | 未找到 |
| 6 | 状态过期或冲突；重新读取后重试 |
| 7 | 协议或远端负载无效 |
| 8 | 超出配额、速率、大小或复杂度限制 |
| 9 | 临时故障（排空中、网络、争用）；可安全重试 |
| 10 | 校验或完整性命令运行后发现不一致 |
| 11 | 服务端永久拒绝；重试无济于事 |

## 工作区命令

| 命令 | 用法 |
|---------|----------|
| `projects list` | 列出工作区中的所有项目 |
| `projects get <ID>` | 通过 UUID 获取项目 |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | 创建项目。key 只能包含大写字母和数字 |
| `work-items list --project <PROJECT> [--state <STATE>]` | 列出项目中的工作项 |
| `work-items get <ID>` | 通过 UUID 或标识符（例如 `PRX-42`）获取工作项 |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | 创建工作项。`--state` 默认为 `backlog`，`--priority` 默认为 `medium` |
| `work-items search --query <QUERY>` | 搜索工作项 |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | 更新工作项 |
| `comments list --work-item <WORK_ITEM>` | 列出工作项的评论 |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | 创建评论 |
| `labels list [--project <PROJECT>]` | 列出工作区标签，或某个项目的标签 |
| `sprints list --project <PROJECT>` | 列出项目的 Sprint |
| `search <QUERY>` | 工作区全局搜索 |
| `files upload --file <FILE>` | 从磁盘上传文件 |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | 列出仅含元数据的 Bot 操作记录，最新的在前（`--limit` 默认为 50） |
| `forms types [--contract 1\|2] [--json]` | 获取通用表单字段类型目录（契约 1 为 32 种旧类型，契约 2 为 44 种类型） |
| `forms options --form-id <ID> [--field-id <FID>] [-q <QUERY>] [--parent-id <PID>] [--cursor <N>] [--limit <N>] [--contract 1\|2] [--input <PATH\|->] [--json]` | 分页查询表单字段的可选项 |
| `forms records validate --form-id <ID> [--contract 1\|2] [--input <PATH\|->] [--require-valid] [--json]` | 预校验表单记录值而不写入数据库 |
| `forms records query --form-id <ID> [--contract 2] [--input <PATH\|->] [--json]` | 运行契约 v2 类型化筛选、排序、`group_by` 和指标查询 |
| `industry describe --project-id <ID> [--form-id <FID>] [--json]` | 查看项目已启用的行业配置与闭集动作 |
| `industry preview --project-id <ID> [--input <PATH\|->] [--json]` | 预览闭集行业动作并获取绑定的 `preview_digest` |
| `industry request --project-id <ID> [--input <PATH\|->] [--json]` | 提交闭集行业动作的执行或审批请求 |
| `industry install-preview [--workspace-id <ID>] [--input <PATH\|->] [--json]` | 预览将签名包安装到工作区或项目范围 |
| `industry install-request [--workspace-id <ID>] [--input <PATH\|->] [--json]` | 提交签名包安装请求以待管理员审批 |
| `industry upgrade-request [--installation-id <ID>] [--input <PATH\|->] [--json]` | 为已安装包请求新一代升级 |
| `tools call --name <NAME> [--args-json <JSON>]` | 按名称调用任意 MCP 工具，参数为 JSON 对象（默认 `{}`） |

`tools call` 可以调用所有 MCP 工具，因此能覆盖没有专用子命令的任何操作。它与其他工具调用一样，经过相同的 schema 校验、策略检查和审计。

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

## Flow 命令

会改变状态的命令必须提供 `--idempotency-key`；使用相同的 key 重复执行命令时，会重放原始结果，而不会重复应用。

| 命令 | 用法 |
|---------|----------|
| `features flow get` | `--workspace <ID>`；读取 `flow_enabled`、`default_member_level` 和 `authz_epoch` |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`；仅限工作区管理员 |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`；创建页面、导航器或 Collection |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`：`--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`：`--kind <TYPE>`；`unlink`：`--relation <ID>`；两者都需 `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`：`--target-type <TYPE> --target <ID> [--display-file <FILE>]`；`unreference`：`--reference <ID>`；两者都需 `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`：`[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`：`--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`：`--collection <ID>`；两者都需 `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`；工作区健康状况、延迟和完整性摘要 |
| `collab inspect <ID>` | 单个对象的文档元数据；从不返回原始字节 |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` 或 `--execute`，`--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`；单个对象的含历史数据包 |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

每条命令的 `--help` 输出是其参数的权威列表。

## `mcp-server` 运维命令 {#mcp-server-operations}

除 `mcp-server serve` 外，`mcp-server` 二进制还提供两条宿主机运维命令：

| 命令 | 用法 |
|---------|----------|
| `mcp-server doctor [--json] [--cli <CLI>...] [--as-service]` | 检查配置文件、`tmux`、已注册的代理 CLI、Runner 可用性与 API 连通性 |
| `mcp-server service install [--transport http\|sse] [--working-dir <DIR>] [--name <INST>] [--scope user\|system] [--user <USER>] [--no-start] [--dry-run]` | 渲染、启用并启动原生系统服务（Linux `systemd` / macOS `launchd`） |
| `mcp-server service uninstall\|start\|stop\|restart\|status [--name <INST>] [--scope user\|system]` | 管理已安装的系统服务 |
| `mcp-server service logs [--name <INST>] [--scope user\|system] [-f] [-n <LINES>]` | 查看或跟踪服务日志 |

## 遗留的 `mcp-server` CLI

`mcp-server` 可执行文件仍然接受这十一条工作区命令 -- 与 `sylvode` 使用相同的命令定义和处理逻辑，标准输出和退出码逐字节一致 -- 并且每个进程在 stderr 上输出一行弃用提示：

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve`、`mcp-server doctor` 和 `mcp-server service` 不会发出警告。Flow 命令只存在于 `sylvode` 下。遗留的 CLI 名称在 Sylvode v2.0 之前不会移除；参见[从 OpenPR 迁移](/zh/sylvode/getting-started/installation#migrating-from-openpr)。

## 脚本示例

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## 参见

- [MCP 服务器](/zh/sylvode/mcp-server/) -- 工作区命令所调用的 MCP 工具
- [配置](/zh/sylvode/configuration/) -- `[mcp]` 段
- [API 参考](/zh/sylvode/api/) -- REST API
