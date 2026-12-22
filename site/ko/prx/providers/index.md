---
title: LLM 프로바이더
description: 기능 매트릭스, 설정, 폴백 체인, 라우팅을 포함한 PRX가 지원하는 9개 이상의 LLM 프로바이더 개요입니다.
---
# LLM 프로바이더

PRX는 **프로바이더**를 통해 대규모 언어 모델에 연결합니다 -- `Provider` 트레이트를 구현하는 플러그 가능한 백엔드입니다. 각 프로바이더는 특정 LLM API에 대한 인증, 요청 포맷팅, 스트리밍, 오류 분류를 처리합니다.

PRX는 9개의 내장 프로바이더, 서드파티 서비스를 위한 OpenAI 호환 엔드포인트, 폴백 체인 및 지능형 라우팅 인프라를 제공합니다.

## 기능 매트릭스

| 프로바이더 | 주요 모델 | 스트리밍 | 비전 | 도구 사용 | OAuth | 셀프 호스팅 |
|-----------|----------|---------|------|----------|-------|------------|
| [Anthropic](#anthropic) | Claude Opus 4, Claude Sonnet 4 | 예 | 예 | 예 | 예 (Claude Code) | 아니요 |
| [OpenAI](#openai) | GPT-4o, o1, o3 | 예 | 예 | 예 | 아니요 | 아니요 |
| [Google Gemini](#google-gemini) | Gemini 2.0 Flash, Gemini 1.5 Pro | 예 | 예 | 예 | 예 (Gemini CLI) | 아니요 |
| [OpenAI Codex](/ko/prx/providers/local-and-coding#openai-codex) | Codex 모델 | 예 | 아니요 | 예 | 예 | 아니요 |
| [GitHub Copilot](/ko/prx/providers/local-and-coding#github-copilot) | Copilot Chat 모델 | 예 | 아니요 | 예 | 예 (Device Flow) | 아니요 |
| [Ollama](/ko/prx/providers/local-and-coding#ollama) | Llama 3, Mistral, Qwen, 모든 GGUF | 예 | 모델에 따라 다름 | 예 | 아니요 | 예 |
| [AWS Bedrock](#aws-bedrock) | Claude, Titan, Llama | 예 | 모델에 따라 다름 | 모델에 따라 다름 | AWS IAM | 아니요 |
| [GLM](#glm) | GLM-4, Zhipu, Minimax, Moonshot, Qwen, Z.AI | 예 | 모델에 따라 다름 | 모델에 따라 다름 | 예 (Minimax/Qwen) | 아니요 |
| [OpenRouter](#openrouter) | 여러 벤더의 200+ 모델 | 예 | 모델에 따라 다름 | 모델에 따라 다름 | 아니요 | 아니요 |
| [Custom Compatible](/ko/prx/providers/local-and-coding#custom-compatible) | 모든 OpenAI 호환 API | 예 | 엔드포인트에 따라 다름 | 엔드포인트에 따라 다름 | 아니요 | 예 |

## 빠른 설정

프로바이더는 `~/.config/prx/config.toml` (또는 `~/.prx/config.toml`)에서 설정합니다. 최소한 기본 프로바이더를 설정하고 API 키를 제공합니다:

```toml
# 기본 프로바이더 및 모델 선택
default_provider = "anthropic"
default_model = "anthropic/claude-sonnet-4-6"
default_temperature = 0.7

# API 키 (ANTHROPIC_API_KEY 환경 변수로도 설정 가능)
api_key = "sk-ant-..."
```

Ollama와 같은 셀프 호스팅 프로바이더의 경우 엔드포인트를 지정합니다:

```toml
default_provider = "ollama"
default_model = "llama3:70b"
api_url = "http://localhost:11434"
```

각 프로바이더는 다음 순서로 API 키를 확인합니다:

1. `config.toml`의 `api_key` 필드
2. 프로바이더별 환경 변수 (예: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`)
3. 일반 `API_KEY` 환경 변수

지원되는 변수의 전체 목록은 [환경 변수](/ko/prx/config/#environment)를 참조하세요.

## ReliableProvider를 사용한 폴백 체인

PRX는 프로바이더 호출을 다음을 제공하는 `ReliableProvider` 레이어로 래핑합니다:

- **자동 재시도** -- 일시적 실패 (5xx, 429 레이트 리밋, 네트워크 타임아웃)에 대한 지수 백오프
- **폴백 체인** -- 주 프로바이더가 실패하면 체인의 다음 프로바이더로 요청이 자동 라우팅
- **재시도 불가 오류 감지** -- 유효하지 않은 API 키 (401/403)와 알 수 없는 모델 (404)과 같은 클라이언트 오류는 재시도를 낭비하지 않고 빠르게 실패

`[reliability]` 섹션에서 안정성을 설정합니다:

```toml
[reliability]
max_retries = 3
fallback_providers = ["openai", "gemini"]
```

주 프로바이더 (예: Anthropic)가 일시적 오류를 반환하면 PRX는 백오프와 함께 최대 `max_retries`번까지 재시도합니다. 모든 재시도가 소진되면 첫 번째 폴백 프로바이더로 넘어갑니다. 폴백 체인은 성공적인 응답이 있거나 모든 프로바이더가 소진될 때까지 계속됩니다.

### 오류 분류

ReliableProvider는 오류를 두 가지 범주로 분류합니다:

- **재시도 가능**: HTTP 5xx, 429 (레이트 리밋), 408 (타임아웃), 네트워크 오류
- **재시도 불가**: HTTP 4xx (429/408 제외), 유효하지 않은 API 키, 알 수 없는 모델, 잘못된 응답

재시도 불가 오류는 재시도를 건너뛰고 즉시 다음 프로바이더로 넘어가 낭비되는 지연을 방지합니다.

## 라우터 통합

고급 다중 모델 설정의 경우 PRX는 다음을 기반으로 요청별로 최적의 프로바이더와 모델을 선택하는 휴리스틱 LLM 라우터를 지원합니다:

- **기능 점수** -- 쿼리 복잡도를 모델 강점에 매칭
- **Elo 레이팅** -- 시간 경과에 따른 모델 성능 추적
- **비용 최적화** -- 간단한 쿼리에 저렴한 모델 선호
- **지연 시간 가중치** -- 응답 시간 고려
- **KNN 시맨틱 라우팅** -- 유사성 기반 라우팅을 위한 과거 쿼리 임베딩 사용
- **Automix 에스컬레이션** -- 저렴한 모델로 시작하고 신뢰도가 낮으면 프리미엄 모델로 에스컬레이션

```toml
[router]
enabled = true
knn_enabled = true

[router.automix]
enabled = true
confidence_threshold = 0.7
premium_model_id = "anthropic/claude-sonnet-4-6"
```

전체 세부 정보는 [라우터 설정](/ko/prx/router/)을 참조하세요.

## 프로바이더 페이지

- [Anthropic (Claude)](#anthropic)
- [OpenAI](#openai)
- [Google Gemini](#google-gemini)
- [OpenAI Codex](/ko/prx/providers/local-and-coding#openai-codex)
- [GitHub Copilot](/ko/prx/providers/local-and-coding#github-copilot)
- [Ollama](/ko/prx/providers/local-and-coding#ollama)
- [AWS Bedrock](#aws-bedrock)
- [GLM (Zhipu / Minimax / Moonshot / Qwen / Z.AI)](#glm)
- [OpenRouter](#openrouter)
- [Custom Compatible 엔드포인트](/ko/prx/providers/local-and-coding#custom-compatible)

---

## Anthropic {#anthropic}

> 네이티브 도구 사용, 비전, 프롬프트 캐싱, OAuth 토큰 자동 갱신이 지원되는 Anthropic Messages API를 통해 Claude 모델 (Opus, Sonnet, Haiku)에 접근합니다.

### 사전 요구 사항

- [console.anthropic.com](https://console.anthropic.com/)에서 발급받은 Anthropic API 키, **또는**
- Claude Code OAuth 토큰 (`~/.claude/.credentials.json`에서 자동 감지)

### 빠른 설정

#### 1. API 키 발급

1. [console.anthropic.com](https://console.anthropic.com/)에서 가입합니다
2. 대시보드에서 **API Keys**로 이동합니다
3. **Create Key**를 클릭하고 키를 복사합니다 (`sk-ant-`로 시작)

#### 2. 설정

```toml
[default]
provider = "anthropic"
model = "claude-sonnet-4-20250514"

[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
```

또는 환경 변수를 설정합니다:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

#### 3. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

| 모델 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|------|---------|------|----------|------|
| `claude-opus-4-20250514` | 200K | 예 | 예 | 가장 강력한 모델, 복잡한 추론에 최적 |
| `claude-sonnet-4-20250514` | 200K | 예 | 예 | 속도와 기능의 최적 균형 |
| `claude-haiku-3-5-20241022` | 200K | 예 | 예 | 가장 빠르고 비용 효율적 |
| `claude-sonnet-4-6` | 200K | 예 | 예 | 최신 Sonnet 릴리스 |
| `claude-opus-4-6` | 200K | 예 | 예 | 최신 Opus 릴리스 |

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 필수 | Anthropic API 키 (`sk-ant-...`) 또는 OAuth 토큰 |
| `api_url` | string | `https://api.anthropic.com` | 사용자 정의 API 기본 URL (프록시용) |
| `model` | string | `claude-sonnet-4-20250514` | 사용할 기본 모델 |

### 기능

#### 네이티브 도구 호출

PRX는 Anthropic의 네이티브 포맷으로 `input_schema`와 함께 도구 정의를 전송하여 손실이 있는 OpenAI-Anthropic 포맷 변환을 방지합니다. 도구 결과는 `tool_result` 콘텐츠 블록으로 올바르게 래핑됩니다.

#### 비전 (이미지 분석)

메시지에 `[IMAGE:data:image/png;base64,...]` 마커로 포함된 이미지는 올바른 `media_type`과 `source_type` 필드를 가진 Anthropic 네이티브 `image` 콘텐츠 블록으로 자동 변환됩니다. 최대 20 MB까지의 이미지가 지원됩니다 (이 크기를 초과하는 페이로드에 대해 경고가 로그됩니다).

#### 프롬프트 캐싱

PRX는 비용과 지연 시간을 줄이기 위해 Anthropic의 임시 프롬프트 캐싱을 자동으로 적용합니다:

- ~1024 토큰 (3 KB) 이상의 **시스템 프롬프트**는 `cache_control` 블록을 받습니다
- 4개 이상의 비시스템 메시지가 있는 **대화**에서 마지막 메시지가 캐시됩니다
- **도구 정의**의 마지막 도구에 `cache_control: ephemeral`이 표시됩니다

설정이 필요 없으며 캐싱은 투명하게 적용됩니다.

#### OAuth 토큰 자동 갱신

Claude Code 자격 증명을 사용할 때 PRX는 자동으로:

1. `~/.claude/.credentials.json`에서 캐시된 OAuth 토큰을 감지합니다
2. 만료 90초 전에 선제적으로 토큰을 갱신합니다
3. 401 응답 시 새 토큰으로 재시도합니다
4. 갱신된 자격 증명을 디스크에 다시 저장합니다

이를 통해 `prx`는 추가 설정 없이 기존 Claude Code 로그인을 활용할 수 있습니다.

#### Claude Code 통합

PRX는 다음을 Anthropic 인증 소스로 인식합니다:

| 소스 | 감지 |
|------|------|
| 직접 API 키 | `sk-ant-api-...` 접두사, `x-api-key` 헤더로 전송 |
| OAuth 설정 토큰 | `sk-ant-oat01-...` 접두사, `anthropic-beta` 헤더와 함께 `Authorization: Bearer`로 전송 |
| Claude Code 캐시된 자격 증명 | `~/.claude/.credentials.json`의 `access_token` + `refresh_token` |
| 환경 변수 | `ANTHROPIC_API_KEY` |

#### 사용자 정의 기본 URL

프록시나 대체 엔드포인트를 통해 라우팅하려면:

```toml
[providers.anthropic]
api_key = "${ANTHROPIC_API_KEY}"
api_url = "https://my-proxy.example.com"
```

### 프로바이더 별칭

다음 이름은 모두 Anthropic 프로바이더로 해석됩니다:

- `anthropic`
- `claude-code`
- `claude-cli`

### 문제 해결

#### "Anthropic credentials not set"

PRX가 인증 정보를 찾지 못했습니다. 다음 중 하나가 설정되어 있는지 확인하세요:

1. `ANTHROPIC_API_KEY` 환경 변수
2. `[providers.anthropic]` 아래 `config.toml`의 `api_key`
3. Claude Code에서 생성된 유효한 `~/.claude/.credentials.json`

#### 401 Unauthorized

- **API 키**: `sk-ant-api-`로 시작하고 만료되지 않았는지 확인합니다
- **OAuth 토큰**: `prx auth login --provider anthropic`을 실행하여 다시 인증하거나, Claude Code를 재시작하여 토큰을 갱신합니다
- **프록시 문제**: 사용자 정의 `api_url`을 사용하는 경우 프록시가 `x-api-key` 또는 `Authorization` 헤더를 올바르게 전달하는지 확인합니다

#### 이미지 페이로드 크기 초과

Anthropic은 base64로 인코딩된 이미지를 20 MB 미만으로 권장합니다. 전송 전에 큰 이미지를 리사이즈하거나 압축하세요.

#### 프롬프트 캐싱이 작동하지 않음

캐싱은 자동이지만 다음이 필요합니다:
- 시스템 프롬프트 > 3 KB (시스템 수준 캐싱 트리거)
- 4개 이상의 비시스템 메시지 (대화 캐싱 트리거)
- API 버전 `2023-06-01` (PRX가 자동으로 설정)

---

## OpenAI {#openai}

> 네이티브 함수 호출, 비전, 추론 모델 지원이 포함된 OpenAI Chat Completions API를 통해 GPT 모델에 접근합니다.

### 사전 요구 사항

- [platform.openai.com](https://platform.openai.com/)에서 발급받은 OpenAI API 키

### 빠른 설정

#### 1. API 키 발급

1. [platform.openai.com](https://platform.openai.com/)에서 가입합니다
2. 왼쪽 사이드바에서 **API Keys**로 이동합니다
3. **Create new secret key**를 클릭하고 복사합니다 (`sk-`로 시작)

#### 2. 설정

```toml
[default]
provider = "openai"
model = "gpt-4o"

[providers.openai]
api_key = "${OPENAI_API_KEY}"
```

또는 환경 변수를 설정합니다:

```bash
export OPENAI_API_KEY="sk-..."
```

#### 3. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

| 모델 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|------|---------|------|----------|------|
| `gpt-4o` | 128K | 예 | 예 | 최고의 범용 모델 |
| `gpt-4o-mini` | 128K | 예 | 예 | 더 작고 빠르며 저렴 |
| `gpt-4-turbo` | 128K | 예 | 예 | 이전 세대 플래그십 |
| `o3` | 128K | 예 | 예 | 추론 모델 |
| `o4-mini` | 128K | 예 | 예 | 더 작은 추론 모델 |
| `gpt-4` | 8K | 아니요 | 예 | 오리지널 GPT-4 |

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 필수 | OpenAI API 키 (`sk-...`) |
| `api_url` | string | `https://api.openai.com/v1` | 사용자 정의 API 기본 URL |
| `model` | string | `gpt-4o` | 사용할 기본 모델 |

### 기능

#### 네이티브 함수 호출

PRX는 OpenAI의 네이티브 `function` 포맷으로 도구를 전송합니다. 도구 정의에는 `name`, `description`, `parameters` (JSON Schema)가 포함됩니다. 프로바이더는 자동 도구 선택을 위한 `tool_choice: "auto"`를 지원합니다.

#### 비전

비전 지원 모델 (GPT-4o, GPT-4o-mini)은 대화에 포함된 이미지를 분석할 수 있습니다. 이미지는 표준 메시지 포맷을 통해 인라인으로 전송됩니다.

#### 추론 모델 지원

추론 모델 (o1, o3, o4-mini)의 경우 PRX는 `reasoning_content` 폴백을 자동으로 처리합니다. 모델이 `content` 대신 `reasoning_content`로 출력을 반환하면 PRX는 추론 텍스트를 투명하게 추출합니다.

#### 다중 턴 대화

전체 대화 기록이 보존되어 API에 전송됩니다. 시스템 프롬프트, 사용자 메시지, 어시스턴트 응답, 도구 호출/결과 쌍이 OpenAI의 네이티브 구조화 포맷으로 포함됩니다.

#### 사용자 정의 기본 URL

프록시, Azure OpenAI 또는 OpenAI 호환 엔드포인트를 사용하려면:

```toml
[providers.openai]
api_key = "${OPENAI_API_KEY}"
api_url = "https://my-proxy.example.com/v1"
```

#### 연결 워밍업

시작 시 PRX는 경량 `GET /models` 요청을 보내 TLS 및 HTTP/2 연결 풀을 수립하여 첫 번째 실제 요청의 지연 시간을 줄입니다.

### 문제 해결

#### "OpenAI API key not set"

`OPENAI_API_KEY` 환경 변수를 설정하거나 `config.toml`의 `[providers.openai]`에 `api_key`를 추가하세요.

#### 429 Rate Limit

OpenAI는 분당 토큰 및 요청 제한을 적용합니다. 해결 방법:
- 대기 후 재시도 (PRX는 reliable provider 래퍼로 이를 자동 처리)
- 더 높은 레이트 리밋을 위해 OpenAI 플랜 업그레이드
- 레이트 리밋 중 다른 프로바이더로 폴백하기 위해 `fallback_providers` 사용

#### 추론 모델의 빈 응답

o1/o3/o4-mini를 사용할 때 빈 응답을 받는 경우 이는 모델의 출력이 전적으로 `reasoning_content`에 있을 때 예상되는 동작입니다. PRX는 `content`가 비어 있으면 자동으로 `reasoning_content`로 폴백합니다.

---

## Google Gemini {#google-gemini}

> API 키, Gemini CLI OAuth 토큰, 최대 2M 토큰의 긴 컨텍스트 윈도우를 지원하는 Google Generative Language API를 통해 Gemini 모델에 접근합니다.

### 사전 요구 사항

- [aistudio.google.com](https://aistudio.google.com/app/apikey)에서 발급받은 Google AI Studio API 키, **또는**
- Gemini CLI 설치 및 인증 (`gemini` 명령), **또는**
- `GEMINI_API_KEY` 또는 `GOOGLE_API_KEY` 환경 변수

### 빠른 설정

#### 1. API 키 발급

**옵션 A: API 키 (대부분의 사용자에게 권장)**

1. [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)를 방문합니다
2. **Create API key**를 클릭합니다
3. 키를 복사합니다

**옵션 B: Gemini CLI (기존 사용자를 위한 제로 설정)**

이미 Gemini CLI를 사용하고 있다면 PRX가 `~/.gemini/oauth_creds.json`에서 OAuth 토큰을 자동으로 감지합니다. 추가 설정이 필요 없습니다.

#### 2. 설정

```toml
[default]
provider = "gemini"
model = "gemini-2.5-flash"

[providers.gemini]
api_key = "${GEMINI_API_KEY}"
```

또는 환경 변수를 설정합니다:

```bash
export GEMINI_API_KEY="AIza..."
```

#### 3. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

| 모델 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|------|---------|------|----------|------|
| `gemini-2.5-pro` | 1M | 예 | 예 | 가장 강력한 Gemini 모델 |
| `gemini-2.5-flash` | 1M | 예 | 예 | 빠르고 비용 효율적 |
| `gemini-2.0-flash` | 1M | 예 | 예 | 이전 세대 flash |
| `gemini-1.5-pro` | 2M | 예 | 예 | 가장 긴 컨텍스트 윈도우 |
| `gemini-1.5-flash` | 1M | 예 | 예 | 이전 세대 |

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 선택사항 | Google AI API 키 (`AIza...`) |
| `model` | string | `gemini-2.5-flash` | 사용할 기본 모델 |

### 기능

#### 다중 인증 방법

PRX는 다음 우선순위로 Gemini 자격 증명을 확인합니다:

| 우선순위 | 소스 | 작동 방식 |
|---------|------|----------|
| 1 | 설정의 명시적 API 키 | 공개 API에 `?key=` 쿼리 파라미터로 전송 |
| 2 | `GEMINI_API_KEY` 환경 변수 | 위와 동일 |
| 3 | `GOOGLE_API_KEY` 환경 변수 | 위와 동일 |
| 4 | Gemini CLI OAuth 토큰 | 내부 Code Assist API에 `Authorization: Bearer`로 전송 |

#### Gemini CLI OAuth 통합

Gemini CLI (`gemini` 명령)로 인증한 경우 PRX는 자동으로:

1. `~/.gemini/oauth_creds.json`을 읽습니다
2. 토큰 만료를 확인합니다 (만료된 토큰은 경고와 함께 건너뜀)
3. 적절한 엔벨로프 포맷을 사용하여 Google의 내부 Code Assist API (`cloudcode-pa.googleapis.com`)로 요청을 라우팅합니다

이를 통해 기존 Gemini CLI 사용자는 추가 설정 없이 PRX를 사용할 수 있습니다.

#### 긴 컨텍스트 윈도우

Gemini 모델은 매우 긴 컨텍스트 윈도우를 지원합니다 (Gemini 1.5 Pro의 경우 최대 2M 토큰). PRX는 기본적으로 `maxOutputTokens`를 8192로 설정합니다. 전체 대화 기록이 올바른 역할 매핑 (`user`/`model`)으로 `contents`에 전송됩니다.

#### 시스템 지시사항

시스템 프롬프트는 Gemini의 네이티브 `systemInstruction` 필드를 사용하여 전송됩니다 (일반 메시지가 아님). 이를 통해 모델이 올바르게 처리합니다.

#### 자동 모델명 포맷팅

PRX는 필요시 모델명에 `models/`를 자동으로 추가합니다. `gemini-2.5-flash`와 `models/gemini-2.5-flash` 모두 올바르게 작동합니다.

### 프로바이더 별칭

다음 이름은 모두 Gemini 프로바이더로 해석됩니다:

- `gemini`
- `google`
- `google-gemini`

### 문제 해결

#### "Gemini API key not found"

PRX가 인증 정보를 찾지 못했습니다. 옵션:

1. `GEMINI_API_KEY` 환경 변수 설정
2. `gemini` CLI를 실행하여 인증 (토큰이 자동으로 재사용됨)
3. [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)에서 API 키 발급
4. `prx onboard`를 실행하여 대화형으로 설정

#### "400 Bad Request: API key not valid" (Gemini CLI 사용 시)

Gemini CLI의 OAuth 토큰이 공개 API 엔드포인트로 전송될 때 발생합니다. PRX는 OAuth 토큰을 내부 `cloudcode-pa.googleapis.com` 엔드포인트로 자동 라우팅하여 이를 처리합니다. 이 오류가 표시되면 최신 버전의 PRX를 사용하고 있는지 확인하세요.

#### "Gemini CLI OAuth token expired"

`gemini` CLI를 다시 실행하여 토큰을 갱신하세요. PRX는 Gemini CLI 토큰을 자동으로 갱신하지 않습니다 (Anthropic OAuth 토큰과 달리).

#### 403 Forbidden

API 키에 Generative Language API가 활성화되어 있지 않을 수 있습니다. [Google Cloud Console](https://console.cloud.google.com/)로 이동하여 프로젝트에 **Generative Language API**를 활성화하세요.

---

## AWS Bedrock {#aws-bedrock}

> SigV4 인증, 네이티브 도구 호출, 프롬프트 캐싱이 지원되는 AWS Bedrock의 Converse API를 통해 파운데이션 모델 (Claude, Titan, Llama, Mistral 등)에 접근합니다.

### 사전 요구 사항

- Bedrock 모델 접근이 활성화된 AWS 계정
- `bedrock:InvokeModel` 권한이 있는 AWS 자격 증명 (Access Key ID + Secret Access Key)

### 빠른 설정

#### 1. 모델 접근 활성화

1. [AWS Bedrock 콘솔](https://console.aws.amazon.com/bedrock/)을 엽니다
2. 왼쪽 사이드바에서 **Model access**로 이동합니다
3. 사용하려는 모델에 대한 접근을 요청합니다 (예: Anthropic Claude, Meta Llama)

#### 2. AWS 자격 증명 설정

```bash
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_REGION="us-east-1"  # 선택사항, 기본값은 us-east-1
```

#### 3. PRX 설정

```toml
[default]
provider = "bedrock"
model = "anthropic.claude-sonnet-4-20250514-v1:0"
```

#### 4. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

모델 ID는 Bedrock 포맷 `<provider>.<model>-<version>`을 따릅니다:

| 모델 ID | 프로바이더 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|---------|-----------|---------|------|----------|------|
| `anthropic.claude-sonnet-4-20250514-v1:0` | Anthropic | 200K | 예 | 예 | Claude Sonnet 4 |
| `anthropic.claude-sonnet-4-6-v1:0` | Anthropic | 200K | 예 | 예 | 최신 Claude Sonnet |
| `anthropic.claude-opus-4-6-v1:0` | Anthropic | 200K | 예 | 예 | Claude Opus |
| `anthropic.claude-3-5-haiku-20241022-v1:0` | Anthropic | 200K | 예 | 예 | 빠른 Claude 모델 |
| `meta.llama3-1-70b-instruct-v1:0` | Meta | 128K | 아니요 | 예 | Llama 3.1 70B |
| `mistral.mistral-large-2407-v1:0` | Mistral | 128K | 아니요 | 예 | Mistral Large |
| `amazon.titan-text-premier-v1:0` | Amazon | 32K | 아니요 | 아니요 | Amazon Titan |

해당 리전에서 사용 가능한 전체 모델 목록은 [AWS Bedrock 문서](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html)를 확인하세요.

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `model` | string | 필수 | Bedrock 모델 ID (예: `anthropic.claude-sonnet-4-6`) |

인증은 전적으로 AWS 환경 변수를 통해 처리됩니다:

| 환경 변수 | 필수 | 설명 |
|----------|------|------|
| `AWS_ACCESS_KEY_ID` | 예 | AWS 액세스 키 ID |
| `AWS_SECRET_ACCESS_KEY` | 예 | AWS 시크릿 액세스 키 |
| `AWS_SESSION_TOKEN` | 아니요 | 임시 세션 토큰 (역할 위임용) |
| `AWS_REGION` | 아니요 | AWS 리전 (기본값: `us-east-1`) |
| `AWS_DEFAULT_REGION` | 아니요 | `AWS_REGION`이 설정되지 않은 경우 대체 리전 |

### 기능

#### 제로 의존성 SigV4 서명

PRX는 `hmac`과 `sha2` 크레이트만 사용하여 AWS SigV4 요청 서명을 구현하며, AWS SDK에 대한 의존성이 없습니다. 이는 바이너리를 작게 유지하고 SDK 버전 충돌을 방지합니다. 서명에는 다음이 포함됩니다:

- HMAC-SHA256 키 파생 체인
- 정렬된 헤더를 가진 정규 요청 구성
- 임시 자격 증명을 위한 `x-amz-security-token` 지원

#### Converse API

PRX는 Bedrock의 Converse API (레거시 InvokeModel API가 아님)를 사용하며, 다음을 제공합니다:
- 모든 모델 프로바이더에 걸친 통합 메시지 포맷
- `toolUse`와 `toolResult` 블록을 통한 구조화된 도구 호출
- 시스템 프롬프트 지원
- 일관된 응답 포맷

#### 네이티브 도구 호출

도구는 `name`, `description`, `inputSchema`를 포함하는 `toolSpec` 정의와 함께 Bedrock의 네이티브 `toolConfig` 포맷으로 전송됩니다. 도구 결과는 `user` 메시지 내의 `toolResult` 콘텐츠 블록으로 래핑됩니다.

#### 프롬프트 캐싱

PRX는 Bedrock의 프롬프트 캐싱 휴리스틱을 적용합니다 (Anthropic 프로바이더와 동일한 임계값 사용):
- 3 KB 이상의 시스템 프롬프트는 `cachePoint` 블록을 받습니다
- 4개 이상의 비시스템 메시지가 있는 대화에서 마지막 메시지에 `cachePoint`가 표시됩니다

#### 모델 ID의 URL 인코딩

콜론이 포함된 Bedrock 모델 ID (예: `v1:0`)는 특별한 처리가 필요합니다. PRX는:
- HTTP URL에서 원시 콜론을 전송합니다 (reqwest 방식)
- SigV4 서명의 정규 URI에서 콜론을 `%3A`로 인코딩합니다
- 이 이중 접근 방식은 HTTP 라우팅과 서명 검증 모두 성공하도록 합니다

### 프로바이더 별칭

다음 이름이 Bedrock 프로바이더로 해석됩니다:

- `bedrock`
- `aws-bedrock`

### 문제 해결

#### "AWS Bedrock credentials not set"

`AWS_ACCESS_KEY_ID`와 `AWS_SECRET_ACCESS_KEY`가 환경 변수로 설정되어 있는지 확인하세요. PRX는 `~/.aws/credentials`나 `~/.aws/config`에서 읽지 않습니다.

#### 403 AccessDeniedException

일반적인 원인:
- IAM 사용자/역할에 `bedrock:InvokeModel` 권한이 없음
- Bedrock 콘솔에서 모델 접근을 요청하지 않음
- 설정된 리전에서 모델을 사용할 수 없음

#### SignatureDoesNotMatch

일반적으로 시계 오차를 나타냅니다. 시스템 시계가 동기화되어 있는지 확인하세요:
```bash
# Linux
sudo ntpdate pool.ntp.org
# macOS
sudo sntp -sS pool.ntp.org
```

#### 리전에서 모델을 사용할 수 없음

모든 모델이 모든 리전에서 사용 가능한 것은 아닙니다. [Bedrock 모델 가용성 매트릭스](https://docs.aws.amazon.com/bedrock/latest/userguide/models-regions.html)를 확인하고 `AWS_REGION`을 적절히 조정하세요.

#### 임시 자격 증명 사용 (STS)

AWS STS (역할 위임, SSO)를 사용하는 경우 세 가지 변수를 모두 설정합니다:
```bash
export AWS_ACCESS_KEY_ID="ASIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_SESSION_TOKEN="..."
```

세션 토큰은 `x-amz-security-token` 헤더로 SigV4 서명에 자동으로 포함됩니다.

---

## GLM (Zhipu AI) {#glm}

> 통합 설정을 통해 Zhipu GLM 모델과 중국 AI 프로바이더 계열에 접근합니다. Minimax, Moonshot (Kimi), Qwen (DashScope), Z.AI에 대한 별칭을 포함합니다.

### 사전 요구 사항

- [open.bigmodel.cn](https://open.bigmodel.cn/)에서 발급받은 Zhipu AI API 키 (GLM 모델용), **또는**
- 사용하려는 특정 프로바이더의 API 키 (Minimax, Moonshot, Qwen 등)

### 빠른 설정

#### 1. API 키 발급

1. [open.bigmodel.cn](https://open.bigmodel.cn/)에서 가입합니다
2. API Keys 섹션으로 이동합니다
3. 새 키를 생성합니다 (포맷: `id.secret`)

#### 2. 설정

```toml
[default]
provider = "glm"
model = "glm-4-plus"

[providers.glm]
api_key = "${GLM_API_KEY}"
```

또는 환경 변수를 설정합니다:

```bash
export GLM_API_KEY="abc123.secretXYZ"
```

#### 3. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

#### GLM 모델

| 모델 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|------|---------|------|----------|------|
| `glm-4-plus` | 128K | 예 | 예 | 가장 강력한 GLM 모델 |
| `glm-4` | 128K | 예 | 예 | 표준 GLM-4 |
| `glm-4-flash` | 128K | 예 | 예 | 빠르고 비용 효율적 |
| `glm-4v` | 128K | 예 | 예 | 비전 최적화 |

#### 별칭 프로바이더

PRX는 OpenAI 호환 인터페이스를 통해 라우팅되는 별칭으로 이러한 프로바이더도 지원합니다:

| 프로바이더 | 별칭명 | 기본 URL | 주요 모델 |
|-----------|--------|---------|----------|
| **Minimax** | `minimax`, `minimax-intl`, `minimax-cn` | `api.minimax.io/v1` (국제), `api.minimaxi.com/v1` (중국) | `MiniMax-Text-01`, `abab6.5s` |
| **Moonshot** | `moonshot`, `kimi`, `moonshot-intl`, `kimi-cn` | `api.moonshot.ai/v1` (국제), `api.moonshot.cn/v1` (중국) | `moonshot-v1-128k`, `moonshot-v1-32k` |
| **Qwen** | `qwen`, `dashscope`, `qwen-intl`, `qwen-us` | `dashscope.aliyuncs.com` (중국), `dashscope-intl.aliyuncs.com` (국제) | `qwen-max`, `qwen-plus`, `qwen-turbo` |
| **Z.AI** | `zai`, `z.ai`, `zai-cn` | `api.z.ai/api/coding/paas/v4` (글로벌), `open.bigmodel.cn/api/coding/paas/v4` (중국) | Z.AI 코딩 모델 |

### 설정 레퍼런스

#### GLM (네이티브 프로바이더)

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 필수 | `id.secret` 포맷의 GLM API 키 |
| `model` | string | 필수 | GLM 모델명 |

#### 별칭 프로바이더 (OpenAI 호환)

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 필수 | 프로바이더별 API 키 |
| `api_url` | string | 자동 감지 | 기본 URL 재정의 |
| `model` | string | 필수 | 모델명 |

### 기능

#### JWT 인증

GLM은 일반 API 키 대신 JWT 기반 인증을 사용합니다. PRX는 자동으로:

1. API 키를 `id`와 `secret` 컴포넌트로 분리합니다
2. 다음을 포함하는 JWT 토큰을 생성합니다:
   - 헤더: `{"alg":"HS256","typ":"JWT","sign_type":"SIGN"}`
   - 페이로드: `{"api_key":"<id>","exp":<expiry_ms>,"timestamp":<now_ms>}`
   - 서명: 시크릿 키를 사용한 HMAC-SHA256
3. JWT를 3분간 캐시합니다 (토큰은 3.5분에 만료)
4. `Authorization: Bearer <jwt>`로 전송합니다

#### 리전별 엔드포인트

대부분의 별칭 프로바이더는 국제 및 중국 본토 엔드포인트를 모두 제공합니다:

```toml
# 국제 (대부분의 기본값)
provider = "moonshot-intl"

# 중국 본토
provider = "moonshot-cn"

# 명시적 리전 변형
provider = "qwen-us"      # 미국 리전
provider = "qwen-intl"    # 국제
provider = "qwen-cn"      # 중국 본토
```

#### Minimax OAuth 지원

Minimax는 OAuth 토큰 인증을 지원합니다:

```bash
export MINIMAX_OAUTH_TOKEN="..."
export MINIMAX_OAUTH_REFRESH_TOKEN="..."
```

API 키 인증 대신 OAuth를 사용하려면 `provider = "minimax-oauth"` 또는 `provider = "minimax-oauth-cn"`을 설정합니다.

#### Qwen OAuth 및 코딩 모드

Qwen은 추가 접근 모드를 제공합니다:

- **Qwen OAuth**: OAuth 기반 접근을 위해 `provider = "qwen-oauth"` 또는 `provider = "qwen-code"`
- **Qwen Coding**: 코딩 전문 API 엔드포인트를 위해 `provider = "qwen-coding"` 또는 `provider = "dashscope-coding"`

### 프로바이더 별칭 레퍼런스

| 별칭 | 해석 대상 | 엔드포인트 |
|------|----------|----------|
| `glm`, `zhipu`, `glm-global`, `zhipu-global` | GLM (글로벌) | `api.z.ai/api/paas/v4` |
| `glm-cn`, `zhipu-cn`, `bigmodel` | GLM (중국) | `open.bigmodel.cn/api/paas/v4` |
| `minimax`, `minimax-intl`, `minimax-global` | MiniMax (국제) | `api.minimax.io/v1` |
| `minimax-cn`, `minimaxi` | MiniMax (중국) | `api.minimaxi.com/v1` |
| `moonshot`, `kimi`, `moonshot-cn`, `kimi-cn` | Moonshot (중국) | `api.moonshot.cn/v1` |
| `moonshot-intl`, `kimi-intl`, `kimi-global` | Moonshot (국제) | `api.moonshot.ai/v1` |
| `qwen`, `dashscope`, `qwen-cn` | Qwen (중국) | `dashscope.aliyuncs.com` |
| `qwen-intl`, `dashscope-intl` | Qwen (국제) | `dashscope-intl.aliyuncs.com` |
| `qwen-us`, `dashscope-us` | Qwen (미국) | `dashscope-us.aliyuncs.com` |
| `zai`, `z.ai` | Z.AI (글로벌) | `api.z.ai/api/coding/paas/v4` |
| `zai-cn`, `z.ai-cn` | Z.AI (중국) | `open.bigmodel.cn/api/coding/paas/v4` |

### 문제 해결

#### "GLM API key not set or invalid format"

GLM API 키는 `id.secret` 포맷이어야 합니다 (정확히 하나의 점 포함). 키 포맷을 확인하세요:
```
abc123.secretXYZ  # 올바름
abc123secretXYZ   # 잘못됨 - 점 누락
```

#### JWT 생성 실패

시스템 시계가 정확한지 확인하세요. JWT 토큰에는 타임스탬프가 포함되며 3.5분 후에 만료됩니다.

#### MiniMax "role: system" 거부됨

MiniMax는 `role: system` 메시지를 허용하지 않습니다. PRX는 MiniMax 프로바이더를 사용할 때 시스템 메시지 내용을 첫 번째 사용자 메시지에 자동으로 병합합니다.

#### Qwen/DashScope 타임아웃

Qwen의 DashScope API는 HTTP/1.1을 요구합니다 (HTTP/2가 아님). PRX는 DashScope 엔드포인트에 대해 HTTP/1.1을 자동으로 강제합니다. 타임아웃이 발생하면 네트워크가 HTTP/1.1 연결을 허용하는지 확인하세요.

#### 리전 엔드포인트 오류

연결 오류가 발생하면 리전 엔드포인트를 전환해 보세요:
- 중국 사용자: `*-cn` 변형 사용
- 국제 사용자: `*-intl` 또는 기본 변형 사용
- 미국 기반 사용자: Qwen의 경우 `qwen-us` 시도

---

## OpenRouter {#openrouter}

> 단일 API 키와 통합 인터페이스를 통해 여러 프로바이더 (OpenAI, Anthropic, Google, Meta, Mistral 등)의 200+ 모델에 접근합니다.

### 사전 요구 사항

- [openrouter.ai](https://openrouter.ai/)에서 발급받은 OpenRouter API 키

### 빠른 설정

#### 1. API 키 발급

1. [openrouter.ai](https://openrouter.ai/)에서 가입합니다
2. 대시보드에서 **Keys**로 이동합니다
3. **Create Key**를 클릭하고 복사합니다 (`sk-or-`로 시작)

#### 2. 설정

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[providers.openrouter]
api_key = "${OPENROUTER_API_KEY}"
```

또는 환경 변수를 설정합니다:

```bash
export OPENROUTER_API_KEY="sk-or-..."
```

#### 3. 확인

```bash
prx doctor models
```

### 사용 가능한 모델

OpenRouter는 수백 개의 모델에 대한 접근을 제공합니다. 인기 있는 옵션:

| 모델 | 프로바이더 | 컨텍스트 | 비전 | 도구 사용 | 참고 |
|------|-----------|---------|------|----------|------|
| `anthropic/claude-sonnet-4` | Anthropic | 200K | 예 | 예 | Claude Sonnet 4 |
| `anthropic/claude-opus-4` | Anthropic | 200K | 예 | 예 | Claude Opus 4 |
| `openai/gpt-4o` | OpenAI | 128K | 예 | 예 | GPT-4o |
| `openai/o3` | OpenAI | 128K | 예 | 예 | 추론 모델 |
| `google/gemini-2.5-pro` | Google | 1M | 예 | 예 | Gemini Pro |
| `google/gemini-2.5-flash` | Google | 1M | 예 | 예 | Gemini Flash |
| `meta-llama/llama-3.1-405b-instruct` | Meta | 128K | 아니요 | 예 | 가장 큰 오픈 모델 |
| `deepseek/deepseek-chat` | DeepSeek | 128K | 아니요 | 예 | DeepSeek V3 |
| `mistralai/mistral-large` | Mistral | 128K | 아니요 | 예 | Mistral Large |
| `x-ai/grok-2` | xAI | 128K | 아니요 | 예 | Grok 2 |

전체 모델 목록은 [openrouter.ai/models](https://openrouter.ai/models)에서 확인하세요.

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_key` | string | 필수 | OpenRouter API 키 (`sk-or-...`) |
| `model` | string | 필수 | `provider/model` 포맷의 모델 ID |

### 기능

#### 통합 다중 프로바이더 접근

단일 OpenRouter API 키로 OpenAI, Anthropic, Google, Meta, Mistral, Cohere 등 다양한 프로바이더의 모델에 접근할 수 있습니다. 여러 API 키를 관리할 필요가 없어집니다.

#### OpenAI 호환 API

OpenRouter는 `https://openrouter.ai/api/v1/chat/completions`에 OpenAI 호환 Chat Completions API를 노출합니다. PRX는 다음과 함께 요청을 전송합니다:

- 인증을 위한 `Authorization: Bearer <key>`
- 앱 식별을 위한 `HTTP-Referer: https://github.com/theonlyhennygod/prx`
- 앱명 표시를 위한 `X-Title: PRX`

#### 네이티브 도구 호출

도구는 OpenAI의 네이티브 함수 호출 포맷으로 전송됩니다. 프로바이더는 `tool_choice: "auto"`를 지원하며 다중 턴 도구 상호작용을 위한 `tool_call_id` 매핑을 포함한 구조화된 도구 호출 응답을 올바르게 처리합니다.

#### 다중 턴 대화 기록

전체 대화 기록이 올바른 구조화 포맷팅으로 보존됩니다:
- 도구 호출이 포함된 어시스턴트 메시지는 `tool_calls` 배열로 직렬화
- 도구 결과 메시지에는 `tool_call_id` 참조 포함
- 시스템, 사용자, 어시스턴트 메시지는 직접 전달

#### 연결 워밍업

시작 시 PRX는 `https://openrouter.ai/api/v1/auth/key`로 경량 요청을 보내 API 키를 확인하고 TLS/HTTP2 연결 풀을 수립합니다.

#### 모델 라우팅

OpenRouter는 API 수준에서 모델 라우팅과 폴백을 지원합니다. PRX의 내장 `fallback_providers`를 클라이언트 측 폴백으로도 사용할 수 있습니다:

```toml
[default]
provider = "openrouter"
model = "anthropic/claude-sonnet-4"

[reliability]
fallback_providers = ["openai"]
```

### 기본 프로바이더

OpenRouter는 PRX의 기본 프로바이더입니다. 설정에 `provider`가 지정되지 않으면 PRX는 OpenRouter를 기본값으로 사용합니다.

### 문제 해결

#### "OpenRouter API key not set"

`OPENROUTER_API_KEY` 환경 변수를 설정하거나 `config.toml`의 `[providers.openrouter]` 아래에 `api_key`를 추가하세요. `prx onboard`를 실행하여 대화형으로 설정할 수도 있습니다.

#### 402 Payment Required

OpenRouter 계정의 크레딧이 부족합니다. [openrouter.ai/credits](https://openrouter.ai/credits)에서 크레딧을 추가하세요.

#### 모델별 오류

OpenRouter의 서로 다른 모델은 다른 기능과 레이트 리밋을 가집니다. 특정 모델이 오류를 반환하면:
- 모델이 도구 호출을 지원하는지 확인 (모든 모델이 지원하지는 않음)
- OpenRouter에서 모델이 더 이상 사용되지 않는지 확인
- 다른 모델 변형 시도

#### 느린 응답

OpenRouter는 기본 프로바이더로 라우팅합니다. 응답 시간은 다음에 따라 다릅니다:
- 모델 프로바이더의 현재 부하
- 프로바이더까지의 지리적 거리
- 모델 크기와 컨텍스트 길이

OpenRouter가 느린 경우 직접 프로바이더 연결로 장애 조치하기 위해 `fallback_providers` 사용을 고려하세요.

#### 레이트 리밋

OpenRouter는 기본 프로바이더 제한 외에 자체 레이트 리밋이 있습니다. 레이트 리밋이 발생하면:
- [openrouter.ai/usage](https://openrouter.ai/usage)에서 사용량 확인
- 더 높은 제한을 위해 플랜 업그레이드
- 자동 백오프 재시도를 위해 PRX의 reliable provider 래퍼 사용
