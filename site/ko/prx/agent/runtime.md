---
title: 에이전트 런타임 아키텍처
description: 실행 모델, 프로세스 격리, 생명주기 관리를 포함한 PRX 에이전트 런타임의 개요입니다.
---
# 에이전트 런타임 아키텍처

PRX 에이전트 런타임은 모든 자율 에이전트 동작을 구동하는 핵심 실행 엔진입니다. 에이전트 세션의 생명주기를 관리하고, 도구 디스패치를 조정하며, 스트리밍 응답을 처리하고, 리소스 제한을 적용합니다.

## 아키텍처 개요

런타임은 각 에이전트 세션이 격리된 실행 컨텍스트에서 실행되는 이벤트 기반 아키텍처를 기반으로 구축됩니다. 주요 구성 요소는 다음과 같습니다:

- **Session Manager** -- 활성 에이전트 세션을 생성하고 추적합니다
- **Agent Loop** -- LLM 응답을 처리하고 도구 호출을 실행하는 중앙 디스패치 루프
- **Memory Layer** -- 턴 간 컨텍스트 리콜 및 압축을 제공합니다
- **Tool Registry** -- 사용 가능한 도구와 권한 정책을 관리합니다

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

## 실행 모델

각 에이전트 세션은 요청-응답 주기를 따릅니다:

1. **사용자 입력 수신** -- 텍스트 메시지, 도구 결과 또는 시스템 이벤트
2. **컨텍스트 구성** -- 시스템 프롬프트, 메모리, 대화 기록 조합
3. **LLM 추론** -- 설정된 프로바이더에서 응답 스트리밍
4. **도구 디스패치** -- LLM이 도구 호출을 생성하면 샌드박스에서 실행
5. **루프 또는 반환** -- 도구가 호출된 경우 루프를 계속하거나, 최종 응답을 반환

## 설정

런타임 동작은 `config.toml`에서 조정할 수 있습니다:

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

## 프로세스 격리

에이전트 세션은 장애 격리를 위해 별도의 프로세스에서 선택적으로 실행할 수 있습니다. 프로세스 격리 실행 모델에 대한 자세한 내용은 [Session Worker](#session-worker)를 참조하세요.

## 관련 페이지

- [Agent Loop](#loop) -- 도구 디스패치, 스트리밍, 메모리 리콜
- [Sub-agents](#subagents) -- 동시성 제어로 자식 에이전트 생성
- [Session Worker](#session-worker) -- 프로세스 격리 세션 실행

---

## Agent Loop {#loop}

에이전트 루프는 모든 PRX 에이전트 세션을 구동하는 중앙 실행 주기입니다. 각 반복은 LLM 응답을 처리하고, 도구 호출을 디스패치하며, 메모리를 관리하고, 계속할지 최종 답변을 반환할지 결정합니다.

### 루프 생명주기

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

### 도구 디스패치

LLM 응답에 도구 호출이 포함된 경우 루프는:

1. 각 도구 호출을 보안 정책에 대해 검증합니다
2. 승인된 호출을 실행합니다 (잠재적으로 병렬)
3. 결과를 수집하여 LLM에 다시 제공합니다
4. 다음 추론 단계를 위해 루프를 계속합니다

### 스트리밍

PRX는 LLM 응답을 토큰 단위로 클라이언트에 스트리밍하면서 동시에 도구 호출 감지를 위해 버퍼링합니다. 스트리밍 파이프라인은 다음을 지원합니다:

- CLI 또는 WebSocket 클라이언트로의 실시간 토큰 전달
- 클라이언트가 느릴 때 백프레셔 처리
- Ctrl+C 또는 API 시그널을 통한 우아한 취소

### 메모리 리콜

각 LLM 호출 전에 루프는 메모리 시스템에서 관련 컨텍스트를 검색합니다:

- 최근 대화 턴 (슬라이딩 윈도우)
- 임베딩 저장소의 시맨틱 검색 결과
- 고정된 팩트 및 사용자 선호도

### 컨텍스트 압축

대화가 모델의 컨텍스트 윈도우를 초과하면 루프가 압축을 트리거합니다:

1. 이전 턴을 압축된 표현으로 요약합니다
2. 여전히 참조되는 도구 호출 결과를 보존합니다
3. 시스템 프롬프트와 고정된 메모리를 그대로 유지합니다

### 설정

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # or "truncate"
```

### 관련 페이지

- [Agent Runtime](/ko/prx/agent/runtime) -- 아키텍처 개요
- [Sub-agents](#subagents) -- 자식 에이전트 생성
- [메모리 시스템](/ko/prx/memory/) -- 메모리 백엔드 및 리콜

---

## Sub-agents {#subagents}

PRX는 실행 중인 에이전트 세션 내에서 서브 에이전트(자식 에이전트)를 생성할 수 있습니다. 이를 통해 부모 에이전트가 동시에 실행되는 전문화된 자식에게 작업을 위임하는 병렬 태스크 분해가 가능합니다.

### 개요

서브 에이전트는 다음과 같은 경량 에이전트 인스턴스입니다:

- 부모의 프로바이더 설정 및 자격 증명을 공유합니다
- 자체 대화 기록과 메모리 범위를 가집니다
- 부모의 샌드박스 정책 내에서 실행됩니다
- 완료 시 결과를 부모에게 보고합니다

### 생성 모델

부모 에이전트는 내장 `spawn_agent` 도구를 통해 서브 에이전트를 생성할 수 있습니다. 각 자식은 다음을 받습니다:

- 태스크 설명 (시스템 프롬프트 오버라이드)
- 허용된 도구의 선택적 세트 (부모 도구의 하위 집합)
- 최대 턴 예산

```
Parent Agent
  ├── Sub-agent 1 (research task)
  ├── Sub-agent 2 (code generation)
  └── Sub-agent 3 (validation)
```

### 동시성 제한

리소스 고갈을 방지하기 위해 PRX는 동시성 제한을 적용합니다:

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- 동시에 실행되는 자식 에이전트의 최대 수
- **max_depth** -- 최대 중첩 깊이 (서브 에이전트가 서브 에이전트를 생성)
- **max_total_spawns** -- 루트 세션당 총 생성 예산
- **child_timeout_secs** -- 개별 자식 실행의 타임아웃

### 깊이 제어

각 서브 에이전트는 깊이 수준을 추적합니다. 최대 깊이에 도달하면 `spawn_agent` 도구가 자식의 사용 가능한 도구에서 제거되어 추가 중첩을 방지합니다.

### 결과 집계

모든 자식이 완료되면 결과가 수집되어 부모 에이전트에게 도구 호출 결과로 제시됩니다. 부모는 출력을 종합하여 최종 응답을 만들 수 있습니다.

### 관련 페이지

- [Agent Runtime](/ko/prx/agent/runtime) -- 아키텍처 개요
- [Agent Loop](#loop) -- 핵심 실행 주기
- [Session Worker](#session-worker) -- 프로세스 격리

---

## Session Worker {#session-worker}

Session Worker는 에이전트 세션에 프로세스 수준의 격리를 제공합니다. 모든 세션을 단일 프로세스에서 실행하는 대신, PRX는 장애를 격리하고 OS 수준에서 리소스 제한을 적용하는 전용 워커 프로세스를 생성할 수 있습니다.

### 동기

프로세스 격리는 여러 이점을 제공합니다:

- **장애 격리** -- 하나의 세션에서 충돌이 발생해도 다른 세션에 영향을 미치지 않습니다
- **리소스 제한** -- cgroup 또는 OS 메커니즘을 통해 세션별 메모리 및 CPU 제한을 적용합니다
- **보안 경계** -- 다른 신뢰 수준의 세션이 별도의 주소 공간에서 실행됩니다
- **우아한 성능 저하** -- 메인 프로세스가 실패한 워커를 재시작할 수 있습니다

### 아키텍처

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

메인 프로세스는 슈퍼바이저로서 IPC (Unix 도메인 소켓 또는 파이프)를 통해 워커와 통신합니다.

### 통신 프로토콜

워커는 IPC 채널을 통해 길이 접두사 JSON 프로토콜을 사용하여 슈퍼바이저와 통신합니다:

1. **Spawn** -- 슈퍼바이저가 세션 설정을 워커에 전송합니다
2. **Messages** -- 사용자/에이전트 메시지의 양방향 스트리밍
3. **Heartbeat** -- 주기적 상태 확인
4. **Shutdown** -- 우아한 종료 시그널

### 설정

```toml
[agent.worker]
enabled = false
ipc_socket_dir = "/tmp/prx-workers"
heartbeat_interval_secs = 10
max_restart_attempts = 3
```

### 리소스 제한

Linux에서 실행할 때 Session Worker는 cgroup 기반 리소스 제한을 적용할 수 있습니다:

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### 관련 페이지

- [Agent Runtime](/ko/prx/agent/runtime) -- 아키텍처 개요
- [Agent Loop](#loop) -- 핵심 실행 주기
- [보안 샌드박스](/ko/prx/security/#sandbox) -- 샌드박스 백엔드

---

## 런타임 백엔드 {#runtime-backends}

PRX는 도구, 명령, 외부 프로세스를 실행하기 위한 여러 실행 백엔드를 지원합니다. 런타임 서브시스템은 `RuntimeAdapter` 트레이트 뒤에 실행 환경을 추상화하여, 에이전트 설정을 변경하지 않고도 로컬 프로세스 실행, Docker 컨테이너, WebAssembly 샌드박스 간에 전환할 수 있습니다.

### 개요

에이전트가 외부 명령 실행이 필요한 도구 (쉘 스크립트, MCP 서버, 스킬 통합)를 실행하면 런타임 백엔드가 해당 명령의 실행 방식을 결정합니다:

| 백엔드 | 격리 | 오버헤드 | 사용 사례 |
|--------|------|----------|----------|
| **Native** | 프로세스 수준 | 최소 | 개발, 신뢰할 수 있는 환경 |
| **Docker** | 컨테이너 수준 | 보통 | 프로덕션, 신뢰할 수 없는 도구, 재현성 |
| **WASM** | 샌드박스 수준 | 낮음 | 이식 가능한 스킬, 최대 격리, 플러그인 시스템 |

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

### RuntimeAdapter 트레이트

모든 백엔드는 `RuntimeAdapter` 트레이트를 구현합니다:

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

`ExecutionOutput`은 `stdout`, `stderr`, `exit_code`, `duration`을 포함합니다.

### 설정

`config.toml`에서 런타임 백엔드를 선택하고 설정합니다:

```toml
[runtime]
# 백엔드 선택: "native" | "docker" | "wasm" | "auto"
backend = "auto"

# 전역 실행 타임아웃 (도구별로 오버라이드 가능).
default_timeout_secs = 60

# stdout/stderr에서 캡처하는 최대 출력 크기.
max_output_bytes = 1048576  # 1 MB

# 환경 변수 화이트리스트. 이 변수만
# 자식 프로세스에 전달됩니다 (모든 백엔드).
env_whitelist = ["PATH", "HOME", "TERM", "LANG", "USER"]
```

#### 자동 감지

`backend = "auto"`일 때 PRX는 가용성에 따라 런타임을 선택합니다:

1. Docker가 실행 중이고 접근 가능하면 Docker를 사용합니다
2. WASM 런타임이 사용 가능하면 호환 도구에 WASM을 사용합니다
3. Native로 폴백합니다

자동 감지는 시작 시 한 번 실행되며 선택된 백엔드를 로깅합니다.

### Native 런타임

Native 런타임은 `tokio::process::Command`를 사용하여 명령을 로컬 자식 프로세스로 생성합니다. 가장 단순하고 빠른 백엔드이며 추가 종속성이 없습니다.

#### 설정

```toml
[runtime]
backend = "native"

[runtime.native]
# 명령 실행에 사용할 쉘.
shell = "/bin/bash"

# 설정할 추가 환경 변수.
[runtime.native.env]
RUSTFLAGS = "-D warnings"
```

#### 특성

| 속성 | 값 |
|------|-----|
| 격리 | 프로세스 수준만 (사용자 권한 상속) |
| 시작 시간 | < 10ms |
| 파일시스템 접근 | 전체 (사용자 권한 및 샌드박스로 제한) |
| 네트워크 접근 | 전체 (샌드박스로 제한) |
| 종속성 | 없음 |
| 플랫폼 | 전체 (Linux, macOS, Windows) |

#### 보안 고려 사항

Native 런타임은 표준 Unix 프로세스 경계를 넘어서는 격리를 제공하지 않습니다. 명령은 PRX 프로세스와 동일한 권한으로 실행됩니다. 신뢰할 수 없는 명령을 실행할 때는 항상 [샌드박스 서브시스템](/ko/prx/security/#sandbox)과 함께 사용하세요:

```toml
[runtime]
backend = "native"

[security.sandbox]
backend = "bubblewrap"
allow_network = false
writable_paths = ["/tmp"]
```

### Docker 런타임

Docker 런타임은 일시적인 컨테이너 내에서 명령을 실행합니다. 각 실행마다 새 컨테이너를 생성하고, 명령을 실행하며, 출력을 캡처하고, 컨테이너를 삭제합니다.

#### 설정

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

시작 시간은 이미지에 따라 500ms-2초입니다. 파일시스템 접근은 컨테이너와 명시적으로 마운트된 볼륨으로 제한됩니다.

#### 보안

Docker 런타임은 기본적으로 강력한 격리를 제공합니다: 네트워크 격리 (`network = "none"`), 리소스 제한 (메모리/CPU/PID), 읽기 전용 루트 파일시스템, 특권 모드 없음, 실행 후 자동 컨테이너 제거. `[runtime.docker.tool_images]`를 통한 도구별 이미지 오버라이드가 지원됩니다.

### WASM 런타임

WASM (WebAssembly) 런타임은 `.wasm` 모듈로 컴파일된 도구를 실행합니다. WASM은 WASI (WebAssembly System Interface)를 통한 세밀한 기능 제어로 이식 가능하고 샌드박스된 실행을 제공합니다.

#### 설정

```toml
[runtime]
backend = "wasm"

[runtime.wasm]
# WASM 런타임 엔진: "wasmtime" | "wasmer"
engine = "wasmtime"

# .wasm 모듈이 포함된 디렉터리.
module_path = "~/.local/share/prx/wasm/"

# WASM 모듈에 부여된 WASI 기능.
[runtime.wasm.capabilities]
filesystem_read = ["/workspace"]
filesystem_write = ["/tmp"]
network = false
env_vars = ["HOME", "USER"]

# 단일 WASM 호출의 최대 실행 시간.
timeout_secs = 30

# WASM 모듈의 최대 메모리 할당.
max_memory_mb = 128
```

#### 특성

| 속성 | 값 |
|------|-----|
| 격리 | WASM 샌드박스 (기능 기반) |
| 시작 시간 | 10-50ms |
| 파일시스템 접근 | WASI 사전 개방 디렉터리만 |
| 네트워크 접근 | WASI를 통해 설정 가능 |
| 종속성 | `wasmtime` 또는 `wasmer` 런타임 (조건부 컴파일) |
| 플랫폼 | 전체 (WASM은 플랫폼 독립적) |

#### 조건부 컴파일

WASM 런타임은 기능 플래그 뒤에서 조건부로 컴파일됩니다:

```bash
# WASM 지원으로 PRX 빌드
cargo build --release --features wasm-runtime
```

기능 플래그 없이는 WASM 백엔드를 사용할 수 없으며 `backend = "auto"`는 이를 건너뜁니다.

#### 플러그인 시스템

WASM 런타임은 PRX의 플러그인 시스템을 구동합니다. `.wasm` 모듈로 배포되는 스킬은 네이티브 코드를 신뢰하지 않고도 동적으로 로드할 수 있습니다. `config.toml`의 `[tools.custom.<name>]`에서 `type = "wasm"`과 `module` 경로로 WASM 도구를 등록합니다.

### 팩토리 함수

PRX는 팩토리 함수 (`create_runtime`)를 사용하여 시작 시 백엔드를 선택합니다. 설정된 `backend` 문자열을 적절한 `RuntimeAdapter` 구현과 매칭하고 백엔드가 사용 가능한지 검증합니다 (예: Docker 데몬 실행 중, WASM 엔진 컴파일됨).

### 비교 매트릭스

| 기능 | Native | Docker | WASM |
|------|--------|--------|------|
| 설정 복잡도 | 없음 | Docker 데몬 | 기능 플래그 + 모듈 |
| 시작 지연 | < 10ms | 500ms - 2s | 10-50ms |
| 격리 강도 | 낮음 | 높음 | 높음 |
| 리소스 제어 | OS 제한 | cgroups | WASM 메모리 제한 |
| 네트워크 격리 | 샌드박스 경유 | 내장 | WASI 기능 |
| 파일시스템 격리 | 샌드박스 경유 | 내장 | WASI 사전 개방 |
| 이식성 | 플랫폼 네이티브 | OCI 이미지 | 플랫폼 독립적 |
| 도구 호환성 | 전체 | 전체 (이미지 포함) | WASM 컴파일 전용 |

### 보안 참고

- 런타임 백엔드는 방어 계층이지 [샌드박스](/ko/prx/security/#sandbox)를 대체하는 것이 아닙니다. 두 시스템이 함께 작동합니다 -- 런타임은 실행 환경을 제공하고 샌드박스는 OS 수준 제한을 추가합니다.
- Docker 런타임은 Docker 소켓에 대한 접근이 필요하며, 이 자체가 특권 리소스입니다. 전용 서비스 계정으로 PRX를 실행하세요.
- WASM 모듈에는 주변 권한이 없습니다. 모든 기능 (파일시스템, 네트워크, 환경)을 명시적으로 부여해야 합니다.
- `env_whitelist` 설정은 모든 백엔드에 적용됩니다. API 키와 시크릿은 도구 실행 환경에 전달되지 않습니다.

### 관련 페이지

- [에이전트 런타임 아키텍처](/ko/prx/agent/runtime)
- [샌드박스](/ko/prx/security/#sandbox)
- [Skillforge](/ko/prx/tools/integrations#skillforge)
- [Session Worker](#session-worker)
- [도구 개요](/ko/prx/tools/)

---

## 멀티모달 콘텐츠 처리 {#multimodal}

PRX는 채널과 LLM 프로바이더에 걸쳐 멀티모달 콘텐츠 -- 이미지, 오디오, 비디오 --를 지원합니다. 멀티모달 서브시스템은 콘텐츠 유형 감지, 형식 트랜스코딩, 크기 제한, 채널과 프로바이더 간의 기능 협상을 처리합니다.

### 개요

사용자가 채널을 통해 미디어 첨부 (사진, 음성 메시지, 문서)를 보내면 멀티모달 파이프라인은:

1. 매직 바이트와 파일 확장자를 사용하여 콘텐츠 유형을 **감지**합니다
2. 크기 및 형식 제약에 대해 콘텐츠를 **검증**합니다
3. 대상 프로바이더가 원본 형식을 지원하지 않으면 콘텐츠를 **트랜스코딩**합니다
4. 대화 컨텍스트의 일부로 콘텐츠를 LLM 프로바이더에 **디스패치**합니다
5. 프로바이더가 이미지나 오디오를 생성하면 응답의 미디어를 **처리**합니다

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

### 지원되는 콘텐츠 유형

#### 이미지

| 형식 | 감지 | 프로바이더로 전송 | 프로바이더에서 수신 |
|------|------|------------------|-------------------|
| JPEG | 매직 바이트 `FF D8 FF` | 예 | 예 |
| PNG | 매직 바이트 `89 50 4E 47` | 예 | 예 |
| GIF | 매직 바이트 `47 49 46` | 예 (첫 프레임) | 아니요 |
| WebP | RIFF 헤더 + `WEBP` | 예 | 예 |
| BMP | 매직 바이트 `42 4D` | PNG로 트랜스코딩 | 아니요 |
| TIFF | 매직 바이트 `49 49` 또는 `4D 4D` | PNG로 트랜스코딩 | 아니요 |
| SVG | XML 감지 | PNG로 래스터화 | 아니요 |

#### 오디오

| 형식 | 감지 | 전사 | 프로바이더 입력 |
|------|------|------|----------------|
| OGG/Opus | OGG 헤더 | 예 (STT 경유) | 전사된 텍스트 |
| MP3 | ID3/sync 헤더 | 예 (STT 경유) | 전사된 텍스트 |
| WAV | RIFF + `WAVE` | 예 (STT 경유) | 전사된 텍스트 |
| M4A/AAC | ftyp box | 예 (STT 경유) | 전사된 텍스트 |
| WebM | EBML 헤더 | 예 (STT 경유) | 전사된 텍스트 |

#### 비디오

| 형식 | 감지 | 처리 |
|------|------|------|
| MP4 | ftyp box | 키프레임 + 오디오 트랙 추출 |
| WebM | EBML 헤더 | 키프레임 + 오디오 트랙 추출 |
| MOV | ftyp box | 키프레임 + 오디오 트랙 추출 |

비디오 파일은 키프레임 이미지와 오디오 트랙으로 분해됩니다. 키프레임은 이미지로 전송되고 오디오는 전사됩니다.

### 콘텐츠 유형 감지

감지는 2단계 접근 방식을 사용합니다:

1. **매직 바이트** -- 파일의 처음 16바이트를 알려진 시그니처와 비교합니다
2. **파일 확장자** -- 매직 바이트가 결정적이지 않으면 파일 확장자를 폴백으로 사용합니다
3. **MIME 유형 헤더** -- HTTP를 통해 수신된 콘텐츠의 경우 `Content-Type` 헤더를 참조합니다

감지 결과에 따라 어떤 처리 파이프라인이 콘텐츠를 처리할지 결정됩니다.

### 설정

```toml
[multimodal]
enabled = true

[multimodal.images]
max_size_bytes = 20_971_520      # 20 MB
max_resolution = "4096x4096"     # 최대 너비 x 높이
auto_resize = true               # max_resolution을 초과하는 이미지 자동 리사이즈
resize_quality = 85              # 리사이즈된 이미지의 JPEG 품질 (1-100)
strip_exif = true                # 개인정보 보호를 위해 EXIF 메타데이터 제거

[multimodal.audio]
max_size_bytes = 26_214_400      # 25 MB
max_duration_secs = 300          # 5분
stt_provider = "whisper"         # "whisper", "deepgram" 또는 "provider" (LLM 프로바이더의 STT 사용)
stt_model = "whisper-1"
stt_language = "auto"            # 언어 자동 감지는 "auto", 또는 ISO 639-1 코드

[multimodal.video]
max_size_bytes = 104_857_600     # 100 MB
max_duration_secs = 120          # 2분
keyframe_interval_secs = 5       # 5초마다 키프레임 하나 추출
max_keyframes = 20               # 추출할 최대 키프레임 수
extract_audio = true             # 오디오 트랙 전사
```

### 설정 레퍼런스

#### 이미지

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `max_size_bytes` | `u64` | `20971520` | 최대 이미지 파일 크기 (20 MB) |
| `max_resolution` | `String` | `"4096x4096"` | 최대 이미지 해상도 (WxH) |
| `auto_resize` | `bool` | `true` | 크기 초과 이미지 자동 리사이즈 |
| `resize_quality` | `u8` | `85` | 리사이즈된 이미지의 JPEG 품질 (1--100) |
| `strip_exif` | `bool` | `true` | 이미지에서 EXIF 메타데이터 제거 |

#### 오디오

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `max_size_bytes` | `u64` | `26214400` | 최대 오디오 파일 크기 (25 MB) |
| `max_duration_secs` | `u64` | `300` | 최대 오디오 길이 (5분) |
| `stt_provider` | `String` | `"whisper"` | 음성-텍스트 변환 프로바이더 |
| `stt_model` | `String` | `"whisper-1"` | STT 모델명 |
| `stt_language` | `String` | `"auto"` | 전사 언어 힌트 |

#### 비디오

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `max_size_bytes` | `u64` | `104857600` | 최대 비디오 파일 크기 (100 MB) |
| `max_duration_secs` | `u64` | `120` | 최대 비디오 길이 (2분) |
| `keyframe_interval_secs` | `u64` | `5` | 키프레임 추출 간격 (초) |
| `max_keyframes` | `usize` | `20` | 추출할 최대 키프레임 수 |
| `extract_audio` | `bool` | `true` | 비디오의 오디오 트랙 전사 |

### 프로바이더 기능

모든 LLM 프로바이더가 동일한 미디어 유형을 지원하는 것은 아닙니다. PRX는 기능을 자동으로 협상합니다:

| 프로바이더 | 이미지 입력 | 이미지 출력 | 오디오 입력 | 네이티브 멀티모달 |
|-----------|-----------|-----------|-----------|-----------------|
| Anthropic (Claude) | 예 | 아니요 | 아니요 (먼저 전사) | 예 (비전) |
| OpenAI (GPT-4o) | 예 | 예 (DALL-E) | 예 (Whisper) | 예 |
| Google (Gemini) | 예 | 예 (Imagen) | 예 | 예 |
| Ollama (LLaVA) | 예 | 아니요 | 아니요 | 예 (비전) |
| AWS Bedrock | 모델에 따라 다름 | 다름 | 아니요 | 다름 |

프로바이더가 미디어 유형을 네이티브로 지원하지 않을 때 PRX는 폴백 처리를 적용합니다:

- **이미지 미지원** -- 비전 지원 모델을 사용하여 이미지를 설명하고, 설명을 텍스트로 전송합니다
- **오디오 미지원** -- 설정된 STT 프로바이더로 오디오를 전사하고, 전사본을 텍스트로 전송합니다
- **비디오 미지원** -- 키프레임과 오디오 전사본을 복합 메시지로 전송합니다

### 채널 미디어 제한

각 채널은 자체 파일 크기 및 형식 제한을 부과합니다:

| 채널 | 최대 업로드 | 최대 다운로드 | 지원 형식 |
|------|-----------|-------------|----------|
| Telegram | 50 MB | 20 MB | 이미지, 오디오, 비디오, 문서 |
| Discord | 25 MB (무료) | 25 MB | 이미지, 오디오, 비디오, 문서 |
| WhatsApp | 16 MB (미디어) | 16 MB | JPEG, PNG, MP3, MP4, PDF |
| QQ | 20 MB | 20 MB | 이미지, 오디오, 문서 |
| DingTalk | 20 MB | 20 MB | 이미지, 오디오, 문서 |
| Lark | 25 MB | 25 MB | 이미지, 오디오, 비디오, 문서 |
| Matrix | 홈서버에 따라 다름 | 홈서버에 따라 다름 | 모든 일반 형식 |
| Email | 25 MB (일반적) | 25 MB | MIME 첨부로 모두 |
| CLI | 파일시스템 제한 | 파일시스템 제한 | 모든 형식 |

PRX는 응답 전송을 시도하기 전에 채널의 제한을 적용합니다. 생성된 이미지나 파일이 채널 제한을 초과하면 압축되거나 다운로드 링크가 대신 제공됩니다.

### 트랜스코딩 파이프라인

형식 변환이 필요할 때 PRX는 다음 트랜스코딩 파이프라인을 사용합니다:

1. **이미지 트랜스코딩** -- `image` 크레이트로 처리됩니다 (순수 Rust, 외부 종속성 없음)
2. **오디오 트랜스코딩** -- FFmpeg가 설치된 경우 사용하고, 그렇지 않으면 일반 형식용 네이티브 디코더로 폴백합니다
3. **비디오 키프레임 추출** -- FFmpeg가 필요합니다

#### FFmpeg 감지

PRX는 시작 시 FFmpeg를 자동으로 감지합니다:

```bash
prx doctor multimodal
```

출력:

```
Multimodal Support:
  Images: OK (native)
  Audio transcoding: OK (ffmpeg 6.1 detected)
  Video processing: OK (ffmpeg 6.1 detected)
  STT provider: OK (whisper-1 via OpenAI)
```

FFmpeg가 설치되지 않은 경우 오디오 트랜스코딩과 비디오 처리는 네이티브로 지원되는 형식으로 제한됩니다.

### 제한 사항

- 비디오 처리는 시스템에 FFmpeg가 설치되어 있어야 합니다
- 대용량 미디어 파일은 LLM 토큰 사용량을 크게 증가시킬 수 있습니다 (특히 여러 키프레임)
- 일부 프로바이더는 비전/멀티모달 API 호출에 대해 추가 요금을 부과합니다
- 실시간 오디오 스트리밍 (라이브 음성 대화)은 아직 지원되지 않습니다
- 프로바이더에서 생성된 이미지 (DALL-E, Imagen)는 프로바이더의 콘텐츠 정책의 적용을 받습니다
- SVG 래스터화는 기본 렌더러를 사용합니다; 복잡한 SVG는 정확하게 렌더링되지 않을 수 있습니다

### 관련 페이지

- [Agent Runtime](/ko/prx/agent/runtime) -- 미디어 콘텐츠가 에이전트 루프를 통과하는 방식
- [채널 개요](/ko/prx/channels/) -- 채널별 미디어 처리
- [프로바이더 개요](/ko/prx/providers/) -- 프로바이더 멀티모달 기능
- [임베딩 백엔드](/ko/prx/memory/retrieval#embeddings) -- 메모리용 임베딩 모델
