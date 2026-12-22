---
title: Cron 시스템
description: 예약 작업 실행 및 하트비트 모니터링을 위한 PRX cron 시스템의 개요입니다.
---
# Cron 시스템

PRX cron 시스템은 데몬의 예약 작업 실행을 제공합니다. 반복 유지보수 작업, 하트비트 모니터링, 사용자 정의 예약 작업을 처리합니다.

## 개요

cron 시스템은 PRX 데몬의 일부로 실행되며 다음을 관리합니다:

- **하트비트** -- 주기적 상태 확인 및 상태 보고
- **유지보수 작업** -- 메모리 정리, 로그 순환, 캐시 정리
- **사용자 작업** -- 사용자 정의 예약 에이전트 액션

## 아키텍처

```
┌─────────────────────────┐
│     Cron Scheduler       │
│                          │
│  ┌────────────────────┐  │
│  │  Heartbeat (30s)   │  │
│  ├────────────────────┤  │
│  │  Memory Hygiene    │  │
│  ├────────────────────┤  │
│  │  Log Rotation      │  │
│  ├────────────────────┤  │
│  │  User Tasks        │  │
│  └────────────────────┘  │
└─────────────────────────┘
```

## 설정

```toml
[cron]
enabled = true
timezone = "UTC"

[[cron.tasks]]
name = "daily-report"
schedule = "0 9 * * *"  # cron 표현식
action = "agent"
prompt = "Generate a daily summary report"
```

## 관련 페이지

- [하트비트](#heartbeat)
- [내장 작업](#tasks)

---

## 하트비트 {#heartbeat}

하트비트는 PRX 데몬의 작동 상태를 모니터링하는 주기적 상태 확인입니다. 설정 가능한 간격 (기본값: 30초)으로 실행되며 시스템 상태를 보고합니다.

### 확인 항목

- **데몬 프로세스** -- 데몬이 응답하는지 여부
- **프로바이더 연결** -- 설정된 LLM 프로바이더에 접근할 수 있는지 여부
- **메모리 사용량** -- 메모리 소비가 제한 내에 있는지 여부
- **디스크 공간** -- 데이터 저장을 위한 충분한 디스크 공간이 있는지 여부
- **활성 세션** -- 실행 중인 에이전트 세션의 수 및 상태

### 상태 게시

하트비트는 다음을 통해 상태를 게시합니다:

- 디버그 수준의 로그 항목
- `/health` API 엔드포인트
- Prometheus 메트릭 (활성화된 경우)
- 선택적 외부 상태 확인 URL

### 설정

```toml
[cron.heartbeat]
interval_secs = 30
check_providers = true
check_disk_space = true
disk_space_threshold_mb = 100
external_health_url = ""  # 선택: 외부 URL로 상태 POST
```

### 관련 페이지

- [Cron 시스템 개요](/ko/prx/cron/)
- [관측성](/ko/prx/observability/)
- [Prometheus 메트릭](/ko/prx/observability/#prometheus)

---

## 내장 작업 {#tasks}

PRX는 일상적인 유지보수를 처리하는 여러 내장 cron 작업을 포함합니다. 이 작업들은 cron 시스템이 활성화되면 자동으로 실행됩니다.

### 작업 레퍼런스

| 작업 | 기본 스케줄 | 설명 |
|------|-----------|------|
| `heartbeat` | 30초마다 | 시스템 상태 확인 |
| `memory-hygiene` | 매일 3:00 | 메모리 항목 압축 및 정리 |
| `log-rotation` | 매일 0:00 | 오래된 로그 파일 순환 및 압축 |
| `cache-cleanup` | 매시간 | 만료된 캐시 항목 제거 |
| `metrics-export` | 5분마다 | 설정된 백엔드로 메트릭 내보내기 |
| `signature-update` | 6시간마다 | 위협 시그니처 업데이트 (SD 통합이 활성화된 경우) |

### 설정

각 내장 작업은 개별적으로 활성화/비활성화하고 다시 예약할 수 있습니다:

```toml
[cron.builtin.memory_hygiene]
enabled = true
schedule = "0 3 * * *"

[cron.builtin.log_rotation]
enabled = true
schedule = "0 0 * * *"
max_log_age_days = 30

[cron.builtin.cache_cleanup]
enabled = true
schedule = "0 * * * *"
```

### 사용자 정의 작업

내장 작업 외에도 스케줄에 따라 프롬프트를 실행하는 사용자 정의 에이전트 작업을 정의할 수 있습니다:

```toml
[[cron.tasks]]
name = "weekly-cleanup"
schedule = "0 2 * * 0"  # 일요일 오전 2:00
action = "agent"
prompt = "Review and archive old conversation logs"
timeout_secs = 300
```

### 관련 페이지

- [Cron 시스템 개요](/ko/prx/cron/)
- [하트비트](#heartbeat)
- [메모리 정리](/ko/prx/memory/retrieval#hygiene)
