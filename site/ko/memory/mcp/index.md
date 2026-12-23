---
title: MCP 통합
description: "Memory MCP 프로토콜 통합, 지원 도구, 리소스, 템플릿, 전송 모드."
---
# MCP 통합

Memory는 네이티브 MCP(Model Context Protocol) 서버로 구축되어 있습니다. 메모리 작업을 MCP 도구로, 거버넌스 스킬을 MCP 리소스로, 표준화된 메모리 인터랙션을 위한 페이로드 템플릿을 노출합니다.

## 전송 모드

### stdio

stdio 전송은 표준 입출력을 통해 통신하여 Claude Code, Codex, OpenClaw와 같은 MCP 클라이언트와의 직접 통합에 이상적입니다.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

HTTP 전송은 추가 운영 엔드포인트가 있는 네트워크 접근 가능 서버를 제공합니다.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

HTTP 전용 엔드포인트:

| 엔드포인트 | 설명 |
|-----------|------|
| `GET /health` | 헬스 체크 |
| `GET /metrics` | Prometheus 메트릭 |
| `GET /metrics/summary` | JSON 메트릭 요약 |
| `POST /mcp/session/renew` | 스트리밍 세션 갱신 |

## MCP 클라이언트 설정

MCP 클라이언트의 설정 파일에 Memory를 추가합니다:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
경로 해석 문제를 피하기 위해 `command`와 `PRX_MEMORY_DB` 모두 절대 경로를 사용하세요.
:::

## MCP 도구

Memory는 MCP `tools/call` 인터페이스를 통해 다음 도구를 노출합니다:

### 핵심 메모리 작업

| 도구 | 설명 |
|------|------|
| `memory_store` | 텍스트, 범위, 태그, 메타데이터가 있는 새 메모리 항목 저장 |
| `memory_recall` | 어휘, 벡터, 리랭크 검색을 사용하여 쿼리에 일치하는 메모리 회상 |
| `memory_update` | 기존 메모리 항목 업데이트 |
| `memory_forget` | ID로 메모리 항목 삭제 |

### 대량 작업

| 도구 | 설명 |
|------|------|
| `memory_export` | 모든 메모리를 이식 가능한 JSON 형식으로 내보내기 |
| `memory_import` | 내보내기에서 메모리 가져오기 |
| `memory_migrate` | 스토리지 백엔드 간 마이그레이션 |
| `memory_reembed` | 현재 임베딩 모델로 모든 메모리 재임베딩 |
| `memory_compact` | 스토리지 압축 및 최적화 |

### 진화

| 도구 | 설명 |
|------|------|
| `memory_evolve` | 훈련/홀드아웃 수락과 제약 게이팅을 사용하여 메모리 진화 |

### 스킬 검색

| 도구 | 설명 |
|------|------|
| `memory_skill_manifest` | 거버넌스 스킬에 대한 스킬 매니페스트 반환 |

## MCP 리소스

Memory는 거버넌스 스킬 패키지를 MCP 리소스로 노출합니다:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

특정 리소스 읽기:

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## 리소스 템플릿

페이로드 템플릿은 클라이언트가 표준화된 메모리 작업을 구성하는 데 도움을 줍니다:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

템플릿을 사용하여 store 페이로드 생성:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## 스트리밍 세션

HTTP 전송은 스트리밍 응답을 위한 Server-Sent Events(SSE)를 지원합니다. 세션에는 설정 가능한 TTL이 있습니다:

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 minutes
```

만료 전에 세션 갱신:

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## 표준화 프로파일

Memory는 메모리 항목에 태그를 지정하고 유효성을 검사하는 방법을 제어하는 두 가지 표준화 프로파일을 지원합니다:

| 프로파일 | 설명 |
|---------|------|
| `zero-config` | 최소 제약 조건, 모든 태그와 범위를 허용 (기본값) |
| `governed` | 엄격한 태그 정규화, 비율 한도, 품질 제약 조건 |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## 다음 단계

- [빠른 시작](/ko/memory/getting-started/installation#quickstart) -- 첫 번째 저장 및 회상 작업
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수
- [문제 해결](/ko/memory/troubleshooting/) -- 일반적인 MCP 문제

---

## Rust API 레퍼런스 {#api}

Memory는 7개의 크레이트로 구성된 Rust 워크스페이스로 조직되어 있습니다. 각 크레이트는 독립적으로 사용하거나 함께 구성할 수 있는 집중된 API를 제공합니다.

### 크레이트 개요

#### prx-memory-core

점수 산정, 진화, 메모리 항목 표현을 위한 핵심 도메인 프리미티브.

```toml
[dependencies]
prx-memory-core = "0.1"
```

주요 타입:
- 텍스트, 범위, 태그, 중요도, 메타데이터가 있는 메모리 항목 구조체.
- 관련성 랭킹을 위한 점수 프리미티브.
- 훈련/홀드아웃 수락 테스트를 위한 진화 타입.

#### prx-memory-embed

임베딩 프로바이더 추상화 및 어댑터.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

모든 임베딩 프로바이더가 구현하는 비동기 트레이트를 제공합니다:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

내장 구현:
- `OpenAiCompatibleProvider` -- OpenAI 호환 임베딩 API
- `JinaProvider` -- Jina AI 임베딩
- `GeminiProvider` -- Google Gemini 임베딩

#### prx-memory-rerank

리랭크 프로바이더 추상화 및 어댑터.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

리랭킹을 위한 비동기 트레이트를 제공합니다:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

내장 구현:
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

임베딩과 리랭킹을 구성하는 통합 프로바이더 추상화.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

이 크레이트는 환경 변수에서 임베딩 및 리랭킹 프로바이더를 설정하기 위한 단일 진입점을 제공합니다.

#### prx-memory-skill

MCP 리소스 배포를 위한 내장 거버넌스 스킬 페이로드.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

MCP 리소스 프로토콜을 통해 검색 가능한 정적 스킬 정의 및 페이로드 템플릿을 제공합니다.

#### prx-memory-storage

로컬 영구 스토리지 엔진.

```toml
[dependencies]
prx-memory-storage = "0.1"

# With LanceDB support
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

다음을 위한 스토리지 트레이트 구현을 제공합니다:
- JSON 파일 기반 스토리지
- 벡터 컬럼이 있는 SQLite
- LanceDB (선택적, 기능 플래그 뒤에)

#### prx-memory-mcp

다른 모든 크레이트를 실행 가능한 데몬으로 결합하는 MCP 서버 서페이스.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

이 크레이트는 일반적으로 라이브러리 의존성으로 사용되지 않습니다 -- `prx-memoryd` 바이너리를 제공합니다.

### 오류 처리

모든 크레이트는 타입이 지정된 오류 열거형을 위해 `thiserror`를 사용합니다. 오류는 `?` 연산자를 사용하여 전파되며 프로덕션 코드에서 패닉으로 변환되지 않습니다.

```rust
// Example error pattern
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### 동시성

- 동기 뮤텍스는 `parking_lot::Mutex`를 사용합니다 (포이즈닝 없음).
- 비동기 뮤텍스는 `tokio::sync::Mutex`를 사용합니다.
- `std::sync::Mutex`는 프로덕션 코드에서 금지됩니다.
- 공유 불변 데이터는 `Arc<str>` 또는 `Arc<T>`를 사용합니다.

### 의존성

모든 네트워크 요청은 `rustls-tls`가 있는 `reqwest`를 사용합니다 (OpenSSL 의존성 없음). 직렬화는 `serde` 및 `serde_json`을 사용합니다.

### 다음 단계

- [임베딩 모델](/ko/memory/embedding/#embedding-models) -- 프로바이더별 설정
- [스토리지 백엔드](/ko/memory/storage/) -- 스토리지 트레이트 구현
- [설정 레퍼런스](/ko/memory/configuration/) -- 환경 변수 레퍼런스
