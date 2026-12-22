---
title: 策略引擎
description: 用于控制 Agent 工具访问和数据流的声明式安全策略引擎。
---
# 策略引擎

策略引擎是一个声明式规则系统，控制 Agent 可以使用的工具、访问的文件和发起的网络请求。策略在每次工具调用前进行评估。

## 概述

策略定义为带条件和动作的规则：

- **允许规则** -- 显式允许特定操作
- **拒绝规则** -- 显式阻止特定操作
- **默认动作** -- 无规则匹配时应用（默认拒绝）

## 策略格式

```toml
[security.policy]
default_action = "deny"

[[security.policy.rules]]
name = "allow-read-workspace"
action = "allow"
tools = ["fs_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-dirs"
action = "deny"
tools = ["fs_read", "fs_write"]
paths = ["/etc/**", "/root/**", "**/.ssh/**"]

[[security.policy.rules]]
name = "allow-http-approved-domains"
action = "allow"
tools = ["http_request"]
domains = ["api.github.com", "api.openai.com"]
```

## 规则评估

规则按顺序评估。第一个匹配的规则决定动作。如果没有规则匹配，则应用默认动作。

## 内置策略

PRX 附带合理的默认策略：

- 阻止访问系统目录和敏感文件
- 破坏性操作需要显式批准
- 对网络请求进行速率限制
- 记录所有工具执行以供审计

## 相关页面

- [安全概览](/zh/prx/security/)
- [沙箱](/zh/prx/security/#sandbox)
- [威胁模型](/zh/prx/security/#threat-model)

---

## 设备配对 {#pairing}

PRX 使用设备配对模型来认证 Agent 实例并在节点之间建立信任。配对确保只有授权设备可以连接和控制 Agent。

### 概述

配对流程：

1. 生成唯一的设备身份（Ed25519 密钥对）
2. 在控制器和 Agent 之间交换公钥
3. 通过挑战-响应协议验证身份
4. 建立加密通信通道

### 配对流程

```
控制器                        Agent
    │                           │
    │──── 配对请求 ────────────►│
    │                           │
    │◄─── 挑战 ────────────────│
    │                           │
    │──── 签名响应 ────────────►│
    │                           │
    │◄─── 配对确认 ────────────│
```

### 配置

```toml
[security.pairing]
require_pairing = true
max_paired_devices = 5
challenge_timeout_secs = 30
```

### 管理配对设备

```bash
prx pair list          # 列出配对设备
prx pair add           # 开始配对流程
prx pair remove <id>   # 移除配对设备
prx pair revoke-all    # 撤销所有配对
```

### 相关页面

- [安全概览](/zh/prx/security/)
- [节点](/zh/prx/nodes/)
- [密钥管理](/zh/prx/security/#secrets)

---

## 审批工作流 {#approval}

PRX 提供完整的工具调用审批工作流，在 Agent 执行高风险或敏感操作前要求人工确认。这是 PRX "Human-in-the-Loop" 安全理念的核心实现。

### 概述

审批工作流确保 Agent 不会在无人监督下执行危险操作：

- **请求** -- Agent 判断需要调用受保护的工具时，生成审批请求
- **等待** -- 工具调用暂停，等待审批者响应
- **决策** -- 审批者批准或拒绝请求，附加可选说明
- **执行** -- 批准后工具调用继续执行；拒绝后 Agent 收到反馈并调整策略

#### 流程图

```
Agent 请求工具调用
  │
  ├─ 工具策略检查
  │   ├─ "auto_approve" → 直接执行
  │   ├─ "always_deny" → 直接拒绝
  │   └─ "require_approval" → 进入审批流程
  │
  ├─ 创建 ApprovalRequest
  │   ├─ 记录工具名、参数、上下文
  │   └─ 发送通知到审批渠道
  │
  ├─ 等待审批
  │   ├─ 审批者批准 → 执行工具调用
  │   ├─ 审批者拒绝 → 返回拒绝原因给 Agent
  │   └─ 超时 → 执行默认策略
  │
  └─ 记录审计日志
```

### 核心结构体

#### `ApprovalRequest`

```rust
pub struct ApprovalRequest {
    /// 请求 ID
    pub id: Uuid,
    /// 请求的工具名称
    pub tool_name: String,
    /// 工具调用参数
    pub arguments: serde_json::Value,
    /// Agent 提供的调用理由
    pub reason: String,
    /// 关联的会话 ID
    pub session_id: String,
    /// 请求时间
    pub requested_at: DateTime<Utc>,
    /// 超时时间
    pub expires_at: DateTime<Utc>,
    /// 风险等级
    pub risk_level: RiskLevel,
    /// 上下文摘要（最近几轮对话）
    pub context_summary: String,
}
```

#### `ApprovalDecision`

```rust
pub enum ApprovalDecision {
    /// 批准执行
    Approved {
        approver: String,
        comment: Option<String>,
        decided_at: DateTime<Utc>,
    },
    /// 拒绝执行
    Rejected {
        approver: String,
        reason: String,
        decided_at: DateTime<Utc>,
    },
    /// 超时未处理
    TimedOut {
        expired_at: DateTime<Utc>,
    },
}
```

#### 风险等级

```rust
pub enum RiskLevel {
    /// 低风险：文件读取、信息查询
    Low,
    /// 中风险：文件修改、API 调用
    Medium,
    /// 高风险：系统命令、数据删除
    High,
    /// 关键：不可逆操作、生产环境变更
    Critical,
}
```

### 配置

#### 基础配置

```toml
[security.approval]
# 启用审批工作流
enabled = true

# 默认策略: "auto_approve" | "require_approval" | "always_deny"
default_policy = "require_approval"

# 审批超时（秒）
timeout = 300  # 5 分钟

# 超时默认行为: "deny" | "approve"
on_timeout = "deny"
```

#### 工具级策略

为不同工具设置不同的审批策略：

```toml
# 读取类工具 — 自动批准
[security.approval.tools."file.read"]
policy = "auto_approve"

[security.approval.tools."web_search"]
policy = "auto_approve"

[security.approval.tools."memory.recall"]
policy = "auto_approve"

# 写入类工具 — 需要审批
[security.approval.tools."file.write"]
policy = "require_approval"
risk_level = "medium"

[security.approval.tools."git.commit"]
policy = "require_approval"
risk_level = "medium"

# 执行类工具 — 高风险审批
[security.approval.tools."shell.execute"]
policy = "require_approval"
risk_level = "high"
timeout = 600  # 更长的审批窗口

# 危险操作 — 始终拒绝
[security.approval.tools."shell.execute_as_root"]
policy = "always_deny"
```

#### 基于模式的策略

使用通配符匹配工具名称：

```toml
# 所有读取操作自动批准
[security.approval.patterns."*.read"]
policy = "auto_approve"

# 所有删除操作需要审批
[security.approval.patterns."*.delete"]
policy = "require_approval"
risk_level = "critical"

# 所有第三方插件工具需要审批
[security.approval.patterns."plugins.*"]
policy = "require_approval"
risk_level = "high"
```

#### 通知配置

```toml
[security.approval.notification]
# 审批通知渠道
channels = ["telegram", "cli"]

# 通知消息模板
[security.approval.notification.template]
title = "PRX 审批请求"
# 可用变量: {tool_name}, {risk_level}, {reason}, {session_id}, {expires_in}
body = """
工具: {tool_name}
风险: {risk_level}
原因: {reason}
会话: {session_id}
过期: {expires_in}
"""
```

### 使用方法

#### CLI 审批

当 Agent 在 CLI 模式下运行时，审批请求直接在终端交互：

```
[APPROVAL REQUIRED] shell.execute
Risk: high
Command: git push origin main --force
Reason: User requested force push to update remote branch

(a)pprove / (r)eject / (d)etail? > a
[APPROVED] Executing shell.execute...
```

#### 远程审批

通过配置的消息渠道（如 Telegram）接收审批通知：

```
PRX 审批请求 #a1b2c3

工具: shell.execute
风险: HIGH
命令: rm -rf /tmp/build-cache/*
原因: 清理构建缓存以释放磁盘空间
会话: session-xyz
过期: 5 分钟

回复 /approve a1b2c3 或 /reject a1b2c3 <原因>
```

#### CLI 管理命令

```bash
# 列出待审批请求
prx approval list

# 批准请求
prx approval approve <request-id>

# 拒绝请求
prx approval reject <request-id> --reason "操作风险过高"

# 查看审批历史
prx approval history --limit 50

# 查看特定会话的审批记录
prx approval history --session <session-id>
```

### 审批链

对于关键操作，可配置多级审批：

```toml
[security.approval.chains."production_deploy"]
# 需要至少 2 人批准
required_approvals = 2

# 审批者列表
approvers = ["admin", "lead"]

# 任一人可否决
any_can_reject = true

# 链式超时
timeout = 1800  # 30 分钟
```

### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | bool | `false` | 启用审批工作流 |
| `default_policy` | string | `"require_approval"` | 默认审批策略 |
| `timeout` | u64 | `300` | 审批超时秒数 |
| `on_timeout` | string | `"deny"` | 超时默认行为 |
| `tools.<name>.policy` | string | -- | 工具级审批策略 |
| `tools.<name>.risk_level` | string | `"medium"` | 工具风险等级 |
| `notification.channels` | [string] | `["cli"]` | 通知渠道 |
| `chains.<name>.required_approvals` | u32 | `1` | 所需审批人数 |

### 安全性

- **不可绕过** -- 审批流程在 Agent runtime 层强制执行，Agent prompt 无法跳过
- **审计日志** -- 所有审批请求和决策都记录在审计日志中，支持事后审查
- **超时安全** -- 默认超时行为为 "deny"，避免无人值守时自动通过
- **上下文可见** -- 审批者可查看完整的调用上下文和 Agent 理由
- **参数检查** -- 审批者可查看工具调用的完整参数，而非仅工具名称
- **防重放** -- 每个审批请求有唯一 ID 和有效期，防止重复使用旧审批

### 最佳实践

1. **分层策略** -- 只读操作自动批准，写入操作按风险分级审批
2. **合理超时** -- 根据工具的紧急程度设置不同的超时时间
3. **多渠道通知** -- 配置多个通知渠道，确保审批者能及时收到请求
4. **定期审查** -- 定期审查审批历史，优化策略配置
5. **信任升级** -- 随着对特定工具的信任建立，逐步放宽审批要求

### 相关文档

- [安全策略概览](/zh/prx/security/)
- [策略引擎](/zh/prx/security/policy-engine)
- [安全沙箱](/zh/prx/security/#sandbox)
- [威胁模型](/zh/prx/security/#threat-model)
- [Agent 循环](/zh/prx/agent/runtime#loop)

---

## 审计日志 {#audit}

PRX 内置 AuditLogger 组件，持续追踪所有安全相关事件。审计日志为安全审计、合规检查和事后溯源提供不可篡改的事件记录。

### 概述

AuditLogger 拦截 PRX 运行时中的关键操作并记录为结构化审计事件，包括：

- **工具执行** -- 每次工具调用的参数、结果和耗时
- **策略决策** -- 策略引擎允许或拒绝操作的记录
- **认证事件** -- 配对、登录、Token 刷新等身份相关操作
- **配置变更** -- 运行时配置的热重载和修改记录
- **进化操作** -- 自进化系统的提案、审批和变更记录

### 事件类型

#### 安全事件

| 事件 | 严重级别 | 说明 |
|------|----------|------|
| `auth.pair_request` | Info | 设备发起配对请求 |
| `auth.pair_success` | Info | 设备配对成功 |
| `auth.pair_failed` | Warn | 配对验证失败（错误码/过期） |
| `auth.token_issued` | Info | 颁发新的访问 Token |
| `auth.token_revoked` | Info | Token 被撤销 |
| `auth.unauthorized` | Warn | 未授权的 API 请求 |

#### 策略事件

| 事件 | 严重级别 | 说明 |
|------|----------|------|
| `policy.allow` | Debug | 策略引擎允许操作 |
| `policy.deny` | Warn | 策略引擎拒绝操作 |
| `policy.rule_matched` | Debug | 匹配到的具体策略规则 |

#### 工具事件

| 事件 | 严重级别 | 说明 |
|------|----------|------|
| `tool.execute` | Info | 工具开始执行 |
| `tool.complete` | Info | 工具执行完成 |
| `tool.error` | Error | 工具执行出错 |
| `tool.timeout` | Warn | 工具执行超时 |
| `tool.sandbox_violation` | Error | 沙箱安全违规 |

#### 系统事件

| 事件 | 严重级别 | 说明 |
|------|----------|------|
| `config.reload` | Info | 配置热重载 |
| `config.changed` | Info | 配置项发生变更 |
| `evolution.proposed` | Info | 自进化提案生成 |
| `evolution.applied` | Info | 进化变更已应用 |
| `evolution.rollback` | Warn | 进化变更被回滚 |
| `session.created` | Info | Agent 会话创建 |
| `session.terminated` | Info | Agent 会话终止 |

### 日志格式

审计日志以 JSON Lines 格式存储，每行一个事件：

```json
{
  "timestamp": "2026-03-21T10:15:30.123Z",
  "event": "tool.execute",
  "severity": "info",
  "session_id": "ses_abc123",
  "user_id": "usr_def456",
  "channel": "telegram",
  "details": {
    "tool": "shell",
    "args": {"command": "ls -la /tmp"},
    "policy_result": "allow",
    "matched_rule": "allow-read-workspace"
  },
  "source_ip": "127.0.0.1",
  "trace_id": "tr_789xyz"
}
```

#### 字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `timestamp` | String | ISO 8601 时间戳（UTC） |
| `event` | String | 事件类型标识符 |
| `severity` | String | 严重级别：`debug` / `info` / `warn` / `error` |
| `session_id` | String? | 关联的 Agent 会话 ID |
| `user_id` | String? | 触发事件的用户标识 |
| `channel` | String? | 消息来源渠道 |
| `details` | Object | 事件特定的详细信息 |
| `source_ip` | String? | 请求来源 IP 地址 |
| `trace_id` | String? | OpenTelemetry Trace ID（启用 OTel 时） |

### 配置

#### 基础配置

```toml
[security.audit]
enabled = true
log_path = "audit.log"
```

#### 完整配置

```toml
[security.audit]
enabled = true
log_path = "audit.log"
max_file_size_mb = 100
rotation = "daily"
retention_days = 90
min_severity = "info"
include_events = []
exclude_events = ["policy.allow"]
```

#### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `enabled` | bool | `true` | 启用审计日志 |
| `log_path` | String | `"audit.log"` | 日志文件路径（相对于 PRX 数据目录） |
| `max_file_size_mb` | u64 | `100` | 单个日志文件最大大小（MB） |
| `rotation` | String | `"daily"` | 日志轮转策略：`"daily"` / `"size"` / `"none"` |
| `retention_days` | u32 | `90` | 日志保留天数，过期自动删除 |
| `min_severity` | String | `"info"` | 最低记录级别 |
| `include_events` | Vec\<String\> | `[]`（全部） | 仅记录指定事件类型（空数组 = 全部） |
| `exclude_events` | Vec\<String\> | `[]` | 排除的事件类型 |

### 查询审计记录

#### CLI 查询

```bash
# 查看最近 50 条审计事件
prx audit log --tail 50

# 按事件类型过滤
prx audit log --event "tool.execute" --tail 20

# 按时间范围过滤
prx audit log --since "2026-03-20" --until "2026-03-21"

# 按严重级别过滤
prx audit log --severity warn

# 按用户过滤
prx audit log --user usr_def456

# 导出为 JSON 文件
prx audit export --since "2026-03-01" --output audit-march.json
```

#### 编程查询

通过网关 API 查询审计记录：

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:16830/api/v1/audit?event=policy.deny&since=2026-03-20&limit=100"
```

### 合规与安全

#### 日志完整性

- 审计日志采用追加模式写入，运行时不修改已有记录
- 建议将日志目录设置为只读（除 PRX 进程外）
- 生产环境建议将日志转发到外部 SIEM 系统

#### 合规建议

| 要求 | 建议配置 |
|------|----------|
| 日志保留 | `retention_days = 365`（视合规要求） |
| 事件完整性 | `min_severity = "debug"`（记录所有事件） |
| 外部备份 | 使用 syslog 或 Fluentd 转发到集中日志系统 |
| 访问审计 | 将审计日志目录权限限制为 `0640` |

#### 与 OpenTelemetry 集成

启用 OTel 后，审计事件会自动关联 Trace ID，便于在分布式追踪系统中查看完整调用链：

```toml
[observability]
backend = "otel"
otel_endpoint = "http://localhost:4318"

[security.audit]
enabled = true
```

### 相关文档

- [安全概览](/zh/prx/security/)
- [策略引擎](/zh/prx/security/policy-engine) -- 控制工具和数据访问的策略规则
- [威胁模型](/zh/prx/security/#threat-model)
- [可观测性](/zh/prx/observability/) -- Prometheus 和 OpenTelemetry 集成
- [完整配置参考](/zh/prx/config/reference)
