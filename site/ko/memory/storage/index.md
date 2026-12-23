---
title: 스토리지 백엔드
description: "Memory 스토리지 백엔드 개요. JSON 파일 기반 스토리지, 벡터 확장이 있는 SQLite, 선택적 LanceDB 포함."
---
# 스토리지 백엔드

Memory는 메모리와 벡터 임베딩을 영속화하기 위한 여러 스토리지 백엔드를 지원합니다. `prx-memory-storage` 크레이트는 모든 백엔드가 구현하는 통합 인터페이스를 제공합니다.

## 사용 가능한 백엔드

| 백엔드 | 설정 값 | 벡터 지원 | 영속성 | 적합한 용도 |
|--------|--------|----------|-------|-----------|
| JSON | `json` | 항목에 임베딩 | 파일 기반 | 개발, 소규모 데이터셋 |
| SQLite | `sqlite` | 내장 벡터 컬럼 | 파일 기반 | 프로덕션, 중규모 데이터셋 |
| LanceDB | `lancedb` | 네이티브 벡터 인덱스 | 디렉토리 기반 | 대규모 데이터셋, 빠른 ANN 검색 |

::: tip 기본 백엔드
기본 백엔드는 JSON(`PRX_MEMORY_BACKEND=json`)으로 추가 설정이 필요 없습니다. 프로덕션 배포에는 SQLite를 권장합니다.
:::

## JSON 백엔드

가장 단순한 백엔드로 모든 메모리를 단일 JSON 파일에 저장합니다. 개발, 테스트, 소규모 메모리 세트(10,000개 항목 미만)에 이상적입니다.

```bash
PRX_MEMORY_BACKEND=json
PRX_MEMORY_DB=./data/memory-db.json
```

**장점:**
- 제로 설정 -- 파일 경로만 지정.
- 사람이 읽을 수 있음 -- 모든 텍스트 편집기로 검사 및 편집 가능.
- 이식성 -- 파일을 복사하여 전체 메모리 데이터베이스를 이동.

**한계:**
- 시작 시 전체 파일이 메모리에 로드됨.
- 쓰기 작업이 전체 파일을 다시 씀.
- 인덱스 벡터 검색 없음 -- 유사도를 위한 브루트 포스 스캔.

## SQLite 백엔드

SQLite는 ACID 트랜잭션, 인덱스 쿼리, 효율적인 유사도 검색을 위한 내장 벡터 컬럼 지원을 제공합니다.

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

상세 설정은 [SQLite 스토리지](#sqlite)를 참조하세요.

## LanceDB 백엔드 (선택적)

LanceDB는 열 형식 스토리지가 있는 네이티브 근사 최근접 이웃(ANN) 벡터 검색을 제공합니다. `lancedb-backend` 기능 플래그로 활성화합니다:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

```bash
PRX_MEMORY_BACKEND=lancedb
PRX_MEMORY_DB=./data/lancedb
```

::: warning 기능 플래그 필요
LanceDB 지원은 기본 빌드에 포함되지 않습니다. 컴파일 시 `lancedb-backend` 기능 플래그를 활성화해야 합니다.
:::

## 백엔드 선택

| 시나리오 | 권장 백엔드 |
|---------|-----------|
| 로컬 개발 | JSON |
| 10만 항목 미만의 프로덕션 | SQLite |
| 10만 항목 초과의 프로덕션 | LanceDB |
| 사람이 읽을 수 있는 스토리지 필요 | JSON |
| ACID 트랜잭션 필요 | SQLite |
| 빠른 ANN 벡터 검색 필요 | LanceDB |

## 스토리지 작업

Memory는 스토리지 유지 관리를 위한 도구를 제공합니다:

| 도구 | 설명 |
|------|------|
| `memory_export` | 모든 메모리를 이식 가능한 형식으로 내보내기 |
| `memory_import` | 내보내기에서 메모리 가져오기 |
| `memory_migrate` | 스토리지 백엔드 간 마이그레이션 |
| `memory_compact` | 스토리지 최적화 및 공간 회수 |
| `memory_reembed` | 새 모델로 모든 메모리 재임베딩 |

## 다음 단계

- [SQLite 스토리지](#sqlite) -- SQLite 설정 및 튜닝
- [벡터 검색](#vector-search) -- 벡터 유사도 검색 작동 방식
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수

---

## SQLite 스토리지 {#sqlite}

SQLite 백엔드는 ACID 트랜잭션, 인덱스 쿼리, 내장 벡터 컬럼 지원이 있는 강력한 파일 기반 스토리지 엔진을 제공합니다. 최대 100,000개 메모리를 처리하는 프로덕션 배포에 권장되는 백엔드입니다.

### 설정

```bash
PRX_MEMORY_BACKEND=sqlite
PRX_MEMORY_DB=./data/memory.db
```

데이터베이스 파일은 첫 번째 실행 시 자동으로 생성됩니다. 모든 테이블, 인덱스, 벡터 컬럼은 Memory가 초기화합니다.

### 스키마 개요

SQLite 백엔드는 메모리를 구조화된 스키마에 저장합니다:

| 컬럼 | 타입 | 설명 |
|------|------|------|
| `id` | TEXT | 고유 메모리 식별자 |
| `text` | TEXT | 메모리 내용 |
| `scope` | TEXT | 메모리 범위 (global, project 등) |
| `tags` | TEXT | 태그의 JSON 배열 |
| `importance` | REAL | 중요도 점수 (0.0--1.0) |
| `created_at` | TEXT | ISO 8601 타임스탬프 |
| `updated_at` | TEXT | ISO 8601 타임스탬프 |
| `embedding` | BLOB | 벡터 임베딩 (활성화된 경우) |
| `metadata` | TEXT | 추가 JSON 메타데이터 |

### 벡터 스토리지

임베딩이 활성화되면 벡터 데이터는 메모리 항목과 동일한 테이블의 BLOB 컬럼에 저장됩니다. 이 코로케이션으로 쿼리가 단순화되고 조인 오버헤드를 방지합니다.

벡터 유사도 검색은 저장된 벡터에 대한 브루트 포스 코사인 유사도 계산을 사용합니다. 100,000개 항목 미만의 데이터셋의 경우 1초 미만의 쿼리 시간을 제공합니다 (벤치마크 기준 p95 123ms 미만).

### 유지 관리

#### 압축

시간이 지남에 따라 삭제 및 업데이트로 인해 조각난 공간이 생길 수 있습니다. `memory_compact`를 사용하여 공간을 회수합니다:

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

#### 백업

SQLite 데이터베이스 파일은 서버가 중지된 동안 단순히 파일을 복사하여 백업할 수 있습니다:

```bash
cp ./data/memory.db ./data/memory.db.backup
```

::: warning
서버가 실행 중일 때 데이터베이스 파일을 복사하지 마세요. SQLite는 WAL(Write-Ahead Logging)을 사용하며 쓰기 중 파일 복사는 손상된 백업을 생성할 수 있습니다. 먼저 서버를 중지하거나 안전한 내보내기를 위해 `memory_export` 도구를 사용하세요.
:::

#### JSON에서 마이그레이션

JSON 백엔드에서 SQLite로 마이그레이션하려면:

1. `memory_export`를 사용하여 메모리를 내보냅니다.
2. 백엔드 설정을 SQLite로 변경합니다.
3. `memory_import`를 사용하여 내보낸 데이터를 가져옵니다.

또는 직접 마이그레이션을 위해 `memory_migrate` 도구를 사용합니다.

### 다음 단계

- [벡터 검색](#vector-search) -- 내부적으로 유사도 검색이 작동하는 방법
- [스토리지 개요](/ko/memory/storage/) -- 모든 백엔드 비교
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수

---

## 벡터 검색 {#vector-search}

벡터 검색은 Memory에서 시맨틱 메모리 검색을 가능하게 하는 핵심 메커니즘입니다. 키워드를 매칭하는 대신 벡터 검색은 쿼리와 메모리 임베딩 간의 수학적 유사도를 비교하여 개념적으로 관련된 결과를 찾습니다.

### 동작 방식

1. **쿼리 임베딩:** 회상 쿼리가 설정된 임베딩 프로바이더로 전송되어 벡터를 생성합니다.
2. **유사도 계산:** 쿼리 벡터가 코사인 유사도를 사용하여 저장된 모든 메모리 벡터와 비교됩니다.
3. **점수 산정:** 각 메모리는 -1.0에서 1.0 사이의 유사도 점수를 받습니다 (높을수록 유사).
4. **랭킹:** 결과는 점수순으로 정렬되고 다른 신호(어휘 매칭, 중요도, 최신성)와 결합됩니다.

```mermaid
graph TB
    QUERY["Recall Query<br/>'SQL injection prevention'"]
    QEMBED["Query Embedding<br/>[0.12, -0.03, 0.87, ...]"]

    subgraph Storage["Stored Memory Vectors"]
        M1["Memory 1<br/>[0.11, -0.02, 0.85, ...]<br/>similarity: 0.97"]
        M2["Memory 2<br/>[0.45, 0.12, -0.33, ...]<br/>similarity: 0.23"]
        M3["Memory 3<br/>[0.09, -0.05, 0.82, ...]<br/>similarity: 0.94"]
    end

    RESULTS["Ranked Results<br/>1. Memory 1 (0.97)<br/>2. Memory 3 (0.94)<br/>3. Memory 2 (0.23)"]

    QUERY --> QEMBED
    QEMBED --> M1
    QEMBED --> M2
    QEMBED --> M3
    M1 --> RESULTS
    M2 --> RESULTS
    M3 --> RESULTS
```

### 코사인 유사도

Memory는 거리 메트릭으로 코사인 유사도를 사용합니다. 코사인 유사도는 크기를 무시하고 두 벡터 사이의 각도를 측정합니다:

```
similarity(A, B) = (A . B) / (|A| * |B|)
```

| 점수 | 의미 |
|------|------|
| 0.95--1.0 | 거의 동일한 의미 |
| 0.80--0.95 | 매우 관련됨 |
| 0.60--0.80 | 어느 정도 관련됨 |
| < 0.60 | 관련 없을 가능성 높음 |

### 결합 랭킹

벡터 유사도는 Memory의 다중 신호 랭킹에서 하나의 신호입니다. 최종 점수는 다음을 결합합니다:

| 신호 | 가중치 | 설명 |
|------|--------|------|
| 벡터 유사도 | 높음 | 임베딩 비교에서 시맨틱 관련성 |
| 어휘 매칭 | 중간 | 쿼리와 메모리 텍스트 간 키워드 중복 |
| 중요도 점수 | 중간 | 사용자 할당 또는 시스템 계산 중요도 |
| 최신성 | 낮음 | 더 최근의 메모리가 작은 부스트를 받음 |

정확한 가중치는 회상 설정과 임베딩 및 리랭킹이 활성화되어 있는지에 따라 다릅니다.

### 성능

10만 항목 벤치마크 결과:

| 지표 | 값 |
|------|-----|
| 데이터셋 크기 | 100,000개 항목 |
| p95 지연 시간 | 122.683ms |
| 임계값 | < 300ms |
| 방법 | 어휘 + 중요도 + 최신성 (네트워크 호출 없이) |

::: info
이 벤치마크는 네트워크 임베딩이나 리랭크 호출 없이 검색 랭킹 경로만 측정합니다. 엔드투엔드 지연 시간은 프로바이더 응답 시간에 따라 다릅니다.
:::

### 스케일링 고려 사항

| 데이터셋 크기 | 권장 방법 |
|------------|---------|
| < 10,000개 | 브루트 포스 코사인 유사도 (JSON 또는 SQLite 백엔드) |
| 10,000--100,000개 | 인메모리 벡터 스캔이 있는 SQLite |
| > 100,000개 | ANN 인덱싱이 있는 LanceDB |

100,000개 이상의 항목 데이터셋의 경우 서브 선형 쿼리 시간을 제공하는 근사 최근접 이웃(ANN) 검색을 위해 LanceDB 백엔드를 활성화합니다.

### 다음 단계

- [임베딩 엔진](/ko/memory/embedding/) -- 벡터가 생성되는 방법
- [리랭킹](/ko/memory/embedding/#reranking) -- 2단계 정밀도 향상
- [스토리지 백엔드](/ko/memory/storage/) -- 올바른 스토리지 백엔드 선택
