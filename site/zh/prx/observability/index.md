---
title: 可观测性
description: PRX 可观测性功能概览，包括指标、追踪和日志。
---
# 可观测性

PRX 通过指标、分布式追踪和结构化日志提供全面的可观测性。这些功能支持对 Agent 操作进行监控、调试和性能优化。

## 概述

| 功能 | 后端 | 用途 |
|------|------|------|
| [Prometheus 指标](#prometheus) | Prometheus | 定量监控（请求率、延迟、错误） |
| [OpenTelemetry](#opentelemetry) | OTLP 兼容 | 分布式追踪和 span 级分析 |
| 结构化日志 | stdout/文件 | 详细的运行日志 |

## 快速开始

在 `config.toml` 中启用可观测性：

```toml
[observability]
log_level = "info"
log_format = "json"  # "json" | "pretty"

[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"

[observability.tracing]
enabled = false
endpoint = "http://localhost:4317"
```

## 关键指标

PRX 暴露以下方面的指标：

- **Agent 性能** -- 会话时长、每会话轮次、工具调用
- **LLM 提供商** -- 请求延迟、token 使用量、错误率、成本
- **记忆** -- 回忆延迟、存储大小、压缩频率
- **系统** -- CPU 使用率、内存消耗、活跃连接

## 相关页面

- [Prometheus 指标](#prometheus)
- [OpenTelemetry 追踪](#opentelemetry)
- [心跳](/zh/prx/cron/#heartbeat)

---

## Prometheus 指标 {#prometheus}

PRX 暴露 Prometheus 兼容的指标端点，用于与 Grafana、Datadog 和 AlertManager 等监控系统集成。

### 端点

启用后，指标可在以下地址访问：

```
http://127.0.0.1:9090/metrics
```

### 可用指标

#### Agent 指标

| 指标 | 类型 | 描述 |
|------|------|------|
| `prx_sessions_total` | Counter | 创建的总会话数 |
| `prx_sessions_active` | Gauge | 当前活跃会话 |
| `prx_session_duration_seconds` | Histogram | 会话时长 |
| `prx_turns_total` | Counter | 总对话轮次 |
| `prx_tool_calls_total` | Counter | 总工具调用（按工具名） |

#### LLM 提供商指标

| 指标 | 类型 | 描述 |
|------|------|------|
| `prx_llm_requests_total` | Counter | 总 LLM 请求（按提供商、模型） |
| `prx_llm_request_duration_seconds` | Histogram | LLM 请求延迟 |
| `prx_llm_tokens_total` | Counter | 总 token 数（输入/输出，按模型） |
| `prx_llm_errors_total` | Counter | LLM 错误（按类型） |
| `prx_llm_cost_dollars` | Counter | 预估成本（美元） |

#### 系统指标

| 指标 | 类型 | 描述 |
|------|------|------|
| `prx_memory_usage_bytes` | Gauge | 进程内存使用 |
| `prx_cpu_usage_ratio` | Gauge | 进程 CPU 使用率 |

### 配置

```toml
[observability.metrics]
enabled = true
bind = "127.0.0.1:9090"
path = "/metrics"
```

### 相关页面

- [可观测性概览](/zh/prx/observability/)
- [OpenTelemetry 追踪](#opentelemetry)

---

## OpenTelemetry {#opentelemetry}

PRX 支持 OpenTelemetry (OTLP) 分布式追踪。追踪提供 span 级别的 Agent 操作可见性，包括 LLM 调用、工具执行和记忆操作。

### 概述

每个 Agent 操作创建一个包含嵌套 span 的 trace：

```
Session
  └── Turn
       ├── 记忆回忆 (span)
       ├── LLM 请求 (span)
       │    ├── Token 流式传输
       │    └── 响应解析
       └── 工具执行 (span)
            ├── 策略检查
            └── 沙箱运行
```

### 配置

```toml
[observability.tracing]
enabled = false
endpoint = "http://localhost:4317"  # OTLP gRPC 端点
protocol = "grpc"  # "grpc" | "http"
service_name = "prx"
sample_rate = 1.0  # 0.0 到 1.0
```

### 支持的后端

PRX 可以将追踪数据导出到任何 OTLP 兼容的后端：

- Jaeger
- Grafana Tempo
- Honeycomb
- Datadog
- AWS X-Ray（通过 OTLP collector）

### Span 属性

附加到 span 的常用属性：

| 属性 | 描述 |
|------|------|
| `prx.session_id` | Agent 会话标识符 |
| `prx.provider` | LLM 提供商名称 |
| `prx.model` | 模型标识符 |
| `prx.tool` | 工具名称（工具 span） |
| `prx.tokens.input` | 输入 token 数 |
| `prx.tokens.output` | 输出 token 数 |

### 相关页面

- [可观测性概览](/zh/prx/observability/)
- [Prometheus 指标](#prometheus)

---

## 费用追踪 {#cost-tracking}

PRX 内置费用追踪系统，自动记录每次 LLM 调用的 token 用量和计算成本。支持按 provider、model、agent、会话等多维度统计，帮助团队控制 AI 支出。

### 概述

费用追踪覆盖 LLM 使用的全生命周期：

- **Token 计量** -- 自动记录每次调用的 input / output / cache token 数量
- **成本计算** -- 根据配置的价格表计算每次调用的费用
- **多维聚合** -- 按 provider、model、agent、用户、时间段聚合统计
- **预算告警** -- 当费用接近或超过预算时发送通知
- **使用报告** -- 生成每日/每周/每月的使用报告

### 核心结构体

#### `TokenUsage`

每次 LLM 调用产生的 token 使用记录：

```rust
pub struct TokenUsage {
    /// 输入 token 数量
    pub input_tokens: u64,
    /// 输出 token 数量
    pub output_tokens: u64,
    /// 缓存命中的 input token 数量
    pub cache_read_tokens: u64,
    /// 写入缓存的 token 数量
    pub cache_write_tokens: u64,
    /// LLM 提供商
    pub provider: String,
    /// 模型名称
    pub model: String,
    /// 调用时间
    pub timestamp: DateTime<Utc>,
    /// 关联的 agent ID
    pub agent_id: Option<String>,
    /// 关联的会话 ID
    pub session_id: Option<String>,
}
```

#### `CostTracker`

累积器，负责汇总和持久化费用数据：

```rust
pub struct CostTracker {
    /// 内存中的累积费用
    accumulated: DashMap<CostKey, CostEntry>,
    /// 价格表
    pricing: PricingTable,
    /// 预算配置
    budget: Option<BudgetConfig>,
    /// 持久化后端
    store: Box<dyn CostStore>,
}

impl CostTracker {
    /// 记录一次 token 使用
    pub async fn record(&self, usage: &TokenUsage) -> Result<()>;

    /// 查询指定时间范围的费用统计
    pub async fn query(&self, filter: &CostFilter) -> Result<CostReport>;

    /// 检查预算是否超限
    pub async fn check_budget(&self) -> Result<BudgetStatus>;

    /// 重置指定时间段的统计
    pub async fn reset(&self, period: &TimePeriod) -> Result<()>;
}
```

### 配置

#### 基础配置

```toml
[observability.cost]
enabled = true

# 持久化后端: "memory" | "sqlite" | "postgres"
store = "sqlite"
store_path = "~/.local/share/prx/cost.db"

# 价格表（默认使用内置价格，可覆盖）
[observability.cost.pricing]
# 自定义模型价格（每百万 token）
[observability.cost.pricing.overrides."openai/gpt-4o"]
input = 2.50
output = 10.00
cache_read = 1.25

[observability.cost.pricing.overrides."anthropic/claude-sonnet-4-20250514"]
input = 3.00
output = 15.00
cache_read = 0.30
```

#### 预算告警配置

```toml
[observability.cost.budget]
# 每日预算上限（美元）
daily_limit = 10.00

# 每月预算上限
monthly_limit = 200.00

# 告警阈值（百分比）
warn_threshold = 0.8   # 达到 80% 时告警
critical_threshold = 0.95  # 达到 95% 时严重告警

# 超预算行为: "warn" | "throttle" | "block"
on_exceed = "warn"

# 告警通知渠道
notify_channels = ["telegram", "email"]
```

#### 按 Agent 预算

```toml
[observability.cost.budget.agents."research-agent"]
daily_limit = 5.00
monthly_limit = 100.00

[observability.cost.budget.agents."coding-agent"]
daily_limit = 20.00
monthly_limit = 500.00
```

### 使用方法

#### CLI 命令

```bash
# 查看今日费用摘要
prx cost summary

# 查看本月费用
prx cost summary --period month

# 按 provider 分组
prx cost summary --group-by provider

# 按 model 分组
prx cost summary --group-by model

# 按 agent 分组
prx cost summary --group-by agent

# 指定时间范围
prx cost summary --from 2026-03-01 --to 2026-03-21

# 导出 CSV 报告
prx cost export --format csv --output cost-report.csv

# 导出 JSON 报告
prx cost export --format json --output cost-report.json

# 查看预算状态
prx cost budget

# 查看详细的调用级别日志
prx cost log --limit 50
```

#### CLI 输出示例

```
$ prx cost summary --group-by model

Period: 2026-03-01 ~ 2026-03-21

Model                          Calls   Input Tokens   Output Tokens   Cost (USD)
─────────────────────────────────────────────────────────────────────────────────
anthropic/claude-sonnet-4-20250514        142     1,245,000       312,000       $8.43
openai/gpt-4o                  89       890,000       156,000       $3.78
anthropic/claude-haiku-3       1,023    5,120,000     1,024,000      $3.84
ollama/llama3.1                456     2,340,000       890,000       $0.00
─────────────────────────────────────────────────────────────────────────────────
Total                          1,710   9,595,000     2,382,000      $16.05

Budget: $200.00/month | Used: 8.0% | Remaining: $183.95
```

### 内置价格表

PRX 维护主流 provider 的价格表（每百万 token，单位 USD）：

| Provider | Model | Input | Output | Cache Read |
|----------|-------|-------|--------|------------|
| OpenAI | gpt-4o | $2.50 | $10.00 | $1.25 |
| OpenAI | gpt-4o-mini | $0.15 | $0.60 | $0.075 |
| Anthropic | claude-sonnet-4-20250514 | $3.00 | $15.00 | $0.30 |
| Anthropic | claude-haiku-3 | $0.25 | $1.25 | $0.03 |
| Google | gemini-2.0-flash | $0.075 | $0.30 | -- |
| 本地模型 | (Ollama 等) | $0.00 | $0.00 | $0.00 |

::: tip
价格表随 PRX 版本更新。使用 `observability.cost.pricing.overrides` 覆盖任意模型的价格。
:::

### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | bool | `false` | 启用费用追踪 |
| `store` | string | `"memory"` | 持久化后端 |
| `store_path` | string | -- | SQLite 存储路径 |
| `budget.daily_limit` | f64 | -- | 每日预算上限（USD） |
| `budget.monthly_limit` | f64 | -- | 每月预算上限（USD） |
| `budget.warn_threshold` | f64 | `0.8` | 告警阈值（0-1） |
| `budget.critical_threshold` | f64 | `0.95` | 严重告警阈值（0-1） |
| `budget.on_exceed` | string | `"warn"` | 超预算行为 |
| `budget.notify_channels` | [string] | `[]` | 告警通知渠道 |

### 安全性

- **价格数据本地存储** -- 费用统计存储在本地，不发送到任何外部服务
- **敏感信息脱敏** -- 报告中不包含 prompt 内容，仅记录 token 数量
- **权限控制** -- 多用户模式下费用报告受角色权限限制
- **预算硬限制** -- `on_exceed = "block"` 模式可阻止超预算的 LLM 调用

### 相关文档

- [可观测性概览](/zh/prx/observability/)
- [Prometheus 指标](#prometheus)
- [OpenTelemetry 追踪](#opentelemetry)
- [LLM Router](/zh/prx/router/)
