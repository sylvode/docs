---
title: 임베딩 엔진
description: "Memory 임베딩 엔진 개요, 프로바이더 추상화, 시맨틱 벡터가 메모리 검색을 지원하는 방법."
---
# 임베딩 엔진

임베딩 엔진은 Memory의 시맨틱 검색 기능의 기반입니다. 텍스트 메모리를 의미를 포착하는 고차원 벡터로 변환하여 키워드 매칭을 넘어서는 유사도 기반 검색을 가능하게 합니다.

## 동작 방식

임베딩이 활성화된 상태로 메모리가 저장되면 Memory는:

1. 메모리 텍스트를 설정된 임베딩 프로바이더로 전송합니다.
2. 벡터 표현(일반적으로 768--3072 차원)을 수신합니다.
3. 메모리 메타데이터와 함께 벡터를 저장합니다.
4. 회상 중 코사인 유사도 검색에 벡터를 사용합니다.

```mermaid
graph LR
    TEXT["Memory Text"] --> PROVIDER["Embedding Provider<br/>Jina | OpenAI | Gemini"]
    PROVIDER --> VECTOR["Float Vector<br/>[0.012, -0.034, ...]"]
    VECTOR --> STORE["Vector Storage"]
    QUERY["Recall Query"] --> QPROVIDER["Same Provider"]
    QPROVIDER --> QVECTOR["Query Vector"]
    QVECTOR --> SEARCH["Cosine Similarity"]
    STORE --> SEARCH
    SEARCH --> RESULTS["Ranked Results"]
```

## 프로바이더 아키텍처

`prx-memory-embed` 크레이트는 모든 임베딩 백엔드가 구현하는 프로바이더 트레이트를 정의합니다. 이 설계를 통해 애플리케이션 코드를 변경하지 않고 프로바이더를 전환할 수 있습니다.

지원 프로바이더:

| 프로바이더 | 환경 키 | 설명 |
|-----------|--------|------|
| OpenAI 호환 | `PRX_EMBED_PROVIDER=openai-compatible` | 모든 OpenAI 호환 API (OpenAI, Azure, 로컬 서버) |
| Jina | `PRX_EMBED_PROVIDER=jina` | Jina AI 임베딩 모델 |
| Gemini | `PRX_EMBED_PROVIDER=gemini` | Google Gemini 임베딩 모델 |

## 설정

환경 변수를 통해 프로바이더와 자격 증명을 설정합니다:

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_api_key
PRX_EMBED_MODEL=jina-embeddings-v3
PRX_EMBED_BASE_URL=https://api.jina.ai  # optional, for custom endpoints
```

::: tip 프로바이더 폴백 키
`PRX_EMBED_API_KEY`가 설정되지 않으면 시스템은 프로바이더별 키로 폴백합니다:
- Jina: `JINA_API_KEY`
- Gemini: `GEMINI_API_KEY`
:::

## 임베딩 활성화 시기

| 시나리오 | 임베딩 필요 여부 |
|---------|----------------|
| 소규모 메모리 세트 (<100개 항목) | 선택적 -- 어휘 검색으로 충분할 수 있음 |
| 대규모 메모리 세트 (1000개 이상) | 권장 -- 벡터 유사도가 회상을 크게 향상 |
| 자연어 쿼리 | 권장 -- 시맨틱 의미를 포착 |
| 정확한 태그/범위 필터링 | 필요 없음 -- 어휘 검색이 처리 |
| 교차 언어 회상 | 권장 -- 다국어 모델이 여러 언어에서 작동 |

## 성능 특성

- **지연 시간:** 프로바이더와 모델에 따라 임베딩 호출당 50--200ms.
- **배치 모드:** 단일 API 호출에 여러 텍스트를 그룹화하여 왕복 횟수를 줄입니다.
- **로컬 캐싱:** 벡터는 로컬에 저장되어 재사용됩니다; 새로운 또는 변경된 메모리만 임베딩 호출이 필요합니다.
- **100k 벤치마크:** 10만 개 항목에서 어휘+중요도+최신성 회상의 p95 검색이 123ms 이하 (네트워크 호출 없이).

## 다음 단계

- [지원 모델](#embedding-models) -- 상세 모델 비교
- [배치 처리](#batch-processing) -- 효율적인 대량 임베딩
- [리랭킹](#reranking) -- 더 나은 정밀도를 위한 2단계 리랭킹

---

## 지원 임베딩 모델 {#embedding-models}

Memory는 세 가지 임베딩 프로바이더 패밀리를 지원합니다. 각 프로바이더는 `prx-memory-embed` 크레이트의 통합 어댑터 인터페이스를 통해 연결됩니다.

### OpenAI 호환

OpenAI 임베딩 엔드포인트 형식(`/v1/embeddings`)을 따르는 모든 API를 사용할 수 있습니다. OpenAI 자체, Azure OpenAI, 로컬 추론 서버를 포함합니다.

```bash
PRX_EMBED_PROVIDER=openai-compatible
PRX_EMBED_API_KEY=your_openai_key
PRX_EMBED_MODEL=text-embedding-3-small
PRX_EMBED_BASE_URL=https://api.openai.com  # optional
```

| 모델 | 차원 | 참고 |
|------|------|------|
| `text-embedding-3-small` | 1536 | 품질과 비용의 좋은 균형 |
| `text-embedding-3-large` | 3072 | 최고 품질, 높은 비용 |
| `text-embedding-ada-002` | 1536 | 레거시 모델 |

::: tip 로컬 추론
개인 정보 보호가 민감한 배포의 경우 `PRX_EMBED_BASE_URL`을 오픈소스 임베딩 모델을 실행하는 로컬 추론 서버(예: Ollama, vLLM, text-embeddings-inference를 통해)로 지정하세요.
:::

### Jina AI

Jina는 검색 작업에 최적화된 고품질 다국어 임베딩 모델을 제공합니다.

```bash
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3
```

| 모델 | 차원 | 참고 |
|------|------|------|
| `jina-embeddings-v3` | 1024 | 최신 다국어 모델 |
| `jina-embeddings-v2-base-en` | 768 | 영어 최적화 |
| `jina-embeddings-v2-base-code` | 768 | 코드 최적화 |

::: info 폴백 키
`PRX_EMBED_API_KEY`가 설정되지 않으면 시스템은 폴백으로 `JINA_API_KEY`를 확인합니다.
:::

### Google Gemini

Gemini 임베딩 모델은 Google AI API를 통해 사용 가능합니다.

```bash
PRX_EMBED_PROVIDER=gemini
PRX_EMBED_API_KEY=your_gemini_key
PRX_EMBED_MODEL=text-embedding-004
```

| 모델 | 차원 | 참고 |
|------|------|------|
| `text-embedding-004` | 768 | 현재 권장 모델 |
| `embedding-001` | 768 | 레거시 모델 |

::: info 폴백 키
`PRX_EMBED_API_KEY`가 설정되지 않으면 시스템은 폴백으로 `GEMINI_API_KEY`를 확인합니다.
:::

### 모델 선택

| 우선순위 | 권장 모델 | 프로바이더 |
|---------|----------|-----------|
| 최고 품질 | `text-embedding-3-large` | OpenAI 호환 |
| 코드에 최적 | `jina-embeddings-v2-base-code` | Jina |
| 다국어 | `jina-embeddings-v3` | Jina |
| 개인 정보 보호 / 로컬 | 로컬 모델 (`openai-compatible`을 통해) | 자체 호스팅 |
| 비용 효율 | `text-embedding-3-small` | OpenAI 호환 |

### 모델 전환

임베딩 모델을 전환할 때 기존 벡터는 새 모델의 벡터 공간과 호환되지 않습니다. `memory_reembed` 도구를 사용하여 새 모델로 저장된 모든 메모리를 재임베딩합니다:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

::: warning
재임베딩은 저장된 모든 메모리에 대해 API 호출이 필요합니다. 대용량 데이터베이스의 경우 상당한 시간이 걸리고 API 비용이 발생할 수 있습니다. 사용량이 적은 시간에 재임베딩을 계획하세요.
:::

### 다음 단계

- [배치 처리](#batch-processing) -- 효율적인 대량 임베딩
- [리랭킹 모델](#reranking-models) -- 2단계 리랭킹 모델 옵션
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수

---

## 배치 처리 {#batch-processing}

대규모 메모리 세트로 작업할 때 텍스트를 하나씩 임베딩하는 것은 비효율적입니다. Memory는 API 왕복 횟수를 줄이고 처리량을 향상시키는 배치 임베딩을 지원합니다.

### 배치 임베딩 동작 방식

각 메모리에 대해 개별 API 호출을 하는 대신 배치 처리는 여러 텍스트를 단일 요청으로 그룹화합니다. 대부분의 임베딩 프로바이더는 호출당 100--2048개의 텍스트 배치 크기를 지원합니다.

```mermaid
graph LR
    subgraph Individual["Individual (slow)"]
        T1["Text 1"] --> API1["API Call 1"]
        T2["Text 2"] --> API2["API Call 2"]
        T3["Text 3"] --> API3["API Call 3"]
    end

    subgraph Batch["Batch (fast)"]
        B1["Text 1"] --> BATCH["Single API Call"]
        B2["Text 2"] --> BATCH
        B3["Text 3"] --> BATCH
    end
```

### 사용 사례

#### 초기 가져오기

기존 지식의 대규모 세트를 가져올 때 `memory_import`를 사용하여 메모리를 로드하고 배치 임베딩을 트리거합니다:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_import",
    "arguments": {
      "data": "... exported memory JSON ..."
    }
  }
}
```

#### 모델 변경 후 재임베딩

새 임베딩 모델로 전환할 때 `memory_reembed` 도구는 배치로 모든 저장된 메모리를 처리합니다:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_reembed",
    "arguments": {}
  }
}
```

#### 스토리지 압축

`memory_compact` 도구는 스토리지를 최적화하고 오래되거나 누락된 벡터가 있는 항목에 대한 재임베딩을 트리거할 수 있습니다:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_compact",
    "arguments": {}
  }
}
```

### 성능 팁

| 팁 | 설명 |
|----|------|
| 배치 친화적 프로바이더 사용 | Jina 및 OpenAI 호환 엔드포인트는 대용량 배치 크기를 지원 |
| 사용량이 적은 시간에 예약 | 배치 작업은 실시간 쿼리와 동일한 API 할당량을 경쟁 |
| 메트릭을 통한 모니터링 | `/metrics` 엔드포인트를 사용하여 임베딩 호출 횟수와 지연 시간 추적 |
| 효율적인 모델 선택 | 더 작은 모델(768차원)이 더 큰 모델(3072차원)보다 빠르게 임베딩 |

### 속도 제한

대부분의 임베딩 프로바이더는 속도 제한을 적용합니다. Memory는 속도 제한 응답(HTTP 429)을 자동 백오프로 처리합니다. 지속적인 속도 제한이 발생하면:

- 한 번에 더 적은 메모리를 처리하여 배치 크기를 줄입니다.
- 더 높은 속도 제한이 있는 프로바이더를 사용합니다.
- 배치 작업을 더 긴 시간 창에 걸쳐 분산합니다.

::: tip
대규모 재임베딩 작업의 경우 속도 제한을 완전히 피하기 위해 로컬 추론 서버를 사용하는 것을 고려하세요. `PRX_EMBED_PROVIDER=openai-compatible`을 설정하고 `PRX_EMBED_BASE_URL`을 로컬 서버로 지정하세요.
:::

### 다음 단계

- [지원 모델](#embedding-models) -- 올바른 임베딩 모델 선택
- [스토리지 백엔드](/ko/memory/storage/) -- 벡터가 저장되는 위치
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수

---

## 리랭킹 엔진 {#reranking}

리랭킹은 전용 크로스 인코더 모델을 사용하여 후보 결과를 재정렬하는 선택적 2단계 검색 단계입니다. 임베딩 기반 검색은 빠르지만 세밀한 관련성을 포착하지 못할 수 있는 사전 계산된 벡터에서 작동합니다. 리랭킹은 더 작은 후보 세트에 더 강력한 모델을 적용하여 정밀도를 크게 향상시킵니다.

### 동작 방식

1. **1단계 (검색):** 벡터 유사도 검색이 광범위한 후보 세트를 반환합니다 (예: 상위 50개).
2. **2단계 (리랭킹):** 크로스 인코더 모델이 각 후보를 쿼리에 대해 점수를 매겨 정제된 랭킹을 생성합니다.
3. **최종 결과:** 상위 k개의 리랭크된 결과가 호출자에게 반환됩니다.

```mermaid
graph LR
    QUERY["Recall Query"] --> EMBED["Embedding Search<br/>Top 50 Candidates"]
    EMBED --> RERANK["Reranker<br/>Cross-Encoder Scoring"]
    RERANK --> RESULTS["Reranked Top-K"]
```

### 리랭킹이 중요한 이유

| 지표 | 리랭킹 없이 | 리랭킹 있을 때 |
|------|------------|--------------|
| 회상 커버리지 | 높음 (광범위한 검색) | 동일 (변경 없음) |
| 상위 5개 정밀도 | 중간 | 크게 향상 |
| 지연 시간 | 낮음 (~50ms) | 높음 (~150ms 추가) |
| API 비용 | 임베딩만 | 임베딩 + 리랭킹 |

리랭킹은 다음 경우에 가장 가치 있습니다:

- 메모리 데이터베이스가 크거나 (1000개 이상).
- 쿼리가 모호하거나 자연어일 때.
- 지연 시간보다 결과 목록 상위의 정밀도가 더 중요할 때.

### 지원 프로바이더

| 프로바이더 | 설정 값 | 설명 |
|-----------|--------|------|
| Jina | `PRX_RERANK_PROVIDER=jina` | Jina AI 리랭커 모델 |
| Cohere | `PRX_RERANK_PROVIDER=cohere` | Cohere 리랭크 API |
| Pinecone | `PRX_RERANK_PROVIDER=pinecone` | Pinecone 리랭크 서비스 |
| Pinecone 호환 | `PRX_RERANK_PROVIDER=pinecone-compatible` | 커스텀 Pinecone 호환 엔드포인트 |
| 없음 | `PRX_RERANK_PROVIDER=none` | 리랭킹 비활성화 |

### 설정

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

::: tip 프로바이더 폴백 키
`PRX_RERANK_API_KEY`가 설정되지 않으면 시스템은 프로바이더별 키로 폴백합니다:
- Jina: `JINA_API_KEY`
- Cohere: `COHERE_API_KEY`
- Pinecone: `PINECONE_API_KEY`
:::

### 리랭킹 비활성화

리랭킹 없이 실행하려면 `PRX_RERANK_PROVIDER` 변수를 생략하거나 명시적으로 설정합니다:

```bash
PRX_RERANK_PROVIDER=none
```

회상은 리랭킹 단계 없이 어휘 매칭과 벡터 유사도를 사용하여 계속 작동합니다.

### 다음 단계

- [리랭킹 모델](#reranking-models) -- 상세 모델 비교
- [임베딩 엔진](/ko/memory/embedding/) -- 1단계 검색
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수

---

## 리랭킹 모델 {#reranking-models}

Memory는 `prx-memory-rerank` 크레이트를 통해 여러 리랭킹 프로바이더를 지원합니다. 각 프로바이더는 동일한 어댑터 트레이트를 구현하여 원활한 전환을 허용합니다.

### Jina AI

Jina는 다국어 지원이 있는 크로스 인코더 리랭킹 모델을 제공합니다.

```bash
PRX_RERANK_PROVIDER=jina
PRX_RERANK_API_KEY=your_jina_key
PRX_RERANK_MODEL=jina-reranker-v2-base-multilingual
```

| 모델 | 참고 |
|------|------|
| `jina-reranker-v2-base-multilingual` | 다국어 크로스 인코더 |
| `jina-reranker-v1-base-en` | 영어 최적화 |

::: info
Jina 리랭킹은 Jina 임베딩과 동일한 API 키를 사용할 수 있습니다. `JINA_API_KEY`를 한 번 설정하면 두 가지 모두 지원됩니다.
:::

### Cohere

Cohere는 Rerank API를 통해 고품질 리랭킹을 제공합니다.

```bash
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

| 모델 | 참고 |
|------|------|
| `rerank-v3.5` | 최신 모델, 최고 품질 |
| `rerank-english-v3.0` | 영어 최적화 |
| `rerank-multilingual-v3.0` | 다국어 지원 |

### Pinecone

Pinecone은 추론 API의 일부로 리랭킹을 제공합니다.

```bash
PRX_RERANK_PROVIDER=pinecone
PRX_RERANK_API_KEY=your_pinecone_key
PRX_RERANK_MODEL=bge-reranker-v2-m3
```

커스텀 Pinecone 호환 엔드포인트의 경우:

```bash
PRX_RERANK_PROVIDER=pinecone-compatible
PRX_RERANK_API_KEY=your_key
PRX_RERANK_ENDPOINT=https://your-endpoint.example.com
PRX_RERANK_API_VERSION=2025-01
```

### 리랭커 선택

| 우선순위 | 권장 프로바이더 | 모델 |
|---------|--------------|------|
| 최고 품질 | Cohere | `rerank-v3.5` |
| 다국어 | Jina | `jina-reranker-v2-base-multilingual` |
| Pinecone과 통합 | Pinecone | `bge-reranker-v2-m3` |
| 리랭킹 필요 없음 | -- | `PRX_RERANK_PROVIDER=none` |

### 임베딩과 리랭킹 결합

일반적인 고품질 설정은 Jina 임베딩과 Cohere 리랭킹을 조합합니다:

```bash
# Embedding
PRX_EMBED_PROVIDER=jina
PRX_EMBED_API_KEY=your_jina_key
PRX_EMBED_MODEL=jina-embeddings-v3

# Reranking
PRX_RERANK_PROVIDER=cohere
PRX_RERANK_API_KEY=your_cohere_key
PRX_RERANK_MODEL=rerank-v3.5
```

이 설정은 광범위한 검색을 위해 Jina의 빠른 다국어 임베딩을 활용하고 최종 정렬에는 Cohere의 고정밀 리랭커를 사용합니다.

### 다음 단계

- [임베딩 모델](#embedding-models) -- 1단계 임베딩 모델 옵션
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수
