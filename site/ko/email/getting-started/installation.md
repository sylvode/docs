---
title: 설치
description: "소스에서 Email 설치, Cargo 의존성으로 추가, 또는 PRX 런타임 통합을 위한 WASM 플러그인 빌드."
---
# 설치

Email은 Rust 라이브러리 의존성으로 사용하거나, 독립 실행형 사용을 위해 소스에서 빌드하거나, PRX 런타임을 위한 WASM 플러그인으로 컴파일할 수 있습니다.

::: tip 권장사항
대부분의 사용자에게는 Email을 **Cargo 의존성**으로 추가하는 것이 Rust 프로젝트에 이메일 기능을 통합하는 가장 빠른 방법입니다.
:::

## 사전 요구사항

| 요구사항 | 최소 버전 | 비고 |
|---------|---------|------|
| Rust | 1.85.0 (2024 에디션) | 모든 설치 방법에 필요 |
| Git | 2.30+ | 저장소 클론용 |
| SQLite | bundled | `rusqlite` 번들 기능을 통해 포함됨; 시스템 SQLite 불필요 |
| `wasm32-wasip1` 타겟 | latest | WASM 플러그인 컴파일에만 필요 |

## 방법 1: Cargo 의존성 (권장)

프로젝트의 `Cargo.toml`에 Email을 추가합니다:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

이렇게 하면 라이브러리와 `rusqlite` (번들 SQLite), `imap`, `lettre`, `mail-parser`를 포함한 모든 의존성을 가져옵니다.

::: warning 빌드 의존성
`rusqlite` 번들 기능은 C 소스에서 SQLite를 컴파일합니다. Debian/Ubuntu에서는 다음이 필요할 수 있습니다:
```bash
sudo apt install -y build-essential pkg-config
```
macOS에서는 Xcode Command Line Tools가 필요합니다:
```bash
xcode-select --install
```
:::

## 방법 2: 소스에서 빌드

저장소를 클론하고 릴리스 모드로 빌드합니다:

```bash
git clone https://github.com/sylvode/email.git
cd email
cargo build --release
```

모든 것이 작동하는지 확인하기 위해 테스트 스위트를 실행합니다:

```bash
cargo test
```

린트 유효성 검사를 위해 clippy를 실행합니다:

```bash
cargo clippy -- -D warnings
```

## 방법 3: WASM 플러그인

WASM 플러그인을 사용하면 Email이 PRX 런타임 내에서 샌드박스 WebAssembly 모듈로 실행됩니다. 플러그인은 WIT (WebAssembly Interface Types)를 사용하여 호스트 콜 인터페이스를 정의합니다.

### WASM 플러그인 빌드

```bash
cd prx_email

# WASM 타겟 추가
rustup target add wasm32-wasip1

# 플러그인 빌드
cd wasm-plugin
cargo build --release --target wasm32-wasip1
```

컴파일된 플러그인은 `wasm-plugin/target/wasm32-wasip1/release/prx_email_plugin.wasm`에 있습니다.

또는 빌드 스크립트를 사용합니다:

```bash
chmod +x scripts/build_wasm_plugin.sh
./scripts/build_wasm_plugin.sh
```

### 플러그인 설정

WASM 플러그인에는 플러그인 메타데이터와 기능을 정의하는 `plugin.toml` 매니페스트가 `wasm-plugin/` 디렉토리에 포함되어 있습니다.

### 네트워크 안전 스위치

기본적으로 WASM 플러그인은 **실제 네트워크 작업이 비활성화**된 상태로 실행됩니다. WASM 컨텍스트에서 실제 IMAP/SMTP 연결을 활성화하려면:

```bash
export PRX_EMAIL_ENABLE_REAL_NETWORK=1
```

비활성화된 경우 네트워크 의존 작업 (`email.sync`, `email.send`, `email.reply`)은 가드 힌트가 있는 제어된 오류를 반환합니다. 이는 샌드박스 플러그인에서 의도치 않은 네트워크 접근을 방지하기 위한 안전 조치입니다.

## 의존성

Email은 다음 주요 의존성을 사용합니다:

| 크레이트 | 버전 | 목적 |
|---------|------|------|
| `rusqlite` | 0.31 | 번들 C 컴파일이 있는 SQLite 데이터베이스 |
| `imap` | 2.4 | 받은 편지함 동기화를 위한 IMAP 클라이언트 |
| `lettre` | 0.11 | 이메일 전송을 위한 SMTP 클라이언트 |
| `mail-parser` | 0.10 | MIME 메시지 파싱 |
| `rustls` | 0.23 | IMAP 연결을 위한 TLS |
| `rustls-connector` | 0.20 | TLS 스트림 래퍼 |
| `serde` / `serde_json` | 1.0 | 모델 및 API 응답 직렬화 |
| `sha2` | 0.10 | 폴백 메시지 ID를 위한 SHA-256 |
| `base64` | 0.22 | 첨부 파일을 위한 Base64 인코딩 |
| `thiserror` | 1.0 | 오류 타입 파생 |

모든 TLS 연결은 `rustls` (순수 Rust)를 사용합니다 -- OpenSSL 의존성 없음.

## 설치 확인

빌드 후 라이브러리가 컴파일되고 테스트가 통과하는지 확인합니다:

```bash
cargo check
cargo test
```

예상 출력:

```
running 7 tests
test plugin::email_plugin::tests::parse_mime_extracts_text_html_and_attachments ... ok
test plugin::email_plugin::tests::references_chain_appends_parent_message_id ... ok
test plugin::email_plugin::tests::reply_sets_in_reply_to_header_on_outbox ... ok
test plugin::email_plugin::tests::parse_mime_fallback_message_id_is_stable_and_unique ... ok
test plugin::email_plugin::tests::list_search_reject_out_of_range_limit ... ok
test plugin::email_plugin::tests::run_sync_runner_respects_max_concurrency_cap ... ok
test plugin::email_plugin::tests::reload_auth_from_env_updates_tokens ... ok

test result: ok. 7 passed; 0 failed; 0 ignored
```

## 다음 단계

- [빠른 시작](#quickstart) -- 첫 번째 이메일 계정 설정 및 메시지 전송
- [계정 관리](/ko/email/accounts/) -- IMAP, SMTP, OAuth 설정
- [WASM 플러그인](/ko/email/storage/#plugins) -- WASM 플러그인 인터페이스에 대해 알아보기

---

## 빠른 시작 {#quickstart}

이 가이드는 5분 이내에 처음부터 작동하는 이메일 설정까지 안내합니다. 가이드를 마치면 계정이 설정된 Email이 구성되고, 받은 편지함이 동기화되고, 테스트 이메일이 전송됩니다.

::: tip 사전 요구사항
Rust 1.85+ 설치가 필요합니다. 빌드 의존성은 [설치 가이드](/ko/email/getting-started/installation)를 참조하세요.
:::

### 1단계: 프로젝트에 Email 추가

새 Rust 프로젝트를 만들거나 기존 프로젝트에 추가합니다:

```bash
cargo new my-email-app
cd my-email-app
```

`Cargo.toml`에 의존성을 추가합니다:

```toml
[dependencies]
prx_email = { git = "https://github.com/sylvode/email.git" }
```

### 2단계: 데이터베이스 초기화

Email은 모든 퍼시스턴스에 SQLite를 사용합니다. 스토어를 열고 마이그레이션을 실행합니다:

```rust
use prx_email::db::{EmailStore, EmailRepository, NewAccount};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // SQLite 데이터베이스 파일 열기 (또는 생성)
    let store = EmailStore::open("./email.db")?;

    // 모든 테이블을 생성하기 위해 마이그레이션 실행
    store.migrate()?;

    // 데이터베이스 작업을 위한 저장소 생성
    let repo = EmailRepository::new(&store);

    println!("Database initialized successfully.");
    Ok(())
}
```

데이터베이스는 기본적으로 WAL 모드, 외래 키 활성화, 5초 바쁨 타임아웃으로 생성됩니다.

### 3단계: 이메일 계정 생성

```rust
let now = std::time::SystemTime::now()
    .duration_since(std::time::UNIX_EPOCH)?
    .as_secs() as i64;

let account_id = repo.create_account(&NewAccount {
    email: "you@example.com".to_string(),
    display_name: Some("Your Name".to_string()),
    now_ts: now,
})?;

println!("Created account ID: {}", account_id);
```

### 4단계: 전송 설정 및 플러그인 생성

```rust
use prx_email::plugin::{
    EmailPlugin, EmailTransportConfig, ImapConfig, SmtpConfig,
    AuthConfig, AttachmentPolicy,
};

let config = EmailTransportConfig {
    imap: ImapConfig {
        host: "imap.example.com".to_string(),
        port: 993,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    smtp: SmtpConfig {
        host: "smtp.example.com".to_string(),
        port: 465,
        user: "you@example.com".to_string(),
        auth: AuthConfig {
            password: Some("your-app-password".to_string()),
            oauth_token: None,
        },
    },
    attachment_store: None,
    attachment_policy: AttachmentPolicy::default(),
};

let plugin = EmailPlugin::new_with_config(repo, config);
```

### 5단계: 받은 편지함 동기화

```rust
use prx_email::plugin::SyncRequest;

let result = plugin.sync(SyncRequest {
    account_id,
    folder: Some("INBOX".to_string()),
    cursor: None,
    now_ts: now,
    max_messages: 50,
});

match result {
    Ok(()) => println!("Inbox synced successfully."),
    Err(e) => eprintln!("Sync failed: {:?}", e),
}
```

### 6단계: 메시지 목록 조회

```rust
use prx_email::plugin::ListMessagesRequest;

let messages = plugin.list(ListMessagesRequest {
    account_id,
    limit: 10,
})?;

for msg in &messages {
    println!(
        "[{}] {} - {}",
        msg.message_id,
        msg.sender.as_deref().unwrap_or("unknown"),
        msg.subject.as_deref().unwrap_or("(no subject)"),
    );
}
```

### 7단계: 이메일 전송

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id,
    to: "recipient@example.com".to_string(),
    subject: "Hello from Email".to_string(),
    body_text: "This is a test email sent via Email.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});

if response.ok {
    let result = response.data.as_ref().unwrap();
    println!("Sent! Outbox ID: {}, Status: {}", result.outbox_id, result.status);
} else {
    let error = response.error.as_ref().unwrap();
    eprintln!("Send failed: {:?} - {}", error.code, error.message);
}
```

### 8단계: 메트릭 확인

```rust
let metrics = plugin.metrics_snapshot();
println!("Sync attempts: {}", metrics.sync_attempts);
println!("Sync success:  {}", metrics.sync_success);
println!("Sync failures: {}", metrics.sync_failures);
println!("Send failures: {}", metrics.send_failures);
println!("Retry count:   {}", metrics.retry_count);
```

### 현재 구성된 내용

이 단계들을 완료하면 애플리케이션은 다음을 갖추게 됩니다:

| 컴포넌트 | 상태 |
|---------|------|
| SQLite 데이터베이스 | 전체 스키마로 초기화됨 |
| 이메일 계정 | 생성 및 설정됨 |
| IMAP 동기화 | 연결되어 메시지 페칭 중 |
| SMTP 아웃박스 | 원자적 전송 파이프라인으로 준비됨 |
| 메트릭 | 동기화 및 전송 작업 추적 중 |

### 일반 프로바이더 설정

| 프로바이더 | IMAP 호스트 | IMAP 포트 | SMTP 호스트 | SMTP 포트 | 인증 |
|---------|-----------|---------|-----------|---------|------|
| Gmail | `imap.gmail.com` | 993 | `smtp.gmail.com` | 465 | 앱 비밀번호 또는 OAuth |
| Outlook | `outlook.office365.com` | 993 | `smtp.office365.com` | 587 | OAuth (권장) |
| Yahoo | `imap.mail.yahoo.com` | 993 | `smtp.mail.yahoo.com` | 465 | 앱 비밀번호 |
| Fastmail | `imap.fastmail.com` | 993 | `smtp.fastmail.com` | 465 | 앱 비밀번호 |

::: warning Gmail
Gmail은 **앱 비밀번호** (2FA 활성화 필요) 또는 **OAuth 2.0**이 필요합니다. 일반 비밀번호는 IMAP/SMTP에서 작동하지 않습니다. 설정 지침은 [OAuth 가이드](/ko/email/accounts/#oauth)를 참조하세요.
:::

### 다음 단계

- [IMAP 설정](/ko/email/accounts/#imap) -- 고급 IMAP 설정 및 멀티 폴더 동기화
- [SMTP 설정](/ko/email/accounts/#smtp) -- 아웃박스 파이프라인, 재시도 로직, 첨부 파일 처리
- [OAuth 인증](/ko/email/accounts/#oauth) -- Gmail 및 Outlook을 위한 OAuth 설정
- [SQLite 스토리지](/ko/email/storage/) -- 데이터베이스 튜닝 및 용량 계획
