---
title: Agent 运行时架构
description: PRX Agent 运行时概览，包括执行模型、进程隔离和生命周期管理。
---
# Agent 运行时架构

PRX Agent 运行时是驱动所有自主 Agent 行为的核心执行引擎。它管理 Agent 会话的生命周期，协调工具调度，处理流式响应，并强制执行资源限制。

## 架构概览

运行时基于事件驱动架构，每个 Agent 会话在隔离的执行上下文中运行。主要组件包括：

- **会话管理器** -- 创建和追踪活跃的 Agent 会话
- **Agent 循环** -- 处理 LLM 响应和执行工具调用的核心调度循环
- **记忆层** -- 提供跨轮次的上下文回忆和压缩
- **工具注册表** -- 管理可用工具及其权限策略

```
┌─────────────────────────────────────────┐
│              会话管理器                    │
│  ┌───────────┐  ┌───────────┐           │
│  │  会话 A    │  │  会话 B    │  ...     │
│  │ ┌───────┐  │  │ ┌───────┐  │         │
│  │ │ 循环  │  │  │ │ 循环  │  │         │
│  │ │ 记忆  │  │  │ │ 记忆  │  │         │
│  │ │ 工具  │  │  │ │ 工具  │  │         │
│  │ └───────┘  │  │ └───────┘  │         │
│  └───────────┘  └───────────┘           │
└─────────────────────────────────────────┘
```

## 执行模型

每个 Agent 会话遵循请求-响应循环：

1. **接收用户输入** -- 文本消息、工具结果或系统事件
2. **构建上下文** -- 组装系统提示词、记忆和对话历史
3. **LLM 推理** -- 从配置的提供商流式获取响应
4. **工具调度** -- 如果 LLM 发出工具调用，在沙箱中执行
5. **循环或返回** -- 如果调用了工具则继续循环，否则返回最终响应

## 配置

可以在 `config.toml` 中调整运行时行为：

```toml
[agent]
max_turns = 50
max_tool_calls_per_turn = 10
session_timeout_secs = 3600
stream_buffer_size = 64

[agent.limits]
max_concurrent_sessions = 8
max_memory_mb = 512
```

## 进程隔离

Agent 会话可以选择在独立进程中运行以实现故障隔离。详见 [会话 Worker](#session-worker) 了解进程隔离执行模型。

## 相关页面

- [Agent 循环](#loop) -- 工具调度、流式传输、记忆回忆
- [子 Agent](#subagents) -- 带并发控制的子 Agent 生成
- [会话 Worker](#session-worker) -- 进程隔离的会话执行

---

## Agent 循环 {#loop}

Agent 循环是驱动每个 PRX Agent 会话的核心执行周期。每次迭代处理 LLM 响应、调度工具调用、管理记忆，并决定是继续循环还是返回最终答案。

### 循环生命周期

```
用户消息
    │
    ▼
┌─────────────┐
│  构建上下文  │──── 记忆回忆
└──────┬──────┘
       ▼
┌─────────────┐
│  LLM 推理   │──── 流式响应
└──────┬──────┘
       ▼
┌─────────────┐
│  解析输出    │──── 工具调用 / 文本
└──────┬──────┘
       ▼
   有工具调用？
   ├── 是 ──→ 执行工具 ──→ 继续循环
   └── 否 ──→ 返回响应
```

### 工具调度

当 LLM 响应包含工具调用时，循环会：

1. 根据安全策略验证每个工具调用
2. 执行批准的调用（可能并行执行）
3. 收集结果并反馈给 LLM
4. 继续循环进行下一步推理

### 流式传输

PRX 逐 token 流式传输 LLM 响应给客户端，同时缓冲用于工具调用检测。流式管道支持：

- 实时 token 转发到 CLI 或 WebSocket 客户端
- 客户端慢速时的背压处理
- 通过 Ctrl+C 或 API 信号优雅取消

### 记忆回忆

每次 LLM 调用前，循环从记忆系统检索相关上下文：

- 最近的对话轮次（滑动窗口）
- 嵌入存储的语义搜索结果
- 固定的事实和用户偏好

### 上下文压缩

当对话超过模型的上下文窗口时，循环触发压缩：

1. 将较早的轮次总结为压缩表示
2. 保留仍被引用的工具调用结果
3. 保持系统提示词和固定记忆不变

### 配置

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # 或 "truncate"
```

### 相关页面

- [Agent 运行时](/zh/prx/agent/runtime) -- 架构概览
- [子 Agent](#subagents) -- 子 Agent 生成
- [记忆系统](/zh/prx/memory/) -- 记忆后端和回忆

---

## 子 Agent {#subagents}

PRX 支持在运行中的 Agent 会话内生成子 Agent（子代理）。这实现了并行任务分解，父 Agent 可以将工作委派给并发运行的专用子 Agent。

### 概述

子 Agent 是轻量级的 Agent 实例，具有以下特点：

- 共享父级的提供商配置和凭证
- 拥有独立的对话历史和记忆范围
- 在父级的沙箱策略内执行
- 完成后将结果报告给父级

### 生成模型

父 Agent 可以通过内置的 `spawn_agent` 工具生成子 Agent。每个子 Agent 接收：

- 任务描述（系统提示词覆盖）
- 可选的允许工具集（父级工具的子集）
- 最大轮次预算

```
父 Agent
  ├── 子 Agent 1（研究任务）
  ├── 子 Agent 2（代码生成）
  └── 子 Agent 3（验证）
```

### 并发限制

为防止资源耗尽，PRX 强制执行并发限制：

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- 同时运行的最大子 Agent 数量
- **max_depth** -- 最大嵌套深度（子 Agent 生成子 Agent）
- **max_total_spawns** -- 每个根会话的总生成预算
- **child_timeout_secs** -- 单个子 Agent 执行的超时时间

### 深度控制

每个子 Agent 追踪其深度级别。当达到最大深度时，`spawn_agent` 工具会从子 Agent 的可用工具中移除，阻止进一步嵌套。

### 结果聚合

当所有子 Agent 完成后，它们的结果被收集并作为工具调用结果呈现给父 Agent。父 Agent 可以将输出综合为最终响应。

### 相关页面

- [Agent 运行时](/zh/prx/agent/runtime) -- 架构概览
- [Agent 循环](#loop) -- 核心执行周期
- [会话 Worker](#session-worker) -- 进程隔离

---

## 会话 Worker {#session-worker}

会话 Worker 为 Agent 会话提供进程级隔离。PRX 可以生成专用的 Worker 进程来包含故障并在操作系统级别强制执行资源限制，而不是在单个进程中运行所有会话。

### 设计动机

进程隔离提供多项优势：

- **故障隔离** -- 一个会话的崩溃不会影响其他会话
- **资源限制** -- 通过 cgroups 或操作系统机制强制执行每会话的内存和 CPU 限制
- **安全边界** -- 不同信任级别的会话在独立的地址空间中运行
- **优雅降级** -- 主进程可以重启失败的 Worker

### 架构

```
┌──────────────┐
│   主进程      │
│  （监督者）   │
│               │
│  ┌──────────┐ │    ┌─────────────┐
│  │  会话 A  ├─┼───►│ Worker 进程 │
│  └──────────┘ │    └─────────────┘
│  ┌──────────┐ │    ┌─────────────┐
│  │  会话 B  ├─┼───►│ Worker 进程 │
│  └──────────┘ │    └─────────────┘
└──────────────┘
```

主进程充当监督者，通过 IPC（Unix 域套接字或管道）与 Worker 通信。

### 通信协议

Worker 通过 IPC 通道使用长度前缀的 JSON 协议与监督者通信：

1. **生成** -- 监督者向 Worker 发送会话配置
2. **消息** -- 用户/Agent 消息的双向流
3. **心跳** -- 定期健康检查
4. **关闭** -- 优雅终止信号

### 配置

```toml
[agent.worker]
enabled = false
ipc_socket_dir = "/tmp/prx-workers"
heartbeat_interval_secs = 10
max_restart_attempts = 3
```

### 资源限制

在 Linux 上运行时，会话 Worker 可以应用基于 cgroup 的资源限制：

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### 相关页面

- [Agent 运行时](/zh/prx/agent/runtime) -- 架构概览
- [Agent 循环](#loop) -- 核心执行周期
- [安全沙箱](/zh/prx/security/#sandbox) -- 沙箱后端

---

## 执行后端 {#runtime-backends}

PRX 支持三种 Agent 执行后端，分别针对性能、隔离性和可移植性进行了优化。通过统一的 `RuntimeAdapter` trait，上层代码无需关心底层执行环境的差异。

### 概述

| 后端 | 隔离级别 | 性能 | 可移植性 | 适用场景 |
|------|---------|------|---------|---------|
| Native | 无隔离（进程级） | 最高 | 当前平台 | 开发调试、本地单用户 |
| Docker | 容器级 | 中等 | Linux/macOS | 生产部署、多租户 |
| WASM | 沙箱级 | 中等 | 跨平台 | 插件执行、不信任代码 |

### 核心架构

#### `RuntimeAdapter` trait

所有执行后端实现统一接口：

```rust
#[async_trait]
pub trait RuntimeAdapter: Send + Sync {
    /// 初始化运行时环境
    async fn init(&mut self, config: &RuntimeConfig) -> Result<()>;

    /// 执行命令并返回结果
    async fn execute(&self, request: ExecuteRequest) -> Result<ExecuteResponse>;

    /// 检查运行时是否可用
    async fn health_check(&self) -> Result<RuntimeHealth>;

    /// 获取运行时信息
    fn info(&self) -> RuntimeInfo;

    /// 清理资源
    async fn cleanup(&mut self) -> Result<()>;
}
```

#### `ExecuteRequest` 结构体

```rust
pub struct ExecuteRequest {
    /// 要执行的命令
    pub command: String,
    /// 命令参数
    pub args: Vec<String>,
    /// 环境变量
    pub env: HashMap<String, String>,
    /// 工作目录
    pub working_dir: Option<PathBuf>,
    /// 超时时间
    pub timeout: Duration,
    /// 资源限制
    pub limits: ResourceLimits,
    /// stdin 输入
    pub stdin: Option<Vec<u8>>,
}
```

#### `ResourceLimits`

```rust
pub struct ResourceLimits {
    /// 最大内存使用量（字节）
    pub max_memory: Option<u64>,
    /// 最大 CPU 时间（秒）
    pub max_cpu_time: Option<u64>,
    /// 最大输出大小（字节）
    pub max_output_size: Option<u64>,
    /// 网络访问
    pub network_access: NetworkPolicy,
    /// 文件系统访问
    pub filesystem_access: FilesystemPolicy,
}
```

### Native 后端

直接在宿主机进程中执行工具调用。

#### 特点

- **零开销** -- 无虚拟化或容器化成本
- **完全访问** -- 可访问宿主机所有资源
- **最快启动** -- 毫秒级工具调用
- **适合开发** -- 调试友好，日志直接输出到终端

#### 配置

```toml
[agent.runtime]
backend = "native"

[agent.runtime.native]
# 工具执行的默认 shell
shell = "/bin/bash"

# 默认工作目录
working_dir = "~"

# 默认超时（秒）
timeout = 30

# 允许的命令白名单（空 = 全部允许）
allowed_commands = []

# 拒绝的命令黑名单
denied_commands = ["rm -rf /", "dd if=/dev/zero"]

# 环境变量传递模式: "inherit" | "clean" | "allowlist"
env_mode = "inherit"
```

#### 安全注意事项

::: warning
Native 后端没有隔离机制。Agent 执行的命令与 PRX 进程拥有相同权限。仅建议在信任的单用户环境中使用。
:::

### Docker 后端

在 Docker 容器中执行工具调用，提供进程和文件系统隔离。

#### 特点

- **容器隔离** -- 每次执行在独立容器或复用容器中运行
- **资源限制** -- 通过 cgroups 限制 CPU、内存、网络
- **镜像管理** -- 支持自定义执行镜像
- **网络策略** -- 可精细控制网络访问范围

#### 配置

```toml
[agent.runtime]
backend = "docker"

[agent.runtime.docker]
# 默认执行镜像
image = "prx/runtime:latest"

# 容器复用策略: "per_call" | "per_session" | "persistent"
container_policy = "per_session"

# 资源限制
[agent.runtime.docker.limits]
memory = "512m"
cpus = 1.0
pids_limit = 100

# 网络配置
[agent.runtime.docker.network]
# "none" | "bridge" | "host"
mode = "bridge"

# 允许访问的域名（仅 bridge 模式）
allowed_hosts = ["api.github.com", "registry.npmjs.org"]

# 文件系统挂载
[[agent.runtime.docker.mounts]]
source = "/home/user/projects"
target = "/workspace"
readonly = false

[[agent.runtime.docker.mounts]]
source = "/tmp/prx-shared"
target = "/shared"
readonly = true
```

#### 容器生命周期

| 策略 | 行为 | 开销 | 隔离性 |
|------|------|------|--------|
| `per_call` | 每次工具调用创建新容器 | 最高 | 最强 |
| `per_session` | 每个会话复用同一容器 | 中等 | 会话级 |
| `persistent` | 持久容器，跨会话复用 | 最低 | 最弱 |

### WASM 后端

在 WebAssembly 沙箱中执行工具，提供最严格的隔离。

#### 特点

- **内存安全** -- WASM 线性内存模型，天然隔离
- **确定性执行** -- 相同输入产生相同输出
- **跨平台** -- 编译一次，任何支持 WASM 的平台运行
- **细粒度权限** -- 通过 WASI 精确控制文件和网络访问

#### 配置

```toml
[agent.runtime]
backend = "wasm"

[agent.runtime.wasm]
# WASM 运行时: "wasmtime" | "wasmer"
engine = "wasmtime"

# WASI 权限
[agent.runtime.wasm.wasi]
# 预打开的目录
preopened_dirs = ["/workspace::/home/user/projects"]

# 环境变量
env = ["PATH=/usr/bin", "HOME=/workspace"]

# 网络能力 (WASI Preview 2)
network = false

# 资源限制
[agent.runtime.wasm.limits]
max_memory_pages = 1024  # 每页 64KB，总计 64MB
max_fuel = 1000000000    # 指令计数限制
max_execution_time = 30  # 秒
```

#### WASM 工具开发

工具需编译为 WASM 模块：

```bash
# Rust 工具编译为 WASM
cargo build --target wasm32-wasip1 --release

# 注册 WASM 工具
prx tools register my-tool.wasm --name "my-tool"
```

### 混合模式

PRX 支持同时使用多个后端，为不同工具指定不同的执行环境：

```toml
[agent.runtime]
# 默认后端
backend = "native"

# 工具级覆盖
[agent.runtime.overrides]
# shell 命令使用 Docker
"shell.*" = "docker"

# 不信任的第三方工具使用 WASM
"plugins.*" = "wasm"

# 文件操作使用 Native（性能优先）
"file.*" = "native"
```

### 使用方法

#### CLI 命令

```bash
# 查看当前运行时信息
prx runtime info

# 健康检查
prx runtime health

# 切换运行时后端
prx runtime switch docker

# 列出可用的 WASM 模块
prx runtime wasm list

# 清理 Docker 容器
prx runtime docker prune
```

### 参数说明

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `backend` | string | `"native"` | 默认执行后端 |
| `native.shell` | string | `"/bin/bash"` | Native 后端使用的 shell |
| `native.timeout` | u64 | `30` | 默认超时（秒） |
| `docker.image` | string | `"prx/runtime:latest"` | Docker 镜像 |
| `docker.container_policy` | string | `"per_session"` | 容器策略 |
| `docker.limits.memory` | string | `"512m"` | 内存限制 |
| `docker.limits.cpus` | f64 | `1.0` | CPU 限制 |
| `wasm.engine` | string | `"wasmtime"` | WASM 运行时引擎 |
| `wasm.limits.max_memory_pages` | u32 | `1024` | 最大内存页数 |
| `wasm.limits.max_fuel` | u64 | `10^9` | 指令计数限制 |

### 安全性对比

| 安全特性 | Native | Docker | WASM |
|---------|--------|--------|------|
| 进程隔离 | -- | 容器级 | 沙箱级 |
| 文件系统隔离 | -- | 挂载控制 | WASI preopened |
| 网络隔离 | -- | 网络策略 | 默认无网络 |
| 资源限制 | -- | cgroups | fuel + 内存页 |
| 适合不信任代码 | 否 | 部分 | 是 |
| 适合生产多租户 | 否 | 是 | 是 |

### 相关文档

- [Agent 循环](#loop)
- [Agent 运行时](/zh/prx/agent/runtime)
- [Session Worker](#session-worker)
- [安全沙箱](/zh/prx/security/#sandbox)
- [插件系统](/zh/prx/plugins/)

---

## 多模态内容 {#multimodal}

PRX Agent 支持处理文本之外的多种内容类型，包括图片、音频、视频和文件附件。多模态系统负责内容类型检测、格式转码，并协调 Provider 能力与 Channel 媒体限制之间的差异。

### 概述

多模态内容处理涉及三个层面的协调：

- **Channel 层** -- 不同消息渠道支持的媒体类型和格式各异
- **Agent 层** -- 统一内部格式，处理内容检测和转码
- **Provider 层** -- 不同 LLM 提供商对多模态输入的支持能力不同

```
Channel              Agent 层                Provider
(接收媒体)           (统一处理)              (LLM 推理)

Telegram ──┐    ┌─ 类型检测 ─┐     ┌── Anthropic (vision)
Discord ───┤    │  格式转码   │     ├── OpenAI (vision+audio)
Slack ─────┤───►│  尺寸压缩   │────►├── Gemini (multimodal)
WhatsApp ──┤    │  内容缓存   │     ├── Ollama (vision)
API ───────┘    └────────────┘     └── 其他
```

### 支持的内容类型

| 内容类型 | MIME Type | 说明 |
|----------|-----------|------|
| 图片 | `image/png`, `image/jpeg`, `image/gif`, `image/webp` | 静态图片和动图 |
| 音频 | `audio/mp3`, `audio/wav`, `audio/ogg`, `audio/webm` | 语音消息和音频文件 |
| 视频 | `video/mp4`, `video/webm` | 视频消息和视频文件 |
| 文档 | `application/pdf`, `text/*` | PDF 和文本文件 |
| 文件 | `application/octet-stream` | 通用文件附件 |

### 内容类型检测

PRX 使用多层检测策略确定内容类型：

1. **魔数检测** -- 读取文件头部字节匹配已知格式签名
2. **MIME Type** -- 使用 Channel 或 HTTP 提供的 Content-Type
3. **扩展名** -- 根据文件扩展名推断类型（优先级最低）

```toml
[agent.multimodal]
detect_method = "magic"  # "magic" | "mime" | "extension"
```

#### 检测优先级

魔数检测结果优先于 MIME Type 和扩展名，防止伪装文件类型绕过限制。

### 转码

当 Channel 或 Provider 不支持原始媒体格式时，PRX 自动进行格式转码。

#### 图片转码

| 原始格式 | 目标格式 | 触发条件 |
|----------|----------|----------|
| WEBP | PNG | Provider 不支持 WEBP |
| GIF (动图) | PNG (首帧) | Provider 不支持动图 |
| BMP/TIFF | PNG | 标准化为通用格式 |
| 任意 | JPEG | 尺寸超限时压缩 |

#### 图片尺寸限制

```toml
[agent.multimodal.image]
max_width = 2048
max_height = 2048
max_file_size_mb = 20
quality = 85
auto_resize = true
```

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `max_width` | u32 | `2048` | 最大图片宽度（像素），超过自动缩放 |
| `max_height` | u32 | `2048` | 最大图片高度（像素），超过自动缩放 |
| `max_file_size_mb` | u64 | `20` | 单张图片最大文件大小（MB） |
| `quality` | u8 | `85` | JPEG 压缩质量（1-100） |
| `auto_resize` | bool | `true` | 超过尺寸限制时自动缩放 |

#### 音频转码

| 原始格式 | 目标格式 | 触发条件 |
|----------|----------|----------|
| OGG (Opus) | MP3 | Provider 不支持 OGG |
| WAV | MP3 | 文件过大时压缩 |
| AMR | MP3 | 标准化为通用格式 |

```toml
[agent.multimodal.audio]
max_duration_secs = 300
max_file_size_mb = 25
transcode_format = "mp3"
```

### Provider 能力矩阵

不同 LLM Provider 对多模态内容的支持程度不同：

| Provider | 图片输入 | 音频输入 | 视频输入 | 图片生成 |
|----------|:--------:|:--------:|:--------:|:--------:|
| Anthropic (Claude) | 支持 | 不支持 | 不支持 | 不支持 |
| OpenAI (GPT-4o) | 支持 | 支持 | 不支持 | 支持 (DALL-E) |
| Google Gemini | 支持 | 支持 | 支持 | 支持 |
| Ollama (LLaVA 等) | 支持 | 不支持 | 不支持 | 不支持 |
| OpenRouter | 视模型而定 | 视模型而定 | 视模型而定 | 视模型而定 |

#### 降级策略

当 Provider 不支持收到的媒体类型时，PRX 采用以下降级策略：

| 场景 | 策略 |
|------|------|
| Provider 不支持图片 | 使用 OCR 提取文字，附加到消息中 |
| Provider 不支持音频 | 使用 Whisper API 转录为文字 |
| Provider 不支持视频 | 提取关键帧作为图片序列 |
| 文件类型完全不支持 | 提取文件元数据（名称、大小、类型）附加到消息 |

```toml
[agent.multimodal.fallback]
image_ocr = true
audio_transcribe = true
video_keyframes = true
keyframe_count = 4
```

### Channel 媒体限制

不同消息渠道对媒体有各自的限制：

| Channel | 图片发送 | 音频发送 | 视频发送 | 最大文件大小 |
|---------|:--------:|:--------:|:--------:|:------------:|
| Telegram | 支持 | 支持 | 支持 | 50 MB |
| Discord | 支持 | 支持 | 支持 | 25 MB |
| Slack | 支持 | 支持 | 支持 | 视计划而定 |
| WhatsApp | 支持 | 支持 | 支持 | 16 MB |
| Signal | 支持 | 支持 | 支持 | 100 MB |
| Matrix | 支持 | 支持 | 支持 | 视服务器配置 |
| 飞书 / Lark | 支持 | 不支持 | 不支持 | 30 MB |
| 钉钉 | 支持 | 不支持 | 不支持 | 20 MB |
| QQ | 支持 | 不支持 | 不支持 | 20 MB |
| Email | 支持 | 支持 | 支持 | 视邮件服务 |
| IRC | 不支持 | 不支持 | 不支持 | - |
| CLI | 不支持 | 不支持 | 不支持 | - |

#### Channel 自动适配

PRX 自动根据目标 Channel 的能力约束处理媒体：

- 图片超过 Channel 大小限制时自动压缩
- Channel 不支持的媒体类型自动转为文本描述
- 长语音消息自动切分为多段发送

### 配置参考

#### 完整配置示例

```toml
[agent.multimodal]
enabled = true
detect_method = "magic"
cache_dir = "~/.cache/prx/media"
cache_ttl_hours = 24

[agent.multimodal.image]
max_width = 2048
max_height = 2048
max_file_size_mb = 20
quality = 85
auto_resize = true

[agent.multimodal.audio]
max_duration_secs = 300
max_file_size_mb = 25
transcode_format = "mp3"

[agent.multimodal.fallback]
image_ocr = true
audio_transcribe = true
video_keyframes = true
keyframe_count = 4
```

### 相关文档

- [Agent 运行时架构](/zh/prx/agent/runtime) -- Agent 执行模型
- [消息渠道概览](/zh/prx/channels/) -- 各渠道的详细能力
- [Provider 列表](/zh/prx/providers/) -- LLM 提供商配置
- [完整配置参考](/zh/prx/config/reference)
