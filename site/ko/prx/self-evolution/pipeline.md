---
title: 진화 파이프라인
description: PRX의 4단계 자기 진화 파이프라인 -- 게이트, 분석, 판단, 실행입니다.
---
# 진화 파이프라인

PRX의 모든 자기 진화 제안은 게이트, 분석, 판단, 실행의 4단계 파이프라인을 통과합니다. 이 파이프라인은 변경이 합리적이고 안전하며 되돌릴 수 있도록 합니다.

## 파이프라인 단계

```
┌────────┐    ┌─────────┐    ┌────────┐    ┌─────────┐
│  Gate  │───►│ Analyze │───►│ Judge  │───►│ Execute │
└────────┘    └─────────┘    └────────┘    └─────────┘
```

### 1. 게이트

게이트 단계는 진화 주기를 트리거해야 하는지 결정합니다. 확인 사항:

- 스케줄 조건 (시간 기반 트리거)
- 데이터 충분성 (분석을 위한 충분한 샘플)
- 시스템 상태 (활성 인시던트 없음)
- 레이트 리밋 (시간 창당 최대 변경 수)

### 2. 분석

분석 단계는 수집된 데이터를 검토하여 개선 기회를 식별합니다:

- 성능 메트릭 집계
- 패턴 감지 및 이상 식별
- 기준선과의 비교
- 예상 영향 추정치가 포함된 제안 생성

### 3. 판단

판단 단계는 안전성과 정확성에 대해 제안을 평가합니다:

- 사전 정의된 불변값에 대한 무결성 검사
- 위험 평가 점수
- 기존 정책과의 충돌 감지
- 승인 라우팅 (L1은 자동, L3은 수동)

### 4. 실행

실행 단계는 승인된 변경을 적용합니다:

- 롤백 스냅샷 생성
- 변경을 원자적으로 적용
- 회귀 신호 모니터링
- 무결성 검사 실패 시 자동 롤백

## 설정

```toml
[self_evolution.pipeline]
gate_check_interval_secs = 3600
min_data_points = 100
health_check_url = "http://localhost:3120/health"
```

## 관련 페이지

- [자기 진화 개요](/ko/prx/self-evolution/)
- [안전 및 롤백](#safety)

---

## 진화 안전 {#safety}

안전은 자기 진화 시스템의 최우선 순위입니다. 모든 변경에는 롤백 기능, 사전/사후 무결성 검사, 유해한 수정을 방지하기 위한 자동 회귀 감지가 포함됩니다.

### 안전 메커니즘

#### 롤백 보호

모든 진화 변경은 적용 전에 스냅샷을 생성합니다. 문제가 감지되면 시스템은 즉시 이전 상태로 되돌릴 수 있습니다:

- **자동 롤백** -- 변경 후 무결성 검사 실패 시 트리거
- **수동 롤백** -- 사람이 시작하는 복원을 위해 CLI를 통해 사용 가능
- **시간 기반 롤백** -- 롤백 기간 내에 명시적으로 확인되지 않으면 변경이 자동 복원

#### 무결성 검사

모든 변경 전후에 시스템이 검증합니다:

- 핵심 기능이 여전히 작동하는지 (스모크 테스트)
- 안전 불변값이 유지되는지 (예: 보안 정책 약화 없음)
- 성능 메트릭이 허용 범위 내에 있는지
- 순환 종속성이나 충돌하는 규칙이 없는지

#### 회귀 감지

변경이 적용된 후 시스템은 설정 가능한 기간 동안 주요 메트릭을 모니터링합니다:

- 작업 완료율
- 오류율
- 평균 응답 품질
- 사용자 만족도 신호

어떤 메트릭이든 임계값을 초과하여 저하되면 변경이 자동으로 롤백됩니다.

### 설정

```toml
[self_evolution.safety]
rollback_enabled = true
rollback_window_hours = 168  # 7일
sanity_check_timeout_secs = 30
regression_monitoring_hours = 24
max_regression_threshold = 0.1  # 10% 저하 시 롤백 트리거
```

### CLI 명령어

```bash
prx evolution status          # 활성 진화 상태 보기
prx evolution rollback        # 마지막 변경 롤백
prx evolution history         # 진화 이력 보기
prx evolution approve <id>    # 대기 중인 제안 승인
```

### 관련 페이지

- [자기 진화 개요](/ko/prx/self-evolution/)
- [진화 파이프라인](/ko/prx/self-evolution/pipeline)
- [보안 정책 엔진](/ko/prx/security/policy-engine)

---

## 의사결정 로그 {#decision-log}

자기 진화 주기 동안 내려진 모든 결정은 구조화된 의사결정 로그에 기록됩니다. 이 로그는 진화 시스템이 무엇을 결정했는지, 왜 결정했는지, 결과가 어떠했는지에 대한 완전한 감사 추적을 제공하여 사후 분석, 디버깅, 안전한 롤백을 가능하게 합니다.

### 개요

의사결정 로그는 진화 결정의 전체 생명주기를 캡처합니다:

- **제안 생성** -- 어떤 개선이 제안되었고 왜
- **평가** -- 제안이 안전성과 적합성 기준에 대해 어떻게 점수화되었는지
- **판정** -- 제안이 승인, 거부 또는 연기되었는지
- **실행** -- 어떤 변경이 적용되었고 즉각적인 효과
- **결과** -- 변경 후 측정된 결과, 회귀 포함

보안 감사 로그 (모든 보안 이벤트를 기록)와 달리 의사결정 로그는 자기 진화 시스템의 추론 과정에 특별히 초점을 맞춥니다.

### 의사결정 레코드 구조

각 결정은 구조화된 레코드로 저장됩니다:

| 필드 | 타입 | 설명 |
|------|------|------|
| `decision_id` | `String` | 고유 식별자 (UUIDv7, 시간 순서) |
| `cycle_id` | `String` | 이 결정을 생성한 진화 주기 |
| `layer` | `Layer` | 진화 계층: `L1` (메모리), `L2` (프롬프트) 또는 `L3` (전략) |
| `timestamp` | `DateTime<Utc>` | 결정이 기록된 시점 |
| `proposal` | `Proposal` | 제안된 변경 (유형, 설명, 파라미터) |
| `rationale` | `String` | 이 변경이 제안된 이유에 대한 설명 |
| `data_points` | `usize` | 결정에 영향을 준 데이터 샘플 수 |
| `fitness_before` | `f64` | 변경 전 적합성 점수 |
| `fitness_after` | `Option<f64>` | 변경 후 적합성 점수 (실행 후 채워짐) |
| `verdict` | `Verdict` | `approved`, `rejected`, `deferred` 또는 `auto_approved` |
| `verdict_reason` | `String` | 판정에 도달한 이유 (예: 안전 검사 결과) |
| `executed` | `bool` | 변경이 실제로 적용되었는지 여부 |
| `rollback_id` | `Option<String>` | 롤백 스냅샷에 대한 참조 (생성된 경우) |
| `outcome` | `Option<Outcome>` | 실행 후 결과: `improved`, `neutral`, `regressed` 또는 `rolled_back` |

#### 판정 유형

| 판정 | 설명 | 트리거 |
|------|------|--------|
| `auto_approved` | 파이프라인에 의해 자동 승인 | 위험 점수가 임계값 이하인 L1 변경 |
| `approved` | 평가 후 승인 | 안전 검사를 통과한 L2/L3 변경 |
| `rejected` | 안전 파이프라인에 의해 거부 | 무결성 검사 실패, 위험이 너무 높음 또는 충돌 감지 |
| `deferred` | 나중에 평가하기 위해 연기 | 데이터 불충분 또는 시스템 상태 우려 |

### 설정

```toml
[self_evolution.decision_log]
enabled = true
storage = "file"                # "file" 또는 "database"
path = "~/.local/share/prx/decisions/"
format = "jsonl"                # "jsonl" 또는 "json" (보기 좋게 포맷)
retention_days = 180            # 180일 이상 된 항목 자동 삭제
max_entries = 10000             # 로테이션 전 최대 항목 수

[self_evolution.decision_log.database]
backend = "sqlite"
path = "~/.local/share/prx/decisions.db"
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `enabled` | `bool` | `true` | 의사결정 로깅 활성화 또는 비활성화 |
| `storage` | `String` | `"file"` | 저장 백엔드: `"file"` 또는 `"database"` |
| `path` | `String` | `"~/.local/share/prx/decisions/"` | 로그 파일 디렉터리 (파일 모드) |
| `format` | `String` | `"jsonl"` | 파일 포맷: `"jsonl"` (압축) 또는 `"json"` (사람이 읽기 쉬움) |
| `retention_days` | `u64` | `180` | N일 이상 된 항목 자동 삭제. 0 = 영구 보관 |
| `max_entries` | `usize` | `10000` | 로테이션 전 파일당 최대 항목 수 |
| `database.backend` | `String` | `"sqlite"` | 데이터베이스 백엔드: `"sqlite"` 또는 `"postgres"` |
| `database.path` | `String` | `""` | 데이터베이스 경로 (SQLite) 또는 연결 URL (PostgreSQL) |

### 의사결정 레코드 예시

```json
{
  "decision_id": "019520b0-5678-7000-8000-000000000042",
  "cycle_id": "cycle_2026-03-21T03:00:00Z",
  "layer": "L2",
  "timestamp": "2026-03-21T03:05:12.345Z",
  "proposal": {
    "type": "prompt_refinement",
    "description": "Shorten system prompt preamble by 15% to reduce token usage",
    "parameters": {
      "target": "system_prompt.preamble",
      "old_token_count": 320,
      "new_token_count": 272
    }
  },
  "rationale": "Analysis of 500 sessions shows the preamble consumes 8% of context window with low recall contribution. A/B test variant with shortened preamble showed 3% improvement in response relevance.",
  "data_points": 500,
  "fitness_before": 0.72,
  "fitness_after": 0.75,
  "verdict": "approved",
  "verdict_reason": "Passed all safety checks. Risk score 0.12 (threshold: 0.5). No conflicts with existing policies.",
  "executed": true,
  "rollback_id": "snap_019520b0-5678-7000-8000-000000000043",
  "outcome": "improved"
}
```

### 의사결정 로그 쿼리

#### CLI 명령어

```bash
# 최근 결정 보기
prx evolution decisions --tail 20

# 계층별 필터링
prx evolution decisions --layer L2 --last 30d

# 판정별 필터링
prx evolution decisions --verdict rejected --last 7d

# 결과별 필터링
prx evolution decisions --outcome regressed

# 전체 세부 정보가 포함된 특정 결정 보기
prx evolution decisions --id 019520b0-5678-7000-8000-000000000042

# 분석을 위한 결정 내보내기
prx evolution decisions --last 90d --format json > decisions_q1.json
```

#### 프로그래밍 방식 접근

의사결정 로그는 게이트웨이 API를 통해 접근 가능합니다:

```bash
# 최근 결정 목록
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions?limit=20

# 특정 결정 가져오기
curl -H "Authorization: Bearer <token>" \
  http://localhost:3120/api/v1/evolution/decisions/019520b0-5678-7000-8000-000000000042
```

### 의사결정 패턴 분석

#### 계층별 승인률

각 계층에서 제안의 몇 퍼센트가 승인되는지 추적하여 진화 시스템의 효과를 파악합니다:

```bash
prx evolution stats --last 90d
```

출력 예시:

```
Layer   Proposed  Approved  Rejected  Deferred  Approval Rate
L1      142       138       2         2         97.2%
L2      28        19        6         3         67.9%
L3      5         2         3         0         40.0%
```

#### 회귀 감지

회귀를 초래한 결정을 식별합니다:

```bash
prx evolution decisions --outcome regressed --last 90d
```

각 회귀 결정에는 `fitness_before`와 `fitness_after` 값이 포함되어 있어 영향을 측정하고 변경 사항과 상관관계를 파악하기 쉽습니다.

#### 롤백 추적

결정이 롤백되면 로그에 기록됩니다:

1. `outcome = "rolled_back"`인 원래 결정
2. 롤백 작업 자체에 대한 새 결정 레코드
3. `rollback_id`가 복원된 스냅샷을 참조

이 체인을 통해 전체 생명주기를 추적할 수 있습니다: 제안, 실행, 회귀 감지, 롤백.

### 의사결정 로그에서 롤백

특정 결정을 수동으로 롤백하려면:

```bash
# 결정과 롤백 스냅샷 보기
prx evolution decisions --id <decision_id>

# 스냅샷 복원
prx evolution rollback --snapshot <rollback_id>
```

롤백 작업은 수동 개입을 문서화하는 새 결정 레코드를 생성합니다.

### 안전 시스템과의 통합

의사결정 로그는 안전 파이프라인과 통합됩니다:

- **실행 전** -- 안전 파이프라인이 패턴 감지를 위해 과거 결정을 읽습니다 (예: 같은 영역에서의 반복 실패)
- **실행 후** -- 회귀 신호가 자동 롤백을 트리거하며 이는 로그에 기록됩니다
- **레이트 리밋** -- 파이프라인이 시간 창당 최대 변경 수를 적용하기 위해 로그를 확인합니다

### 제한 사항

- 의사결정 로그는 PRX 인스턴스에 로컬입니다; 다중 노드 배포에는 외부 로그 집계가 필요합니다
- 파일 백엔드는 인덱스 쿼리를 지원하지 않습니다; 대규모 분석에는 데이터베이스 백엔드를 사용하세요
- 적합성 점수는 관찰 기간이 완료된 후에만 채워집니다 (계층별 설정 가능)
- 연기된 결정은 연기 조건이 다시 평가되지 않으면 해결되지 않을 수 있습니다

### 관련 페이지

- [자기 진화 개요](/ko/prx/self-evolution/)
- [진화 파이프라인](/ko/prx/self-evolution/pipeline) -- 결정을 생성하는 4단계 파이프라인
- [실험 및 적합성](#experiments) -- A/B 테스트 및 적합성 점수
- [안전 및 롤백](#safety) -- 안전 검사 및 자동 롤백

---

## 실험 및 적합성 평가 {#experiments}

PRX의 자기 진화 시스템은 제어된 실험과 적합성 평가를 사용하여 제안된 변경이 실제로 에이전트 성능을 개선하는지 측정합니다. L1 이상의 모든 진화 제안은 영구 채택 전에 A/B 실험을 통해 테스트됩니다.

### 개요

실험 시스템은 다음을 제공합니다:

- **A/B 테스트** -- 대조군과 처리군 변형을 나란히 실행
- **적합성 점수** -- 복합 점수로 에이전트 성능 정량화
- **통계적 검증** -- 개선이 무작위 노이즈가 아닌 유의미한지 확인
- **자동 수렴** -- 결과가 결정적이면 승자를 승격하고 패자를 퇴출

### 실험 생명주기

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌───────────┐
│  Create  │───►│  Run     │───►│ Evaluate │───►│ Converge  │
│          │    │          │    │          │    │           │
│ Define   │    │ Split    │    │ Compare  │    │ Promote   │
│ variants │    │ traffic  │    │ fitness  │    │ or reject │
└──────────┘    └──────────┘    └──────────┘    └───────────┘
```

#### 1. 생성

진화 파이프라인이 제안을 생성할 때 실험이 생성됩니다:

- 현재 설정을 나타내는 **대조군** 변형
- 제안된 변경을 나타내는 **처리군** 변형
- 실험 파라미터: 기간, 샘플 크기, 트래픽 분배

#### 2. 실행

실험 기간 동안 세션이 변형에 할당됩니다:

- 세션은 트래픽 분배 비율에 따라 무작위 할당
- 각 세션은 전적으로 하나의 변형 하에서 실행 (세션 중 전환 없음)
- 두 변형 모두 동일한 적합성 메트릭 세트로 모니터링

#### 3. 평가

최소 기간 또는 샘플 크기에 도달한 후:

- 두 변형에 대한 적합성 점수 계산
- 통계적 유의성 테스트 (기본: 95% 신뢰도)
- 실용적 유의성을 측정하기 위한 효과 크기 계산

#### 4. 수렴

평가 결과에 따라:

- **처리군 승리** -- 제안된 변경이 기본 설정으로 승격
- **대조군 승리** -- 제안된 변경이 거부; 대조군 유지
- **결론 불가** -- 실험이 연장되거나 변경이 연기됨

### 설정

```toml
[self_evolution.experiments]
enabled = true
default_duration_hours = 168       # 기본 1주일
min_sample_size = 100              # 변형당 최소 세션 수
traffic_split = 0.5                # 대조군과 처리군 50/50 분배
confidence_level = 0.95            # 95% 통계적 신뢰도 필요
min_effect_size = 0.02             # 채택을 위한 최소 2% 개선

[self_evolution.experiments.auto_converge]
enabled = true
check_interval_hours = 24          # 24시간마다 결과 평가
max_duration_hours = 720           # 30일 후 강제 수렴
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `enabled` | `bool` | `true` | 실험 시스템 활성화 또는 비활성화 |
| `default_duration_hours` | `u64` | `168` | 기본 실험 기간 (시간, 1주일) |
| `min_sample_size` | `usize` | `100` | 평가 전 변형당 최소 세션 수 |
| `traffic_split` | `f64` | `0.5` | 처리군 변형에 할당되는 세션 비율 (0.0--1.0) |
| `confidence_level` | `f64` | `0.95` | 필요한 통계적 신뢰도 수준 |
| `min_effect_size` | `f64` | `0.02` | 처리군 채택을 위한 최소 적합성 개선 (비율) |
| `auto_converge.enabled` | `bool` | `true` | 결과가 결정적일 때 자동 승격/거부 |
| `auto_converge.check_interval_hours` | `u64` | `24` | 실험 결과를 확인하는 빈도 |
| `auto_converge.max_duration_hours` | `u64` | `720` | 이 기간 후 강제 수렴 (기본 30일) |

### 적합성 평가

적합성 점수는 여러 차원에 걸쳐 에이전트 성능을 정량화합니다. 복합 적합성 점수는 실험 변형을 비교하고 시간에 따른 진화 진행 상황을 추적하는 데 사용됩니다.

#### 적합성 차원

| 차원 | 가중치 | 설명 | 측정 방법 |
|------|--------|------|----------|
| `response_relevance` | 0.30 | 에이전트 응답이 사용자 쿼리에 얼마나 관련있는지 | LLM-as-judge 점수 |
| `task_completion` | 0.25 | 성공적으로 완료된 작업 비율 | 도구 호출 성공률 |
| `response_latency` | 0.15 | 사용자 메시지에서 첫 응답 토큰까지의 시간 | 백분위 기반 (p50, p95) |
| `token_efficiency` | 0.10 | 성공적 작업당 소비된 토큰 | 낮을수록 좋음 |
| `memory_precision` | 0.10 | 리콜된 메모리의 관련성 | 리콜 관련성 점수 |
| `user_satisfaction` | 0.10 | 명시적 사용자 피드백 신호 | 좋아요/싫어요, 수정 |

#### 복합 점수

복합 적합성 점수는 가중 합산입니다:

```
fitness = sum(dimension_score * dimension_weight)
```

각 차원은 가중치 적용 전 0.0--1.0 범위로 정규화됩니다. 복합 점수도 0.0--1.0 범위이며 높을수록 좋습니다.

#### 적합성 설정

```toml
[self_evolution.fitness]
evaluation_window_hours = 24       # 이 기간에 걸쳐 메트릭 집계
min_sessions_for_score = 10        # 유효한 점수를 위한 최소 10개 세션 필요

[self_evolution.fitness.weights]
response_relevance = 0.30
task_completion = 0.25
response_latency = 0.15
token_efficiency = 0.10
memory_precision = 0.10
user_satisfaction = 0.10

[self_evolution.fitness.thresholds]
minimum_acceptable = 0.50          # 이 이하의 적합성은 알림 트리거
regression_delta = 0.05            # 5% 이상 적합성 하락 시 롤백 트리거
```

#### 적합성 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `evaluation_window_hours` | `u64` | `24` | 적합성 메트릭 집계 시간 창 |
| `min_sessions_for_score` | `usize` | `10` | 유효한 점수 계산에 필요한 최소 세션 수 |
| `weights.*` | `f64` | *(위 표 참조)* | 각 적합성 차원의 가중치 (합계 1.0) |
| `thresholds.minimum_acceptable` | `f64` | `0.50` | 낮은 적합성에 대한 알림 임계값 |
| `thresholds.regression_delta` | `f64` | `0.05` | 자동 롤백 전 최대 적합성 하락 |

### CLI 명령어

```bash
# 활성 실험 목록
prx evolution experiments --status running

# 특정 실험 보기
prx evolution experiments --id <experiment_id>

# 적합성 분석이 포함된 실험 결과 보기
prx evolution experiments --id <experiment_id> --details

# 실행 중인 실험 취소 (대조군으로 복귀)
prx evolution experiments cancel <experiment_id>

# 현재 적합성 점수 보기
prx evolution fitness

# 시간에 따른 적합성 이력 보기
prx evolution fitness --history --last 30d

# 차원별 적합성 분석 보기
prx evolution fitness --breakdown
```

#### 적합성 출력 예시

```
Current Fitness Score: 0.74

Dimension            Score   Weight  Contribution
response_relevance   0.82    0.30    0.246
task_completion      0.78    0.25    0.195
response_latency     0.69    0.15    0.104
token_efficiency     0.65    0.10    0.065
memory_precision     0.71    0.10    0.071
user_satisfaction    0.60    0.10    0.060

Trend (last 7 days): +0.03 (improving)
```

### 통계적 방법

실험 시스템은 다음 통계적 방법을 사용합니다:

- 변형 간 평균 적합성 점수 비교를 위한 **이표본 t-검정**
- 적합성 분포가 비대칭일 때의 비모수적 대안으로 **Mann-Whitney U 검정**
- 여러 적합성 차원을 동시에 비교할 때의 **Bonferroni 보정**
- 결과가 명확히 유의한 경우 조기 종료를 허용하는 알파 지출이 포함된 **순차 분석**

### 제한 사항

- 실험은 충분한 세션 볼륨이 필요합니다; 트래픽이 적은 배포에서는 유의성에 도달하는 데 수 주가 걸릴 수 있습니다
- 사용자 만족도 신호는 명시적 피드백에 의존하며 이는 드물 수 있습니다
- 응답 관련성에 대한 LLM-as-judge 점수는 평가 파이프라인에 지연 시간과 비용을 추가합니다
- 교란을 방지하기 위해 한 번에 진화 계층당 하나의 실험만 실행할 수 있습니다
- 적합성 점수는 특정 배포에 상대적입니다; 다른 PRX 인스턴스 간에 비교할 수 없습니다

### 관련 페이지

- [자기 진화 개요](/ko/prx/self-evolution/)
- [의사결정 로그](#decision-log) -- 실험을 트리거하는 결정
- [진화 파이프라인](/ko/prx/self-evolution/pipeline) -- 제안을 생성하는 파이프라인
- [안전 및 롤백](#safety) -- 회귀 시 자동 롤백
