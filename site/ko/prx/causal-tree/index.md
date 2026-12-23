---
title: 인과 트리 엔진
description: PRX 인과 트리 엔진 (CTE) 개요 — 투기적 다중 분기 예측, 리허설, 스코어링, 자동 서킷 브레이커.
---
# 인과 트리 엔진

인과 트리 엔진 (Causal Tree Engine, CTE)은 최종 응답을 커밋하기 전에 여러 응답 전략을 병렬로 평가하는 투기적 실행 시스템입니다. PRX 에이전트 파이프라인에서 인텐트 분류와 LLM 호출 사이에 통합됩니다.

> **기본적으로 비활성화됨.** CTE는 옵트인 기능입니다. 설정 파일에서 `causal_tree.enabled = true`로 활성화하세요.

## 작동 흐름

```text
스냅샷 → 확장 → 리허설 → 스코어링 → 선택 → 피드백
```

1. **스냅샷** — 현재 인과 상태 캡처 (세션 컨텍스트, 예산, 제약 조건)
2. **확장** — 후보 분기 생성 (직접 응답, 도구 사용, 하위 에이전트 위임 등)
3. **리허설** — 유망한 분기의 경량 "드라이 런"을 읽기 전용 모드로 실행
4. **스코어링** — 신뢰도, 비용, 지연 시간의 가중 복합으로 분기 순위 지정
5. **선택** — 최고 점수 분기가 임계값을 충족하면 커밋, 그렇지 않으면 폴백
6. **피드백** — 관측 가능성 및 향후 학습을 위해 결정 로그 기록

## CTE 활성화 시기

| 시나리오 | 권장 사항 |
|----------|----------|
| 단순 Q&A, 캐주얼 채팅 | CTE **비활성화** 유지 |
| 다단계 도구 사용 워크플로 | CTE 활성화 |
| 자율 에이전트 작업 (Xin / 자기 진화) | CTE 활성화 |
| 비용 민감 배포 | CTE 활성화 및 `extra_token_ratio_limit` 엄격 설정 |

## 빠른 시작

PRX 설정 파일 (`~/.openprx/config.toml`)에 추가:

```toml
[causal_tree]
enabled = true
```

다른 모든 매개변수에는 합리적인 기본값이 있습니다. 전체 매개변수 목록은 [설정 레퍼런스](#configuration)를 참조하세요.

## 서킷 브레이커

- `circuit_breaker_threshold`회 연속 실패 후 (기본값: 5회), CTE가 트립되고 모든 요청이 바이패스
- `circuit_breaker_cooldown_secs` (기본값: 60초) 후 서킷 브레이커가 재시도 허용
- 1회 성공으로 실패 카운터 리셋

## 메트릭

| 메트릭 | 설명 |
|--------|------|
| `hit_at_1_ratio` | 1순위 분기가 정답이었던 비율 |
| `hit_at_3_ratio` | 정답 분기가 상위 3개에 포함된 비율 |
| `wasted_speculation_ratio` | 실행되었지만 사용되지 않은 리허설 비율 |
| `commit_success_rate` | 커밋 성공률 |
| `avg_extra_latency_ms` | 실행당 평균 추가 지연 시간 |
| `circuit_breaker_trips` | 서킷 브레이커 트립 횟수 |

## 관련 페이지

- [설정 레퍼런스](#configuration)
- [에이전트 런타임](/ko/prx/agent/runtime)
- [LLM 라우터](/ko/prx/router/)
- [관측 가능성](/ko/prx/observability/)

---

## CTE 설정 레퍼런스 {#configuration}

인과 트리 엔진은 PRX 설정 파일의 `[causal_tree]` 섹션에서 구성합니다.

> **CTE는 기본적으로 비활성화되어 있습니다.** 아래 모든 매개변수는 `causal_tree.enabled = true`일 때만 적용됩니다.

### 전체 설정 예시

```toml
[causal_tree]
enabled = true

w_confidence = 0.50
w_cost = 0.25
w_latency = 0.25

write_decision_log = true
write_metrics = true

[causal_tree.policy]
max_branches = 3
commit_threshold = 0.62
extra_token_ratio_limit = 0.35
extra_latency_budget_ms = 300
rehearsal_timeout_ms = 5000
default_side_effect_mode = "read_only"
circuit_breaker_threshold = 5
circuit_breaker_cooldown_secs = 60
```

### 매개변수 레퍼런스

#### 최상위 매개변수

| 매개변수 | 타입 | 기본값 | 설명 |
|----------|------|--------|------|
| `enabled` | bool | `false` | 마스터 스위치. `false`이면 CTE가 완전히 바이패스됩니다. |
| `w_confidence` | f32 | `0.50` | 신뢰도 차원의 스코어링 가중치. |
| `w_cost` | f32 | `0.25` | 비용 페널티의 스코어링 가중치. |
| `w_latency` | f32 | `0.25` | 지연 시간 페널티의 스코어링 가중치. |
| `write_decision_log` | bool | `true` | 활성화 시 각 CTE 결정의 구조화된 로그 출력. |
| `write_metrics` | bool | `true` | 활성화 시 CTE 성능 메트릭 수집. |

#### 정책 매개변수 (`[causal_tree.policy]`)

| 매개변수 | 타입 | 기본값 | 설명 |
|----------|------|--------|------|
| `max_branches` | usize | `3` | 요청당 최대 후보 분기 수. |
| `commit_threshold` | f32 | `0.62` | 분기를 커밋하기 위한 최소 복합 점수. |
| `extra_token_ratio_limit` | f32 | `0.35` | 기준 요청 대비 CTE 오버헤드의 최대 토큰 비율. |
| `extra_latency_budget_ms` | u64 | `300` | CTE 파이프라인의 최대 추가 지연 시간 (밀리초). |
| `rehearsal_timeout_ms` | u64 | `5000` | 단일 리허설 타임아웃 (밀리초). |
| `default_side_effect_mode` | string | `"read_only"` | 리허설 부작용 모드. `"read_only"` / `"dry_run"` / `"live"`. |
| `circuit_breaker_threshold` | u32 | `5` | 서킷 브레이커 트립까지의 연속 실패 횟수. |
| `circuit_breaker_cooldown_secs` | u64 | `60` | 서킷 브레이커 쿨다운 기간 (초). |

### 최소 설정

```toml
[causal_tree]
enabled = true
```

### 관련 페이지

- [인과 트리 엔진 개요](/ko/prx/causal-tree/)
- [전체 설정 레퍼런스](/ko/prx/config/reference)
