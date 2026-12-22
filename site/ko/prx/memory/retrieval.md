---
title: 임베딩, 벡터 검색 및 RAG
---

# 임베딩, 벡터 검색 및 RAG

---

## Embeddings 메모리 백엔드 {#embeddings}

Embeddings 백엔드는 메모리를 벡터 임베딩으로 저장하여 시맨틱 유사도 검색을 가능하게 합니다. 이는 정확한 키워드가 일치하지 않더라도 에이전트가 문맥적으로 관련된 메모리를 찾을 수 있는 가장 강력한 리콜 메커니즘입니다.

### 개요

Embeddings 백엔드는:

- 메모리 텍스트를 밀집 벡터 표현으로 변환합니다
- 벡터를 로컬 또는 원격 벡터 데이터베이스에 저장합니다
- 현재 쿼리와의 코사인 유사도로 메모리를 검색합니다
- 여러 임베딩 프로바이더를 지원합니다 (Ollama, OpenAI 등)

### 작동 방식

1. 메모리가 저장되면 텍스트가 임베딩 모델에 전송됩니다
2. 결과 벡터가 원본 텍스트와 함께 저장됩니다
3. 리콜 시 현재 컨텍스트가 임베딩되어 저장된 벡터와 비교됩니다
4. 가장 유사한 Top-K 메모리가 반환됩니다

### 설정

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768
top_k = 10
similarity_threshold = 0.5

[memory.embeddings.store]
type = "sqlite-vec"  # or "pgvector"
path = "~/.local/share/prx/embeddings.db"
```

### 지원되는 임베딩 프로바이더

| 프로바이더 | 모델 | 차원 |
|-----------|------|------|
| Ollama | nomic-embed-text | 768 |
| OpenAI | text-embedding-3-small | 1536 |
| OpenAI | text-embedding-3-large | 3072 |

### 관련 페이지

- [메모리 시스템 개요](/ko/prx/memory/)
- [SQLite 백엔드](/ko/prx/memory/#sqlite)
- [메모리 정리](#hygiene)

---

## 벡터 검색 및 텍스트 처리 {#vector-search}

PRX에는 시맨틱 메모리 검색을 지원하는 텍스트 처리 파이프라인이 포함되어 있습니다. 이 파이프라인은 텍스트 청킹, 벡터 임베딩, 토픽 추출, 콘텐츠 필터링을 처리하여 원시 대화 텍스트를 검색 가능하고 정리된 메모리 항목으로 변환합니다.

### 아키텍처

텍스트 처리 파이프라인은 각각 독립적으로 설정할 수 있는 네 단계로 구성됩니다:

```
Raw Text
  │
  ▼
┌──────────┐    ┌───────────┐    ┌───────────┐    ┌──────────┐
│ Chunker  │───►│ Embedder  │───►│  Topic    │───►│ Filter   │
│          │    │           │    │ Extractor │    │          │
└──────────┘    └───────────┘    └───────────┘    └──────────┘
  텍스트를        각 청크를         토픽별로          저장할 가치가
  청크로 분할     벡터화           분류              있는지 결정
```

### 벡터 검색

벡터 검색은 시맨틱 유사도 검색을 가능하게 합니다 -- 정확한 단어가 다르더라도 쿼리와 개념적으로 관련된 메모리를 찾습니다.

#### 작동 방식

1. **인덱싱** -- 각 메모리 청크가 밀집 벡터로 임베딩됩니다 (예: 768 차원)
2. **저장** -- 벡터가 벡터 인덱스에 저장됩니다 (sqlite-vec, pgvector 또는 인메모리)
3. **쿼리** -- 검색 쿼리가 동일한 모델로 임베딩됩니다
4. **검색** -- 인덱스가 코사인 유사도로 Top-K 벡터를 반환합니다
5. **재순위** -- 선택적으로 크로스 인코더를 사용하여 더 높은 정밀도로 결과를 재순위합니다

#### 설정

```toml
[memory.vector]
enabled = true
index_type = "sqlite-vec"       # "sqlite-vec", "pgvector" 또는 "memory"
similarity_metric = "cosine"    # "cosine", "dot_product" 또는 "euclidean"
top_k = 10
similarity_threshold = 0.5
rerank = false
rerank_model = "cross-encoder/ms-marco-MiniLM-L-6-v2"
```

#### 인덱스 유형

| 인덱스 유형 | 스토리지 | 지속성 | 최적 용도 |
|------------|---------|--------|----------|
| `sqlite-vec` | 로컬 파일 | 예 | 단일 사용자, 로컬 배포 |
| `pgvector` | PostgreSQL | 예 | 다중 사용자, 프로덕션 배포 |
| `memory` | 인프로세스 | 아니요 (세션만) | 테스트 및 임시 세션 |

#### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `enabled` | `bool` | `true` | 벡터 검색 활성화 또는 비활성화 |
| `index_type` | `String` | `"sqlite-vec"` | 벡터 인덱스 백엔드 |
| `similarity_metric` | `String` | `"cosine"` | 유사도 비교를 위한 거리 메트릭 |
| `top_k` | `usize` | `10` | 쿼리당 반환할 결과 수 |
| `similarity_threshold` | `f64` | `0.5` | 결과에 포함할 최소 유사도 점수 (0.0--1.0) |
| `rerank` | `bool` | `false` | 정밀도 향상을 위한 크로스 인코더 재순위 활성화 |
| `rerank_model` | `String` | `""` | 크로스 인코더 모델명 (`rerank = true`일 때만 사용) |
| `ef_search` | `usize` | `64` | HNSW 검색 파라미터 (높을수록 = 더 정확, 느림) |

### 텍스트 청킹

임베딩 전에 긴 텍스트를 더 작은 청크로 분할해야 합니다. PRX는 토큰 인식과 시맨틱 두 가지 청킹 전략을 제공합니다.

#### 토큰 인식 청킹

토큰 인식 청킹은 각 청크가 임베딩 모델의 컨텍스트 윈도우 내에 맞도록 토큰 경계에서 텍스트를 분할합니다. 단어 중간에서 자르지 않도록 단어와 문장 경계를 준수합니다.

```toml
[memory.chunker]
strategy = "token"
max_tokens = 512
overlap_tokens = 64
tokenizer = "cl100k_base"     # OpenAI 호환 토크나이저
```

알고리즘:

1. 설정된 토크나이저를 사용하여 입력 텍스트를 토큰화합니다
2. 최대 `max_tokens` 토큰의 청크로 분할합니다
3. 각 청크는 경계에서 컨텍스트를 보존하기 위해 이전 청크와 `overlap_tokens`만큼 겹칩니다
4. 청크 경계는 가능하면 문장이나 문단 구분에 맞추어 조정됩니다

#### 시맨틱 청킹

시맨틱 청킹은 임베딩 유사도를 사용하여 텍스트에서 자연스러운 토픽 경계를 찾습니다. 고정된 토큰 수로 분할하는 대신 토픽이 변경되는 지점을 감지합니다.

```toml
[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3
```

알고리즘:

1. 텍스트를 문장으로 분할합니다
2. 각 문장의 임베딩을 계산합니다
3. 연속된 문장 간 코사인 유사도를 계산합니다
4. 유사도가 `breakpoint_threshold` 이하로 떨어지면 청크 경계를 삽입합니다
5. 작은 청크 (`min_tokens` 이하)를 인접 청크와 병합합니다

#### 청킹 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `strategy` | `String` | `"token"` | 청킹 전략: `"token"` 또는 `"semantic"` |
| `max_tokens` | `usize` | `512` | 청크당 최대 토큰 |
| `overlap_tokens` | `usize` | `64` | 연속 청크 간 겹침 (토큰 전략만) |
| `tokenizer` | `String` | `"cl100k_base"` | 토큰 카운팅을 위한 토크나이저명 |
| `min_tokens` | `usize` | `64` | 청크당 최소 토큰 (시맨틱 전략만) |
| `breakpoint_threshold` | `f64` | `0.3` | 토픽 경계의 유사도 하락 임계값 (시맨틱 전략만) |

#### 전략 선택

| 기준 | 토큰 인식 | 시맨틱 |
|------|----------|--------|
| 속도 | 빠름 (청킹 중 임베딩 호출 없음) | 느림 (문장별 임베딩 필요) |
| 품질 | 균일한 콘텐츠에 적합 | 다중 토픽 문서에 더 적합 |
| 예측 가능성 | 일관된 청크 크기 | 가변 청크 크기 |
| 사용 사례 | 채팅 로그, 짧은 메시지 | 긴 문서, 회의 노트 |

### 토픽 추출

PRX는 메모리 항목에서 자동으로 토픽을 추출하여 카테고리로 정리합니다. 토픽은 특정 도메인 내에서 필터링된 검색을 가능하게 하여 검색을 개선합니다.

#### 작동 방식

1. 청킹 후 각 청크가 토픽 키워드와 시맨틱 콘텐츠에 대해 분석됩니다
2. 토픽 추출기가 설정 가능한 분류 체계에서 하나 이상의 토픽 레이블을 할당합니다
3. 토픽이 메모리 항목과 함께 메타데이터로 저장됩니다
4. 리콜 시 쿼리가 선택적으로 토픽별로 필터링하여 결과를 좁힐 수 있습니다

#### 설정

```toml
[memory.topics]
enabled = true
max_topics_per_entry = 3
taxonomy = "auto"               # "auto", "fixed" 또는 "hybrid"
custom_topics = []              # taxonomy = "fixed" 또는 "hybrid"일 때만 사용
min_confidence = 0.6
```

#### 분류 체계 모드

| 모드 | 설명 |
|------|------|
| `auto` | 콘텐츠에서 토픽이 동적으로 생성됩니다. 필요에 따라 새 토픽이 생성됩니다. |
| `fixed` | `custom_topics`의 토픽만 할당됩니다. 어떤 토픽과도 일치하지 않는 콘텐츠는 미분류로 남습니다. |
| `hybrid` | `custom_topics`를 선호하지만 콘텐츠가 기존 레이블과 일치하지 않으면 새 토픽을 생성합니다. |

#### 토픽 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `enabled` | `bool` | `true` | 토픽 추출 활성화 또는 비활성화 |
| `max_topics_per_entry` | `usize` | `3` | 메모리 항목당 최대 토픽 레이블 |
| `taxonomy` | `String` | `"auto"` | 분류 체계 모드: `"auto"`, `"fixed"` 또는 `"hybrid"` |
| `custom_topics` | `[String]` | `[]` | fixed/hybrid 분류 체계를 위한 사용자 정의 토픽 레이블 |
| `min_confidence` | `f64` | `0.6` | 토픽 할당을 위한 최소 신뢰도 점수 (0.0--1.0) |

### 콘텐츠 필터링

모든 메시지가 장기 메모리에 저장할 가치가 있는 것은 아닙니다. 콘텐츠 필터는 자동 저장 휴리스틱을 적용하여 어떤 콘텐츠를 유지하고 어떤 것을 버릴지 결정합니다.

#### 자동 저장 휴리스틱

필터는 각 후보 메모리 항목을 여러 기준에 대해 평가합니다:

| 휴리스틱 | 설명 | 가중치 |
|----------|------|--------|
| **정보 밀도** | 고유 토큰 대 총 토큰 비율. 저밀도 텍스트 (예: "ok", "thanks")는 필터링됨 | 높음 |
| **참신성** | 기존 메모리와의 유사도. 이미 저장된 것과 너무 유사한 콘텐츠는 건너뜀 | 높음 |
| **관련성** | 사용자의 알려진 관심사 및 활성 토픽과의 시맨틱 유사도 | 중간 |
| **실행 가능성** | 행동 항목, 결정, 약속의 존재 (예: "I will...", "let's do...") | 중간 |
| **최신성 편향** | 최근 컨텍스트가 단기 관련성에 대해 더 높게 가중됨 | 낮음 |

가중 합으로 복합 점수가 계산됩니다. `autosave_threshold` 이하로 점수가 매겨진 항목은 유지되지 않습니다.

#### 설정

```toml
[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85        # 기존 메모리와 85% 이상 유사하면 건너뜀
min_length = 20                 # 20자보다 짧은 항목 건너뜀
max_length = 10000              # 10,000자보다 긴 항목 자름
exclude_patterns = [
    "^(ok|thanks|got it|sure)$",
    "^\\s*$",
]
```

#### 필터 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `enabled` | `bool` | `true` | 콘텐츠 필터링 활성화 또는 비활성화 |
| `autosave_threshold` | `f64` | `0.4` | 메모리를 유지하기 위한 최소 복합 점수 (0.0--1.0) |
| `novelty_threshold` | `f64` | `0.85` | 중복 제거 전 기존 메모리와의 최대 유사도 |
| `min_length` | `usize` | `20` | 메모리 항목의 최소 문자 길이 |
| `max_length` | `usize` | `10000` | 최대 문자 길이 (더 긴 항목은 잘림) |
| `exclude_patterns` | `[String]` | `[]` | 절대 저장하지 않아야 할 콘텐츠의 정규식 패턴 |

### 전체 파이프라인 예제

네 단계를 모두 결합하는 완전한 설정:

```toml
[memory]
backend = "embeddings"

[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
dimension = 768

[memory.vector]
enabled = true
index_type = "sqlite-vec"
top_k = 10
similarity_threshold = 0.5

[memory.chunker]
strategy = "semantic"
max_tokens = 1024
min_tokens = 64
breakpoint_threshold = 0.3

[memory.topics]
enabled = true
taxonomy = "hybrid"
custom_topics = ["coding", "architecture", "debugging", "planning"]

[memory.filter]
enabled = true
autosave_threshold = 0.4
novelty_threshold = 0.85
```

### 관련 페이지

- [메모리 시스템 개요](/ko/prx/memory/)
- [Embeddings 백엔드](#embeddings) -- 임베딩 프로바이더 설정
- [SQLite 백엔드](/ko/prx/memory/#sqlite) -- sqlite-vec 인덱스를 위한 로컬 스토리지
- [PostgreSQL 백엔드](/ko/prx/memory/#postgres) -- pgvector 인덱스를 위한 스토리지
- [메모리 정리](#hygiene) -- 압축 및 정리 전략

---

## 검색 증강 생성 (RAG) {#rag}

PRX는 에이전트의 메모리 및 지식 저장소에서 관련 컨텍스트로 LLM 응답을 향상시키기 위해 검색 증강 생성 (RAG)을 구현합니다. LLM의 파라메트릭 지식에만 의존하는 대신 RAG는 관련 문서를 검색하여 프롬프트에 주입합니다 -- 환각을 줄이고 응답을 사실적이고 최신의 정보에 기반시킵니다.

### 개요

RAG 파이프라인은 에이전트 루프의 모든 LLM 호출 전에 실행됩니다:

```
User Message
    │
    ▼
┌──────────────────────────┐
│  1. Query Formulation     │  사용자 메시지 + 대화 컨텍스트에서
│                           │  검색어 추출
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  2. Embedding Generation  │  설정된 임베딩 프로바이더를 사용하여
│                           │  쿼리를 벡터로 변환
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  3. Memory Search         │  메모리 백엔드를 통해 검색:
│                           │  벡터 유사도 + 전체 텍스트
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  4. Relevance Filtering   │  결과를 점수화하고 관련성
│                           │  임계값 이상으로 필터링
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  5. Context Injection     │  결과를 포맷하고 시스템 프롬프트 /
│                           │  컨텍스트 윈도우에 주입
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│  6. LLM Generation        │  모델이 전체 컨텍스트를 사용하여
│                           │  응답 생성
└──────────────────────────┘
```

### 설정

`config.toml`에서 RAG를 활성화합니다:

```toml
[memory]
backend = "embeddings"  # RAG는 embeddings 백엔드가 필요합니다

[memory.embeddings]
# 임베딩 프로바이더: "openai" | "ollama" | "local"
provider = "openai"
model = "text-embedding-3-small"
dimensions = 1536

# 벡터 저장소 백엔드
vector_store = "sqlite"  # "sqlite" | "postgres" | "qdrant"

[rag]
enabled = true

# 컨텍스트에 주입할 최대 검색 청크 수.
max_results = 10

# 청크가 포함되기 위한 최소 관련성 점수 (0.0~1.0).
relevance_threshold = 0.3

# RAG 컨텍스트에 할당된 최대 총 토큰.
# 컨텍스트 윈도우 오버플로를 방지합니다.
max_context_tokens = 4000

# max_context_tokens를 초과할 때 포함할 청크를
# 선택하는 전략.
# "top_k" -- 가장 높은 관련성 점수 우선
# "mmr" -- 최대 마진 관련성 (다양성 + 관련성)
selection_strategy = "top_k"
```

#### 임베딩 프로바이더

PRX는 여러 임베딩 프로바이더를 지원합니다:

| 프로바이더 | 모델 | 차원 | 참고 |
|-----------|------|------|------|
| OpenAI | text-embedding-3-small | 1536 | 최고의 품질/비용 비율 |
| OpenAI | text-embedding-3-large | 3072 | 최고 품질 |
| Ollama | nomic-embed-text | 768 | 로컬, API 비용 없음 |
| Ollama | mxbai-embed-large | 1024 | 로컬, 더 높은 품질 |
| Local | fastembed | 384 | 번들됨, 네트워크 불필요 |

임베딩 프로바이더 설정:

```toml
# OpenAI 임베딩
[memory.embeddings]
provider = "openai"
model = "text-embedding-3-small"
api_key = "${OPENAI_API_KEY}"

# Ollama 임베딩 (로컬)
[memory.embeddings]
provider = "ollama"
model = "nomic-embed-text"
endpoint = "http://localhost:11434"

# 내장 로컬 임베딩 (외부 서비스 불필요)
[memory.embeddings]
provider = "local"
model = "fastembed"
```

### 청킹 전략

문서가 임베딩되고 검색되기 전에 더 작은 청크로 분할되어야 합니다. PRX는 여러 청킹 전략을 지원합니다:

| 전략 | 설명 | 최적 용도 |
|------|------|----------|
| `fixed_size` | 겹침이 있는 고정 토큰 수로 분할 | 균일한 문서 |
| `sentence` | 문장 경계에서 분할 | 산문 및 자연 텍스트 |
| `paragraph` | 문단 경계에서 분할 | 구조화된 문서 |
| `semantic` | 임베딩을 사용하여 토픽 경계에서 분할 | 길고 다양한 문서 |
| `recursive` | 계층적 분할 (제목 > 문단 > 문장) | Markdown/코드 |

```toml
[rag.chunking]
strategy = "recursive"

# 토큰 단위의 대상 청크 크기.
chunk_size = 512

# 인접 청크 간 겹침 (경계에서 컨텍스트 손실 방지).
chunk_overlap = 64

# recursive 전략: 우선순위 순서의 구분자.
separators = ["\n## ", "\n### ", "\n\n", "\n", ". "]
```

### 검색 파이프라인

#### 단계 1-3: 쿼리, 임베딩, 검색

RAG 모듈은 사용자의 최신 메시지에서 검색 쿼리를 추출하고 (`query_reformulation = true`로 선택적으로 LLM을 통해 재구성), 임베딩 프로바이더를 사용하여 벡터로 변환하고, 모든 메모리 백엔드를 동시에 검색합니다 -- 벡터 유사도 (코사인)와 전체 텍스트 검색 (FTS5/pg_trgm). 결과가 병합되고 중복이 제거됩니다.

#### 단계 4: 관련성 필터링

각 결과는 0.0과 1.0 사이의 관련성 점수를 받습니다. `relevance_threshold` 이하의 결과는 폐기됩니다. 점수는 다음을 고려합니다:

- 벡터 코사인 유사도 (주요 신호)
- 전체 텍스트 매치 점수 (부스트 요인)
- 최신성 (최신 메모리가 약간의 부스트를 받음)
- 소스 우선순위 (핵심 메모리가 대화보다 높게 순위)

#### 단계 5: 컨텍스트 주입

필터링된 결과가 구조화된 XML 태그 (`<context><memory source="..." relevance="...">`)로 포맷되어 LLM 프롬프트에 주입됩니다. 주입된 총 컨텍스트는 컨텍스트 윈도우 오버플로를 방지하기 위해 `max_context_tokens`로 제한됩니다.

### 선택 전략

#### Top-K

기본 전략입니다. `max_context_tokens` 내에 맞는 가장 높은 점수의 K개 청크를 선택합니다. 단순하고 예측 가능하지만 여러 청크가 같은 토픽을 다룰 때 중복된 결과를 반환할 수 있습니다.

#### 최대 마진 관련성 (MMR)

MMR은 관련성과 다양성의 균형을 맞춥니다. 쿼리와 관련이 있으면서 이미 선택된 청크와 다른 청크를 반복적으로 선택합니다:

```toml
[rag]
selection_strategy = "mmr"

# Lambda는 관련성-다양성 트레이드오프를 제어합니다.
# 1.0 = 순수 관련성 (top_k와 동일)
# 0.0 = 순수 다양성
mmr_lambda = 0.7
```

MMR은 지식 베이스에 겹치거나 중복되는 정보가 포함된 경우 권장됩니다.

### 문서 인덱싱

#### 자동 인덱싱

`memory_store` 도구를 통해 저장된 메모리는 자동으로 임베딩되고 인덱싱됩니다. 추가 설정이 필요하지 않습니다.

#### 수동 문서 수집

대량 문서 수집의 경우 CLI를 사용합니다:

```bash
# 단일 파일 또는 디렉터리 인덱싱
prx rag index /path/to/document.md
prx rag index /path/to/docs/ --recursive

# 모든 문서 재인덱싱 (임베딩 재구성)
prx rag reindex
```

지원 형식: Markdown (`.md`), 일반 텍스트 (`.txt`), PDF (`.pdf`), HTML (`.html`), 소스 코드 (`.rs`, `.py`, `.js`).

### 성능 튜닝

| 파라미터 | 권장 |
|----------|------|
| `chunk_size` | Q&A의 경우 256-512 토큰, 요약의 경우 512-1024 |
| `chunk_overlap` | chunk_size의 10-20% |
| `max_results` | 대부분의 사용 사례에서 5-15 |
| `relevance_threshold` | 0.3-0.5 (품질에 따라 조정) |

### 보안 참고

- RAG 컨텍스트가 LLM 프롬프트에 주입됩니다. 에이전트가 접근할 권한이 없는 한 저장된 문서에 민감한 데이터가 포함되지 않도록 하세요.
- `memory.acl_enabled = true`일 때 RAG는 접근 제어 목록을 준수합니다. 현재 주체가 접근할 수 있는 메모리만 검색됩니다.
- 임베딩 API 호출은 문서 내용을 임베딩 프로바이더에 전송합니다. 민감한 데이터의 경우 로컬 임베딩 프로바이더 (`ollama` 또는 `local`)를 사용하세요.

### 관련 페이지

- [메모리 시스템](/ko/prx/memory/)
- [Embeddings](#embeddings)
- [벡터 검색](#vector-search)
- [SQLite 백엔드](/ko/prx/memory/#sqlite)
- [PostgreSQL 백엔드](/ko/prx/memory/#postgres)

---

## 메모리 정리 {#hygiene}

메모리 정리는 메모리 시스템을 건강하고 관련성 있으며 크기 예산 내에서 유지하는 자동 유지보수 프로세스를 의미합니다. PRX는 메모리를 압축, 중복 제거, 정리하기 위해 정기적으로 정리 작업을 실행합니다.

### 개요

정리 없이는 메모리 저장소가 무한히 커지고 관련 없는 항목이 검색 결과를 희석시켜 리콜 품질이 저하됩니다. 정리 시스템은 다음을 통해 이를 해결합니다:

- **압축** -- 관련된 메모리 그룹을 간결한 항목으로 요약합니다
- **중복 제거** -- 의미적으로 중복된 항목을 병합합니다
- **정리** -- 오래되거나 관련성이 낮은 메모리를 제거합니다
- **보관** -- 오래된 메모리를 콜드 스토리지로 이동합니다

### 정리 파이프라인

```
Trigger (schedule or threshold)
    │
    ▼
┌──────────────┐
│ Deduplication │──── 유사 중복 병합
└──────┬───────┘
       ▼
┌──────────────┐
│  Compaction   │──── 관련 항목 요약
└──────┬───────┘
       ▼
┌──────────────┐
│   Pruning     │──── 오래된 항목 제거
└──────┬───────┘
       ▼
┌──────────────┐
│   Archival    │──── 콜드 스토리지로 이동
└──────────────┘
```

### 설정

```toml
[memory.hygiene]
enabled = true
schedule = "daily"  # "hourly" | "daily" | "weekly"
max_entries = 10000
compaction_threshold = 100  # 그룹이 이 크기를 초과하면 압축
prune_after_days = 90
dedup_similarity_threshold = 0.95
```

### 수동 트리거

CLI에서 수동으로 정리를 트리거할 수 있습니다:

```bash
prx memory compact
prx memory prune --older-than 90d
prx memory stats
```

### 관련 페이지

- [메모리 시스템 개요](/ko/prx/memory/)
- [자기 진화 L1](/ko/prx/self-evolution/#l1-memory) -- 자기 진화에서의 메모리 압축
