---
title: 도구 개요
description: PRX는 12개 카테고리에 걸쳐 46개 이상의 내장 도구를 제공합니다. 도구는 에이전트가 에이전틱 루프에서 OS, 네트워크, 메모리, 외부 서비스와 상호작용하기 위해 호출할 수 있는 기능입니다.
---
# 도구 개요

도구는 PRX 에이전트가 추론 루프에서 호출할 수 있는 기능입니다. LLM이 작업을 수행해야 한다고 판단하면 -- 명령어 실행, 파일 읽기, 웹 검색, 메모리 저장 등 -- 구조화된 JSON 인자와 함께 이름으로 도구를 호출합니다. PRX는 도구를 실행하고, 보안 정책을 적용하며, 다음 추론 단계를 위해 결과를 LLM에 반환합니다.

PRX는 기본 파일 I/O부터 브라우저 자동화, 멀티 에이전트 위임, MCP 프로토콜 통합까지 12개 카테고리에 걸쳐 **46개 이상의 내장 도구**를 제공합니다.

## 도구 아키텍처

모든 도구는 `Tool` 트레이트를 구현합니다:

```rust
#[async_trait]
pub trait Tool: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn parameters_schema(&self) -> serde_json::Value;
    async fn execute(&self, args: serde_json::Value) -> Result<ToolResult>;
}
```

각 도구는 파라미터에 대한 JSON Schema를 제공하며, 이는 함수 정의로 LLM에 전송됩니다. LLM은 구조화된 호출을 생성하고, PRX는 실행 전에 스키마에 대해 인자를 검증합니다.

## 도구 레지스트리: `default_tools()` vs `all_tools()`

PRX는 2단계 레지스트리 시스템을 사용합니다:

### `default_tools()` -- 최소 핵심 (3개 도구)

경량 또는 제한된 에이전트를 위한 최소 도구 세트입니다. 항상 사용 가능하며, 추가 설정이 필요 없습니다:

| 도구 | 설명 |
|------|------|
| `shell` | 샌드박스 격리를 사용한 셸 명령 실행 |
| `file_read` | 파일 내용 읽기 (ACL 인식) |
| `file_write` | 파일 내용 쓰기 |

### `all_tools()` -- 전체 레지스트리 (46개 이상 도구)

설정에 따라 조립되는 완전한 도구 세트입니다. 활성화된 기능에 따라 도구가 조건부로 등록됩니다:

- **항상 등록**: 핵심 도구, 메모리, 크론, 스케줄링, git, 비전, 노드, pushover, 캔버스, 프록시 설정, 스키마
- **조건부 등록**: 브라우저 (`browser.enabled` 필요), HTTP 요청 (`http_request.enabled` 필요), 웹 검색 (`web_search.enabled` 필요), 웹 페치 (`web_search.fetch_enabled` + `browser.allowed_domains` 필요), MCP (`mcp.enabled` 필요), Composio (API 키 필요), delegate/agents_list (에이전트 정의 필요)

## 카테고리 참조

### 핵심 (3개 도구) -- 항상 사용 가능

`default_tools()`와 `all_tools()` 모두에 존재하는 기본 도구입니다.

| 도구 | 설명 |
|------|------|
| `shell` | 설정 가능한 샌드박스 격리(Landlock/Firejail/Bubblewrap/Docker)로 셸 명령을 실행합니다. 60초 타임아웃, 1MB 출력 제한, 환경 정리. |
| `file_read` | 경로 검증으로 파일 내용을 읽습니다. 메모리 ACL이 활성화되면 접근 제어를 강제하기 위해 메모리 마크다운 파일 접근을 차단합니다. |
| `file_write` | 파일에 내용을 씁니다. 보안 정책 검사를 받습니다. |

### 메모리 (5개 도구)

에이전트의 영구 지식을 저장, 검색, 관리하기 위한 장기 메모리 작업입니다.

| 도구 | 설명 |
|------|------|
| `memory_store` | 사실, 선호도 또는 노트를 장기 메모리에 저장합니다. 카테고리 지원: `core` (영구), `daily` (세션), `conversation` (대화 컨텍스트), 또는 사용자 정의. |
| `memory_forget` | 장기 메모리에서 특정 항목을 제거합니다. |
| `memory_get` | 키로 특정 메모리 항목을 검색합니다. 활성화 시 ACL 인식. |
| `memory_recall` | 키워드 또는 시맨틱 유사도로 메모리를 회상합니다. 메모리 ACL이 활성화되면 비활성화됩니다. |
| `memory_search` | 메모리 항목에 대한 전문 및 벡터 검색. 활성화 시 ACL 인식. |

### 크론 / 스케줄링 (9개 도구)

시간 기반 작업 자동화 및 Xin 스케줄링 엔진입니다.

| 도구 | 설명 |
|------|------|
| `cron` | 레거시 크론 진입점 -- 예약 작업 생성 또는 관리. |
| `cron_add` | 크론 표현식, 명령어, 선택적 설명으로 새 크론 작업을 추가합니다. |
| `cron_list` | 일정과 상태와 함께 등록된 모든 크론 작업을 나열합니다. |
| `cron_remove` | ID로 크론 작업을 제거합니다. |
| `cron_update` | 기존 크론 작업의 일정, 명령어 또는 설정을 업데이트합니다. |
| `cron_run` | 크론 작업을 즉시 수동으로 트리거합니다. |
| `cron_runs` | 크론 작업 실행 이력과 로그를 봅니다. |
| `schedule` | 자연어 시간 표현으로 일회성 또는 반복 작업을 예약합니다. |
| `xin` | Xin 스케줄링 엔진 -- 의존성 체인과 조건부 실행을 갖춘 고급 작업 스케줄링. |

### 브라우저 / 비전 (5개 도구)

웹 자동화 및 이미지 처리. 브라우저 도구는 `[browser] enabled = true`가 필요합니다.

| 도구 | 설명 |
|------|------|
| `browser` | 플러거블 백엔드(agent-browser CLI, Rust 네이티브, computer-use 사이드카)를 사용한 전체 브라우저 자동화. 내비게이션, 폼 입력, 클릭, 스크린샷, OS 레벨 작업을 지원합니다. |
| `browser_open` | 브라우저에서 간단한 URL 열기. `browser.allowed_domains`로 도메인 제한. |
| `screenshot` | 현재 화면 또는 특정 창의 스크린샷을 캡처합니다. |
| `image` | 이미지 처리 및 변환 (리사이즈, 크롭, 포맷 변환). |
| `image_info` | 이미지 파일에서 메타데이터와 크기를 추출합니다. |

### 네트워크 (4개 도구)

HTTP 요청, 웹 검색, 웹 페치, MCP 프로토콜 통합입니다.

| 도구 | 설명 |
|------|------|
| `http_request` | API에 HTTP 요청을 보냅니다. 거부 기본: `allowed_domains`만 접근 가능. 설정 가능한 타임아웃과 최대 응답 크기. |
| `web_search_tool` | DuckDuckGo (무료, 키 불필요) 또는 Brave Search (API 키 필요)를 통해 웹을 검색합니다. |
| `web_fetch` | 웹 페이지에서 콘텐츠를 가져오고 추출합니다. `web_search.fetch_enabled`와 `browser.allowed_domains` 설정이 필요합니다. |
| `mcp` | Model Context Protocol 클라이언트 -- 외부 MCP 서버(stdio 또는 HTTP 전송)에 연결하여 도구를 호출합니다. 워크스페이스 로컬 `mcp.json` 검색을 지원합니다. |

### 메시징 (2개 도구)

통신 채널을 통해 메시지를 보냅니다.

| 도구 | 설명 |
|------|------|
| `message_send` | 설정된 채널과 수신자에게 메시지(텍스트, 미디어, 음성)를 보냅니다. 활성 채널로 자동 라우팅합니다. |
| `gateway` | Axum HTTP/WebSocket 게이트웨이를 통한 원시 메시지 전송을 위한 저수준 게이트웨이 접근. |

### 세션 / 에이전트 (8개 도구)

멀티 에이전트 오케스트레이션: 서브 에이전트 스폰, 작업 위임, 동시 세션 관리.

| 도구 | 설명 |
|------|------|
| `sessions_spawn` | 백그라운드에서 실행되는 비동기 서브 에이전트를 스폰합니다. 실행 ID와 함께 즉시 반환; 완료 시 자동 알림. `history`와 `steer` 액션을 지원합니다. |
| `sessions_send` | 실행 중인 서브 에이전트 세션에 메시지를 보냅니다. |
| `sessions_list` | 상태와 함께 모든 활성 서브 에이전트 세션을 나열합니다. |
| `sessions_history` | 서브 에이전트 실행의 대화 로그를 봅니다. |
| `session_status` | 특정 세션의 상태를 확인합니다. |
| `subagents` | 서브 에이전트 풀 관리 -- 서브 에이전트 나열, 중지 또는 검사. |
| `agents_list` | 모델과 기능과 함께 설정된 모든 위임 에이전트를 나열합니다. 설정에 에이전트가 정의된 경우에만 등록됩니다. |
| `delegate` | 자체 프로바이더, 모델, 도구 세트를 가진 명명된 에이전트에 작업을 위임합니다. 대체 자격 증명과 격리된 에이전틱 루프를 지원합니다. |

### 원격 디바이스 (2개 도구)

원격 노드 및 푸시 알림과 상호작용합니다.

| 도구 | 설명 |
|------|------|
| `nodes` | 분산 배포에서 원격 PRX 노드를 관리하고 통신합니다. |
| `pushover` | Pushover 서비스를 통해 푸시 알림을 보냅니다. |

### Git (1개 도구)

버전 관리 작업입니다.

| 도구 | 설명 |
|------|------|
| `git_operations` | 워크스페이스 저장소에서 Git 작업(status, diff, commit, push, pull, log, branch)을 수행합니다. |

### 설정 (2개 도구)

런타임 설정 관리입니다.

| 도구 | 설명 |
|------|------|
| `config_reload` | 프로세스를 재시작하지 않고 PRX 설정 파일을 핫 리로드합니다. |
| `proxy_config` | 런타임에 프록시/네트워크 설정을 보고 수정합니다. |

### 서드파티 통합 (1개 도구)

외부 플랫폼 커넥터입니다.

| 도구 | 설명 |
|------|------|
| `composio` | Composio 플랫폼을 통해 250개 이상의 앱과 서비스에 연결합니다. Composio API 키가 필요합니다. |

### 렌더링 (2개 도구)

콘텐츠 생성 및 출력 포맷팅입니다.

| 도구 | 설명 |
|------|------|
| `canvas` | 시각적 출력을 위한 구조화된 콘텐츠(테이블, 차트, 다이어그램)를 렌더링합니다. |
| `tts` | 텍스트 음성 변환 -- 텍스트를 음성 메시지로 변환하여 현재 대화에 보냅니다. MP3 생성, M4A 변환, 전달을 자동으로 처리합니다. |

### 관리자 (1개 도구)

내부 스키마 및 진단입니다.

| 도구 | 설명 |
|------|------|
| `schema` | 크로스 프로바이더 LLM 호환성을 위한 JSON Schema 정리 및 정규화. `$ref` 해결, union 평탄화, 지원되지 않는 키워드 제거. |

## 전체 도구 매트릭스

| 도구 | 카테고리 | 기본 | 조건 |
|------|----------|------|------|
| `shell` | 핵심 | 예 | 항상 |
| `file_read` | 핵심 | 예 | 항상 |
| `file_write` | 핵심 | 예 | 항상 |
| `memory_store` | 메모리 | -- | `all_tools()` |
| `memory_forget` | 메모리 | -- | `all_tools()` |
| `memory_get` | 메모리 | -- | `all_tools()` |
| `memory_recall` | 메모리 | -- | `all_tools()`, `memory.acl_enabled = true`일 때 비활성화 |
| `memory_search` | 메모리 | -- | `all_tools()` |
| `cron` | 크론 | -- | `all_tools()` |
| `cron_add` | 크론 | -- | `all_tools()` |
| `cron_list` | 크론 | -- | `all_tools()` |
| `cron_remove` | 크론 | -- | `all_tools()` |
| `cron_update` | 크론 | -- | `all_tools()` |
| `cron_run` | 크론 | -- | `all_tools()` |
| `cron_runs` | 크론 | -- | `all_tools()` |
| `schedule` | 스케줄링 | -- | `all_tools()` |
| `xin` | 스케줄링 | -- | `all_tools()` |
| `browser` | 브라우저 | -- | `browser.enabled = true` |
| `browser_open` | 브라우저 | -- | `browser.enabled = true` |
| `screenshot` | 비전 | -- | `all_tools()` |
| `image` | 비전 | -- | `all_tools()` (암시적, ImageTool 경유) |
| `image_info` | 비전 | -- | `all_tools()` |
| `http_request` | 네트워크 | -- | `http_request.enabled = true` |
| `web_search_tool` | 네트워크 | -- | `web_search.enabled = true` |
| `web_fetch` | 네트워크 | -- | `web_search.fetch_enabled = true` + `browser.allowed_domains` |
| `mcp` | 네트워크 | -- | `mcp.enabled = true` + 서버 정의 |
| `message_send` | 메시징 | -- | 채널 활성 (게이트웨이 수준에서 등록) |
| `gateway` | 메시징 | -- | `all_tools()` |
| `sessions_spawn` | 세션 | -- | `all_tools()` |
| `sessions_send` | 세션 | -- | `all_tools()` |
| `sessions_list` | 세션 | -- | `all_tools()` |
| `sessions_history` | 세션 | -- | `all_tools()` |
| `session_status` | 세션 | -- | `all_tools()` |
| `subagents` | 세션 | -- | `all_tools()` |
| `agents_list` | 에이전트 | -- | `[agents.*]` 섹션 정의 |
| `delegate` | 에이전트 | -- | `[agents.*]` 섹션 정의 |
| `nodes` | 원격 | -- | `all_tools()` |
| `pushover` | 원격 | -- | `all_tools()` |
| `git_operations` | Git | -- | `all_tools()` |
| `config_reload` | 설정 | -- | `all_tools()` |
| `proxy_config` | 설정 | -- | `all_tools()` |
| `composio` | 서드파티 | -- | `composio.api_key` 설정 |
| `canvas` | 렌더링 | -- | `all_tools()` |
| `tts` | 렌더링 | -- | 채널 활성 (게이트웨이 수준에서 등록) |
| `schema` | 관리자 | -- | 내부 (스키마 정규화 모듈) |

## 도구 활성화 및 비활성화

### 기능 게이트 도구

많은 도구는 해당 설정 섹션을 통해 활성화됩니다. `config.toml`에 다음을 추가합니다:

```toml
# ── 브라우저 도구 ──────────────────────────────────────────────
[browser]
enabled = true
allowed_domains = ["github.com", "stackoverflow.com", "*.sylvode.org"]
backend = "agent_browser"   # "agent_browser" | "rust_native" | "computer_use"

# ── HTTP 요청 도구 ─────────────────────────────────────────────
[http_request]
enabled = true
allowed_domains = ["api.github.com", "api.openai.com"]
max_response_size = 1000000  # 1MB
timeout_secs = 30

# ── 웹 검색 도구 ───────────────────────────────────────────────
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (무료) 또는 "brave" (API 키 필요)
# brave_api_key = "..."
max_results = 5
timeout_secs = 10

# web_fetch를 활성화하여 페이지 콘텐츠 추출도 가능:
fetch_enabled = true
fetch_max_chars = 50000

# ── Composio 통합 ────────────────────────────────────────────
[composio]
enabled = true
api_key = "your-composio-key"
entity_id = "default"
```

### 도구 정책 파이프라인

세밀한 제어를 위해 `[security.tool_policy]` 섹션을 사용하여 개별 도구나 그룹을 허용, 거부, 감독할 수 있습니다:

```toml
[security.tool_policy]
# 기본 정책: "allow", "deny", 또는 "supervised"
default = "allow"

# 그룹 수준 정책
[security.tool_policy.groups]
sessions = "allow"
automation = "allow"
hardware = "deny"

# 도구별 재정의 (최고 우선순위)
[security.tool_policy.tools]
shell = "supervised"     # 실행 전 승인 필요
gateway = "allow"
composio = "deny"        # API 키가 설정되어 있어도 Composio 비활성화
```

정책 해결 순서 (최고 우선순위 순):
1. 도구별 정책 (`security.tool_policy.tools.<name>`)
2. 그룹 정책 (`security.tool_policy.groups.<group>`)
3. 기본 정책 (`security.tool_policy.default`)

### 위임 에이전트 도구 제한

위임 에이전트를 설정할 때 접근할 수 있는 도구를 제한할 수 있습니다:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]
```

## MCP 도구 통합

PRX는 Model Context Protocol (MCP) 클라이언트를 구현하여 외부 MCP 서버에 연결하고 해당 도구를 에이전트에 노출할 수 있습니다.

### 설정

`config.toml`에 MCP 서버를 정의합니다:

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

### 워크스페이스 로컬 `mcp.json`

PRX는 VS Code 및 Claude Desktop과 동일한 형식을 따르는 워크스페이스 로컬 `mcp.json` 파일에서도 MCP 서버를 검색합니다:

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

`mcp.json`의 명령어는 안전한 런처 화이트리스트로 제한됩니다: `npx`, `node`, `python`, `python3`, `uvx`, `uv`, `deno`, `bun`, `docker`, `cargo`, `go`, `ruby`, `php`, `dotnet`, `java`.

### 동적 도구 검색

MCP 도구는 `tools/list` 프로토콜 메서드를 통해 런타임에 검색됩니다. 각 MCP 서버의 도구는 네임스페이스가 지정되어 LLM에 호출 가능한 함수로 노출됩니다. `mcp` 도구는 각 에이전트 턴 전에 도구를 재검색하는 `refresh()` 훅을 지원합니다.

위험한 환경 변수(`LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `NODE_OPTIONS`, `PYTHONPATH` 등)는 MCP 서버 프로세스에서 자동으로 제거됩니다.

## 보안: 샌드박싱과 ACL

### 도구 샌드박싱

`shell` 도구는 설정 가능한 샌드박스 내에서 명령을 실행합니다. PRX는 4개의 샌드박스 백엔드와 no-op 대체를 지원합니다:

```toml
[security.sandbox]
enabled = true           # None = 자동 감지, true/false = 명시적
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# 커스텀 Firejail 인자 (backend = "firejail"일 때)
firejail_args = ["--net=none", "--noroot"]
```

| 백엔드 | 플랫폼 | 격리 수준 | 참고 |
|--------|--------|-----------|------|
| Landlock | Linux (커널 LSM) | 파일시스템 | 커널 네이티브, 추가 의존성 없음 |
| Firejail | Linux | 전체 (네트워크, 파일시스템, PID) | 유저 스페이스, 널리 사용 가능 |
| Bubblewrap | Linux, macOS | 네임스페이스 기반 | 유저 네임스페이스, 경량 |
| Docker | 모든 플랫폼 | 컨테이너 | 완전한 컨테이너 격리 |
| None | 모든 플랫폼 | 애플리케이션 계층만 | OS 수준 격리 없음 |

자동 감지 모드(`backend = "auto"`)는 사용 가능한 백엔드를 순서대로 탐색합니다: Landlock, Firejail, Bubblewrap, Docker, 그리고 경고와 함께 None으로 대체합니다.

### 셸 환경 정리

`shell` 도구는 자식 프로세스에 엄격한 화이트리스트의 환경 변수만 전달합니다: `PATH`, `HOME`, `TERM`, `LANG`, `LC_ALL`, `LC_CTYPE`, `USER`, `SHELL`, `TMPDIR`. API 키, 토큰, 시크릿은 절대 노출되지 않습니다.

### 메모리 ACL

`memory.acl_enabled = true`일 때, 메모리 작업에 접근 제어가 적용됩니다:

- `file_read`는 메모리 마크다운 파일 접근을 차단합니다
- `memory_recall`은 완전히 비활성화됩니다 (도구 레지스트리에서 제거)
- `memory_get`과 `memory_search`는 주체별 접근 제한을 강제합니다

### 보안 정책

모든 도구 호출은 실행 전에 `SecurityPolicy` 계층을 통과합니다. 정책 엔진은:

- 도구 정책 규칙에 따라 작업을 차단할 수 있음
- `supervised` 도구에 대해 감독자 승인을 요구할 수 있음
- 모든 도구 호출을 감사할 수 있음
- 레이트 리밋과 리소스 제약을 강제할 수 있음

```toml
[security.resources]
max_memory_mb = 512
max_cpu_percent = 80
max_open_files = 256
```

## 확장: 커스텀 도구 작성

새 도구를 추가하려면:

1. `src/tools/`에 `Tool` 트레이트를 구현하는 새 모듈을 생성합니다
2. `src/tools/mod.rs`의 `all_tools_with_runtime_ext()`에 등록합니다
3. `mod.rs`에 `pub mod` 및 `pub use` 항목을 추가합니다

예시:

```rust
use super::traits::{Tool, ToolResult};
use async_trait::async_trait;
use serde_json::json;

pub struct MyTool { /* ... */ }

#[async_trait]
impl Tool for MyTool {
    fn name(&self) -> &str { "my_tool" }

    fn description(&self) -> &str {
        "Does something useful."
    }

    fn parameters_schema(&self) -> serde_json::Value {
        json!({
            "type": "object",
            "properties": {
                "input": { "type": "string", "description": "The input value" }
            },
            "required": ["input"]
        })
    }

    async fn execute(&self, args: serde_json::Value) -> anyhow::Result<ToolResult> {
        let input = args["input"].as_str().unwrap_or_default();
        Ok(ToolResult {
            success: true,
            output: format!("Processed: {input}"),
            error: None,
        })
    }
}
```

자세한 변경 플레이북은 `AGENTS.md` 섹션 7.3을 참조하세요.

---

## 셸 실행 {#shell}

`shell` 도구는 PRX의 세 가지 핵심 도구 중 하나로, `default_tools()`와 `all_tools()` 레지스트리 모두에서 사용할 수 있습니다. 설정 가능한 샌드박스 내에서 OS 수준 명령 실행을 제공하여 에이전트가 시작한 명령이 엄격한 격리, 시간 제한, 출력 제약 하에서 실행되도록 합니다.

LLM이 셸 명령을 실행해야 한다고 판단하면 -- 패키지 설치, 코드 컴파일, 시스템 상태 쿼리, 스크립트 실행 -- `shell` 도구를 명령 문자열과 함께 호출합니다. PRX는 설정된 샌드박스 백엔드로 실행을 래핑하고, 60초 기본 타임아웃을 강제하며, 출력을 1 MB로 제한하고, 자식 프로세스를 스폰하기 전에 민감한 환경 변수를 제거합니다.

셸 도구는 일반적으로 PRX에서 가장 강력하고 가장 제한된 도구입니다. 보안 정책 엔진의 주요 대상이며, 대부분의 배포에서 실행 전 사람의 승인을 요구하는 `supervised`로 표시합니다.

### 설정

셸 도구 자체는 전용 설정 섹션이 없습니다. 동작은 보안 샌드박스와 리소스 제한을 통해 제어됩니다:

```toml
[security.sandbox]
enabled = true
backend = "auto"         # "auto" | "landlock" | "firejail" | "bubblewrap" | "docker" | "none"

# 커스텀 Firejail 인자 (backend = "firejail"일 때)
firejail_args = ["--net=none", "--noroot"]

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]

[security.resources]
max_memory_mb = 512
max_cpu_time_seconds = 60
max_subprocesses = 10
memory_monitoring = true
```

셸을 감독 모드로 표시하려면(호출당 승인 필요):

```toml
[security.tool_policy.tools]
shell = "supervised"
```

### 샌드박스 백엔드

PRX는 5개의 샌드박스 백엔드를 지원합니다. `backend = "auto"`일 때 PRX는 다음 우선순위로 사용 가능한 백엔드를 탐색하고 첫 번째 것을 선택합니다:

| 백엔드 | 플랫폼 | 격리 수준 | 오버헤드 | 참고 |
|--------|--------|-----------|----------|------|
| **Landlock** | Linux (5.13+) | 파일시스템 LSM | 최소 | 커널 네이티브, 추가 의존성 없음. 커널 수준에서 파일시스템 경로를 제한. |
| **Firejail** | Linux | 전체 (네트워크, 파일시스템, PID) | 낮음 | 유저 스페이스 샌드박스. 네트워크 격리를 위한 `--net=none`, PID 네임스페이스, seccomp 필터링 지원. |
| **Bubblewrap** | Linux, macOS | 네임스페이스 기반 | 낮음 | 유저 네임스페이스 사용. 설정 가능한 쓰기/읽기 전용 경로 목록. |
| **Docker** | 모든 플랫폼 | 전체 컨테이너 | 높음 | 일회용 컨테이너 내에서 명령 실행. 최대 격리이지만 최고 지연. |
| **None** | 모든 플랫폼 | 애플리케이션 계층만 | 없음 | OS 수준 격리 없음. PRX가 여전히 타임아웃과 출력 제한을 강제하지만 프로세스가 전체 OS 접근 가능. |

#### Landlock

Landlock은 커널 5.13+에서 사용 가능한 Linux 보안 모듈입니다. 루트 권한 없이 커널 수준에서 파일시스템 접근을 제한합니다. PRX는 Landlock을 사용하여 셸 명령이 읽고 쓸 수 있는 경로를 제한합니다.

#### Firejail

Firejail은 Linux 네임스페이스와 seccomp를 통해 종합적인 샌드박싱을 제공합니다. `firejail_args`를 통해 커스텀 인자를 전달할 수 있습니다:

```toml
[security.sandbox]
backend = "firejail"
firejail_args = ["--net=none", "--noroot", "--nosound", "--no3d"]
```

#### Bubblewrap

Bubblewrap(`bwrap`)은 유저 네임스페이스를 사용하여 최소한의 샌드박스 환경을 생성합니다. Firejail보다 가볍고 일부 macOS 설정에서도 작동합니다:

```toml
[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp", "/home/user/workspace"]
readonly_paths = ["/usr", "/lib", "/bin"]
```

#### Docker

Docker는 완전한 컨테이너 격리를 제공합니다. 각 명령이 설정된 이미지를 기반으로 새 컨테이너에서 실행됩니다:

```toml
[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"
```

### 사용법

셸 도구는 에이전틱 루프 중 LLM에 의해 호출됩니다. 에이전트 대화에서 LLM은 다음과 같은 도구 호출을 생성합니다:

```json
{
  "name": "shell",
  "arguments": {
    "command": "ls -la /home/user/project"
  }
}
```

CLI에서 에이전트 출력의 셸 도구 호출을 관찰할 수 있습니다. 도구 호출은 실행되는 명령과 사용 중인 샌드박스 백엔드를 표시합니다.

#### 실행 흐름

1. LLM이 `command` 인자와 함께 `shell` 도구 호출을 생성
2. 보안 정책 엔진이 호출이 허용, 거부 또는 감독 필요인지 확인
3. 감독 모드이면 PRX가 사용자에게 진행 전 승인을 요청
4. 샌드박스 백엔드가 적절한 격리 계층으로 명령을 래핑
5. 환경 변수가 정리됨 (아래 참조)
6. 60초 타임아웃으로 명령 실행
7. stdout과 stderr가 캡처되고, 필요하면 1 MB로 잘림
8. 결과가 성공/실패 상태와 함께 `ToolResult`로 LLM에 반환

### 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `command` | `string` | 예 | -- | 실행할 셸 명령. `/bin/sh -c` (또는 동등)에 전달됨. |

도구는 다음을 포함하는 `ToolResult`를 반환합니다:

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | 명령이 코드 0으로 종료되면 `true` |
| `output` | `string` | stdout과 stderr 결합, 1 MB로 잘림 |
| `error` | `string?` | 명령이 실패하거나 타임아웃되면 오류 메시지 |

### 환경 정리

셸 도구는 자식 프로세스에 엄격한 화이트리스트의 환경 변수만 전달합니다. 이는 데몬 환경에 존재할 수 있는 API 키, 토큰, 시크릿의 우발적 유출을 방지합니다.

**허용된 환경 변수:**

| 변수 | 용도 |
|------|------|
| `PATH` | 실행 파일 검색 경로 |
| `HOME` | 사용자 홈 디렉토리 |
| `TERM` | 터미널 유형 |
| `LANG` | 로케일 언어 |
| `LC_ALL` | 로케일 재정의 |
| `LC_CTYPE` | 문자 유형 로케일 |
| `USER` | 현재 사용자 이름 |
| `SHELL` | 기본 셸 경로 |
| `TMPDIR` | 임시 디렉토리 |

`API_KEY`, `AWS_SECRET_ACCESS_KEY`, `GITHUB_TOKEN`, `OPENAI_API_KEY` 및 커스텀 변수를 포함한 다른 모든 변수는 자식 프로세스 환경에서 제거됩니다. 이것은 설정을 통해 재정의할 수 없는 하드코딩된 보안 경계입니다.

### 리소스 제한

| 제한 | 기본값 | 설정 가능 | 설명 |
|------|--------|-----------|------|
| 타임아웃 | 60초 | `security.resources.max_cpu_time_seconds` | 명령당 최대 벽시계 시간 |
| 출력 크기 | 1 MB | -- | 최대 stdout + stderr 결합 |
| 메모리 | 512 MB | `security.resources.max_memory_mb` | 명령당 최대 메모리 사용 |
| 서브프로세스 | 10 | `security.resources.max_subprocesses` | 스폰되는 최대 자식 프로세스 |

명령이 타임아웃을 초과하면 PRX가 SIGTERM을 보내고 유예 기간 후 SIGKILL을 보냅니다. 도구 결과는 타임아웃을 오류로 보고합니다.

출력이 1 MB를 초과하면 잘리고 잘림을 나타내는 참고가 추가됩니다.

### 보안

- **샌드박스 격리**: 명령이 설정된 샌드박스 백엔드 내에서 실행되어 파일시스템, 네트워크, 프로세스 접근을 제한
- **환경 정리**: 9개의 화이트리스트된 환경 변수만 자식 프로세스에 전달
- **정책 엔진**: 모든 셸 호출이 실행 전에 보안 정책 엔진을 통과
- **감사 로깅**: `security.audit.enabled = true`일 때 모든 셸 명령과 결과가 감사 로그에 기록
- **감독 모드**: 셸 도구를 도구 정책에서 `supervised`로 표시하여 각 실행 전 명시적 사용자 승인 필요
- **리소스 제한**: 타임아웃, 메모리, 출력 크기, 서브프로세스 수에 대한 엄격한 제한으로 리소스 고갈 방지

#### 위협 완화

셸 도구는 프롬프트 인젝션 공격의 주요 벡터입니다. 공격자가 LLM의 추론에 영향을 줄 수 있다면(예: 악성 문서 내용을 통해) 셸 도구가 명령 실행에 사용됩니다. PRX는 다음을 통해 이를 완화합니다:

1. **샌드박스 격리** -- 악성 명령이 실행되더라도 제한된 파일시스템과 네트워크 접근으로 실행
2. **환경 제거** -- API 키와 시크릿이 자식 프로세스에서 사용 불가
3. **감독 모드** -- 사람이 각 명령을 실행 전에 검토 가능
4. **감사 추적** -- 모든 명령이 포렌식 검토를 위해 로그됨

### 관련 페이지

- [보안 샌드박스](/ko/prx/security/#sandbox) -- 상세한 샌드박스 백엔드 문서
- [정책 엔진](/ko/prx/security/policy-engine) -- 도구 접근 제어 규칙
- [설정 참조](/ko/prx/config/reference) -- `security.sandbox` 및 `security.resources` 필드
- [도구 개요](/ko/prx/tools/) -- 모든 46개 이상 도구 및 레지스트리 시스템

---

## 파일 작업 {#file-operations}

PRX는 최소 `default_tools()` 세트의 일부인 두 가지 핵심 파일 작업 도구 -- `file_read`와 `file_write` -- 를 제공합니다. 이 도구들은 항상 사용 가능하며, 추가 설정이 필요 없고, 에이전트가 로컬 파일시스템과 상호작용하는 기반을 형성합니다.

두 도구 모두 보안 정책 엔진의 적용을 받습니다. 경로 검증은 에이전트가 허용된 디렉토리 내의 파일만 접근할 수 있도록 합니다. 메모리 ACL이 활성화되면 `file_read`는 에이전트가 메모리 스토리지를 직접 읽어 접근 제어를 우회하는 것을 방지하기 위해 메모리 마크다운 파일 접근을 추가로 차단합니다.

`shell` 도구와 달리, 파일 작업은 외부 프로세스를 스폰하지 않습니다. PRX 프로세스 내에서 직접 Rust I/O 작업으로 구현되어 `cat`이나 `echo >`와 같은 동등한 셸 명령보다 빠르고 감사하기 쉽습니다.

### 설정

파일 작업은 전용 설정 섹션이 없습니다. 동작은 보안 정책 엔진과 메모리 ACL 설정을 통해 제어됩니다:

```toml
# 메모리 ACL은 file_read 동작에 영향
[memory]
acl_enabled = false    # true일 때 file_read가 메모리 파일 접근 차단

# 보안 정책으로 파일 접근 경로 제한 가능
[security.tool_policy.tools]
file_read = "allow"    # "allow" | "deny" | "supervised"
file_write = "allow"

# 경로 기반 정책 규칙
[[security.policy.rules]]
name = "allow-workspace-read"
action = "allow"
tools = ["file_read"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "allow-workspace-write"
action = "allow"
tools = ["file_write"]
paths = ["/home/user/workspace/**"]

[[security.policy.rules]]
name = "block-sensitive-paths"
action = "deny"
tools = ["file_read", "file_write"]
paths = ["/etc/shadow", "/root/**", "**/.ssh/**", "**/.env"]
```

### 사용법

#### file_read

`file_read` 도구는 파일 내용을 읽고 문자열로 반환합니다. 에이전트가 추론 루프에서 파일을 검사하는 주요 방법입니다.

```json
{
  "name": "file_read",
  "arguments": {
    "path": "/home/user/project/src/main.rs"
  }
}
```

에이전트는 일반적으로 `file_read`를 다음 용도로 사용합니다:

- 수정하기 전에 소스 코드 검사
- 시스템 상태를 이해하기 위해 설정 파일 읽기
- 오류 메시지를 위한 로그 파일 확인
- 문서 또는 README 파일 검토

#### file_write

`file_write` 도구는 파일에 내용을 쓰며, 존재하지 않으면 생성하고 존재하면 내용을 덮어씁니다.

```json
{
  "name": "file_write",
  "arguments": {
    "path": "/home/user/project/src/config.toml",
    "content": "[server]\nport = 8080\nhost = \"0.0.0.0\"\n"
  }
}
```

에이전트는 일반적으로 `file_write`를 다음 용도로 사용합니다:

- 새 소스 파일이나 설정 파일 생성
- 기존 파일 수정 (`file_read`로 읽은 후)
- 생성된 보고서나 요약 작성
- 처리된 데이터를 디스크에 저장

### 파라미터

#### file_read 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `path` | `string` | 예 | -- | 읽을 파일의 절대 또는 상대 경로 |

**반환:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | 파일이 성공적으로 읽히면 `true` |
| `output` | `string` | UTF-8 문자열로서의 파일 내용 |
| `error` | `string?` | 읽기 실패 시 오류 메시지 (파일 없음, 권한 거부, ACL 차단 등) |

#### file_write 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `path` | `string` | 예 | -- | 쓸 파일의 절대 또는 상대 경로 |
| `content` | `string` | 예 | -- | 파일에 쓸 내용 |

**반환:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | 파일이 성공적으로 쓰이면 `true` |
| `output` | `string` | 확인 메시지 (예: "File written: /path/to/file") |
| `error` | `string?` | 쓰기 실패 시 오류 메시지 (권한 거부, 경로 차단 등) |

### 경로 검증

두 도구 모두 I/O 작업 실행 전에 경로 검증을 수행합니다:

1. **경로 정규화** -- 상대 경로는 현재 작업 디렉토리를 기준으로 해석됩니다. 심볼릭 링크는 경로 탈출을 감지하기 위해 해석됩니다.
2. **정책 검사** -- 해석된 경로는 보안 정책 규칙과 대조됩니다. 명시적으로 경로를 허용하는 규칙이 없고 기본 액션이 `deny`이면 작업이 차단됩니다.
3. **특수 경로 차단** -- 정책에 관계없이 특정 경로는 항상 차단됩니다:
   - `/proc/`, `/sys/` (Linux 커널 인터페이스)
   - `/dev/` 내 디바이스 파일 (`/dev/null`, `/dev/urandom` 제외)
   - `memory.acl_enabled = true`일 때 메모리 저장소 파일

#### 경로 탈출 방지

도구는 정책 확인 전에 심볼릭 링크를 해석하고 `..` 구성요소를 정규화합니다. 이는 공격자가 심볼릭 링크나 상대 경로 트릭을 사용하여 허용된 디렉토리를 벗어나는 것을 방지합니다:

```
# 이들은 모두 해석되고 확인됩니다:
/home/user/workspace/../../../etc/passwd  →  /etc/passwd  →  거부됨
/home/user/workspace/link-to-etc          →  /etc/        →  거부됨 (심볼릭 링크인 경우)
```

### 메모리 ACL 강제

설정에서 `memory.acl_enabled = true`일 때 `file_read` 도구는 추가 제한을 강제합니다:

- **메모리 파일 차단**: `file_read`는 메모리 디렉토리(일반적으로 `~/.local/share/prx/memory/`)에 저장된 마크다운 파일 읽기를 거부합니다. 이는 에이전트가 원시 저장소 파일을 읽어 메모리 접근 제어를 우회하는 것을 방지합니다.
- **메모리 리콜 비활성화**: ACL이 활성화되면 `memory_recall` 도구는 도구 레지스트리에서 완전히 제거됩니다.
- **타겟 접근만**: 에이전트는 메모리 내용에 접근하기 위해 적절한 ACL 검사와 함께 `memory_get` 또는 `memory_search`를 사용해야 합니다.

```toml
[memory]
acl_enabled = true    # 메모리 경로에 대한 file_read 제한 활성화
```

이 분리는 에이전트가 메모리 파일의 물리적 위치를 알고 있더라도 제어된 메모리 API 외부에서는 읽을 수 없도록 합니다.

### 보안

#### 정책 엔진 통합

모든 `file_read`와 `file_write` 호출은 실행 전에 보안 정책 엔진을 통과합니다. 정책 엔진은 규칙을 순서대로 평가합니다:

1. 도구별 정책 (`security.tool_policy.tools.file_read`)
2. 경로 기반 규칙 (매칭되는 `paths` 패턴이 있는 `security.policy.rules`)
3. 기본 액션 (`security.policy.default_action`)

#### 감사 로깅

감사 로깅이 활성화되면 모든 파일 작업이 다음과 함께 기록됩니다:

- 타임스탬프
- 도구 이름 (`file_read` 또는 `file_write`)
- 해석된 파일 경로
- 성공/실패 상태
- 오류 사유 (거부되거나 실패한 경우)

```toml
[security.audit]
enabled = true
log_path = "audit.log"
```

#### 민감한 파일 보호

기본 보안 정책은 일반적인 민감한 경로에 대한 접근을 차단합니다:

- SSH 키 (`~/.ssh/`)
- 환경 파일 (`.env`, `.env.local`)
- Git 자격 증명 (`.git-credentials`)
- 셸 이력 (`.bash_history`, `.zsh_history`)
- 시스템 패스워드 파일 (`/etc/shadow`)

이 기본값은 명시적 허용 규칙으로 재정의할 수 있지만, 프로덕션에서는 강력히 권장하지 않습니다.

#### 바이너리 파일 처리

`file_read` 도구는 파일을 UTF-8 문자열로 읽습니다. 바이너리 파일은 깨진 출력이나 인코딩 오류를 생성합니다. 에이전트는 바이너리 파일 검사를 위해 적절한 명령어(예: `xxd`, `file`, `hexdump`)와 함께 `shell` 도구를 사용해야 합니다.

### 관련 페이지

- [셸 실행](#shell) -- 명령 실행 도구 (바이너리 파일의 대안)
- [메모리 도구](#memory) -- ACL이 포함된 제어된 메모리 접근
- [정책 엔진](/ko/prx/security/policy-engine) -- 경로 기반 접근 제어 규칙
- [설정 참조](/ko/prx/config/reference) -- 메모리 및 보안 설정
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## Git 작업 {#git}

`git_operations` 도구는 PRX 에이전트에 통합 인터페이스를 통한 버전 관리 기능을 제공합니다. 에이전트가 셸 도구를 통해 `git` 명령을 호출하도록 요구하는 대신(샌드박스 제한 적용), `git_operations`는 가장 일반적인 Git 워크플로우를 위한 구조화되고 안전한 API를 제공합니다: 상태 확인, 차이점 보기, 커밋 생성, 푸시, 풀, 이력 보기, 브랜치 관리.

이 도구는 에이전트가 작업하는 프로젝트 디렉토리인 워크스페이스 저장소에서 작동합니다. `all_tools()` 레지스트리에 등록되며 에이전트가 전체 도구 세트로 실행될 때 항상 사용할 수 있습니다.

Git을 셸 명령이 아닌 일급 도구로 제공함으로써, PRX는 세밀한 보안 정책을 적용하고, 인자를 검증하며, LLM이 안정적으로 파싱할 수 있는 구조화된 출력을 생성할 수 있습니다.

### 설정

`git_operations` 도구는 전용 설정 섹션이 없습니다. 동작은 워크스페이스 경로와 보안 정책으로 제어됩니다:

```toml
# git 작업을 위한 도구 정책
[security.tool_policy.tools]
git_operations = "allow"    # "allow" | "deny" | "supervised"
```

워크스페이스 저장소는 에이전트 세션의 현재 작업 디렉토리에 의해 결정됩니다. 에이전트가 Git 저장소 내에서 시작되면 해당 저장소가 사용됩니다. 그렇지 않으면 도구가 저장소를 찾을 수 없다는 오류를 반환합니다.

### 사용법

`git_operations` 도구는 수행할 Git 액션을 지정하는 `operation` 파라미터를 받습니다:

#### status

현재 저장소 상태 확인 (스테이징, 미스테이징, 추적되지 않는 파일):

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "status"
  }
}
```

다음을 표시하는 구조화된 출력을 반환합니다:
- 현재 브랜치 이름
- 커밋을 위해 스테이징된 파일
- 수정되었지만 미스테이징된 파일
- 추적되지 않는 파일
- 업스트림 추적 상태

#### diff

작업 트리 또는 커밋 간 변경 사항 보기:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["--staged"]
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "diff",
    "args": ["HEAD~3..HEAD"]
  }
}
```

#### commit

메시지와 함께 커밋 생성:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "fix: resolve race condition in session cleanup"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "commit",
    "message": "feat: add web search provider selection",
    "args": ["--all"]
  }
}
```

#### push

원격 저장소에 커밋 푸시:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "push",
    "args": ["origin", "feature/web-search"]
  }
}
```

#### pull

원격 저장소에서 변경 사항 풀:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "pull"
  }
}
```

#### log

커밋 이력 보기:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "log",
    "args": ["--oneline", "-20"]
  }
}
```

#### branch

브랜치 나열, 생성 또는 전환:

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch"
  }
}
```

```json
{
  "name": "git_operations",
  "arguments": {
    "operation": "branch",
    "args": ["feature/new-tool"]
  }
}
```

### 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `operation` | `string` | 예 | -- | Git 작업: `"status"`, `"diff"`, `"commit"`, `"push"`, `"pull"`, `"log"`, `"branch"` |
| `message` | `string` | 조건부 | -- | 커밋 메시지 (`"commit"` 작업에 필수) |
| `args` | `array` | 아니오 | `[]` | Git 명령에 전달되는 추가 인자 |

**반환:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | Git 작업이 성공적으로 완료되면 `true` |
| `output` | `string` | Git 명령 출력 (상태 텍스트, diff 내용, 로그 항목 등) |
| `error` | `string?` | 작업 실패 시 오류 메시지 |

### 일반 워크플로우

#### 피처 브랜치 워크플로우

일반적인 에이전트 주도 피처 브랜치 워크플로우:

```
1. [git_operations] operation="branch", args=["feature/add-search"]
2. [file_write] 새 파일 작성
3. [git_operations] operation="status"  -- 변경 사항 확인
4. [git_operations] operation="diff"    -- 변경 사항 검토
5. [git_operations] operation="commit", message="feat: add search functionality", args=["--all"]
6. [git_operations] operation="push", args=["-u", "origin", "feature/add-search"]
```

#### 코드 리뷰 준비

커밋 전 변경 사항 검사:

```
1. [git_operations] operation="status"
2. [git_operations] operation="diff", args=["--staged"]
3. [git_operations] operation="log", args=["--oneline", "-5"]
4. 에이전트가 diff를 검토하고 개선점을 제안
```

#### 충돌 해결

병합 충돌 확인 및 해결:

```
1. [git_operations] operation="pull"
2. 충돌 발생 시: [git_operations] operation="status"
3. [file_read] 충돌 파일 읽기
4. [file_write] 충돌 해결
5. [git_operations] operation="commit", message="merge: resolve conflicts in config.toml"
```

### 보안

#### 셸과의 비교

`shell` 도구를 통해 `git`을 실행하는 대신 `git_operations`를 사용하면 몇 가지 보안 이점이 있습니다:

- **인자 검증**: 파라미터가 실행 전에 검증되어 인젝션 공격을 방지
- **구조화된 출력**: 결과가 예측 가능한 형식으로 파싱되어 반환
- **셸 확장 없음**: 인자가 셸 해석 없이 Git에 직접 전달
- **세밀한 정책**: `shell`이 거부되거나 감독되는 동안 `git_operations`는 허용 가능

#### 파괴적 작업 보호

이 도구에는 일반적인 파괴적 작업에 대한 보호 장치가 포함되어 있습니다:

- **강제 푸시**: `--force` 및 `--force-with-lease` 인자는 경고와 함께 로그됨
- **브랜치 삭제**: `-D` (강제 삭제) 작업은 감사 로그에 플래그됨
- **리셋 작업**: 하드 리셋은 도구를 통해 직접 노출되지 않음

최대 안전을 위해 `git_operations`를 감독 모드로 표시합니다:

```toml
[security.tool_policy.tools]
git_operations = "supervised"
```

#### 자격 증명 처리

`git_operations` 도구는 시스템의 Git 자격 증명 스토리지(크리덴셜 헬퍼, SSH 키 등)를 사용합니다. 자격 증명을 노출하거나 로그하지 않습니다. 원격 작업(push, pull)은 호스트에 사전 설정된 Git 자격 증명에 의존합니다.

#### 감사 로깅

활성화되면 모든 Git 작업이 감사 로그에 기록됩니다:

- 작업 유형 (status, commit, push 등)
- 인자
- 성공/실패 상태
- 커밋 SHA (커밋 작업의 경우)

### 관련 페이지

- [셸 실행](#shell) -- 고급 Git 명령의 대안
- [파일 작업](#file-operations) -- 저장소의 파일 읽기/쓰기
- [세션 및 에이전트](#sessions) -- 전문 에이전트에 Git 작업 위임
- [정책 엔진](/ko/prx/security/policy-engine) -- Git 작업의 접근 제어
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## 메모리 도구 {#memory}

PRX는 에이전트에 대화 간 지식 영속성, 관련 컨텍스트 회상, 장기 메모리 저장소 관리 기능을 제공하는 5개의 메모리 도구를 제공합니다. 이 도구들은 일시적인 LLM 컨텍스트 윈도우와 영구 에이전트 지식 사이의 간격을 연결합니다.

메모리 시스템은 세 가지 내장 카테고리 -- `core` (영구 사실), `daily` (세션 범위 노트), `conversation` (대화 컨텍스트) -- 와 사용자 정의 카테고리를 지원합니다. 각 도구는 ACL 인식: 메모리 접근 제어가 활성화되면 주체별 접근 규칙에 따라 작업이 제한됩니다.

메모리 도구는 `all_tools()` 레지스트리에 등록되며 에이전트가 전체 도구 세트로 실행될 때 항상 사용할 수 있습니다. 5개의 메모리 저장 백엔드(Markdown, SQLite, PostgreSQL, Embeddings, 인메모리) 중 어느 것과도 작동합니다.

### 설정

메모리 도구는 `[memory]` 섹션을 통해 설정됩니다:

```toml
[memory]
backend = "sqlite"              # "markdown" | "sqlite" | "postgres" | "embeddings" | "memory"
auto_save = true                # 대화 입력을 메모리에 자동 저장
acl_enabled = false             # 접근 제어 목록 활성화
max_recall_items = 20           # recall/search에서 반환하는 최대 항목 수
recall_relevance_threshold = 0.3  # recall을 위한 최소 관련성 점수

# 선택적: 임베딩 기반 시맨틱 검색
embedding_provider = "openai"
embedding_model = "text-embedding-3-small"
embedding_dimensions = 1536
vector_weight = 0.7             # 하이브리드 검색에서 벡터 유사도 가중치
keyword_weight = 0.3            # BM25 키워드 검색 가중치
min_relevance_score = 0.4       # 결과에 포함할 최소 점수

# 메모리 정리 (자동 클린업)
hygiene_enabled = true
archive_after_days = 7
purge_after_days = 30
conversation_retention_days = 3
daily_retention_days = 7
```

### 도구 참조

#### memory_store

사실, 선호도, 노트 또는 지식을 장기 메모리에 저장합니다.

```json
{
  "name": "memory_store",
  "arguments": {
    "key": "user_timezone",
    "value": "The user is located in UTC+8 (Asia/Shanghai)",
    "category": "core"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `key` | `string` | 예 | -- | 이 메모리 항목의 고유 식별자 |
| `value` | `string` | 예 | -- | 저장할 내용 |
| `category` | `string` | 아니오 | `"core"` | 카테고리: `"core"`, `"daily"`, `"conversation"`, 또는 사용자 정의 |

**카테고리:**

| 카테고리 | 보존 기간 | 용도 |
|----------|-----------|------|
| `core` | 영구 (명시적으로 잊기 전까지) | 기본 사실, 사용자 선호도, 시스템 설정 |
| `daily` | 세션 범위, `archive_after_days` 후 아카이브 | 오늘의 작업, 컨텍스트, 세션 노트 |
| `conversation` | 단기, `conversation_retention_days` 후 정리 | 현재 대화 컨텍스트, 참조 |
| 사용자 정의 | `daily` 보존 규칙 따름 | 도메인별 지식을 위한 사용자 정의 카테고리 |

#### memory_forget

키로 장기 메모리에서 특정 항목을 제거합니다.

```json
{
  "name": "memory_forget",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `key` | `string` | 예 | -- | 제거할 메모리 항목의 키 |

#### memory_get

정확한 키로 특정 메모리 항목을 검색합니다. 활성화 시 ACL 인식.

```json
{
  "name": "memory_get",
  "arguments": {
    "key": "user_timezone"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `key` | `string` | 예 | -- | 조회할 정확한 키 |

키가 존재하면 저장된 값을 반환하고, 키가 존재하지 않거나 ACL에 의해 접근이 거부되면 오류를 반환합니다.

#### memory_recall

키워드 또는 시맨틱 유사도로 메모리를 회상합니다. 쿼리와 매칭되는 가장 관련성 높은 항목을 반환합니다. 이 도구는 `memory.acl_enabled = true`일 때 **완전히 비활성화됩니다** -- 도구 레지스트리에서 제거됩니다.

```json
{
  "name": "memory_recall",
  "arguments": {
    "query": "user preferences about coding style"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `query` | `string` | 예 | -- | 검색 쿼리 (키워드 또는 자연어) |
| `max_results` | `integer` | 아니오 | `20` | 반환할 최대 항목 수 |

#### memory_search

모든 메모리 항목에 대한 전문 및 벡터 검색. `memory_recall`과 달리 이 도구는 ACL이 활성화될 때도 사용 가능하지만 결과에 주체별 접근 제한을 강제합니다.

```json
{
  "name": "memory_search",
  "arguments": {
    "query": "project deadlines",
    "category": "daily",
    "max_results": 10
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `query` | `string` | 예 | -- | 검색 쿼리 |
| `category` | `string` | 아니오 | -- | 특정 카테고리로 결과 필터링 |
| `max_results` | `integer` | 아니오 | `20` | 반환할 최대 항목 수 |

임베딩 검색이 설정되면 `memory_search`는 다음을 결합하는 하이브리드 검색을 수행합니다:

- **벡터 유사도** (`vector_weight`로 가중) -- 임베딩을 통한 시맨틱 매칭
- **BM25 키워드 검색** (`keyword_weight`로 가중) -- 전통적 전문 매칭

`min_relevance_score` 미만의 결과는 필터링됩니다.

### 사용법

#### 일반적인 메모리 워크플로우

대화 중 에이전트는 자연스러운 주기로 메모리 도구를 사용합니다:

1. **시작 시 회상**: 응답 전에 시스템이 관련 메모리를 회상하여 컨텍스트를 주입
2. **대화 중 저장**: 사용자가 중요한 정보를 공유하면 에이전트가 저장
3. **필요 시 검색**: 에이전트가 특정 과거 지식이 필요하면 메모리 검색
4. **요청 시 잊기**: 사용자가 정보 제거를 요청하면 에이전트가 잊기

#### CLI 상호작용

명령줄에서 메모리 상태를 검사할 수 있습니다:

```bash
# 메모리 통계 보기
prx memory stats

# 카테고리의 모든 메모리 항목 나열
prx memory list --category core

# CLI에서 메모리 검색
prx memory search "project deadlines"

# 메모리를 파일로 내보내기
prx memory export --format json > memories.json
```

#### 에이전트 사용 예시

다중 턴 대화에서:

```
사용자: 모든 코드에서 4칸 들여쓰기를 선호합니다.
에이전트: [memory_store를 key="code_style_indent", value="사용자가 4칸 들여쓰기를 선호함", category="core"로 호출]
       알겠습니다, 4칸 들여쓰기를 선호하신다는 것을 기억하겠습니다.

사용자: 내 코딩 선호도가 뭐였지?
에이전트: [memory_search를 query="coding preferences"로 호출]
       기억하기로는, 모든 코드에서 4칸 들여쓰기를 선호하십니다.
```

### 보안

#### ACL 강제

`memory.acl_enabled = true`일 때 메모리 시스템은 접근 제어를 강제합니다:

| 도구 | ACL 동작 |
|------|----------|
| `memory_store` | 현재 주체의 소유권으로 항목 저장 |
| `memory_forget` | 현재 주체가 소유한 항목만 잊기 허용 |
| `memory_get` | 현재 주체가 접근 가능한 항목만 반환 |
| `memory_recall` | **완전히 비활성화** (도구 레지스트리에서 제거) |
| `memory_search` | 현재 주체가 접근 가능한 항목만 반환 |

`memory_recall` 도구는 ACL에서 비활성화됩니다. 광범위한 키워드 매칭이 주체 경계를 넘어 정보를 유출할 수 있기 때문입니다. 더 타겟된 `memory_get`과 `memory_search` 도구는 항목별 접근 검사를 강제합니다.

#### file_read 상호작용

ACL이 활성화되면 `file_read` 도구도 메모리 저장소 파일(메모리 디렉토리의 마크다운 파일) 접근을 차단합니다. 이는 에이전트가 디스크에서 원시 메모리 파일을 읽어 ACL을 우회하는 것을 방지합니다.

#### 민감한 데이터 처리

메모리 항목은 민감한 사용자 정보를 포함할 수 있습니다. 다음 관행을 고려하세요:

- `core` 카테고리는 진정으로 영구적인 지식에만 절약적으로 사용
- `hygiene_enabled`를 활성화하여 오래된 항목을 자동으로 정리
- 다중 사용자 배포에서 `acl_enabled` 활성화
- `prx memory list`를 통해 정기적으로 메모리 내용 검토
- 더 이상 필요하지 않을 때 `memory_forget`을 사용하여 민감한 항목 제거

#### 감사 추적

`security.audit.enabled = true`일 때 모든 메모리 작업이 감사 로그에 기록됩니다. 도구 이름, 키, 카테고리, 성공/실패 상태를 포함합니다.

### 관련 페이지

- [메모리 시스템](/ko/prx/memory/) -- 아키텍처 및 저장 백엔드
- [Markdown 백엔드](/ko/prx/memory/#markdown) -- 파일 기반 메모리 저장
- [SQLite 백엔드](/ko/prx/memory/#sqlite) -- 로컬 데이터베이스 저장
- [PostgreSQL 백엔드](/ko/prx/memory/#postgres) -- 원격 데이터베이스 저장
- [임베딩](/ko/prx/memory/retrieval#embeddings) -- 벡터 검색 설정
- [메모리 정리](/ko/prx/memory/retrieval#hygiene) -- 자동 클린업 및 아카이브
- [파일 작업](#file-operations) -- file_read와의 ACL 상호작용
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## 세션 및 에이전트 {#sessions}

PRX는 부모 에이전트가 자식 에이전트를 스폰하고, 전문 에이전트에 작업을 위임하며, 동시 세션을 관리할 수 있는 멀티 에이전트 오케스트레이션을 위한 8개 도구를 제공합니다. 이것은 복잡한 작업이 독립적인 에이전트 인스턴스에 의해 처리되는 하위 작업으로 분해되는 PRX의 병렬 작업 분해 아키텍처의 기반입니다.

세션 도구(`sessions_spawn`, `sessions_send`, `sessions_list`, `sessions_history`, `session_status`, `subagents`)는 서브 에이전트 세션의 수명주기를 관리합니다. 에이전트 위임 도구(`delegate`, `agents_list`)는 자체 프로바이더, 모델, 도구 설정을 가진 명명된 에이전트로의 작업 라우팅을 가능하게 합니다.

세션 도구는 `all_tools()` 레지스트리에 등록되며 항상 사용할 수 있습니다. `delegate`와 `agents_list` 도구는 설정에 에이전트 정의가 존재할 때만 조건부로 등록됩니다.

### 설정

#### 서브 에이전트 동시성

```toml
[agent.subagents]
max_concurrent = 4          # 최대 동시 서브 에이전트
max_depth = 3               # 최대 중첩 깊이 (서브 에이전트가 서브 에이전트를 스폰)
max_total_spawns = 20       # 루트 세션당 총 스폰 예산
child_timeout_secs = 300    # 개별 자식 실행 타임아웃
```

#### 위임 에이전트 정의

명명된 에이전트는 `[agents.*]` 섹션에서 정의됩니다:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a research assistant. Find accurate, up-to-date information."
agentic = true
max_iterations = 10
allowed_tools = ["web_search_tool", "web_fetch", "file_read", "memory_store"]

[agents.coder]
provider = "openai"
model = "gpt-4o"
system_prompt = "You are a code generation specialist. Write clean, well-tested code."
agentic = true
max_iterations = 15
allowed_tools = ["shell", "file_read", "file_write", "git_operations"]

[agents.reviewer]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
system_prompt = "You are a code reviewer. Focus on correctness, security, and style."
agentic = true
max_iterations = 5
allowed_tools = ["file_read", "shell"]
```

### 도구 참조

#### sessions_spawn

백그라운드에서 실행되는 비동기 서브 에이전트를 스폰합니다. 실행 ID와 함께 즉시 반환됩니다. 자식이 완료되면 부모에 자동으로 알림됩니다.

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Research the latest Rust async runtime benchmarks and summarize the findings.",
    "action": "spawn"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `task` | `string` | 예 | -- | 서브 에이전트의 작업 설명 / 시스템 프롬프트 |
| `action` | `string` | 아니오 | `"spawn"` | 액션: `"spawn"`, `"history"` (로그 보기), 또는 `"steer"` (리디렉션) |
| `allowed_tools` | `array` | 아니오 | 부모의 도구 | 서브 에이전트가 접근할 수 있는 도구의 하위 집합 |

#### sessions_send

실행 중인 서브 에이전트 세션에 메시지를 보내 부모와 자식 간의 대화형 통신을 가능하게 합니다.

```json
{
  "name": "sessions_send",
  "arguments": {
    "session_id": "run_abc123",
    "message": "Focus on performance comparisons, not API differences."
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `session_id` | `string` | 예 | -- | 대상 서브 에이전트의 실행 ID |
| `message` | `string` | 예 | -- | 서브 에이전트에 보낼 메시지 |

#### sessions_list

상태, 작업 설명, 경과 시간과 함께 모든 활성 서브 에이전트 세션을 나열합니다.

```json
{
  "name": "sessions_list",
  "arguments": {}
}
```

파라미터 필요 없음. 활성 세션 목록을 반환합니다.

#### sessions_history

모든 도구 호출과 LLM 응답을 포함한 서브 에이전트 실행의 대화 로그를 봅니다.

```json
{
  "name": "sessions_history",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `session_id` | `string` | 예 | -- | 이력을 검색할 실행 ID |

#### session_status

특정 세션의 상태를 확인합니다 (실행 중, 완료, 실패, 타임아웃).

```json
{
  "name": "session_status",
  "arguments": {
    "session_id": "run_abc123"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `session_id` | `string` | 예 | -- | 확인할 실행 ID |

#### subagents

서브 에이전트 풀을 관리합니다 -- 실행 중인 서브 에이전트를 나열, 중지 또는 검사합니다.

```json
{
  "name": "subagents",
  "arguments": {
    "action": "list"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 예 | -- | 액션: `"list"`, `"stop"`, `"inspect"` |
| `session_id` | `string` | 조건부 | -- | `"stop"` 및 `"inspect"` 액션에 필수 |

#### agents_list

모델, 기능, 허용된 도구와 함께 설정된 모든 위임 에이전트를 나열합니다. `[agents.*]` 섹션이 정의된 경우에만 등록됩니다.

```json
{
  "name": "agents_list",
  "arguments": {}
}
```

파라미터 필요 없음. 설정의 에이전트 정의를 반환합니다.

#### delegate

자체 프로바이더, 모델, 도구 세트를 가진 명명된 에이전트에 작업을 위임합니다. 위임 에이전트는 격리된 에이전틱 루프를 실행하고 결과를 반환합니다.

```json
{
  "name": "delegate",
  "arguments": {
    "agent": "researcher",
    "task": "Find the top 5 Rust web frameworks by GitHub stars in 2026."
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `agent` | `string` | 예 | -- | 설정된 에이전트의 이름 (`[agents.*]`에서) |
| `task` | `string` | 예 | -- | 위임 에이전트의 작업 설명 |

### 사용 패턴

#### 병렬 리서치

여러 주제를 동시에 리서치하기 위해 다수의 서브 에이전트 스폰:

```
부모: 프로젝트를 위한 3개 데이터베이스 엔진 비교가 필요함.

  [sessions_spawn] task="Research PostgreSQL strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research SQLite strengths, weaknesses, and use cases"
  [sessions_spawn] task="Research DuckDB strengths, weaknesses, and use cases"

  [세 개 모두 완료 대기]
  [결과를 비교 테이블로 통합]
```

#### 위임 코드 리뷰

특정 작업에 전문 위임 에이전트 사용:

```
부모: 이 풀 리퀘스트의 보안 이슈를 검토.

  [delegate] agent="reviewer", task="Review the diff in /tmp/pr-42.patch for security vulnerabilities"

  [reviewer 에이전트가 file_read와 shell 도구로 실행]
  [상세한 보안 리뷰 반환]
```

#### 계층적 작업 분해

서브 에이전트가 자체 서브 에이전트를 스폰할 수 있음 (`max_depth`까지):

```
부모 에이전트
  ├── 리서치 에이전트
  │     ├── 웹 검색 서브 에이전트
  │     └── 문서 분석 서브 에이전트
  ├── 코드 생성 에이전트
  └── 테스트 에이전트
```

### 보안

#### 깊이 및 동시성 제한

PRX는 리소스 고갈을 방지하기 위해 서브 에이전트 스폰에 엄격한 제한을 강제합니다:

- **max_concurrent**: 동시 실행 서브 에이전트 제한 (기본: 4)
- **max_depth**: 중첩 깊이 제한 (기본: 3). 최대 깊이에서 자식의 사용 가능한 도구에서 `sessions_spawn` 도구가 제거됩니다.
- **max_total_spawns**: 루트 세션당 총 스폰 수 제한 (기본: 20)
- **child_timeout_secs**: 타임아웃을 초과하는 서브 에이전트를 종료 (기본: 300초)

#### 도구 제한

서브 에이전트는 부모의 샌드박스 정책을 상속하지만 제한된 도구 세트를 가질 수 있습니다:

```json
{
  "name": "sessions_spawn",
  "arguments": {
    "task": "Search the web for information",
    "allowed_tools": ["web_search_tool", "web_fetch"]
  }
}
```

위임 에이전트는 설정에서 명시적으로 정의된 도구를 가집니다. `allowed_tools` 목록 외부의 도구에 접근할 수 없습니다.

#### 자격 증명 격리

위임 에이전트는 부모와 다른 프로바이더와 API 키를 사용할 수 있습니다:

```toml
[agents.researcher]
provider = "anthropic"
model = "claude-sonnet-4-20250514"
# 프로바이더의 설정된 API 키 사용
```

이를 통해 작업 요구사항에 따라 다른 LLM 프로바이더로 작업을 라우팅할 수 있으며, 각 프로바이더의 자격 증명은 격리됩니다.

#### 정책 엔진

세션 및 에이전트 도구는 정책 엔진의 적용을 받습니다:

```toml
[security.tool_policy.groups]
sessions = "allow"

[security.tool_policy.tools]
delegate = "supervised"    # 위임에 승인 필요
```

### 관련 페이지

- [서브 에이전트](/ko/prx/agent/runtime#subagents) -- 서브 에이전트 아키텍처 및 스폰 모델
- [에이전트 런타임](/ko/prx/agent/runtime) -- 에이전트 실행 아키텍처
- [에이전트 루프](/ko/prx/agent/runtime#loop) -- 핵심 실행 주기
- [세션 워커](/ko/prx/agent/runtime#session-worker) -- 세션을 위한 프로세스 격리
- [설정 참조](/ko/prx/config/reference) -- 에이전트 및 서브에이전트 설정
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## 크론 도구 {#cron-tools}

PRX는 전통적인 크론 작업 관리와 고급 Xin 스케줄링 엔진을 포함하는 시간 기반 작업 자동화를 위한 9개 도구를 제공합니다. 이 도구들을 통해 에이전트는 예약 작업을 생성하고, 작업 이력을 검사하고, 수동 실행을 트리거하고, 반복 일정에 따라 백그라운드 작업을 조율할 수 있습니다.

크론 도구는 두 시스템으로 나뉩니다: 크론 표현식을 사용하는 표준 예약 작업을 위한 **크론 하위 시스템**과 의존성 체인, 조건부 실행, 자기 진화 파이프라인과의 통합을 갖춘 고급 작업 스케줄링을 위한 **Xin 엔진**입니다.

모든 크론 및 스케줄링 도구는 `all_tools()` 레지스트리에 등록되며 데몬이 실행 중일 때 사용할 수 있습니다.

### 설정

#### 크론 시스템

```toml
[cron]
enabled = true
timezone = "UTC"           # 크론 표현식의 타임존

# 내장 예약 작업 정의
[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"     # 매일 09:00 UTC
action = "agent"
prompt = "Generate a daily summary report and send it to the user."

[[cron.tasks]]
name = "memory-cleanup"
schedule = "0 3 * * *"     # 매일 03:00 UTC
action = "agent"
prompt = "Run memory hygiene: archive old daily entries and compact core memories."

[[cron.tasks]]
name = "repo-check"
schedule = "*/30 * * * *"  # 30분마다
action = "shell"
command = "cd /home/user/project && git fetch --all"
```

#### Xin 엔진

```toml
[xin]
enabled = true
interval_minutes = 5            # 틱 간격 (분, 최소 1)
max_concurrent = 4              # 틱당 최대 동시 작업 실행
max_tasks = 128                 # 스토어의 최대 총 작업 수
stale_timeout_minutes = 60      # 실행 중인 작업이 오래된 것으로 표시되기까지의 분
builtin_tasks = true            # 내장 시스템 작업 자동 등록
evolution_integration = false   # Xin이 진화/적합도 스케줄을 관리하도록 허용
```

### 도구 참조

#### cron_add

크론 표현식, 명령어 또는 프롬프트, 선택적 설명으로 새 크론 작업을 추가합니다.

```json
{
  "name": "cron_add",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 2 * * *",
    "action": "shell",
    "command": "tar czf /tmp/workspace-$(date +%Y%m%d).tar.gz /home/user/workspace",
    "description": "Daily workspace backup at 2 AM"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `name` | `string` | 예 | -- | 크론 작업의 고유 이름 |
| `schedule` | `string` | 예 | -- | 크론 표현식 (5필드: 분 시 일 월 요일) |
| `action` | `string` | 예 | -- | 액션 유형: `"shell"` (명령 실행) 또는 `"agent"` (에이전트 프롬프트 실행) |
| `command` | `string` | 조건부 | -- | 셸 명령 (`action = "shell"`일 때 필수) |
| `prompt` | `string` | 조건부 | -- | 에이전트 프롬프트 (`action = "agent"`일 때 필수) |
| `description` | `string` | 아니오 | -- | 사람이 읽을 수 있는 설명 |

#### cron_list

일정, 상태, 다음 실행 시간과 함께 등록된 모든 크론 작업을 나열합니다.

```json
{
  "name": "cron_list",
  "arguments": {}
}
```

파라미터 필요 없음. 모든 크론 작업의 테이블을 반환합니다.

#### cron_remove

이름 또는 ID로 크론 작업을 제거합니다.

```json
{
  "name": "cron_remove",
  "arguments": {
    "name": "backup-workspace"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `name` | `string` | 예 | -- | 제거할 크론 작업의 이름 또는 ID |

#### cron_update

기존 크론 작업의 일정, 명령어 또는 설정을 업데이트합니다.

```json
{
  "name": "cron_update",
  "arguments": {
    "name": "backup-workspace",
    "schedule": "0 4 * * *",
    "description": "Daily workspace backup at 4 AM (shifted)"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `name` | `string` | 예 | -- | 업데이트할 크론 작업의 이름 |
| `schedule` | `string` | 아니오 | -- | 새 크론 표현식 |
| `command` | `string` | 아니오 | -- | 새 셸 명령 |
| `prompt` | `string` | 아니오 | -- | 새 에이전트 프롬프트 |
| `description` | `string` | 아니오 | -- | 새 설명 |

#### cron_run

정상 일정 외에 크론 작업을 즉시 수동으로 트리거합니다.

```json
{
  "name": "cron_run",
  "arguments": {
    "name": "daily-report"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `name` | `string` | 예 | -- | 트리거할 크론 작업의 이름 |

#### cron_runs

크론 작업 실행 이력과 로그를 봅니다. 타임스탬프, 상태, 출력과 함께 과거 실행을 표시합니다.

```json
{
  "name": "cron_runs",
  "arguments": {
    "name": "daily-report",
    "limit": 10
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `name` | `string` | 아니오 | -- | 작업 이름으로 필터링. 생략 시 최근 모든 실행을 표시. |
| `limit` | `integer` | 아니오 | `20` | 반환할 이력 항목의 최대 수 |

#### schedule

자연어 시간 표현으로 일회성 또는 반복 작업을 예약합니다. 원시 크론 표현식보다 상위 수준의 인터페이스입니다.

```json
{
  "name": "schedule",
  "arguments": {
    "when": "in 30 minutes",
    "action": "agent",
    "prompt": "Check if the deployment completed and report the status."
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `when` | `string` | 예 | -- | 자연어 시간 표현 (예: `"in 30 minutes"`, `"tomorrow at 9am"`, `"every Monday at 10:00"`) |
| `action` | `string` | 예 | -- | 액션 유형: `"shell"` 또는 `"agent"` |
| `command` | `string` | 조건부 | -- | 셸 명령 (`"shell"` 액션용) |
| `prompt` | `string` | 조건부 | -- | 에이전트 프롬프트 (`"agent"` 액션용) |

#### cron (레거시)

하위 호환성을 위한 레거시 크론 진입점입니다. 액션 인자에 따라 적절한 크론 도구로 라우팅합니다.

```json
{
  "name": "cron",
  "arguments": {
    "action": "list"
  }
}
```

#### xin

의존성 체인과 조건부 실행을 갖춘 고급 작업 자동화를 위한 Xin 스케줄링 엔진입니다.

```json
{
  "name": "xin",
  "arguments": {
    "action": "status"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 예 | -- | 액션: `"status"`, `"tasks"`, `"run"`, `"pause"`, `"resume"` |

### 크론 표현식 형식

PRX는 표준 5필드 크론 표현식을 사용합니다:

```
┌───────────── 분 (0-59)
│ ┌───────────── 시 (0-23)
│ │ ┌───────────── 일 (1-31)
│ │ │ ┌───────────── 월 (1-12)
│ │ │ │ ┌───────────── 요일 (0-7, 0과 7 = 일요일)
│ │ │ │ │
* * * * *
```

**예시:**

| 표현식 | 설명 |
|--------|------|
| `0 9 * * *` | 매일 오전 9:00 |
| `*/15 * * * *` | 15분마다 |
| `0 9 * * 1-5` | 평일 오전 9:00 |
| `0 0 1 * *` | 매월 1일 자정 |
| `30 8,12,18 * * *` | 매일 8:30, 12:30, 18:30 |

### Xin 엔진

Xin 엔진은 단순한 크론 타이밍을 넘어서는 고급 작업 스케줄러입니다:

- **의존성 체인**: 작업이 다른 작업의 성공적 완료에 의존할 수 있음
- **조건부 실행**: 지정된 조건이 충족될 때만 작업 실행
- **내장 작업**: `builtin_tasks = true`일 때 시스템 유지보수 작업(하트비트, 메모리 정리, 로그 로테이션)이 자동 등록
- **진화 통합**: `evolution_integration = true`일 때 Xin이 자기 진화 및 적합도 검사 일정을 관리
- **오래된 항목 감지**: `stale_timeout_minutes`보다 오래 실행되는 작업은 오래된 것으로 표시되어 정리 가능
- **동시 실행**: 여러 작업이 `max_concurrent`로 제한되어 병렬 실행 가능

### 사용법

#### CLI 크론 관리

```bash
# 모든 크론 작업 나열
prx cron list

# 새 크론 작업 추가
prx cron add --name "check-updates" --schedule "0 */6 * * *" --action agent --prompt "Check for package updates"

# 작업 수동 트리거
prx cron run daily-report

# 실행 이력 보기
prx cron runs --name daily-report --limit 5

# 작업 제거
prx cron remove check-updates
```

#### Xin 상태

```bash
# Xin 엔진 상태 확인
prx xin status

# 모든 Xin 작업 나열
prx xin tasks
```

### 보안

#### 셸 명령 샌드박싱

`action = "shell"`인 크론 작업은 `shell` 도구와 동일한 샌드박스를 통해 실행됩니다. 설정된 샌드박스 백엔드(Landlock, Firejail, Bubblewrap, Docker)가 예약된 명령에 적용됩니다.

#### 에이전트 프롬프트 안전

`action = "agent"`인 크론 작업은 설정된 프롬프트로 새 에이전트 세션을 스폰합니다. 에이전트 세션은 데몬의 보안 정책, 도구 제한, 리소스 제한을 상속합니다.

#### 정책 엔진

크론 도구는 보안 정책 엔진의 적용을 받습니다:

```toml
[security.tool_policy.groups]
automation = "allow"

[security.tool_policy.tools]
cron_add = "supervised"    # 새 작업 추가 시 승인 필요
cron_remove = "supervised" # 작업 제거 시 승인 필요
cron_run = "allow"         # 수동 트리거 허용
```

#### 감사 로깅

모든 크론 작업은 감사 로그에 기록됩니다: 작업 생성, 수정, 삭제, 수동 트리거, 실행 결과.

#### 리소스 제한

예약 작업은 데몬의 리소스 제한을 공유합니다. Xin 엔진의 `max_concurrent` 설정은 너무 많은 동시 작업으로 인한 리소스 고갈을 방지합니다.

### 관련 페이지

- [크론 시스템](/ko/prx/cron/) -- 아키텍처 및 내장 작업
- [크론 하트비트](/ko/prx/cron/#heartbeat) -- 상태 모니터링
- [크론 작업](/ko/prx/cron/#tasks) -- 내장 유지보수 작업
- [자기 진화](/ko/prx/self-evolution/) -- Xin 진화 통합
- [셸 실행](#shell) -- 셸 기반 크론 작업의 샌드박스
- [설정 참조](/ko/prx/config/reference) -- `[cron]` 및 `[xin]` 설정
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템
