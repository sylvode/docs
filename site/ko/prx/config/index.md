---
title: 설정
description: PRX 설정 시스템 개요 -- 핫 리로드, 분할 파일, CLI 도구, 스키마 내보내기를 지원하는 TOML 기반 설정입니다.
---
# 설정

PRX는 핫 리로드를 지원하는 TOML 기반 설정 시스템을 사용합니다. 모든 설정은 단일 파일(선택적 분할 프래그먼트 포함)에 위치하며, 대부분의 변경 사항은 데몬을 재시작하지 않아도 즉시 적용됩니다.

## 설정 파일 위치

기본 설정 파일의 위치:

```
~/.openprx/config.toml
```

PRX는 다음 순서로 설정 디렉터리를 결정합니다:

1. `OPENPRX_CONFIG_DIR` 환경 변수 (설정된 경우)
2. `OPENPRX_WORKSPACE` 환경 변수 (설정된 경우)
3. 활성 워크스페이스 마커 (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (기본값)

워크스페이스 디렉터리(메모리, 세션, 데이터가 저장되는 곳)의 기본값은 `~/.openprx/workspace/`입니다.

## TOML 형식

PRX 설정은 [TOML](https://toml.io/)을 사용합니다 -- 최소한의 사람이 읽기 쉬운 형식입니다. 다음은 최소한의 동작 가능한 설정입니다:

```toml
# Provider and model selection
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API key (or use ANTHROPIC_API_KEY env var)
api_key = "sk-ant-..."

# Memory backend
[memory]
backend = "sqlite"
auto_save = true

# Gateway server
[gateway]
port = 16830
host = "127.0.0.1"
```

## 설정 섹션

설정은 다음과 같은 최상위 섹션으로 구성됩니다:

| 섹션 | 용도 |
|------|------|
| *(최상위)* | 기본 프로바이더, 모델, 온도, API 키 |
| `[gateway]` | HTTP 게이트웨이: 호스트, 포트, 페어링, 속도 제한 |
| `[channels_config]` | 메시징 채널: Telegram, Discord, Slack 등 |
| `[channels_config.telegram]` | Telegram 봇 구성 |
| `[channels_config.discord]` | Discord 봇 구성 |
| `[memory]` | 메모리 백엔드 및 임베딩 설정 |
| `[router]` | 휴리스틱 LLM 라우터 및 Automix |
| `[security]` | 샌드박스, 리소스 제한, 감사 로깅 |
| `[autonomy]` | 자율성 수준 및 도구 범위 규칙 |
| `[observability]` | 메트릭 및 추적 백엔드 |
| `[mcp]` | Model Context Protocol 서버 통합 |
| `[browser]` | 브라우저 자동화 도구 설정 |
| `[web_search]` | 웹 검색 및 페치 도구 설정 |
| `[xin]` | Xin 자율 작업 엔진 |
| `[reliability]` | 재시도 및 대체 프로바이더 체인 |
| `[cost]` | 지출 제한 및 모델 가격 |
| `[cron]` | 스케줄된 작업 정의 |
| `[self_system]` | 자기 진화 엔진 제어 |
| `[proxy]` | HTTP/HTTPS/SOCKS5 프록시 설정 |
| `[secrets]` | 암호화된 자격 증명 저장소 |
| `[auth]` | 외부 자격 증명 가져오기 (Codex CLI 등) |
| `[storage]` | 영구 저장소 프로바이더 |
| `[tunnel]` | 공개 터널 노출 |
| `[nodes]` | 원격 노드 프록시 구성 |

필드별 전체 문서는 [설정 레퍼런스](/ko/prx/config/reference)를 참조하세요.

## 분할 설정 파일

복잡한 배포의 경우 PRX는 `config.toml` 옆의 `config.d/` 디렉터리 아래에 프래그먼트 파일로 설정을 분할하는 것을 지원합니다:

```
~/.openprx/
  config.toml          # 메인 설정 (최상위 + 재정의)
  config.d/
    channels.toml      # [channels_config] 섹션
    memory.toml        # [memory] 및 [storage] 섹션
    security.toml      # [security] 및 [autonomy] 섹션
    agents.toml        # [agents] 및 [sessions_spawn] 섹션
    identity.toml      # [identity] 및 [identity_bindings] 섹션
    network.toml       # [gateway], [tunnel], [proxy] 섹션
    scheduler.toml     # [scheduler], [cron], [heartbeat] 섹션
```

프래그먼트 파일은 `config.toml` 위에 병합됩니다 (프래그먼트가 우선). 파일은 알파벳순으로 로드됩니다.

## 편집 방법

### 대화형 마법사

온보딩 마법사가 프로바이더 선택, 채널 설정, 메모리 구성을 안내합니다:

```bash
prx init
```

### CLI 설정 명령

명령줄에서 설정을 확인하고 수정합니다:

```bash
# 현재 설정 표시
prx config show

# 특정 값 수정
prx config set default_provider anthropic
prx config set default_model "anthropic/claude-sonnet-4-6"

# 수동 다시 로드 트리거
prx config reload
```

### 직접 편집

텍스트 에디터로 `~/.openprx/config.toml`을 엽니다. 변경 사항은 파일 감시자에 의해 자동으로 감지되며 1초 이내에 적용됩니다 ([핫 리로드](#hot-reload) 참조).

### 스키마 내보내기

에디터 자동 완성 및 유효성 검사를 위해 전체 설정 스키마를 JSON Schema로 내보냅니다:

```bash
prx config schema
```

VS Code, IntelliJ 또는 TOML 스키마 유효성 검사를 지원하는 모든 에디터에서 사용할 수 있는 JSON Schema 문서를 출력합니다.

## 핫 리로드

대부분의 설정 변경은 PRX를 재시작하지 않아도 즉시 적용됩니다. 파일 감시자는 1초 디바운스 창을 사용하며 파싱이 성공하면 라이브 설정을 원자적으로 교체합니다. 새 파일에 구문 오류가 있으면 이전 설정이 유지되고 경고가 기록됩니다.

재시작이 필요한 항목에 대한 자세한 내용은 [핫 리로드](#hot-reload)를 참조하세요.

## 다음 단계

- [설정 레퍼런스](/ko/prx/config/reference) -- 필드별 전체 문서
- [핫 리로드](#hot-reload) -- 라이브 변경 vs 재시작 필요 항목
- [환경 변수](#environment) -- 환경 변수, API 키, `.env` 지원
- [LLM 프로바이더](/ko/prx/providers/) -- 프로바이더별 설정

---

## 핫 리로드 {#hot-reload}

PRX는 대부분의 설정 변경을 핫 리로드하는 것을 지원합니다. `config.toml`(또는 `config.d/`의 프래그먼트)을 편집하면 변경 사항이 수초 내에 감지되어 적용됩니다 -- 재시작이 필요하지 않습니다.

### 작동 방식

PRX는 라이브 설정 업데이트를 위해 3계층 메커니즘을 사용합니다:

1. **파일 감시자** -- `notify` 파일 시스템 감시자가 설정 디렉터리(`config.toml`과 전체 `config.d/` 트리 모두)에서 쓰기 이벤트를 모니터링합니다.

2. **디바운스** -- 이벤트는 빠르게 연속되는 쓰기(예: 쓰기 후 이름 변경하는 에디터)를 통합하기 위해 1초 창으로 디바운스됩니다.

3. **원자적 교체** -- 변경 감지 시 PRX는:
   - 새 설정의 SHA-256 지문을 계산합니다
   - 마지막 알려진 지문과 비교합니다 (동일하면 건너뜀)
   - 새 TOML을 `Config` 구조체로 파싱합니다
   - 성공 시: `ArcSwap`를 통해 새 설정을 원자적으로 게시합니다 (락 프리)
   - 실패 시: 이전 설정을 유지하고 경고를 기록합니다

`SharedConfig` 타입(`Arc<ArcSwap<Config>>`)은 설정을 읽는 모든 컴포넌트가 경합 없이 일관된 스냅샷을 얻도록 보장합니다. 리더는 `.load_full()`을 호출하여 사용 중 설정이 교체되더라도 유효한 `Arc<Config>` 스냅샷을 얻습니다.

### 핫 리로드 가능한 항목

다음 변경 사항은 즉시 적용됩니다 (약 1초 이내):

| 범주 | 예시 |
|------|------|
| **프로바이더 설정** | `default_provider`, `default_model`, `default_temperature`, `api_key`, `api_url` |
| **채널 설정** | Telegram `allowed_users`, Discord `mention_only`, Slack `channel_id` 등 |
| **메모리 설정** | `backend`, `auto_save`, `embedding_provider`, 보존 기간 |
| **라우터 설정** | `enabled`, 가중치(`alpha`/`beta`/`gamma`/`delta`/`epsilon`), Automix 임계값 |
| **보안 설정** | 샌드박스 백엔드, 리소스 제한, 감사 설정 |
| **자율성 설정** | 범위 규칙, 자율성 수준 |
| **MCP 설정** | 서버 정의, 타임아웃, 도구 허용 목록 |
| **웹 검색 설정** | `enabled`, `provider`, `max_results` |
| **브라우저 설정** | `enabled`, `allowed_domains` |
| **Xin 설정** | `enabled`, `interval_minutes`, 작업 제한 |
| **비용 설정** | `daily_limit_usd`, `monthly_limit_usd`, 가격 |
| **안정성 설정** | `max_retries`, `fallback_providers` |
| **관측성 설정** | `backend`, OTLP 엔드포인트 |
| **프록시 설정** | 프록시 URL, no-proxy 목록, 범위 |

### 재시작이 필요한 항목

소수의 설정은 시작 시 바인딩되며 런타임에 변경할 수 없습니다:

| 설정 | 이유 |
|------|------|
| `[gateway] host` | TCP 리스너가 시작 시 한 번 바인딩됨 |
| `[gateway] port` | TCP 리스너가 시작 시 한 번 바인딩됨 |
| `[tunnel]` 설정 | 터널 연결이 시작 시 수립됨 |
| 채널 봇 토큰 | 봇 연결(Telegram 롱 폴링, Discord 게이트웨이, Slack 소켓)이 한 번 초기화됨 |

이러한 설정의 경우 PRX 데몬을 재시작해야 합니다:

```bash
# systemd 서비스로 실행 중인 경우
sudo systemctl restart prx

# 포그라운드에서 실행 중인 경우
# Ctrl+C로 중지한 다음 다시 시작
prx
```

### CLI 다시 로드 명령

파일을 편집하지 않고 수동으로 설정 다시 로드를 트리거할 수 있습니다:

```bash
prx config reload
```

이는 파일 감시자가 변경을 감지하는 것과 동일합니다. 설정 파일을 다시 읽고 파싱한 다음 라이브 설정을 원자적으로 교체합니다. 다음과 같은 경우에 유용합니다:

- 파일을 수정했지만 감시자가 이벤트를 놓친 경우 (드물게 발생)
- 환경 변수 업데이트 후 강제 다시 로드하려는 경우
- 설정 변경을 스크립팅하는 경우

### 오류 처리

새 설정 파일에 오류가 있는 경우:

- **TOML 구문 오류** -- 파서가 파일을 거부합니다. 이전 설정이 유지됩니다. 파싱 오류 세부 사항과 함께 경고가 기록됩니다.
- **잘못된 필드 값** -- Automix가 활성화된 상태에서 `confidence_threshold > 1.0`이나 빈 `premium_model_id`와 같은 문제를 유효성 검사에서 포착합니다. 이전 설정이 유지됩니다.
- **파일 누락** -- `config.toml`이 삭제되면 감시자가 오류를 기록하지만 메모리 내 설정은 계속 작동합니다.

모든 오류 경우에서 PRX는 마지막으로 알려진 양호한 설정으로 계속 작동합니다. 데이터 손실이 없고 서비스 중단이 발생하지 않습니다.

### 다시 로드 모니터링

`HotReloadManager`는 성공적인 다시 로드마다 증가하는 단조 `reload_version` 카운터를 유지합니다. 게이트웨이 상태 엔드포인트를 통해 현재 버전을 확인할 수 있습니다:

```bash
curl http://localhost:16830/api/status
```

응답에는 현재 다시 로드 횟수가 포함되어 변경 사항이 적용되었는지 확인하는 데 도움이 됩니다.

### 분할 파일 다시 로드

분할 설정 파일(`config.d/*.toml`)을 사용할 때 감시자는 전체 `config.d/` 디렉터리를 재귀적으로 모니터링합니다. `.toml` 프래그먼트에 대한 변경은 모든 설정의 전체 재병합 및 다시 로드를 트리거합니다. 이는 다음을 의미합니다:

- `config.d/channels.toml`을 편집하면 전체 설정이 다시 로드됩니다 (채널만이 아님)
- 프래그먼트 파일을 추가하거나 제거하면 다시 로드가 트리거됩니다
- 병합 순서는 파일 이름의 알파벳순이며, 프래그먼트가 `config.toml`보다 우선합니다

---

## 환경 변수 {#environment}

PRX는 API 키, 설정 경로, 런타임 재정의를 위한 환경 변수를 읽습니다. 환경 변수는 API 키와 같은 보안에 민감한 필드에 대해 `config.toml`의 값보다 우선합니다.

### 설정 경로

| 변수 | 기본값 | 설명 |
|------|--------|------|
| `OPENPRX_CONFIG_DIR` | `~/.openprx` | 설정 디렉터리를 재정의합니다. PRX는 이 디렉터리 내에서 `config.toml`과 `config.d/`를 찾습니다 |
| `OPENPRX_WORKSPACE` | `~/.openprx/workspace` | 워크스페이스 디렉터리(메모리, 세션, 데이터)를 재정의합니다 |

`OPENPRX_CONFIG_DIR`이 설정된 경우 `OPENPRX_WORKSPACE`와 활성 워크스페이스 마커보다 우선합니다.

설정 디렉터리 결정 순서:

1. `OPENPRX_CONFIG_DIR` (최우선)
2. `OPENPRX_WORKSPACE`
3. 활성 워크스페이스 마커 (`~/.openprx/active_workspace.toml`)
4. `~/.openprx/` (기본값)

### 프로바이더 API 키

각 프로바이더에는 전용 환경 변수가 있습니다. PRX는 `config.toml`의 `api_key` 필드로 대체하기 전에 이를 먼저 확인합니다.

#### 주요 프로바이더

| 변수 | 프로바이더 |
|------|-----------|
| `ANTHROPIC_API_KEY` | Anthropic (Claude) |
| `OPENAI_API_KEY` | OpenAI |
| `GEMINI_API_KEY` | Google Gemini |
| `GOOGLE_API_KEY` | Google Gemini (대안) |
| `OPENROUTER_API_KEY` | OpenRouter |
| `OLLAMA_API_KEY` | Ollama (보통 불필요) |
| `GLM_API_KEY` | Zhipu GLM |
| `ZAI_API_KEY` | Z.AI |
| `MINIMAX_API_KEY` | Minimax |
| `MOONSHOT_API_KEY` | Moonshot |
| `DASHSCOPE_API_KEY` | Alibaba Qwen (DashScope) |

#### OAuth 토큰

일부 프로바이더는 API 키에 추가로(또는 대신) OAuth 인증을 지원합니다:

| 변수 | 프로바이더 | 설명 |
|------|-----------|------|
| `ANTHROPIC_OAUTH_TOKEN` | Anthropic | Claude Code OAuth 토큰 |
| `CLAUDE_CODE_ACCESS_TOKEN` | Anthropic | Claude Code 액세스 토큰 (대안) |
| `CLAUDE_CODE_REFRESH_TOKEN` | Anthropic | 자동 갱신을 위한 Claude Code 리프레시 토큰 |
| `MINIMAX_OAUTH_TOKEN` | Minimax | Minimax OAuth 액세스 토큰 |
| `MINIMAX_OAUTH_REFRESH_TOKEN` | Minimax | Minimax OAuth 리프레시 토큰 |
| `MINIMAX_OAUTH_CLIENT_ID` | Minimax | OAuth 클라이언트 ID 재정의 |
| `MINIMAX_OAUTH_REGION` | Minimax | OAuth 리전 (`global` 또는 `cn`) |
| `QWEN_OAUTH_TOKEN` | Qwen | Qwen OAuth 액세스 토큰 |
| `QWEN_OAUTH_REFRESH_TOKEN` | Qwen | Qwen OAuth 리프레시 토큰 |
| `QWEN_OAUTH_CLIENT_ID` | Qwen | Qwen OAuth 클라이언트 ID 재정의 |
| `QWEN_OAUTH_RESOURCE_URL` | Qwen | Qwen OAuth 리소스 URL 재정의 |

#### 호환/서드파티 프로바이더

| 변수 | 프로바이더 |
|------|-----------|
| `GROQ_API_KEY` | Groq |
| `MISTRAL_API_KEY` | Mistral |
| `DEEPSEEK_API_KEY` | DeepSeek |
| `XAI_API_KEY` | xAI (Grok) |
| `TOGETHER_API_KEY` | Together AI |
| `FIREWORKS_API_KEY` | Fireworks AI |
| `PERPLEXITY_API_KEY` | Perplexity |
| `COHERE_API_KEY` | Cohere |
| `NVIDIA_API_KEY` | NVIDIA NIM |
| `VENICE_API_KEY` | Venice |
| `LLAMACPP_API_KEY` | llama.cpp server |
| `KIMI_CODE_API_KEY` | Kimi Code (Moonshot) |
| `QIANFAN_API_KEY` | Baidu Qianfan |
| `CLOUDFLARE_API_KEY` | Cloudflare AI |
| `VERCEL_API_KEY` | Vercel AI |

#### 대체

| 변수 | 설명 |
|------|------|
| `API_KEY` | 프로바이더별 변수가 설정되지 않았을 때 사용되는 일반 대체 |

### 도구 및 채널 변수

| 변수 | 설명 |
|------|------|
| `BRAVE_API_KEY` | Brave Search API 키 (`[web_search]`에서 `provider = "brave"`인 경우) |
| `GITHUB_TOKEN` | GitHub 개인 액세스 토큰 (스킬 및 통합에서 사용) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Google Cloud ADC 파일 경로 (서비스 계정을 통한 Gemini) |

### 런타임 변수

| 변수 | 설명 |
|------|------|
| `PRX_VERSION` | 보고되는 버전 문자열 재정의 |
| `PRX_AUTOSTART_CHANNELS` | `"1"`로 설정하면 부팅 시 채널 리스너 자동 시작 |
| `PRX_EVOLUTION_CONFIG` | 진화 설정 경로 재정의 |
| `PRX_EVOLUTION_DEBUG_RAW` | 원시 진화 디버그 로깅 활성화 |

### 설정 내 변수 치환

PRX는 `config.toml` 내에서 `${VAR_NAME}` 구문을 기본적으로 확장하지 **않습니다**. 그러나 다음 접근 방식으로 환경 변수 치환을 달성할 수 있습니다:

#### 1. 환경 변수 직접 사용

API 키의 경우 PRX가 자동으로 해당 환경 변수를 확인합니다. 설정 파일에서 참조할 필요가 없습니다:

```toml
# api_key가 필요 없음 -- PRX가 ANTHROPIC_API_KEY를 자동으로 확인함
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
```

#### 2. 셸 래퍼 사용

`envsubst` 또는 유사한 도구를 사용하여 템플릿에서 `config.toml`을 생성합니다:

```bash
envsubst < config.toml.template > ~/.openprx/config.toml
```

#### 3. 시크릿이 포함된 분할 설정 사용

시크릿을 배포 시 환경 변수에서 생성되는 별도 파일에 보관합니다:

```bash
# 시크릿 프래그먼트 생성
cat > ~/.openprx/config.d/secrets.toml << EOF
api_key = "$ANTHROPIC_API_KEY"

[channels_config.telegram]
bot_token = "$TELEGRAM_BOT_TOKEN"
EOF
```

### `.env` 파일 지원

PRX는 `.env` 파일을 자동으로 로드하지 않습니다. `.env` 파일 지원이 필요하면 다음 접근 방식 중 하나를 사용하세요:

#### systemd 사용

서비스 유닛에 `EnvironmentFile`을 추가합니다:

```ini
[Service]
EnvironmentFile=/opt/prx/.env
ExecStart=/usr/local/bin/prx
```

#### 셸 래퍼 사용

PRX 시작 전에 `.env` 파일을 소싱합니다:

```bash
#!/bin/bash
set -a
source /opt/prx/.env
set +a
exec prx
```

#### direnv 사용

[direnv](https://direnv.net/)를 사용하는 경우 작업 디렉터리에 `.envrc` 파일을 배치합니다:

```bash
# .envrc
export ANTHROPIC_API_KEY="sk-ant-..."
export TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
```

### 보안 권장 사항

- **API 키를 버전 관리에 커밋하지 마세요.** 환경 변수 또는 암호화된 시크릿을 사용하세요.
- PRX의 `[secrets]` 하위 시스템은 `config.toml`의 민감한 필드를 ChaCha20-Poly1305로 암호화합니다. `[secrets] encrypt = true`로 활성화합니다 (기본적으로 활성화).
- PRX와 함께 제공되는 `.dockerignore`는 컨테이너 빌드에서 `.env` 및 `.env.*` 파일을 제외합니다.
- 감사 로그는 API 키와 토큰을 자동으로 수정합니다.
- `OPENPRX_CONFIG_DIR`을 사용하여 공유 디렉터리를 가리킬 때 적절한 파일 권한(`chmod 600 config.toml`)을 확인하세요.
