---
title: 로컬 및 코딩 제공자
---

# 로컬 및 코딩 제공자

---

## Ollama {#ollama}

> Ollama로 LLM을 로컬 또는 셀프 호스팅 인프라에서 실행합니다. 비전, 네이티브 도구 호출, 추론 모델, Ollama Cloud를 통한 선택적 클라우드 라우팅을 지원합니다.

### 사전 요구 사항

- [Ollama](https://ollama.com/)가 로컬에 설치 및 실행 중, **또는**
- 네트워크 접근이 가능한 원격 Ollama 인스턴스

### 빠른 설정

#### 1. Ollama 설치

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# 서버 시작
ollama serve
```

#### 2. 모델 다운로드

```bash
ollama pull qwen3
```

#### 3. 설정

```toml
[default]
provider = "ollama"
model = "qwen3"
```

로컬 사용에는 API 키가 필요하지 않습니다.

#### 4. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

Ollama를 통해 사용 가능한 모든 모델을 사용할 수 있습니다. 인기 있는 선택:

| 모델 | 파라미터 | 비전 | 도구 사용 | 참고 |
|------|---------|------|----------|------|
| `qwen3` | 8B | 아니요 | 예 | 뛰어난 다국어 코딩 모델 |
| `qwen2.5-coder` | 7B | 아니요 | 예 | 코드 전문화 |
| `llama3.1` | 8B/70B/405B | 아니요 | 예 | Meta의 오픈 모델 계열 |
| `mistral-nemo` | 12B | 아니요 | 예 | 효율적인 추론 |
| `deepseek-r1` | 7B/14B/32B | 아니요 | 예 | 추론 모델 |
| `llava` | 7B/13B | 예 | 아니요 | 비전 + 언어 |
| `gemma2` | 9B/27B | 아니요 | 예 | Google의 오픈 모델 |
| `codellama` | 7B/13B/34B | 아니요 | 아니요 | 코드 전문화 Llama |

`ollama list`를 실행하여 설치된 모델을 확인하세요.

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 선택사항 | 원격/클라우드 Ollama 인스턴스용 API 키 |
| `api_url` | string | `http://localhost:11434` | Ollama 서버 기본 URL |
| `model` | string | 필수 | 모델명 (예: `qwen3`, `llama3.1:70b`) |
| `reasoning` | bool | 선택사항 | 추론 모델용 `think` 모드 활성화 |

### 기능

#### 로컬 사용 시 제로 설정

Ollama를 로컬에서 실행할 때 API 키나 특별한 설정이 필요하지 않습니다. PRX는 자동으로 `http://localhost:11434`에 연결합니다.

#### 네이티브 도구 호출

PRX는 Ollama의 네이티브 `/api/chat` 도구 호출 지원을 사용합니다. 도구 정의가 요청 본문에 전송되며 호환 모델 (qwen2.5, llama3.1, mistral-nemo 등)이 구조화된 `tool_calls`를 반환합니다.

PRX는 모델의 특이한 동작도 처리합니다:
- **중첩된 도구 호출**: `{"name": "tool_call", "arguments": {"name": "shell", ...}}`를 자동으로 언래핑
- **접두사가 붙은 이름**: `tool.shell`이 `shell`로 정규화
- **도구 결과 매핑**: 도구 호출 ID가 추적되고 후속 도구 결과 메시지의 `tool_name` 필드에 매핑

#### 비전 지원

비전 지원 모델 (예: LLaVA)은 Ollama의 네이티브 `images` 필드를 통해 이미지를 수신합니다. PRX는 `[IMAGE:...]` 마커에서 base64 이미지 데이터를 자동으로 추출하고 별도의 이미지 항목으로 전송합니다.

#### 추론 모드

추론 모델 (QwQ, DeepSeek-R1 등)의 경우 `think` 파라미터를 활성화합니다:

```toml
[providers.ollama]
reasoning = true
```

이는 요청에 `"think": true`를 전송하여 모델의 내부 추론 과정을 활성화합니다. 모델이 빈 콘텐츠와 함께 `thinking` 필드만 반환하면 PRX는 우아한 폴백 메시지를 제공합니다.

#### 원격 및 클라우드 인스턴스

원격 Ollama 서버에 연결하려면:

```toml
[providers.ollama]
api_url = "https://my-ollama-server.example.com:11434"
api_key = "${OLLAMA_API_KEY}"
```

인증은 비로컬 엔드포인트 (호스트가 `localhost`, `127.0.0.1` 또는 `::1`이 아닌 경우)에서만 전송됩니다.

#### 클라우드 라우팅

모델명에 `:cloud`를 추가하여 원격 Ollama 인스턴스를 통한 라우팅을 강제합니다:

```bash
prx chat --model "qwen3:cloud"
```

클라우드 라우팅 요구 사항:
- 비로컬 `api_url`
- `api_key` 설정

#### 연장된 타임아웃

Ollama 요청은 로컬 하드웨어에서의 잠재적으로 느린 추론을 고려하여 300초 타임아웃을 사용합니다 (클라우드 프로바이더의 120초와 비교).

### 문제 해결

#### "Is Ollama running?"

가장 일반적인 오류입니다. 해결 방법:
- 서버 시작: `ollama serve`
- 포트 접근 가능 여부 확인: `curl http://localhost:11434`
- 사용자 정의 포트를 사용하는 경우 설정에서 `api_url`을 업데이트

#### 모델을 찾을 수 없음

먼저 모델을 다운로드하세요:
```bash
ollama pull qwen3
```

#### 빈 응답

일부 추론 모델은 최종 응답 없이 `thinking` 콘텐츠만 반환할 수 있습니다. 이는 일반적으로 모델이 조기에 중단되었음을 의미합니다. 시도:
- 요청을 다시 전송
- 다른 모델 사용
- 모델이 잘 지원하지 않는 경우 추론 모드 비활성화

#### 도구 호출이 작동하지 않음

모든 Ollama 모델이 도구 호출을 지원하는 것은 아닙니다. 잘 작동하는 것으로 알려진 모델:
- `qwen2.5` / `qwen3`
- `llama3.1`
- `mistral-nemo`
- `command-r`

#### 클라우드 라우팅 오류

- "requested cloud routing, but Ollama endpoint is local": `api_url`을 원격 서버로 설정
- "requested cloud routing, but no API key is configured": `api_key` 또는 `OLLAMA_API_KEY` 설정

---

## OpenAI Codex {#openai-codex}

> GitHub Copilot의 OAuth2 인증 플로우를 사용하는 ChatGPT Responses API를 통해 OpenAI의 Codex 모델에 접근합니다. 추론 기능과 네이티브 도구 호출이 포함된 GPT-5.x Codex 모델에 대한 접근을 제공합니다.

### 사전 요구 사항

- ChatGPT Plus, Team 또는 Enterprise 구독
- 기존 Codex CLI 또는 GitHub Copilot OAuth2 토큰, **또는** `prx auth login` 플로우를 실행할 의향

### 빠른 설정

#### 1. 인증

```bash
prx auth login --provider openai-codex
```

GitHub OAuth 디바이스 플로우를 시작하고 토큰을 `~/.openprx/`에 저장합니다.

#### 2. 설정

```toml
[default]
provider = "openai-codex"
model = "gpt-5.3-codex"
```

#### 3. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

| 모델 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|------|---------|------|----------|------|
| `gpt-5.3-codex` | 128K | 예 | 예 | 최신 Codex 모델, 최고 기능 |
| `gpt-5.2-codex` | 128K | 예 | 예 | 이전 세대 Codex |
| `gpt-5.1-codex` | 128K | 예 | 예 | 안정 Codex 릴리스 |
| `gpt-5.1-codex-mini` | 128K | 예 | 예 | 더 작고 빠른 Codex 변형 |
| `gpt-5-codex` | 128K | 예 | 예 | 1세대 Codex 5 |
| `o3` | 128K | 예 | 예 | OpenAI 추론 모델 |
| `o4-mini` | 128K | 예 | 예 | 더 작은 추론 모델 |

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `model` | string | `gpt-5.3-codex` | 사용할 기본 Codex 모델 |

설정에 API 키가 필요하지 않습니다. 인증은 `~/.openprx/`에 저장된 OAuth 플로우를 통해 처리됩니다.

### 기능

#### Responses API

Chat Completions API를 사용하는 표준 OpenAI 프로바이더와 달리 Codex 프로바이더는 더 새로운 Responses API (`/codex/responses`)를 사용하며 다음을 지원합니다:

- 실시간 델타 텍스트 이벤트가 포함된 SSE 스트리밍
- 도구 사용을 위한 구조화된 `function_call` 출력 항목
- 추론 노력 제어 (`minimal` / `low` / `medium` / `high` / `xhigh`)
- 응답 메타데이터의 추론 요약

#### 자동 추론 노력

PRX는 모델에 따라 추론 노력을 자동으로 조정합니다:

| 모델 | `minimal` | `xhigh` |
|------|-----------|---------|
| `gpt-5.2-codex` / `gpt-5.3-codex` | `low`로 클램핑 | 허용 |
| `gpt-5.1` | 허용 | `high`로 클램핑 |
| `gpt-5.1-codex-mini` | `medium`으로 클램핑 | `high`로 클램핑 |

`ZEROCLAW_CODEX_REASONING_EFFORT` 환경 변수로 재정의합니다.

#### 네이티브 도구 호출

도구 정의는 `type: "function"`, `name`, `description`, `parameters`가 포함된 Responses API 포맷으로 전송됩니다. 점이 포함된 도구명 (예: `email.execute`)은 자동으로 밑줄 (`email_execute`)로 치환되며 결과에서 원래 이름을 복원하는 역매핑이 적용됩니다.

#### OAuth2 토큰 관리

PRX는 전체 OAuth2 생명주기를 관리합니다:

1. **로그인**: `prx auth login --provider openai-codex`로 디바이스 코드 플로우 시작
2. **토큰 저장**: 토큰이 `~/.openprx/`에 암호화되어 저장
3. **자동 갱신**: 만료된 액세스 토큰이 저장된 리프레시 토큰으로 자동 갱신
4. **Codex CLI 가져오기**: 기존 Codex CLI 설치가 있으면 PRX가 토큰을 자동으로 가져올 수 있음

#### 스트림 처리

프로바이더는 다음을 지원하는 SSE 스트림을 처리합니다:
- 유휴 타임아웃 (기본 45초, `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS`로 설정 가능)
- 최대 응답 크기 (4 MB)
- `[DONE]` 마커와 터미널 응답 이벤트의 우아한 처리
- 자동 콘텐츠 타입 감지 (SSE vs JSON)

### 환경 변수

| 변수 | 설명 |
|------|------|
| `ZEROCLAW_CODEX_REASONING_EFFORT` | 추론 노력 재정의 (`minimal` / `low` / `medium` / `high` / `xhigh`) |
| `ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS` | 스트림 유휴 타임아웃 (초, 기본값: 45, 최소: 5) |

### 문제 해결

#### "OpenAI Codex auth profile not found"

`prx auth login --provider openai-codex`를 실행하여 인증하세요. ChatGPT 구독이 필요합니다.

#### "OpenAI Codex account id not found"

JWT 토큰에 계정 ID가 포함되어 있지 않습니다. `prx auth login --provider openai-codex`로 다시 인증하세요.

#### 스트림 타임아웃 오류

`provider_response_timeout kind=stream_idle_timeout`이 표시되면 모델 응답이 너무 오래 걸리는 것입니다. 옵션:
- 타임아웃 증가: `export ZEROCLAW_CODEX_STREAM_IDLE_TIMEOUT_SECS=120`
- `gpt-5.1-codex-mini`와 같은 더 빠른 모델 사용

#### "payload_too_large" 오류

응답이 4 MB를 초과했습니다. 이는 일반적으로 비정상적으로 큰 모델 응답을 나타냅니다. 요청을 더 작은 부분으로 나누어 보세요.

---

## GitHub Copilot {#github-copilot}

> 자동 OAuth 디바이스 플로우 인증과 토큰 관리가 지원되는 Copilot API를 통해 GitHub Copilot Chat 모델에 접근합니다.

### 사전 요구 사항

- 활성 **Copilot Individual**, **Copilot Business** 또는 **Copilot Enterprise** 구독이 있는 GitHub 계정
- 선택적으로 GitHub 개인 액세스 토큰 (그렇지 않으면 대화형 디바이스 플로우 로그인 사용)

### 빠른 설정

#### 1. 인증

첫 사용 시 PRX는 GitHub의 디바이스 코드 플로우를 통해 인증하도록 안내합니다:

```
GitHub Copilot authentication is required.
Visit: https://github.com/login/device
Code: XXXX-XXXX
Waiting for authorization...
```

또는 GitHub 토큰을 직접 제공합니다:

```bash
export GITHUB_TOKEN="ghp_..."
```

#### 2. 설정

```toml
[default]
provider = "copilot"
model = "gpt-4o"
```

#### 3. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

GitHub Copilot은 선별된 모델 세트에 대한 접근을 제공합니다. 사용 가능한 모델은 Copilot 구독 티어에 따라 다릅니다:

| 모델 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|------|---------|------|----------|------|
| `gpt-4o` | 128K | 예 | 예 | 기본 Copilot 모델 |
| `gpt-4o-mini` | 128K | 예 | 예 | 더 빠르고 비용 효율적 |
| `claude-sonnet-4` | 200K | 예 | 예 | Copilot Enterprise에서 사용 가능 |
| `o3-mini` | 128K | 아니요 | 예 | 추론 모델 |

모델 가용성은 GitHub Copilot 플랜과 GitHub의 현재 모델 제공에 따라 다를 수 있습니다.

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 선택사항 | GitHub 개인 액세스 토큰 (`ghp_...` 또는 `gho_...`) |
| `model` | string | `gpt-4o` | 사용할 기본 모델 |

### 기능

#### 제로 설정 인증

Copilot 프로바이더는 VS Code의 Copilot 확장과 동일한 OAuth 디바이스 코드 플로우를 구현합니다:

1. **디바이스 코드 요청**: PRX가 GitHub에 디바이스 코드를 요청
2. **사용자 인증**: `github.com/login/device`를 방문하여 코드 입력
3. **토큰 교환**: GitHub OAuth 토큰이 단기 Copilot API 키로 교환
4. **자동 캐싱**: 토큰이 보안 파일 권한 (0600)으로 `~/.openprx/copilot/`에 캐시됨
5. **자동 갱신**: 만료된 Copilot API 키는 재인증 없이 자동으로 다시 교환됨

#### 보안 토큰 저장

토큰은 엄격한 보안으로 저장됩니다:
- 디렉터리: `~/.openprx/copilot/` (0700 권한)
- 파일: `access-token`과 `api-key.json` (0600 권한)
- 비 Unix 플랫폼에서는 표준 파일 생성이 사용됩니다

#### 동적 API 엔드포인트

Copilot API 키 응답에는 실제 API 엔드포인트를 지정하는 `endpoints.api` 필드가 포함됩니다. PRX는 이를 준수하며, 엔드포인트가 지정되지 않은 경우 `https://api.githubcopilot.com`으로 폴백합니다.

#### 네이티브 도구 호출

도구는 Copilot Chat Completions API (`/chat/completions`)를 통해 OpenAI 호환 포맷으로 전송됩니다. 프로바이더는 자동 도구 선택을 위한 `tool_choice: "auto"`를 지원합니다.

#### 에디터 헤더

요청에는 표준 Copilot 에디터 식별 헤더가 포함됩니다:
- `Editor-Version: vscode/1.85.1`
- `Editor-Plugin-Version: copilot/1.155.0`
- `User-Agent: GithubCopilot/1.155.0`

### 문제 해결

#### "Failed to get Copilot API key (401/403)"

GitHub OAuth 토큰이 만료되었거나 Copilot 구독이 비활성 상태일 수 있습니다:
- GitHub 계정에 활성 Copilot 구독이 있는지 확인하세요
- PRX는 401/403 시 캐시된 액세스 토큰을 자동으로 지우고 디바이스 플로우 로그인을 다시 안내합니다

#### "Timed out waiting for GitHub authorization"

디바이스 코드 플로우에는 15분 타임아웃이 있습니다. 만료되면:
- PRX 명령을 다시 실행하여 새 코드를 받으세요
- 올바른 URL을 방문하고 표시된 코드를 정확히 입력했는지 확인하세요

#### "GitHub device authorization expired"

디바이스 코드가 만료되었습니다. 명령을 다시 시도하면 새 인증 플로우가 시작됩니다.

#### 모델을 사용할 수 없음

사용 가능한 모델은 Copilot 구독 티어에 따라 다릅니다:
- **Copilot Individual**: GPT-4o, GPT-4o-mini
- **Copilot Business/Enterprise**: Claude 등 추가 모델 포함 가능

[github.com/settings/copilot](https://github.com/settings/copilot)에서 구독을 확인하세요.

#### 레이트 리밋

GitHub Copilot은 OpenAI와 별개의 자체 레이트 리밋이 있습니다. 레이트 리밋이 발생하면 PRX 설정에서 `fallback_providers`를 사용하여 다른 프로바이더로 폴백하는 것을 고려하세요.

---

## Custom Compatible {#custom-compatible}

> PRX를 OpenAI Chat Completions 포맷을 따르는 모든 LLM API에 연결합니다. LiteLLM, vLLM, Groq, Mistral, xAI, Venice, Vercel AI, Cloudflare AI, HuggingFace Inference 및 기타 OpenAI 호환 서비스와 호환됩니다.

### 사전 요구 사항

- OpenAI Chat Completions 포맷 (`/v1/chat/completions` 또는 `/chat/completions`)을 구현하는 실행 중인 LLM API
- API 키 (서비스에서 요구하는 경우)

### 빠른 설정

#### 1. 엔드포인트 확인

API의 기본 URL과 인증 방법을 확인합니다. 예시:

- Groq: `https://api.groq.com/openai/v1`
- Mistral: `https://api.mistral.ai/v1`
- xAI: `https://api.x.ai/v1`
- 로컬 vLLM: `http://localhost:8000/v1`
- LiteLLM 프록시: `http://localhost:4000`

#### 2. 설정

```toml
[default]
provider = "compatible"
model = "your-model-name"

[providers.compatible]
api_key = "${YOUR_API_KEY}"
api_url = "https://api.your-provider.com/v1"
```

#### 3. 확인

```bash
prx doctor models
```

### 내장 호환 프로바이더

PRX에는 인기 있는 OpenAI 호환 서비스에 대한 사전 설정된 별칭이 포함되어 있습니다:

| 프로바이더명 | 별칭 | 기본 URL | 인증 방식 |
|------------|------|---------|----------|
| Venice | `venice` | `https://api.venice.ai` | Bearer |
| Vercel AI | `vercel`, `vercel-ai` | `https://api.vercel.ai` | Bearer |
| Cloudflare AI | `cloudflare`, `cloudflare-ai` | `https://gateway.ai.cloudflare.com/v1` | Bearer |
| Groq | `groq` | `https://api.groq.com/openai/v1` | Bearer |
| Mistral | `mistral` | `https://api.mistral.ai/v1` | Bearer |
| xAI | `xai`, `grok` | `https://api.x.ai/v1` | Bearer |
| Qianfan | `qianfan`, `baidu` | `https://aip.baidubce.com` | Bearer |
| Synthetic | `synthetic` | `https://api.synthetic.com` | Bearer |
| OpenCode Zen | `opencode`, `opencode-zen` | `https://opencode.ai/zen/v1` | Bearer |
| LiteLLM | `litellm`, `lite-llm` | 설정 가능 | Bearer |
| vLLM | `vllm`, `v-llm` | 설정 가능 | Bearer |
| HuggingFace | `huggingface`, `hf` | 설정 가능 | Bearer |

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 선택사항 | API 인증 키 |
| `api_url` | string | 필수 | API 엔드포인트의 기본 URL |
| `model` | string | 필수 | 사용할 모델명/ID |
| `auth_style` | string | `"bearer"` | 인증 헤더 스타일 (아래 참조) |

#### 인증 스타일

| 스타일 | 헤더 포맷 | 사용처 |
|--------|----------|--------|
| `bearer` | `Authorization: Bearer <key>` | 대부분의 프로바이더 (기본값) |
| `x-api-key` | `x-api-key: <key>` | 일부 중국 프로바이더 |
| `custom` | 사용자 정의 헤더명 | 특수한 경우 |

### 기능

#### 자동 엔드포인트 감지

PRX는 기본 URL에 `/chat/completions`를 자동으로 추가합니다. 엔드포인트 경로를 포함할 필요가 없습니다:

```toml
# 올바름 - PRX가 /chat/completions를 추가
api_url = "https://api.groq.com/openai/v1"

# 역시 올바름 - 명시적 경로도 작동
api_url = "https://api.groq.com/openai/v1/chat/completions"
```

#### Responses API 폴백

OpenAI의 최신 Responses API를 지원하는 프로바이더의 경우 `/v1/chat/completions`가 404를 반환하면 PRX는 `/v1/responses`로 폴백할 수 있습니다. 기본적으로 활성화되어 있지만 지원하지 않는 프로바이더 (예: GLM/Zhipu)에 대해서는 비활성화할 수 있습니다.

#### 네이티브 도구 호출

도구는 OpenAI의 표준 function-calling 포맷으로 전송됩니다:

```json
{
  "type": "function",
  "function": {
    "name": "tool_name",
    "description": "Tool description",
    "parameters": { "type": "object", "properties": {...} }
  }
}
```

프로바이더는 자동 도구 선택을 위한 `tool_choice: "auto"`를 지원하고 구조화된 `tool_calls` 응답을 올바르게 역직렬화합니다.

#### 비전 지원

비전 지원 모델의 경우 메시지에 `[IMAGE:data:image/png;base64,...]` 마커로 포함된 이미지는 `image_url` 콘텐츠 블록이 포함된 OpenAI 비전 포맷으로 자동 변환됩니다.

#### 스트리밍 지원

호환 프로바이더는 실시간 토큰 전달을 위한 SSE 스트리밍을 지원합니다. 스트림 이벤트는 다음을 지원하며 점진적으로 파싱됩니다:
- `delta.content` 텍스트 청크
- 점진적 도구 호출 구성을 위한 `delta.tool_calls`
- `[DONE]` 마커 감지
- 우아한 타임아웃 처리

#### 시스템 메시지 병합

일부 프로바이더 (예: MiniMax)는 `role: system` 메시지를 거부합니다. PRX는 시스템 메시지 내용을 첫 번째 사용자 메시지에 자동으로 병합할 수 있습니다. 이는 알려진 비호환 프로바이더에 대해 기본적으로 활성화됩니다.

#### HTTP/1.1 강제 모드

일부 프로바이더 (특히 DashScope/Qwen)는 HTTP/2 대신 HTTP/1.1을 요구합니다. PRX는 이러한 엔드포인트를 자동으로 감지하고 연결 안정성을 위해 HTTP/1.1을 강제합니다.

#### 추론 콘텐츠 폴백

`content` 대신 `reasoning_content`로 출력을 반환하는 추론 모델의 경우 PRX는 자동으로 추론 텍스트를 추출하도록 폴백합니다.

### 고급 설정

#### 로컬 LLM 서버 (vLLM, llama.cpp 등)

```toml
[default]
provider = "compatible"
model = "meta-llama/Llama-3.1-8B-Instruct"

[providers.compatible]
api_url = "http://localhost:8000/v1"
# 로컬 서버에는 api_key가 필요하지 않음
```

#### LiteLLM 프록시

```toml
[default]
provider = "litellm"
model = "gpt-4o"

[providers.litellm]
api_key = "${LITELLM_API_KEY}"
api_url = "http://localhost:4000"
```

#### 다중 사용자 정의 프로바이더

모델 라우터를 사용하여 여러 호환 프로바이더를 설정합니다:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[[model_routes]]
pattern = "groq/*"
provider = "compatible"
api_url = "https://api.groq.com/openai/v1"
api_key = "${GROQ_API_KEY}"

[[model_routes]]
pattern = "mistral/*"
provider = "compatible"
api_url = "https://api.mistral.ai/v1"
api_key = "${MISTRAL_API_KEY}"
```

### 문제 해결

#### 연결 거부

API 엔드포인트에 접근 가능한지 확인하세요:
```bash
curl -v https://api.your-provider.com/v1/models
```

#### 401 Unauthorized

- API 키가 올바른지 확인합니다
- 인증 스타일이 프로바이더와 일치하는지 확인합니다 (Bearer vs x-api-key)
- 일부 프로바이더는 추가 헤더가 필요합니다; 사용 가능한 경우 명명된 프로바이더 별칭을 사용하세요

#### "role: system" 거부됨

프로바이더가 시스템 메시지를 지원하지 않는 경우 PRX는 알려진 프로바이더에 대해 자동으로 처리합니다. 사용자 정의 엔드포인트의 경우 프로바이더 제한 사항입니다. 해결 방법: 시스템 지시사항을 첫 번째 사용자 메시지에 포함합니다.

#### 스트리밍이 작동하지 않음

모든 OpenAI 호환 API가 스트리밍을 지원하는 것은 아닙니다. 스트리밍이 실패하면 PRX는 자동으로 비스트리밍 모드로 폴백합니다.

#### 모델을 찾을 수 없음

프로바이더가 기대하는 정확한 모델명/ID를 확인하세요. 다른 프로바이더는 다른 명명 규칙을 사용합니다:
- Groq: `llama-3.3-70b-versatile`
- Mistral: `mistral-large-latest`
- xAI: `grok-2`

올바른 모델 식별자에 대해 프로바이더 문서를 확인하세요.
