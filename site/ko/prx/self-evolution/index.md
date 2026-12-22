---
title: 자기 진화 시스템
description: 자율적 에이전트 개선을 위한 PRX 3계층 자기 진화 시스템 개요입니다.
---
# 자기 진화 시스템

PRX에는 에이전트가 시간이 지남에 따라 자율적으로 동작을 개선할 수 있는 3계층 자기 진화 시스템이 포함되어 있습니다. 이 시스템은 에이전트 성능을 지속적으로 분석하고 단계적인 개선을 적용합니다 -- 메모리 최적화에서 프롬프트 튜닝, 전략적 정책 변경까지.

## 개요

자기 진화는 각각 다른 추상화 수준에서 작동하는 세 개의 계층으로 구성됩니다:

| 계층 | 범위 | 빈도 | 위험 |
|------|------|------|------|
| [L1: 메모리](#l1-memory) | 메모리 압축, 토픽 클러스터링 | 매 세션 | 낮음 |
| [L2: 프롬프트](#l2-prompt) | 시스템 프롬프트 최적화, A/B 테스트 | 주간/일간 | 중간 |
| [L3: 전략](#l3-strategy) | 도구 정책, 라우팅 규칙, 거버넌스 | 주간/월간 | 높음 |

## 아키텍처

```
┌───────────────────────────────────────┐
│         Self-Evolution Engine          │
│                                        │
│  L3: Strategy    ← Low frequency       │
│    ├── Tool policy tuning              │
│    ├── Routing optimization            │
│    └── Governance adjustments          │
│                                        │
│  L2: Prompt      ← Medium frequency    │
│    ├── System prompt refinement        │
│    └── A/B testing framework           │
│                                        │
│  L1: Memory      ← High frequency      │
│    ├── Memory compaction               │
│    └── Topic clustering                │
└───────────────────────────────────────┘
```

## 안전 우선

모든 진화 제안은 실행 전에 안전 파이프라인을 통과합니다. 롤백 보호 및 무결성 검사에 대한 자세한 내용은 [안전](/ko/prx/self-evolution/pipeline#safety)을 참조하세요.

## 설정

```toml
[self_evolution]
enabled = false  # 옵트인 전용
auto_apply = false  # 기본적으로 수동 승인 필요

[self_evolution.l1]
enabled = true
schedule = "after_session"

[self_evolution.l2]
enabled = false
schedule = "weekly"

[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
```

## 관련 페이지

- [L1: 메모리 압축](#l1-memory)
- [L2: 프롬프트 최적화](#l2-prompt)
- [L3: 전략 튜닝](#l3-strategy)
- [진화 파이프라인](/ko/prx/self-evolution/pipeline)
- [안전 및 롤백](/ko/prx/self-evolution/pipeline#safety)

---

## L1: 메모리 진화 {#l1-memory}

레이어 1은 가장 빈번하고 위험이 가장 낮은 자기 진화 계층입니다. 에이전트의 메모리 시스템에서 작동하며 중복된 항목을 자동으로 압축하고 관련된 메모리를 토픽별로 클러스터링합니다.

### 개요

L1 진화는 매 세션 후 (또는 설정 가능한 일정에 따라) 실행되며 다음을 수행합니다:

- **압축** -- 여러 관련 메모리 항목을 간결한 요약으로 병합
- **토픽 클러스터링** -- 시맨틱 유사도로 메모리를 그룹화
- **관련성 점수** -- 접근 빈도에 따라 메모리 가중치 조정
- **정리** -- 오래되었거나 모순된 메모리 제거

### 작동 방식

1. 세션 종료 후 L1이 새로 저장된 메모리를 분석합니다
2. 임베딩 유사도를 사용하여 관련 항목의 클러스터를 식별합니다
3. 크기 임계값을 초과하는 클러스터를 요약으로 압축합니다
4. 리콜 빈도에 따라 메모리 관련성 점수를 업데이트합니다

### 설정

```toml
[self_evolution.l1]
enabled = true
schedule = "after_session"  # 또는 "hourly", "daily"
compaction_threshold = 10
cluster_similarity = 0.8
min_access_count = 2
```

### 관련 페이지

- [자기 진화 개요](/ko/prx/self-evolution/)
- [메모리 정리](/ko/prx/memory/retrieval#hygiene)
- [L2: 프롬프트 최적화](#l2-prompt)

---

## L2: 프롬프트 진화 {#l2-prompt}

레이어 2는 에이전트의 시스템 프롬프트를 다듬기 위해 중간 빈도로 작동합니다. 대화 품질 메트릭을 분석하고 프롬프트 수정을 제안하며, 영구 채택 전에 A/B 프레임워크를 통해 테스트합니다.

### 개요

L2 진화가 다루는 영역:

- **시스템 프롬프트 다듬기** -- 지시사항의 명확성과 작업 범위 개선
- **페르소나 튜닝** -- 톤, 상세도, 커뮤니케이션 스타일 조정
- **도구 사용 지시사항** -- LLM에 도구가 설명되는 방식 최적화
- **A/B 테스트** -- 배포 전 프롬프트 변경을 통계적으로 검증

### A/B 테스트 프레임워크

프롬프트 수정이 제안되면 L2는 설정 가능한 평가 기간 동안 원본과 수정된 프롬프트를 병렬로 실행합니다:

1. **트래픽 분배** -- 원본과 후보 프롬프트를 번갈아 사용
2. **메트릭 수집** -- 작업 완료율, 사용자 만족도, 도구 사용 효율성 추적
3. **통계 테스트** -- 유의성 테스트를 적용하여 승자 결정
4. **승격 또는 롤백** -- 승자를 채택하거나 원본 유지

### 설정

```toml
[self_evolution.l2]
enabled = false
schedule = "weekly"
min_samples = 50
confidence_level = 0.95
max_concurrent_experiments = 2
```

### 관련 페이지

- [자기 진화 개요](/ko/prx/self-evolution/)
- [L1: 메모리 진화](#l1-memory)
- [L3: 전략 튜닝](#l3-strategy)
- [안전 및 롤백](/ko/prx/self-evolution/pipeline#safety)

---

## L3: 전략 진화 {#l3-strategy}

레이어 3은 가장 높은 영향력과 가장 낮은 빈도의 진화 계층입니다. 에이전트의 전략적 동작 -- 도구 접근 정책, LLM 라우팅 규칙, 거버넌스 파라미터를 수정합니다. 광범위한 영향으로 인해 L3 변경은 항상 명시적 승인을 필요로 합니다.

### 개요

L3 진화가 다루는 영역:

- **도구 정책 튜닝** -- 사용 가능한 도구와 권한 수준 조정
- **라우팅 최적화** -- 성능 데이터를 기반으로 모델 선택 휴리스틱 다듬기
- **거버넌스 파라미터** -- 안전 임계값, 레이트 리밋, 승인 워크플로우 튜닝
- **비용 최적화** -- 품질과 리소스 사용 사이의 균형

### 작동 방식

1. L3이 주/월 단위로 집계 성능 데이터를 수집합니다
2. 패턴을 식별합니다 (예: 더 저렴한 모델이 쿼리의 80%를 적절히 처리)
3. 예상 영향 분석과 함께 전략적 변경을 제안합니다
4. 변경이 사람의 승인을 위해 대기열에 놓입니다
5. 승인된 변경이 자동 롤백 기능과 함께 적용됩니다

### 설정

```toml
[self_evolution.l3]
enabled = false
schedule = "monthly"
require_approval = true
rollback_window_hours = 168  # 7일
max_policy_changes_per_cycle = 3
```

### 관련 페이지

- [자기 진화 개요](/ko/prx/self-evolution/)
- [L2: 프롬프트 최적화](#l2-prompt)
- [진화 파이프라인](/ko/prx/self-evolution/pipeline)
- [안전 및 롤백](/ko/prx/self-evolution/pipeline#safety)
