---
title: Agent Runtime Architecture
description: Overview of the PRX agent runtime, including the execution model, process isolation, and lifecycle management.
---
# Agent Runtime Architecture

The PRX agent runtime is the core execution engine that drives all autonomous agent behavior. It manages the lifecycle of agent sessions, coordinates tool dispatch, handles streaming responses, and enforces resource limits.

## Architecture Overview

The runtime is built around an event-driven architecture where each agent session runs in an isolated execution context. The main components are:

- **Session Manager** -- creates and tracks active agent sessions
- **Agent Loop** -- the central dispatch loop that processes LLM responses and executes tool calls
- **Memory Layer** -- provides context recall and compaction across turns
- **Tool Registry** -- manages available tools and their permission policies

```
┌─────────────────────────────────────────┐
│              Session Manager             │
│  ┌───────────┐  ┌───────────┐           │
│  │ Session A  │  │ Session B  │  ...     │
│  │ ┌───────┐  │  │ ┌───────┐  │         │
│  │ │ Loop  │  │  │ │ Loop  │  │         │
│  │ │ Memory│  │  │ │ Memory│  │         │
│  │ │ Tools │  │  │ │ Tools │  │         │
│  │ └───────┘  │  │ └───────┘  │         │
│  └───────────┘  └───────────┘           │
└─────────────────────────────────────────┘
```

## Execution Model

Each agent session follows a request-response cycle:

1. **Receive user input** -- text message, tool result, or system event
2. **Build context** -- assemble system prompt, memory, and conversation history
3. **LLM inference** -- stream the response from the configured provider
4. **Tool dispatch** -- if the LLM emits tool calls, execute them in the sandbox
5. **Loop or return** -- continue the loop if tools were called, or return the final response

## Configuration

The runtime behavior can be tuned in `config.toml`:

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

## Process Isolation

Agent sessions can optionally run in separate processes for fault isolation. See [Session Worker](#session-worker) for details on the process-isolated execution model.

## Related Pages

- [Agent Loop](#loop) -- Tool dispatch, streaming, memory recall
- [Sub-agents](#subagents) -- Spawning child agents with concurrency control
- [Session Worker](#session-worker) -- Process-isolated session execution

---

## Agent Loop {#loop}

The agent loop is the central execution cycle that drives every PRX agent session. Each iteration processes an LLM response, dispatches tool calls, manages memory, and decides whether to continue or return a final answer.

### Loop Lifecycle

```
User Message
    │
    ▼
┌─────────────┐
│ Build Context│──── Memory Recall
└──────┬──────┘
       ▼
┌─────────────┐
│ LLM Inference│──── Streaming Response
└──────┬──────┘
       ▼
┌─────────────┐
│ Parse Output │──── Tool Calls / Text
└──────┬──────┘
       ▼
   Tool Calls?
   ├── Yes ──→ Execute Tools ──→ Loop Again
   └── No  ──→ Return Response
```

### Tool Dispatch

When the LLM response contains tool calls, the loop:

1. Validates each tool call against the security policy
2. Executes approved calls (potentially in parallel)
3. Collects results and feeds them back to the LLM
4. Continues the loop for the next inference step

### Streaming

PRX streams LLM responses token-by-token to the client while simultaneously buffering for tool-call detection. The streaming pipeline supports:

- Real-time token forwarding to CLI or WebSocket clients
- Backpressure handling when the client is slow
- Graceful cancellation via Ctrl+C or API signals

### Memory Recall

Before each LLM call, the loop retrieves relevant context from the memory system:

- Recent conversation turns (sliding window)
- Semantic search results from the embedding store
- Pinned facts and user preferences

### Context Compaction

When the conversation exceeds the model's context window, the loop triggers compaction:

1. Summarize older turns into a condensed representation
2. Preserve tool call results that are still referenced
3. Maintain the system prompt and pinned memories intact

### Configuration

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # or "truncate"
```

### Related Pages

- [Agent Runtime](/en/prx/agent/runtime) -- Architecture overview
- [Sub-agents](#subagents) -- Child agent spawning
- [Memory System](/en/prx/memory/) -- Memory backends and recall

---

## Sub-agents {#subagents}

PRX supports spawning sub-agents (child agents) from within a running agent session. This enables parallel task decomposition, where a parent agent delegates work to specialized children that run concurrently.

### Overview

Sub-agents are lightweight agent instances that:

- Share the parent's provider configuration and credentials
- Have their own conversation history and memory scope
- Execute within the parent's sandbox policy
- Report results back to the parent when complete

### Spawning Model

A parent agent can spawn sub-agents via the built-in `spawn_agent` tool. Each child receives:

- A task description (system prompt override)
- An optional set of allowed tools (subset of parent's tools)
- A maximum turn budget

```
Parent Agent
  ├── Sub-agent 1 (research task)
  ├── Sub-agent 2 (code generation)
  └── Sub-agent 3 (validation)
```

### Concurrency Limits

To prevent resource exhaustion, PRX enforces concurrency limits:

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- maximum number of child agents running simultaneously
- **max_depth** -- maximum nesting depth (sub-agents spawning sub-agents)
- **max_total_spawns** -- total spawn budget per root session
- **child_timeout_secs** -- timeout for individual child execution

### Depth Control

Each sub-agent tracks its depth level. When the maximum depth is reached, the `spawn_agent` tool is removed from the child's available tools, preventing further nesting.

### Result Aggregation

When all children complete, their results are collected and presented to the parent agent as tool call results. The parent can then synthesize the outputs into a final response.

### Related Pages

- [Agent Runtime](/en/prx/agent/runtime) -- Architecture overview
- [Agent Loop](#loop) -- Core execution cycle
- [Session Worker](#session-worker) -- Process isolation

---

## Session Worker {#session-worker}

The session worker provides process-level isolation for agent sessions. Instead of running all sessions in a single process, PRX can spawn dedicated worker processes that contain failures and enforce resource limits at the OS level.

### Motivation

Process isolation provides several benefits:

- **Fault containment** -- a crash in one session does not affect others
- **Resource limits** -- enforce per-session memory and CPU limits via cgroups or OS mechanisms
- **Security boundary** -- sessions with different trust levels run in separate address spaces
- **Graceful degradation** -- the main process can restart failed workers

### Architecture

```
┌──────────────┐
│  Main Process │
│  (Supervisor) │
│               │
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session A ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session B ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
└──────────────┘
```

The main process acts as a supervisor, communicating with workers via IPC (Unix domain sockets or pipes).

### Communication Protocol

Workers communicate with the supervisor using a length-prefixed JSON protocol over the IPC channel:

1. **Spawn** -- supervisor sends session configuration to the worker
2. **Messages** -- bidirectional streaming of user/agent messages
3. **Heartbeat** -- periodic health checks
4. **Shutdown** -- graceful termination signal

### Configuration

```toml
[agent.worker]
enabled = false
ipc_socket_dir = "/tmp/prx-workers"
heartbeat_interval_secs = 10
max_restart_attempts = 3
```

### Resource Limits

When running on Linux, the session worker can apply cgroup-based resource limits:

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### Related Pages

- [Agent Runtime](/en/prx/agent/runtime) -- Architecture overview
- [Agent Loop](#loop) -- Core execution cycle
- [Security Sandbox](/en/prx/security/#sandbox) -- Sandbox backends

---

## Runtime Backends {#runtime-backends}

PRX supports multiple execution backends for running tools, commands, and external processes. The runtime subsystem abstracts away the execution environment behind the `RuntimeAdapter` trait, allowing you to switch between local process execution, Docker containers, and WebAssembly sandboxes without changing your agent configuration.

### Overview

When an agent executes a tool that requires running an external command (shell scripts, MCP servers, skill integrations), the runtime backend determines how that command is executed:

| Backend | Isolation | Overhead | Use Case |
|---------|-----------|----------|----------|
| **Native** | Process-level | Minimal | Development, trusted environments |
| **Docker** | Container-level | Moderate | Production, untrusted tools, reproducibility |
| **WASM** | Sandbox-level | Low | Portable skills, maximum isolation, plugin system |

```
Agent Loop
    │
    ├── Tool Call: "shell" with command "ls -la"
    │
    ▼
┌───────────────────────────────────┐
│         RuntimeAdapter            │
│  ┌─────────┬─────────┬─────────┐ │
│  │ Native  │ Docker  │  WASM   │ │
│  │ Runtime │ Runtime │ Runtime │ │
│  └────┬────┴────┬────┴────┬────┘ │
└───────┼─────────┼─────────┼──────┘
        │         │         │
   ┌────▼────┐ ┌──▼───┐ ┌──▼────┐
   │ Process │ │ ctr  │ │ wasmr │
   │ spawn   │ │ exec │ │ exec  │
   └─────────┘ └──────┘ └───────┘
```

### RuntimeAdapter Trait

All backends implement the `RuntimeAdapter` trait:

```rust
#[async_trait]
pub trait RuntimeAdapter: Send + Sync {
    async fn execute(&self, command: &str, args: &[String],
        env: &HashMap<String, String>, working_dir: Option<&Path>,
        timeout: Duration) -> Result<ExecutionOutput>;
    async fn is_available(&self) -> bool;
    fn name(&self) -> &str;
}
```

`ExecutionOutput` contains `stdout`, `stderr`, `exit_code`, and `duration`.

### Configuration

Select and configure the runtime backend in `config.toml`:

```toml
[runtime]
# Backend selection: "native" | "docker" | "wasm" | "auto"
backend = "auto"

# Global execution timeout (can be overridden per-tool).
default_timeout_secs = 60

# Maximum output size captured from stdout/stderr.
max_output_bytes = 1048576  # 1 MB

# Environment variable whitelist. Only these variables are
# passed to child processes (all backends).
env_whitelist = ["PATH", "HOME", "TERM", "LANG", "USER"]
```

#### Auto-Detection

When `backend = "auto"`, PRX selects the runtime based on availability:

1. If Docker is running and accessible, use Docker
2. If a WASM runtime is available, use WASM for compatible tools
3. Fall back to Native

The auto-detection runs once at startup and logs the selected backend.

### Native Runtime

The Native runtime spawns commands as local child processes using `tokio::process::Command`. It is the simplest and fastest backend, with no additional dependencies.

#### Configuration

```toml
[runtime]
backend = "native"

[runtime.native]
# Shell to use for command execution.
shell = "/bin/bash"

# Additional environment variables to set.
[runtime.native.env]
RUSTFLAGS = "-D warnings"
```

#### Characteristics

| Property | Value |
|----------|-------|
| Isolation | Process-level only (inherits user permissions) |
| Startup time | < 10ms |
| Filesystem access | Full (limited by user permissions and sandbox) |
| Network access | Full (limited by sandbox) |
| Dependencies | None |
| Platform | All (Linux, macOS, Windows) |

#### Security Considerations

The Native runtime provides no isolation beyond standard Unix process boundaries. Commands run with the same permissions as the PRX process. Always combine with the [sandbox subsystem](/en/prx/security/#sandbox) when running untrusted commands:

```toml
[runtime]
backend = "native"

[security.sandbox]
backend = "bubblewrap"
allow_network = false
writable_paths = ["/tmp"]
```

### Docker Runtime

The Docker runtime executes commands inside ephemeral containers. Each execution creates a new container, runs the command, captures output, and destroys the container.

#### Configuration

```toml
[runtime]
backend = "docker"

[runtime.docker]
image = "debian:bookworm-slim"
socket = "/var/run/docker.sock"
memory_limit = "256m"
cpu_limit = "1.0"
pids_limit = 100
network = "none"          # "none" | "bridge" | "host"
mount_workspace = true
workspace_mount_path = "/workspace"
auto_pull = true
auto_remove = true
```

Startup time is 500ms-2s depending on image. Filesystem access is limited to the container plus explicitly mounted volumes.

#### Security

The Docker runtime provides strong isolation by default: network isolation (`network = "none"`), resource limits (memory/CPU/PID), read-only root filesystem, no privileged mode, and automatic container removal after execution. Per-tool image overrides are supported via `[runtime.docker.tool_images]`.

### WASM Runtime

The WASM (WebAssembly) runtime executes tools compiled to `.wasm` modules. WASM provides portable, sandboxed execution with fine-grained capability control via WASI (WebAssembly System Interface).

#### Configuration

```toml
[runtime]
backend = "wasm"

[runtime.wasm]
# WASM runtime engine: "wasmtime" | "wasmer"
engine = "wasmtime"

# Directory containing .wasm modules.
module_path = "~/.local/share/prx/wasm/"

# WASI capabilities granted to WASM modules.
[runtime.wasm.capabilities]
filesystem_read = ["/workspace"]
filesystem_write = ["/tmp"]
network = false
env_vars = ["HOME", "USER"]

# Maximum execution time for a single WASM call.
timeout_secs = 30

# Maximum memory allocation for WASM modules.
max_memory_mb = 128
```

#### Characteristics

| Property | Value |
|----------|-------|
| Isolation | WASM sandbox (capability-based) |
| Startup time | 10-50ms |
| Filesystem access | WASI pre-opened directories only |
| Network access | Configurable via WASI |
| Dependencies | `wasmtime` or `wasmer` runtime (conditional compile) |
| Platform | All (WASM is platform-independent) |

#### Conditional Compilation

The WASM runtime is conditionally compiled behind a feature flag:

```bash
# Build PRX with WASM support
cargo build --release --features wasm-runtime
```

Without the feature flag, the WASM backend is not available and `backend = "auto"` will skip it.

#### Plugin System

The WASM runtime powers PRX's plugin system. Skills distributed as `.wasm` modules can be loaded dynamically without trusting native code. Register WASM tools in `config.toml` under `[tools.custom.<name>]` with `type = "wasm"` and a `module` path.

### Factory Function

PRX uses a factory function (`create_runtime`) to select the backend at startup. It matches the configured `backend` string to the appropriate `RuntimeAdapter` implementation and validates that the backend is available (e.g., Docker daemon running, WASM engine compiled in).

### Comparison Matrix

| Feature | Native | Docker | WASM |
|---------|--------|--------|------|
| Setup complexity | None | Docker daemon | Feature flag + modules |
| Startup latency | < 10ms | 500ms - 2s | 10-50ms |
| Isolation strength | Low | High | High |
| Resource control | OS limits | cgroups | WASM memory limits |
| Network isolation | Via sandbox | Built-in | WASI capability |
| Filesystem isolation | Via sandbox | Built-in | WASI pre-opens |
| Portability | Platform-native | OCI images | Platform-independent |
| Tool compatibility | All | All (with image) | WASM-compiled only |

### Security Notes

- The runtime backend is a defense layer, not a replacement for the [sandbox](/en/prx/security/#sandbox). Both systems work together -- the runtime provides the execution environment, the sandbox adds OS-level restrictions.
- Docker runtime requires access to the Docker socket, which itself is a privileged resource. Run PRX under a dedicated service account.
- WASM modules have no ambient authority. Every capability (filesystem, network, environment) must be explicitly granted.
- The `env_whitelist` setting applies to all backends. API keys and secrets are never passed to tool execution environments.

### Related Pages

- [Agent Runtime Architecture](/en/prx/agent/runtime)
- [Sandbox](/en/prx/security/#sandbox)
- [Skillforge](/en/prx/tools/integrations#skillforge)
- [Session Worker](#session-worker)
- [Tools Overview](/en/prx/tools/)

---

## Multimodal Content Handling {#multimodal}

PRX supports multimodal content -- images, audio, and video -- across its channels and LLM providers. The multimodal subsystem handles content type detection, format transcoding, size enforcement, and capability negotiation between channels and providers.

### Overview

When a user sends a media attachment (photo, voice message, document) through a channel, the multimodal pipeline:

1. **Detects** the content type using magic bytes and file extension
2. **Validates** the content against size and format constraints
3. **Transcodes** the content if the target provider does not support the source format
4. **Dispatches** the content to the LLM provider as part of the conversation context
5. **Handles** media in the response if the provider generates images or audio

```
Channel Input                    Provider Output
  │                                  │
  ▼                                  ▼
┌──────────────┐              ┌──────────────┐
│ Content Type │              │ Response     │
│ Detection    │              │ Media        │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Validation   │              │ Transcoding  │
│ & Limits     │              │ (if needed)  │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Transcoding  │              │ Channel      │
│ (if needed)  │              │ Delivery     │
└──────┬───────┘              └──────────────┘
       │
       ▼
┌──────────────┐
│ Provider     │
│ Dispatch     │
└──────────────┘
```

### Supported Content Types

#### Images

| Format | Detection | Send to Provider | Receive from Provider |
|--------|-----------|-----------------|----------------------|
| JPEG | Magic bytes `FF D8 FF` | Yes | Yes |
| PNG | Magic bytes `89 50 4E 47` | Yes | Yes |
| GIF | Magic bytes `47 49 46` | Yes (first frame) | No |
| WebP | RIFF header + `WEBP` | Yes | Yes |
| BMP | Magic bytes `42 4D` | Transcoded to PNG | No |
| TIFF | Magic bytes `49 49` or `4D 4D` | Transcoded to PNG | No |
| SVG | XML detection | Rasterized to PNG | No |

#### Audio

| Format | Detection | Transcription | Provider Input |
|--------|-----------|--------------|----------------|
| OGG/Opus | OGG header | Yes (via STT) | Transcribed text |
| MP3 | ID3/sync header | Yes (via STT) | Transcribed text |
| WAV | RIFF + `WAVE` | Yes (via STT) | Transcribed text |
| M4A/AAC | ftyp box | Yes (via STT) | Transcribed text |
| WebM | EBML header | Yes (via STT) | Transcribed text |

#### Video

| Format | Detection | Processing |
|--------|-----------|------------|
| MP4 | ftyp box | Extract keyframes + audio track |
| WebM | EBML header | Extract keyframes + audio track |
| MOV | ftyp box | Extract keyframes + audio track |

Video files are decomposed into keyframe images and an audio track. The keyframes are sent as images and the audio is transcribed.

### Content Type Detection

Detection uses a two-pass approach:

1. **Magic bytes** -- the first 16 bytes of the file are checked against known signatures
2. **File extension** -- if magic bytes are inconclusive, the file extension is used as a fallback
3. **MIME type header** -- for content received via HTTP, the `Content-Type` header is consulted

The detection result determines which processing pipeline handles the content.

### Configuration

```toml
[multimodal]
enabled = true

[multimodal.images]
max_size_bytes = 20_971_520      # 20 MB
max_resolution = "4096x4096"     # maximum width x height
auto_resize = true               # resize images exceeding max_resolution
resize_quality = 85              # JPEG quality for resized images (1-100)
strip_exif = true                # remove EXIF metadata for privacy

[multimodal.audio]
max_size_bytes = 26_214_400      # 25 MB
max_duration_secs = 300          # 5 minutes
stt_provider = "whisper"         # "whisper", "deepgram", or "provider" (use LLM provider's STT)
stt_model = "whisper-1"
stt_language = "auto"            # "auto" for language detection, or ISO 639-1 code

[multimodal.video]
max_size_bytes = 104_857_600     # 100 MB
max_duration_secs = 120          # 2 minutes
keyframe_interval_secs = 5       # extract one keyframe every 5 seconds
max_keyframes = 20               # maximum keyframes to extract
extract_audio = true             # transcribe audio track
```

### Configuration Reference

#### Images

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `20971520` | Maximum image file size (20 MB) |
| `max_resolution` | `String` | `"4096x4096"` | Maximum image dimensions (WxH) |
| `auto_resize` | `bool` | `true` | Automatically resize oversized images |
| `resize_quality` | `u8` | `85` | JPEG quality for resized images (1--100) |
| `strip_exif` | `bool` | `true` | Remove EXIF metadata from images |

#### Audio

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `26214400` | Maximum audio file size (25 MB) |
| `max_duration_secs` | `u64` | `300` | Maximum audio duration (5 minutes) |
| `stt_provider` | `String` | `"whisper"` | Speech-to-text provider |
| `stt_model` | `String` | `"whisper-1"` | STT model name |
| `stt_language` | `String` | `"auto"` | Language hint for transcription |

#### Video

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `104857600` | Maximum video file size (100 MB) |
| `max_duration_secs` | `u64` | `120` | Maximum video duration (2 minutes) |
| `keyframe_interval_secs` | `u64` | `5` | Seconds between extracted keyframes |
| `max_keyframes` | `usize` | `20` | Maximum number of keyframes to extract |
| `extract_audio` | `bool` | `true` | Transcribe the video's audio track |

### Provider Capabilities

Not all LLM providers support the same media types. PRX negotiates capabilities automatically:

| Provider | Image Input | Image Output | Audio Input | Native Multimodal |
|----------|------------|-------------|-------------|-------------------|
| Anthropic (Claude) | Yes | No | No (transcribe first) | Yes (vision) |
| OpenAI (GPT-4o) | Yes | Yes (DALL-E) | Yes (Whisper) | Yes |
| Google (Gemini) | Yes | Yes (Imagen) | Yes | Yes |
| Ollama (LLaVA) | Yes | No | No | Yes (vision) |
| AWS Bedrock | Varies by model | Varies | No | Varies |

When a provider does not support a media type natively, PRX applies fallback processing:

- **Image not supported** -- image is described using a vision-capable model, and the description is sent as text
- **Audio not supported** -- audio is transcribed using the configured STT provider, and the transcript is sent as text
- **Video not supported** -- keyframes and audio transcript are sent as a composite message

### Channel Media Limits

Each channel imposes its own file size and format restrictions:

| Channel | Max Upload | Max Download | Supported Formats |
|---------|-----------|-------------|-------------------|
| Telegram | 50 MB | 20 MB | Images, audio, video, documents |
| Discord | 25 MB (free) | 25 MB | Images, audio, video, documents |
| WhatsApp | 16 MB (media) | 16 MB | JPEG, PNG, MP3, MP4, PDF |
| QQ | 20 MB | 20 MB | Images, audio, documents |
| DingTalk | 20 MB | 20 MB | Images, audio, documents |
| Lark | 25 MB | 25 MB | Images, audio, video, documents |
| Matrix | Homeserver dependent | Homeserver dependent | All common formats |
| Email | 25 MB (typical) | 25 MB | All via MIME attachments |
| CLI | Filesystem limit | Filesystem limit | All formats |

PRX enforces the channel's limits before attempting to send a response. If a generated image or file exceeds the channel limit, it is compressed or a download link is provided instead.

### Transcoding Pipeline

When format conversion is needed, PRX uses the following transcoding pipeline:

1. **Image transcoding** -- handled by the `image` crate (pure Rust, no external dependencies)
2. **Audio transcoding** -- handled by FFmpeg if installed, otherwise falls back to native decoders for common formats
3. **Video keyframe extraction** -- requires FFmpeg

#### FFmpeg Detection

PRX automatically detects FFmpeg at startup:

```bash
prx doctor multimodal
```

Output:

```
Multimodal Support:
  Images: OK (native)
  Audio transcoding: OK (ffmpeg 6.1 detected)
  Video processing: OK (ffmpeg 6.1 detected)
  STT provider: OK (whisper-1 via OpenAI)
```

If FFmpeg is not installed, audio transcoding and video processing are limited to natively supported formats.

### Limitations

- Video processing requires FFmpeg to be installed on the system
- Large media files may significantly increase LLM token usage (especially multiple keyframes)
- Some providers charge additional fees for vision/multimodal API calls
- Real-time audio streaming (live voice conversation) is not yet supported
- Generated images from providers (DALL-E, Imagen) are subject to the provider's content policy
- SVG rasterization uses a basic renderer; complex SVGs may not render accurately

### Related Pages

- [Agent Runtime](/en/prx/agent/runtime) -- how media content flows through the agent loop
- [Channels Overview](/en/prx/channels/) -- channel-specific media handling
- [Providers Overview](/en/prx/providers/) -- provider multimodal capabilities
- [Embeddings Backend](/en/prx/memory/retrieval#embeddings) -- embedding models for memory
