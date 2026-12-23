---
title: 빠른 시작
description: 5분 만에 PRX를 실행합니다. 설치하고, LLM 프로바이더를 구성하고, 데몬을 시작하고, 대화를 시작합니다.
---
# 빠른 시작

이 가이드는 제로에서 실행 중인 PRX 에이전트까지 5분 이내에 도달할 수 있도록 안내합니다.

## 1단계: PRX 설치

최신 릴리스를 설치합니다:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/prx/main/install.sh | bash
```

설치를 확인합니다:

```bash
prx --version
```

::: tip
대체 방법(Cargo, 소스 빌드, Docker)은 [설치 가이드](/ko/prx/getting-started/installation)를 참조하세요.
:::

## 2단계: 온보딩 마법사 실행

온보딩 마법사가 대화형으로 LLM 프로바이더, API 키, 초기 설정을 구성합니다:

```bash
prx init
```

마법사가 안내하는 항목:

1. **프로바이더 선택** -- Anthropic, OpenAI, Ollama, OpenRouter 등
2. **API 키 입력** -- 설정 파일에 안전하게 저장됨
3. **기본 모델 선택** -- 마법사가 프로바이더에서 사용 가능한 모델을 가져옵니다
4. **메모리 백엔드 설정** -- Markdown (기본), SQLite 또는 PostgreSQL

마법사가 완료되면 설정이 `~/.openprx/config.toml`에 저장됩니다.

::: info 빠른 설정
프로바이더와 모델을 이미 알고 있다면 대화형 마법사를 건너뛸 수 있습니다:

```bash
prx init --provider anthropic --api-key sk-ant-... --model claude-sonnet-4-20250514
```

모든 옵션은 [온보딩 마법사](#onboarding)를 참조하세요.
:::

## 3단계: 데몬 시작

PRX 데몬을 백그라운드에서 시작합니다. 데몬은 에이전트 런타임, 게이트웨이 API, 구성된 모든 채널을 관리합니다:

```bash
prx daemon
```

기본적으로 데몬은 `127.0.0.1:3120`에서 수신 대기합니다. 호스트와 포트를 사용자 지정할 수 있습니다:

```bash
prx daemon --host 0.0.0.0 --port 8080
```

::: tip 서비스로 실행
프로덕션 배포의 경우 PRX를 시스템 서비스로 설치하여 부팅 시 자동으로 시작되도록 합니다:

```bash
prx service install
```

이 명령은 systemd 유닛(Linux) 또는 launchd plist(macOS)를 생성합니다. 자세한 내용은 [prx service](/ko/prx/cli/#service)를 참조하세요.
:::

## 4단계: PRX와 대화

터미널에서 직접 대화형 채팅 세션을 엽니다:

```bash
prx chat
```

이 명령은 실행 중인 데몬에 연결하고 구성된 LLM과 대화할 수 있는 REPL을 엽니다. 메시지를 입력하고 Enter를 누르세요:

```
You: What can you help me with?
PRX: I can help you with a wide range of tasks...
```

단일 세션에 대해 프로바이더와 모델을 지정할 수도 있습니다:

```bash
prx chat --provider ollama --model llama3.2
```

`Ctrl+C`를 누르거나 `/quit`을 입력하여 채팅을 종료합니다.

## 5단계: 채널 연결

PRX는 19개 메시징 채널을 지원합니다. 채널을 연결하려면 `~/.openprx/config.toml` 파일에 구성을 추가하세요.

예를 들어 Telegram 봇을 연결하려면:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["your_telegram_username"]
```

그런 다음 데몬을 재시작하여 새 채널을 적용합니다:

```bash
prx daemon
```

또는 채널 관리 명령을 사용합니다:

```bash
prx channel add telegram
```

지원되는 플랫폼의 전체 목록과 구성은 [채널 개요](/ko/prx/channels/)를 참조하세요.

## 6단계: 상태 확인

PRX 인스턴스의 현재 상태를 확인합니다:

```bash
prx status
```

표시되는 정보:

- **버전** 및 바이너리 경로
- **워크스페이스** 디렉터리
- **설정** 파일 위치
- **프로바이더** 및 사용 중인 모델
- **활성 채널** 및 연결 상태
- **메모리 백엔드** 및 통계
- **가동 시간** 및 리소스 사용량

출력 예시:

```
PRX Status

Version:     0.3.0
Workspace:   /home/user/.local/share/prx
Config:      /home/user/.openprx/config.toml
Provider:    anthropic (claude-sonnet-4-20250514)
Memory:      markdown (/home/user/.local/share/prx/memory)
Channels:    telegram (connected), cli (active)
Gateway:     http://127.0.0.1:3120
Uptime:      2h 15m
```

## 다음은?

PRX가 실행 중이니 나머지 문서를 살펴보세요:

| 주제 | 설명 |
|------|------|
| [온보딩 마법사](#onboarding) | 모든 온보딩 옵션 상세 설명 |
| [채널](/ko/prx/channels/) | Telegram, Discord, Slack 및 16개 이상의 플랫폼 연결 |
| [프로바이더](/ko/prx/providers/) | LLM 프로바이더 구성 및 전환 |
| [도구](/ko/prx/tools/) | 46개 이상의 내장 도구 탐색 |
| [자기 진화](/ko/prx/self-evolution/) | L1/L2/L3 진화 시스템 소개 |
| [설정](/ko/prx/config/) | 모든 옵션이 포함된 전체 설정 레퍼런스 |
| [CLI 레퍼런스](/ko/prx/cli/) | 전체 명령어 레퍼런스 |

---

## 온보딩 마법사 {#onboarding}

`prx init` 명령은 프로바이더 선택, API 키 입력, 모델 선택, 메모리 백엔드 설정을 안내하여 초기 설정 파일을 생성합니다. PRX를 처음 구성할 때 권장되는 방법입니다.

### 온보딩이 수행하는 작업

`prx init`를 실행하면 마법사가 다음 단계를 수행합니다:

1. **LLM 프로바이더 선택** -- 9개 지원 프로바이더(Anthropic, OpenAI, Google Gemini, Ollama, OpenRouter 등) 중에서 선택하도록 안내합니다
2. **API 키 저장** -- 프로바이더 자격 증명을 설정 파일에 안전하게 기록합니다
3. **사용 가능한 모델 가져오기** -- 프로바이더 API를 조회하여 접근 가능한 모델 목록을 표시합니다
4. **기본 모델 설정** -- 기본적으로 사용할 모델을 선택합니다
5. **메모리 백엔드 구성** -- Markdown(파일 기반), SQLite 또는 PostgreSQL 중에서 선택합니다
6. **설정 파일 작성** -- `~/.openprx/config.toml`에 설정을 생성합니다

온보딩 후 `prx daemon` 또는 `prx chat`으로 PRX를 실행할 수 있습니다.

### 대화형 모드

기본 온보딩 경험은 필수 질문만 묻는 빠른 설정입니다. 모든 설정 섹션을 안내하는 전체 대화형 마법사를 사용하려면 `--interactive` 플래그를 사용하세요:

```bash
prx init --interactive
```

대화형 마법사에는 다음에 대한 추가 구성이 포함됩니다:

- 게이트웨이 호스트 및 포트 설정
- 채널 사전 구성 (Telegram, Discord 등)
- 보안 및 자율성 수준
- 워크스페이스 디렉터리
- 관측성 설정

### 빠른 설정 (기본)

기본 `prx init`는 간소화된 빠른 설정을 실행합니다:

```bash
prx init
```

프로바이더, API 키, 모델만 묻고 그 외 모든 설정은 합리적인 기본값을 사용합니다.

#### 플래그를 사용한 빠른 설정

플래그를 전달하여 대화형 프롬프트를 완전히 건너뛸 수 있습니다:

```bash
prx init \
  --provider anthropic \
  --api-key sk-ant-api03-xxxxxxxxxxxx \
  --model claude-sonnet-4-20250514
```

사용 가능한 플래그:

| 플래그 | 설명 | 예시 |
|--------|------|------|
| `--provider` | LLM 프로바이더 이름 | `anthropic`, `openai`, `ollama`, `openrouter` |
| `--api-key` | 프로바이더 API 키 또는 자격 증명 | `sk-ant-...`, `sk-...` |
| `--model` | 기본 모델 식별자 | `claude-sonnet-4-20250514`, `gpt-4o` |
| `--memory` | 메모리 백엔드 | `markdown`, `sqlite`, `postgres` |
| `--interactive` | 전체 대화형 마법사 실행 | (값 없음) |
| `--channels-only` | 채널 복구 마법사만 다시 실행 | (값 없음) |

#### 예시

**Anthropic Claude 기본 설정:**

```bash
prx init --provider anthropic --api-key "$ANTHROPIC_API_KEY"
```

**로컬 Ollama (API 키 불필요):**

```bash
prx init --provider ollama --model llama3.2
```

**OpenRouter에서 특정 모델 사용:**

```bash
prx init --provider openrouter --api-key "$OPENROUTER_API_KEY" --model anthropic/claude-sonnet-4-20250514
```

**SQLite 메모리를 사용하는 OpenAI:**

```bash
prx init --provider openai --api-key "$OPENAI_API_KEY" --model gpt-4o --memory sqlite
```

### 설정 파일

온보딩 마법사는 다음 위치에 설정을 저장합니다:

```
~/.openprx/config.toml
```

Linux에서는 XDG Base Directory 사양을 따릅니다. macOS에서는 `XDG_CONFIG_HOME`이 설정되지 않은 경우 `~/Library/Application Support/prx/prx.toml`을 사용합니다.

#### 생성된 설정 예시

`prx init --provider anthropic --model claude-sonnet-4-20250514` 실행 후 생성되는 설정은 다음과 같습니다:

```toml
# PRX Configuration
# Generated by: prx init

# ── Provider ──────────────────────────────────────────────
default_provider = "anthropic"
default_model = "claude-sonnet-4-20250514"
default_temperature = 0.7
api_key = "sk-ant-api03-xxxxxxxxxxxx"

# ── Workspace ─────────────────────────────────────────────
workspace_dir = "~/.local/share/prx"

# ── Memory ────────────────────────────────────────────────
[memory]
backend = "markdown"
# path defaults to workspace_dir/memory

# ── Gateway ───────────────────────────────────────────────
[gateway]
host = "127.0.0.1"
port = 3120

# ── Channels ──────────────────────────────────────────────
[channels_config]
cli = true

# ── Security ──────────────────────────────────────────────
[security]
autonomy = "supervised"
```

이 파일은 언제든지 편집할 수 있습니다. PRX는 [핫 리로드](/ko/prx/config/#hot-reload)를 지원하여 대부분의 변경 사항이 데몬 재시작 없이 적용됩니다.

#### 설정 섹션

설정 파일은 다음과 같은 최상위 섹션을 지원합니다:

| 섹션 | 용도 |
|------|------|
| `default_provider` | 기본 LLM 프로바이더 |
| `default_model` | 기본 모델 |
| `api_key` | 프로바이더 API 자격 증명 |
| `[memory]` | 메모리 백엔드 및 저장 설정 |
| `[gateway]` | HTTP/WebSocket 게이트웨이 구성 |
| `[channels_config]` | 메시징 채널 구성 |
| `[channels_config.telegram]` | Telegram 봇 설정 |
| `[channels_config.discord]` | Discord 봇 설정 |
| `[security]` | 자율성 수준, 샌드박스, 정책 |
| `[router]` | LLM 라우팅 전략 |
| `[self_system]` | 자기 진화 파이프라인 설정 |
| `[observability]` | 메트릭, 추적, 로깅 |
| `[cron]` | 스케줄된 작업 구성 |
| `[plugins]` | WASM 플러그인 경로 및 설정 |

모든 사용 가능한 옵션은 [전체 설정 레퍼런스](/ko/prx/config/reference)를 참조하세요.

### 온보딩 후 확인

온보딩 후 진단 명령을 실행하여 모든 것이 올바르게 구성되었는지 확인합니다:

```bash
prx doctor
```

doctor가 확인하는 항목:

- **설정 파일** -- TOML 구문 및 필수 필드 유효성 검사
- **프로바이더 연결** -- API 키를 사용하여 프로바이더를 조회하여 테스트
- **모델 가용성** -- 선택한 모델에 접근 가능한지 확인
- **메모리 백엔드** -- 저장 백엔드가 쓰기 가능한지 확인
- **시스템 의존성** -- 선택적 도구(git, docker 등) 확인
- **네트워크** -- 구성된 서비스에 대한 연결 테스트

출력 예시:

```
PRX Doctor

  Config file .............. OK  (~/.openprx/config.toml)
  Provider (anthropic) ..... OK  (authenticated)
  Model .................... OK  (claude-sonnet-4-20250514)
  Memory (markdown) ........ OK  (writable)
  Gateway port (3120) ...... OK  (available)
  Git ...................... OK  (2.43.0)
  Docker ................... WARN (not installed -- sandbox features limited)

All critical checks passed.
```

#### Doctor 하위 명령

doctor에는 대상을 지정한 진단을 위한 하위 명령도 있습니다:

```bash
# 모든 프로바이더의 모델 카탈로그 조회
prx doctor models

# 특정 프로바이더의 모델 조회
prx doctor models --provider anthropic
```

### 채널 복구 마법사

이미 온보딩을 완료했고 채널 구성을 추가하거나 수정하려면 `--channels-only` 플래그를 사용하세요:

```bash
prx init --channels-only
```

프로바이더 및 모델 설정을 건너뛰고 채널 구성으로 바로 이동합니다.

### 온보딩 다시 실행

언제든지 `prx init`를 다시 실행할 수 있습니다. 마법사가 기존 설정을 감지하고 처음부터 덮어쓰는 대신 업데이트하도록 제안합니다. 기존 채널 구성, 메모리 데이터, 사용자 지정 설정은 보존됩니다.

### 다음 단계

- [빠른 시작](/ko/prx/getting-started/quickstart) -- 데몬 시작 및 대화
- [채널](/ko/prx/channels/) -- 메시징 플랫폼 연결
- [설정 레퍼런스](/ko/prx/config/reference) -- 모든 설정 옵션의 전체 목록
