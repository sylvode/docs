---
title: Agent Runtime Architecture
description: Apercu de le PRX agent runtime, including le execution model, process isolation, and lifecycle management.
---
# Agent Runtime Architecture

Le runtime d'agent PRX est le moteur d'execution central qui pilote tout le comportement autonome de l'agent. It manages the lifecycle of session d'agents, coordinates tool dispatch, handles reponses en streaming, and applique resource limits.

## Architecture Overview

Le runtime est construit autour de an event-driven architecture where each session d'agent s'execute dans an isolated execution context. The main components are:

- **Session Manager** -- creates and tracks active session d'agents
- **Agent Loop** -- the central dispatch loop qui traite LLM responses and executes appels d'outils
- **Memory Layer** -- provides context recall and compaction across tours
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

## Modele d'execution

Each session d'agent follows a request-response cycle:

1. **Receive user input** -- text message, resultat d'outil, or system event
2. **Build context** -- assemble system prompt, memory, and conversation history
3. **LLM inference** -- stream la reponse depuis le configured fournisseur
4. **Tool dispatch** -- if le LLM emet appels d'outils, execute them in le sandbox
5. **Loop or retour** -- continue the loop if tools were called, or retour the final response

## Configuration

Le runtime behavior peut etre tuned in `config.toml`:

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

Agent sessions can optionally run in separate processes for fault isolation. See [Session Worker](#session-worker) for details on le processus-isolated execution model.

## Voir aussi Pages

- [Agent Loop](#loop) -- Tool dispatch, streaming, memory recall
- [Sub-agents](#subagents) -- Spawning child agents with concurrency control
- [Session Worker](#session-worker) -- Process-isolated session execution

---

## Agent Loop {#loop}

L'boucle de l'agent est le central execution cycle that drives every PRX session d'agent. Each iteration processes an LLM response, dispatches appels d'outils, manages memory, et decides whether to continue ou retour a final answer.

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

When le LLM response contains appels d'outils, the loop:

1. Validates each appel d'outil against the politique de securite
2. Executes approved calls (potentially in parallel)
3. Collects results and feeds them back to le LLM
4. Continues the loop pour le next inference step

### Streaming

PRX streams LLM responses token-by-token to le client tandis que simultaneously buffering for tool-call detection. The streaming pipeline supports:

- Real-time token forwarding to CLI or WebSocket clients
- Backpressure handling when le client is slow
- Graceful cancellation via Ctrl+C or API signals

### Memory Recall

Before each LLM call, the loop recupere relevant context depuis le systeme de memoire:

- Recent conversation tours (sliding window)
- Semantic search results depuis le embedding store
- Pinned facts and user preferences

### Context Compaction

When the conversation exceeds the model's context window, the loop triggers compaction:

1. Summarize older tours dans un condensed representation
2. Preserve appel d'outil results that are still referenced
3. Maintain le systeme prompt and pinned memories intact

### Configuration

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # or "truncate"
```

### Voir aussi Pages

- [Agent Runtime](/fr/prx/agent/runtime) -- Architecture overview
- [Sub-agents](#subagents) -- Child agent spawning
- [Memory System](/fr/prx/memory/) -- Memory backends and recall

---

## Sub-agents {#subagents}

PRX prend en charge lancement de sub-agents (child agents) from within a running session d'agent. Cela permet parallel task decomposition, where a parent agent delegates work to specialized children that run concurrently.

### Apercu

Sub-agents are lightweight agent instances that:

- Share the parent's fournisseur configuration and credentials
- Have their own conversation history and memory scope
- Execute within the parent's sandbox policy
- Report results back vers le parent when complete

### Spawning Model

A parent agent can spawn sub-agents via the built-in `spawn_agent` tool. Each child receives:

- A task description (system prompt override)
- An optional set of allowed tools (subset of parent's tools)
- A maximum tour budget

```
Parent Agent
  ├── Sub-agent 1 (research task)
  ├── Sub-agent 2 (code generation)
  └── Sub-agent 3 (validation)
```

### Concurrency Limites

To prevent epuisement des ressources, PRX applique concurrency limits:

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- maximum number of child agents running simultaneously
- **max_depth** -- maximum nesting depth (sub-agents lancement de sub-agents)
- **max_total_lance** -- total spawn budget per root session
- **child_timeout_secs** -- timeout for individual child execution

### Depth Control

Each sub-agent tracks its depth level. When the maximum depth is reached, the `spawn_agent` tool is removed depuis le child's available tools, preventing further nesting.

### Result Aggregation

When all children complete, their results are collected et presented vers le parent agent comme unppel d'outil results. The parent can then synthesize la sorties dans un final response.

### Voir aussi Pages

- [Agent Runtime](/fr/prx/agent/runtime) -- Architecture overview
- [Agent Loop](#loop) -- Core execution cycle
- [Session Worker](#session-worker) -- Process isolation

---

## Session Worker {#session-worker}

The session worker provides process-level isolation for session d'agents. Instead of running all sessions in un seul process, PRX can spawn dedicated worker processes that contain failures et enforce resource limits au OS level.

### Motivation

Process isolation provides several benefits:

- **Fault containment** -- a crash in one session ne fait pcomme unffect others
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

The main process acts comme un supervisor, communicating with workers via IPC (Unix domain sockets or pipes).

### Communication Protocol

Workers communicate avec le supervisor using a length-prefixed JSON protocol over the IPC channel:

1. **Spawn** -- supervisor sends session configuration vers le worker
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

### Limitees de ressources

When running on Linux, the session worker can apply cgroup-based resource limits:

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### Voir aussi Pages

- [Agent Runtime](/fr/prx/agent/runtime) -- Architecture overview
- [Agent Loop](#loop) -- Core execution cycle
- [Security Sandbox](/fr/prx/security/#sandbox) -- Sandbox backends

---

## Runtime Backends {#runtime-backends}

PRX prend en charge plusieurs backends d'execution pour executer des outils, des commandes et des processus externes. Le runtime subsystem abstracts away the execution environment behind the `RuntimeAdapter` trait, allowing you to switch between local process execution, Docker containers, and WebAssembly sandboxes without changing your agent configuration.

### Apercu

Lorsqu'un agent execute un outil qui necessite l'execution d'une commande externe (shell scripts, MCP servers, skill integrations), le runtime backend determine how that command is executed:

| Backend | Isolation | Surcharge | Use Case |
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

Select and configure le runtime backend in `config.toml`:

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

When `backend = "auto"`, PRX selects le runtime based on availability:

1. Si Docker est en cours d'execution et accessible, utiliser Docker
2. Si un WASM runtime est disponible, use WASM for compatible tools
3. Fall back to Native

The auto-detection runs once au demarrage and logs the selected backend.

### Native Runtime

The Native runtime lance commands as local processus enfants using `tokio::process::Command`. It est le plus simple and fastest backend, sans additional dependencies.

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

| Property | Valeur |
|----------|-------|
| Isolation | Process-level only (herite de user permissions) |
| Startup time | < 10ms |
| Filesystem access | Full (limited by user permissions and sandbox) |
| Network access | Full (limited by sandbox) |
| Dependencies | Aucun |
| Plateforme | All (Linux, macOS, Windows) |

#### Securite Considerations

The Native runtime ne fournit aucune isolation au-dela des limites de processus Unix standard. Les commandes s'executent avec les memes permissions comme le PRX process. Always combine avec le [sandbox subsystem](/fr/prx/security/#sandbox) when running untrusted commands:

```toml
[runtime]
backend = "native"

[security.sandbox]
backend = "bubblewrap"
allow_network = false
writable_paths = ["/tmp"]
```

### Docker Runtime

Le runtime Docker execute les commandes dans des conteneurs ephemeres. Chaque execution cree un nouveau conteneur, runs la commande, captures output, and destroys the container.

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

Startup time is 500ms-2s en fonction de image. Filesystem access is limited vers le container plus explicitly mounted volumes.

#### Securite

Le runtime Docker fournit une forte isolation par defaut: isolation reseau (`network = "none"`), resource limits (memory/CPU/PID), read-only root filesystem, no privileged mode, and automatic container removal apres l'execution. Per-tool image overrides sont pris en charge via `[runtime.docker.tool_images]`.

### WASM Runtime

Le runtime WASM (WebAssembly) execute des outils compiles en `.wasm` modules. WASM fournit une execution portable et sandbox with fine-grained capability control via WASI (WebAssembly System Interface).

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

| Property | Valeur |
|----------|-------|
| Isolation | WASM sandbox (capability-based) |
| Startup time | 10-50ms |
| Filesystem access | WASI pre-opened directories only |
| Network access | Configurable via WASI |
| Dependencies | `wasmtime` or `wasmer` runtime (conditional compile) |
| Plateforme | All (WASM is platform-independent) |

#### Conditional Compilation

The WASM runtime is conditionally compiled behind a feature flag:

```bash
# Build PRX with WASM support
cargo build --release --features wasm-runtime
```

Without the feature flag, the WASM backend n'est pas disponible and `backend = "auto"` will skip it.

#### Plugin System

The WASM runtime powers PRX's plugin system. Skills distributed as `.wasm` modules peut etre loaded dynamically without trusting native code. Register WASM tools in `config.toml` under `[tools.custom.<name>]` with `type = "wasm"` and a `module` path.

### Factory Function

PRX utilise a factory function (`create_runtime`) to select le backend au demarrage. It matches the configured `backend` string vers le appropriate `RuntimeAdapter` implementation and valide that le backend est disponible (e.g., Docker daemon running, WASM engine compiled in).

### Comparison Matrix

| Feature | Native | Docker | WASM |
|---------|--------|--------|------|
| Setup complexity | Aucun | Docker daemon | Feature flag + modules |
| Startup latency | < 10ms | 500ms - 2s | 10-50ms |
| Isolation strength | Low | High | High |
| Resource control | OS limits | cgroups | WASM memory limits |
| Network isolation | Via sandbox | Built-in | WASI capability |
| Filesystem isolation | Via sandbox | Built-in | WASI pre-opens |
| Portability | Plateforme-native | OCI images | Plateforme-independent |
| Tool compatibility | All | All (with image) | WASM-compiled uniquement |

### Securite Nontes

- Le runtime backend is a defense layer, not a replacement pour le [sandbox](/fr/prx/security/#sandbox). Both systems work together -- le runtime provides the execution environment, le sandbox adds OS-level restrictions.
- Docker runtime necessite access vers le Docker socket, which itself is a privileged resource. Run PRX under a dedicated service account.
- WASM modules have no ambient authority. Every capability (filesystem, network, environment) doit etre explicitement accorde.
- The `env_whitelist` setting applies to all backends. API keys and secrets are never passed to execution d'outil environments.

### Voir aussi Pages

- [Agent Runtime Architecture](/fr/prx/agent/runtime)
- [Sandbox](/fr/prx/security/#sandbox)
- [Skillforge](/fr/prx/tools/integrations#skillforge)
- [Session Worker](#session-worker)
- [Tools Overview](/fr/prx/tools/)

---

## Multimodal Content Handling {#multimodal}

PRX prend en charge le contenu multimodal -- images, audio, et video -- a travers ses channels et LLM fournisseurs. The multimodal subsystem handles content type detection, format transcoding, size enforcement, et capability negotiation between channels et fournisseurs.

### Apercu

Lorsqu'un utilisateur envoie a media attachment (photo, voice message, document) via un channel, the multimodal pipeline:

1. **Detects** the content type using magic bytes and file extension
2. **Validates** the content against size and format constraints
3. **Transcodes** the content si le target fournisseur ne fait pas support the source format
4. **Dispatches** the content to le LLM fournisseur as part of the conversation context
5. **Handles** media in la reponse if le fournisseur genere images or audio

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
| JPEG | Magic bytes `FF D8 FF` | Oui | Oui |
| PNG | Magic bytes `89 50 4E 47` | Oui | Oui |
| GIF | Magic bytes `47 49 46` | Oui (first frame) | Non |
| WebP | RIFF header + `WEBP` | Oui | Oui |
| BMP | Magic bytes `42 4D` | Transcoded to PNG | Non |
| TIFF | Magic bytes `49 49` or `4D 4D` | Transcoded to PNG | Non |
| SVG | XML detection | Rasterized to PNG | Non |

#### Audio

| Format | Detection | Transcription | Provider Input |
|--------|-----------|--------------|----------------|
| OGG/Opus | OGG header | Oui (via STT) | Transcribed text |
| MP3 | ID3/sync header | Oui (via STT) | Transcribed text |
| WAV | RIFF + `WAVE` | Oui (via STT) | Transcribed text |
| M4A/AAC | ftyp box | Oui (via STT) | Transcribed text |
| WebM | EBML header | Oui (via STT) | Transcribed text |

#### Video

| Format | Detection | Processing |
|--------|-----------|------------|
| MP4 | ftyp box | Extract keyframes + audio track |
| WebM | EBML header | Extract keyframes + audio track |
| MOV | ftyp box | Extract keyframes + audio track |

Les fichiers video sont decomposes en images cles et une piste audio. Les images cles sont envoyees comme images et the audio is transcribed.

### Content Type Detection

Detection uses a two-pass approach:

1. **Magic bytes** -- the first 16 bytes of le fichier are checked against known signatures
2. **File extension** -- if magic bytes are inconclusive, le fichier extension is used comme un fallback
3. **MIME type header** -- for content received via HTTP, the `Content-Type` header is consulted

The detection result determine which processing pipeline gere le content.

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

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `20971520` | Maximum image file size (20 MB) |
| `max_resolution` | `String` | `"4096x4096"` | Maximum image dimensions (WxH) |
| `auto_resize` | `bool` | `true` | Automatically resize oversized images |
| `resize_quality` | `u8` | `85` | JPEG quality for resized images (1--100) |
| `strip_exif` | `bool` | `true` | Remove EXIF metadata from images |

#### Audio

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `26214400` | Maximum audio file size (25 MB) |
| `max_duration_secs` | `u64` | `300` | Maximum audio duration (5 minutes) |
| `stt_fournisseur` | `String` | `"whisper"` | Speech-to-text fournisseur |
| `stt_model` | `String` | `"whisper-1"` | STT model name |
| `stt_language` | `String` | `"auto"` | Language hint for transcription |

#### Video

| Champ | Type | Defaut | Description |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `104857600` | Maximum video file size (100 MB) |
| `max_duration_secs` | `u64` | `120` | Maximum video duration (2 minutes) |
| `keyframe_interval_secs` | `u64` | `5` | Seconds between extracted keyframes |
| `max_keyframes` | `usize` | `20` | Maximum number of keyframes to extract |
| `extract_audio` | `bool` | `true` | Transcribe the video's audio track |

### Provider Capabilities

Nont all LLM fournisseurs support the same media types. PRX negotiates capabilities automatically:

| Provider | Image Input | Image Output | Audio Input | Native Multimodal |
|----------|------------|-------------|-------------|-------------------|
| Anthropic (Claude) | Oui | Non | Non (transcribe first) | Oui (vision) |
| OpenAI (GPT-4o) | Oui | Oui (DALL-E) | Oui (Whisper) | Oui |
| Google (Gemini) | Oui | Oui (Imagen) | Oui | Oui |
| Ollama (LLaVA) | Oui | Non | Non | Oui (vision) |
| AWS Bedrock | Varies by model | Varies | Non | Varies |

When a fournisseur ne fait pas support a media type natively, PRX applies fallback processing:

- **Image not supported** -- l'image est decrite a l'aide d'un modele capable de vision, and the description is sent as text
- **Audio not supported** -- audio is transcribed en utilisant le configured STT fournisseur, and the transcript is sent as text
- **Video not supported** -- keyframes and audio transcript sont envoyes comme un composite message

### Channel Media Limites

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

PRX applique the channel's limits before attempting to send a response. Si un generated image ou file exceeds the channel limit, it is compressed ou un download link is provided instead.

### Transcoding Pipeline

When format conversion is needed, PRX utilise les elements suivants transcoding pipeline:

1. **Image transcoding** -- gere par the `image` crate (pure Rust, no external dependencies)
2. **Audio transcoding** -- gere par FFmpeg if installed, otherwise falls back to native decoders for common formats
3. **Video keyframe extraction** -- necessite FFmpeg

#### FFmpeg Detection

PRX automatiquement detects FFmpeg au demarrage:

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

If FFmpeg is pas installed, audio transcoding et video processing are limited to nativement supported formats.

### Limiteations

- Video processing necessite FFmpeg to be installed on le systeme
- Large media files may significantly increase LLM token usage (especially multiple keyframes)
- Some fournisseurs charge additional fees for vision/multimodal API calls
- Real-time audio streaming (live voice conversation) is not yet supported
- Generated images from fournisseurs (DALL-E, Imagen) sont soumis a le fournisseur's content policy
- SVG rasterization uses a basic renderer; complex SVGs ne peut pas render accurately

### Voir aussi Pages

- [Agent Runtime](/fr/prx/agent/runtime) -- how media content flows through la boucle de l'agent
- [Channels Overview](/fr/prx/channels/) -- channel-specific media handling
- [Providers Overview](/fr/prx/providers/) -- fournisseur multimodal capabilities
- [Embeddings Backend](/fr/prx/memory/retrieval#embeddings) -- embedding models for memory
