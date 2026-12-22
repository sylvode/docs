---
title: LLM 라우터
description: 모델 선택, 비용 최적화, 품질 균형을 위한 PRX 지능형 LLM 라우터 개요입니다.
---
# LLM 라우터

PRX 라우터는 각 요청에 대해 최적의 LLM 프로바이더와 모델을 자동으로 선택하는 지능형 모델 선택 시스템입니다. 여러 라우팅 전략을 사용하여 품질, 비용, 지연 시간의 균형을 맞춥니다.

## 개요

단일 모델만 항상 사용하는 대신 라우터는 다음을 기반으로 설정된 모델 중에서 동적으로 선택합니다:

- 쿼리 복잡도 및 유형
- 모델 기능 점수 및 Elo 레이팅
- 비용 제약
- 지연 시간 요구 사항
- 과거 성능 데이터

## 라우팅 전략

| 전략 | 설명 | 최적 용도 |
|------|------|----------|
| [휴리스틱](#heuristic) | 쿼리 특성을 사용한 규칙 기반 점수 | 간단한 설정, 예측 가능한 동작 |
| [KNN](#knn) | 과거 성공적인 쿼리와의 시맨틱 유사도 | 학습된 라우팅, 높은 정확도 |
| [Automix](#automix) | 저렴하게 시작하고 신뢰도 낮으면 에스컬레이션 | 비용 최적화 |

## 설정

```toml
[router]
enabled = true
strategy = "heuristic"  # "heuristic" | "knn" | "automix"
default_model = "anthropic/claude-sonnet-4-6"

[router.models]
cheap = "anthropic/claude-haiku"
standard = "anthropic/claude-sonnet-4-6"
premium = "anthropic/claude-opus-4-6"
```

## 관련 페이지

- [휴리스틱 라우터](#heuristic)
- [KNN 라우터](#knn)
- [Automix 라우터](#automix)
- [LLM 프로바이더](/ko/prx/providers/)

---

## 휴리스틱 라우터 {#heuristic}

휴리스틱 라우터는 규칙 기반 점수 시스템을 사용하여 각 쿼리에 최적의 모델을 선택합니다. 쿼리 특성 (길이, 복잡도, 도구 요구 사항)을 분석하고 모델 기능 프로필과 매칭합니다.

### 작동 방식

1. **특성 추출** -- 길이, 키워드 패턴, 도구 요구 사항에 대해 쿼리 분석
2. **기능 점수** -- 추출된 특성을 기반으로 각 모델의 적합성 점수 산출
3. **비용 가중치** -- 간단한 쿼리에 저렴한 모델을 선호하도록 비용 선호도 적용
4. **선택** -- 최소 품질 임계값을 충족하는 최고 점수 모델 선택

### 점수 요소

| 요소 | 가중치 | 설명 |
|------|--------|------|
| 기능 매칭 | 0.4 | 쿼리 유형을 처리하는 모델의 능력 |
| Elo 레이팅 | 0.2 | 과거 모델 성능 |
| 비용 효율성 | 0.2 | 달러당 토큰 |
| 지연 시간 | 0.1 | 평균 응답 시간 |
| 컨텍스트 윈도우 | 0.1 | 대화 컨텍스트에 맞는지 여부 |

### 설정

```toml
[router]
strategy = "heuristic"

[router.heuristic]
complexity_threshold = 0.6
prefer_cheap_below = 0.4
elo_weight = 0.2
cost_weight = 0.2
```

### 관련 페이지

- [라우터 개요](/ko/prx/router/)
- [KNN 라우터](#knn)
- [Automix 라우터](#automix)

---

## KNN 라우터 {#knn}

KNN (K-최근접 이웃) 라우터는 시맨틱 유사도를 사용하여 들어오는 쿼리를 알려진 최적 모델 할당이 있는 과거 쿼리 데이터베이스와 매칭합니다. 이를 통해 시간이 지남에 따라 개선되는 학습된 라우팅이 가능합니다.

### 작동 방식

1. **쿼리 임베딩** -- 들어오는 쿼리를 벡터 임베딩으로 변환
2. **KNN 검색** -- 임베딩 저장소에서 가장 유사한 K개의 과거 쿼리 찾기
3. **투표** -- K개 이웃의 모델 할당을 집계
4. **선택** -- 가장 많은 투표를 받은 모델 선택 (유사도로 가중)

### 학습 데이터

KNN 라우터는 다음에서 데이터셋을 구축합니다:

- 품질 평가가 포함된 에이전트 세션 로그
- 프롬프트 진화에서의 A/B 테스트 결과
- 수동 피드백 및 수정

### 설정

```toml
[router]
strategy = "knn"

[router.knn]
k = 5
embedding_provider = "ollama"
embedding_model = "nomic-embed-text"
min_similarity = 0.6
min_dataset_size = 100
fallback_strategy = "heuristic"
```

### 콜드 스타트

학습 데이터가 충분하지 않은 경우 (`min_dataset_size` 미만) KNN 라우터는 휴리스틱 전략으로 폴백합니다.

### 관련 페이지

- [라우터 개요](/ko/prx/router/)
- [휴리스틱 라우터](#heuristic)
- [Automix 라우터](#automix)
- [Embeddings 메모리](/ko/prx/memory/retrieval#embeddings)

---

## Automix 라우터 {#automix}

Automix 라우터는 모든 쿼리를 저렴한 모델로 시작하고 초기 응답의 신뢰도가 임계값 이하인 경우에만 프리미엄 모델로 에스컬레이션하여 비용을 최적화합니다.

### 작동 방식

1. **초기 쿼리** -- 저렴한 모델로 쿼리 전송
2. **신뢰도 확인** -- 응답 신뢰도 점수 평가
3. **필요시 에스컬레이션** -- 신뢰도가 임계값 이하이면 프리미엄 모델로 다시 쿼리
4. **반환** -- 첫 번째 신뢰도 높은 응답 반환

### 신뢰도 점수

신뢰도는 다음을 기반으로 평가됩니다:

- 응답에서 자체 보고된 신뢰도
- 헤지 표현의 존재 ("I'm not sure", "might be")
- 응답의 토큰 수준 엔트로피
- 도구 호출 성공률

### 설정

```toml
[router]
strategy = "automix"

[router.automix]
enabled = true
confidence_threshold = 0.7
cheap_model = "anthropic/claude-haiku"
premium_model = "anthropic/claude-opus-4-6"
max_escalations = 1
```

### 비용 절감

일반적인 사용에서 Automix는 쿼리의 60-80%를 저렴한 모델로 라우팅하여 복잡한 쿼리에 대한 품질을 유지하면서 상당한 비용 절감을 달성합니다.

### 관련 페이지

- [라우터 개요](/ko/prx/router/)
- [휴리스틱 라우터](#heuristic)
- [KNN 라우터](#knn)
