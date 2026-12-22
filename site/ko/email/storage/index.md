---
title: SQLite 스토리지
description: "Email SQLite 데이터베이스 스키마, WAL 모드 설정, 성능 튜닝, 용량 계획, 유지 관리 작업."
---
# SQLite 스토리지

Email은 번들 SQLite 컴파일이 있는 `rusqlite` 크레이트를 통해 액세스되는 SQLite를 유일한 스토리지 백엔드로 사용합니다. 데이터베이스는 외래 키가 활성화된 WAL 모드로 실행되어 빠른 동시 읽기와 신뢰할 수 있는 쓰기 격리를 제공합니다.

## 데이터베이스 설정

### 기본 설정

| 설정 | 값 | 설명 |
|------|------|------|
| `journal_mode` | WAL | 동시 읽기를 위한 Write-Ahead Logging |
| `synchronous` | NORMAL | 균형 잡힌 내구성/성능 |
| `foreign_keys` | ON | 참조 무결성 적용 |
| `busy_timeout` | 5000ms | 잠긴 데이터베이스 대기 시간 |
| `wal_autocheckpoint` | 1000페이지 | 자동 WAL 체크포인트 임계값 |

### 사용자 정의 설정

```rust
use prx_email::db::{EmailStore, StoreConfig, SynchronousMode};

let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 1_000,
    synchronous: SynchronousMode::Normal,
};

let store = EmailStore::open_with_config("./email.db", &config)?;
```

### 동기화 모드

| 모드 | 내구성 | 성능 | 사용 사례 |
|------|--------|------|---------|
| `Full` | 최대 | 가장 느린 쓰기 | 금융 또는 컴플라이언스 워크로드 |
| `Normal` | 양호 (기본값) | 균형 | 일반 프로덕션 사용 |
| `Off` | 최소 | 가장 빠른 쓰기 | 개발 및 테스트만 |

### 인메모리 데이터베이스

테스트를 위해 인메모리 데이터베이스를 사용합니다:

```rust
let store = EmailStore::open_in_memory()?;
store.migrate()?;
```

## 스키마

데이터베이스 스키마는 증분 마이그레이션을 통해 적용됩니다. `store.migrate()`를 실행하면 보류 중인 모든 마이그레이션이 적용됩니다.

### 테이블

```mermaid
erDiagram
    accounts {
        int id PK
        text email
        text display_name
        int created_at
        int updated_at
    }

    folders {
        int id PK
        int account_id FK
        text name
        text path
        int created_at
        int updated_at
    }

    messages {
        int id PK
        int account_id FK
        int folder_id FK
        text message_id UK
        text subject
        text sender
        text recipients
        text snippet
        text body_text
        text body_html
        text attachments_json
        text references_header
        int received_at
        int created_at
        int updated_at
    }

    outbox {
        int id PK
        int account_id FK
        text to_recipients
        text subject
        text body_text
        text in_reply_to_message_id
        text provider_message_id
        text status
        int retries
        text last_error
        int next_attempt_at
        int created_at
        int updated_at
    }

    sync_state {
        int id PK
        int account_id FK
        int folder_id FK
        text cursor
        int last_synced_at
        text status
        int updated_at
    }

    feature_flags {
        text key PK
        text description
        int default_enabled
        text risk_level
        int updated_at
    }

    account_feature_flags {
        int account_id FK
        text feature_key FK
        int enabled
        int updated_at
    }

    accounts ||--o{ folders : has
    accounts ||--o{ messages : has
    accounts ||--o{ outbox : has
    accounts ||--o{ sync_state : has
    accounts ||--o{ account_feature_flags : has
    folders ||--o{ messages : contains
    feature_flags ||--o{ account_feature_flags : overrides
```

### 인덱스

| 테이블 | 인덱스 | 목적 |
|--------|--------|------|
| `messages` | `(account_id)` | 계정별 메시지 필터링 |
| `messages` | `(folder_id)` | 폴더별 메시지 필터링 |
| `messages` | `(subject)` | 제목에 대한 LIKE 검색 |
| `messages` | `(account_id, message_id)` | UPSERT를 위한 고유 제약 조건 |
| `outbox` | `(account_id)` | 계정별 아웃박스 필터링 |
| `outbox` | `(status, next_attempt_at)` | 처리 가능한 아웃박스 레코드 클레임 |
| `sync_state` | `(account_id, folder_id)` | UPSERT를 위한 고유 제약 조건 |
| `account_feature_flags` | `(account_id)` | 기능 플래그 조회 |

## 마이그레이션

마이그레이션은 바이너리에 내장되어 순서대로 적용됩니다:

| 마이그레이션 | 설명 |
|------------|------|
| `0001_init.sql` | 계정, 폴더, 메시지, sync_state 테이블 |
| `0002_outbox.sql` | 전송 파이프라인을 위한 아웃박스 테이블 |
| `0003_rollout.sql` | 기능 플래그 및 계정 기능 플래그 |
| `0005_m41.sql` | M4.1 스키마 개선 |
| `0006_m42_perf.sql` | M4.2 성능 인덱스 |

추가 컬럼 (`body_html`, `attachments_json`, `references_header`)은 존재하지 않는 경우 `ALTER TABLE`을 통해 추가됩니다.

## 성능 튜닝

### 읽기 집중 워크로드

쓰기보다 읽기가 훨씬 많은 애플리케이션 (일반적인 이메일 클라이언트):

```rust
let config = StoreConfig {
    enable_wal: true,              // 동시 읽기
    busy_timeout_ms: 10_000,       // 경쟁을 위한 더 높은 타임아웃
    wal_autocheckpoint_pages: 2_000, // 덜 빈번한 체크포인트
    synchronous: SynchronousMode::Normal,
};
```

### 쓰기 집중 워크로드

대용량 동기화 작업:

```rust
let config = StoreConfig {
    enable_wal: true,
    busy_timeout_ms: 5_000,
    wal_autocheckpoint_pages: 500, // 더 빈번한 체크포인트
    synchronous: SynchronousMode::Normal,
};
```

### 쿼리 계획 분석

`EXPLAIN QUERY PLAN`으로 느린 쿼리를 확인합니다:

```sql
EXPLAIN QUERY PLAN
SELECT * FROM messages
WHERE account_id = 1 AND subject LIKE '%invoice%'
ORDER BY received_at DESC LIMIT 50;
```

## 용량 계획

### 성장 동인

| 테이블 | 성장 패턴 | 보존 전략 |
|--------|---------|---------|
| `messages` | 지배적인 테이블; 각 동기화와 함께 성장 | 이전 메시지 주기적으로 삭제 |
| `outbox` | 전송 + 실패 기록 누적 | 이전 전송 레코드 삭제 |
| WAL 파일 | 쓰기 버스트 중 급증 | 자동 체크포인트 |

### 모니터링 임계값

- DB 파일 크기와 WAL 크기를 독립적으로 추적
- 여러 체크포인트에 걸쳐 WAL이 크게 유지될 때 알림
- 아웃박스 실패 백로그가 운영 SLO를 초과할 때 알림

## 데이터 유지 관리

### 정리 헬퍼

```rust
// 30일보다 오래된 전송된 아웃박스 레코드 삭제
let cutoff = now - 30 * 86400;
let deleted = repo.delete_sent_outbox_before(cutoff)?;
println!("Deleted {} old sent records", deleted);

// 90일보다 오래된 메시지 삭제
let cutoff = now - 90 * 86400;
let deleted = repo.delete_old_messages_before(cutoff)?;
println!("Deleted {} old messages", deleted);
```

### 유지 관리 SQL

아웃박스 상태 분포 확인:

```sql
SELECT status, COUNT(*) FROM outbox GROUP BY status;
```

메시지 나이 분포:

```sql
SELECT
  CASE
    WHEN received_at >= strftime('%s','now') - 86400 THEN 'lt_1d'
    WHEN received_at >= strftime('%s','now') - 604800 THEN 'lt_7d'
    ELSE 'ge_7d'
  END AS age_bucket,
  COUNT(*)
FROM messages
GROUP BY age_bucket;
```

WAL 체크포인트 및 압축:

```sql
PRAGMA wal_checkpoint(TRUNCATE);
VACUUM;
```

::: warning VACUUM
`VACUUM`은 전체 데이터베이스 파일을 재빌드하며 데이터베이스 크기와 동일한 여유 디스크 공간이 필요합니다. 대량 삭제 후 유지 관리 윈도우에서 실행하세요.
:::

## SQL 안전성

모든 데이터베이스 쿼리는 SQL 인젝션을 방지하기 위해 파라미터화된 구문을 사용합니다:

```rust
// 안전: 파라미터화된 쿼리
conn.execute(
    "SELECT * FROM messages WHERE account_id = ?1 AND message_id = ?2",
    params![account_id, message_id],
)?;
```

동적 식별자 (테이블 이름, 컬럼 이름)는 SQL 문자열에 사용하기 전에 `^[a-zA-Z_][a-zA-Z0-9_]{0,62}$`에 대해 유효성 검사됩니다.

## 다음 단계

- [설정 레퍼런스](/ko/email/configuration/) -- 모든 런타임 설정
- [문제 해결](/ko/email/troubleshooting/) -- 데이터베이스 관련 문제
- [IMAP 설정](/ko/email/accounts/#imap) -- 동기화 데이터 흐름 이해

---

## WASM 플러그인 {#plugins}

Email에는 PRX 런타임 내부에서 샌드박스 실행을 위해 이메일 클라이언트를 WebAssembly로 컴파일하는 WASM 플러그인이 포함되어 있습니다. 플러그인은 WIT (WebAssembly Interface Types)를 사용하여 호스트 콜 인터페이스를 정의하여 WASM 호스팅 코드가 sync, list, get, search, send, reply와 같은 이메일 작업을 호출할 수 있습니다.

### 아키텍처

```
PRX Runtime (Host)
  |
  +-- WASM Plugin (email-plugin)
        |
        +-- WIT Host-Calls
        |     email.sync    --> Host IMAP sync
        |     email.list    --> Host inbox list
        |     email.get     --> Host message get
        |     email.search  --> Host inbox search
        |     email.send    --> Host SMTP send
        |     email.reply   --> Host SMTP reply
        |
        +-- email.execute   --> Dispatcher
              (forwards to host-calls above)
```

#### 실행 모델

WASM 플러그인이 `email.execute`를 호출하면 플러그인은 적절한 호스트 콜 함수로 호출을 디스패치합니다. 호스트 런타임이 실제 IMAP/SMTP 작업을 처리하고 결과는 WIT 인터페이스를 통해 반환됩니다.

### 네트워크 안전 스위치

WASM 컨텍스트에서의 실제 IMAP/SMTP 실행은 **기본적으로 비활성화**됩니다. 이는 샌드박스 플러그인이 의도치 않은 네트워크 연결을 하는 것을 방지합니다.

#### 네트워크 작업 활성화

PRX 런타임을 시작하기 전에 환경 변수를 설정합니다:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

#### 비활성화 시 동작

| 작업 | 동작 |
|------|------|
| `email.sync` | `EMAIL_NETWORK_GUARD` 오류 반환 |
| `email.send` | `EMAIL_NETWORK_GUARD` 오류 반환 |
| `email.reply` | `EMAIL_NETWORK_GUARD` 오류 반환 |
| `email.list` | 작동 (로컬 SQLite에서 읽음) |
| `email.get` | 작동 (로컬 SQLite에서 읽음) |
| `email.search` | 작동 (로컬 SQLite에서 읽음) |

::: tip
읽기 전용 작업 (list, get, search)은 네트워크 접근 없이 로컬 SQLite 데이터베이스를 쿼리하기 때문에 항상 작동합니다. IMAP/SMTP 연결이 필요한 작업만 제한됩니다.
:::

#### 호스트 기능 사용 불가

호스트 런타임이 이메일 기능을 전혀 제공하지 않는 경우 (비-WASM 실행 경로), 작업은 `EMAIL_HOST_CAPABILITY_UNAVAILABLE`을 반환합니다.

### 플러그인 구조

```
wasm-plugin/
  Cargo.toml          # 플러그인 크레이트 설정
  plugin.toml         # 플러그인 매니페스트
  plugin.wasm         # 사전 컴파일된 WASM 바이너리
  src/
    lib.rs            # 플러그인 진입점 및 디스패처
    bindings.rs       # WIT 생성 바인딩
  wit/                # WIT 인터페이스 정의
    deps/
      prx-host/       # 호스트 제공 인터페이스
```

#### Cargo 설정

```toml
[package]
name = "email-plugin"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
wit-bindgen = { version = "0.51", features = ["macros"] }

[package.metadata.component]
package = "prx:plugin"

[package.metadata.component.target.dependencies]
"prx:host" = { path = "wit/deps/prx-host" }
```

### 플러그인 빌드

#### 사전 요구사항

- Rust 툴체인
- `wasm32-wasip1` 타겟

#### 빌드 단계

```bash
# WASM 타겟 추가
rustup target add wasm32-wasip1

# 플러그인 빌드
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 빌드 스크립트 사용

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### WIT 인터페이스

플러그인은 WIT 정의 인터페이스를 통해 호스트와 통신합니다. `prx:host` 패키지는 다음 호스트 콜 함수를 제공합니다:

#### 사용 가능한 호스트 콜

| 함수 | 설명 | 네트워크 필요 |
|------|------|:------------:|
| `email.sync` | 계정/폴더의 IMAP 받은 편지함 동기화 | 예 |
| `email.list` | 로컬 데이터베이스에서 메시지 목록 조회 | 아니오 |
| `email.get` | ID로 특정 메시지 가져오기 | 아니오 |
| `email.search` | 쿼리로 메시지 검색 | 아니오 |
| `email.send` | SMTP를 통해 새 이메일 전송 | 예 |
| `email.reply` | 기존 이메일에 답장 | 예 |

#### 요청/응답 형식

호스트 콜은 요청 및 응답 페이로드에 JSON 직렬화를 사용합니다:

```rust
// 예: 메시지 목록 조회
let request = serde_json::json!({
    "account_id": 1,
    "limit": 10
});

let response = host_call("email.list", &request)?;
```

### 개발 워크플로우

#### 1. 플러그인 코드 수정

`wasm-plugin/src/lib.rs`를 편집하여 사용자 정의 로직을 추가합니다:

```rust
// 이메일 작업 전 전처리 추가
fn before_send(request: &SendRequest) -> Result<(), PluginError> {
    // 사용자 정의 유효성 검사, 로깅 또는 변환
    Ok(())
}
```

#### 2. 재빌드

```bash
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

#### 3. 로컬 테스트

네트워크 안전 스위치를 비활성화하여 테스트합니다:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
# 업데이트된 플러그인으로 PRX 런타임 실행
```

#### 4. 배포

컴파일된 `.wasm` 파일을 PRX 런타임의 플러그인 디렉토리에 복사합니다.

### 보안 모델

| 제약 조건 | 적용 |
|---------|------|
| 네트워크 접근 | 기본적으로 비활성화; `PRX_EMAIL_ENABLE_REAL_NETWORK=1` 필요 |
| 파일 시스템 접근 | WASM에서 직접 파일 시스템 접근 없음 |
| 메모리 | WASM 선형 메모리 한도로 제한됨 |
| 실행 시간 | 연료 측정으로 제한됨 |
| 토큰 안전성 | OAuth 토큰은 호스트가 관리하며 WASM에 노출되지 않음 |

::: warning
WASM 플러그인은 OAuth 토큰이나 자격 증명에 직접 접근할 수 없습니다. 모든 인증은 호스트 런타임이 처리합니다. 플러그인은 작업 결과만 수신하며 원시 자격 증명은 받지 않습니다.
:::

### 다음 단계

- [설치](/ko/email/getting-started/installation) -- WASM 플러그인 빌드 지침
- [설정 레퍼런스](/ko/email/configuration/) -- 네트워크 안전 스위치 및 런타임 설정
- [문제 해결](/ko/email/troubleshooting/) -- 플러그인 관련 문제
