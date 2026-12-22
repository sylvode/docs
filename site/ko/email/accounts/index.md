---
title: 계정 관리
description: "Email에서 이메일 계정 생성, 설정, 관리. 독립적인 IMAP/SMTP 설정이 있는 멀티 계정 설정을 지원합니다."
---
# 계정 관리

Email은 여러 이메일 계정을 지원하며, 각 계정은 자체 IMAP 및 SMTP 설정, 인증 자격 증명, 기능 플래그를 가집니다. 계정은 SQLite 데이터베이스에 저장되고 고유한 `account_id`로 식별됩니다.

## 계정 생성

`EmailRepository`를 사용하여 새 계정을 생성합니다:

```rust
use prx_email::db::{EmailRepository, NewAccount};

let account_id = repo.create_account(&NewAccount {
    email: "alice@example.com".to_string(),
    display_name: Some("Alice".to_string()),
    now_ts: current_timestamp(),
})?;
```

### 계정 필드

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | `i64` | 자동 생성된 기본 키 |
| `email` | `String` | 이메일 주소 (IMAP/SMTP 사용자로 사용됨) |
| `display_name` | `Option<String>` | 계정의 사람이 읽기 쉬운 이름 |
| `created_at` | `i64` | 생성 시간의 Unix 타임스탬프 |
| `updated_at` | `i64` | 마지막 업데이트 시간의 Unix 타임스탬프 |

## 계정 조회

```rust
let account = repo.get_account(account_id)?;
if let Some(acct) = account {
    println!("Email: {}", acct.email);
    println!("Name: {}", acct.display_name.unwrap_or_default());
}
```

## 멀티 계정 설정

각 계정은 자체적으로 독립적으로 작동합니다:

- **IMAP 연결** -- 별도의 서버, 포트, 자격 증명
- **SMTP 연결** -- 별도의 서버, 포트, 자격 증명
- **폴더** -- 계정별로 동기화된 폴더 목록
- **동기화 상태** -- 계정/폴더 쌍별 커서 추적
- **기능 플래그** -- 독립적인 기능 활성화
- **아웃박스** -- 메시지별 추적이 있는 별도의 전송 대기열

```rust
// 계정 1: OAuth가 있는 Gmail
let gmail_id = repo.create_account(&NewAccount {
    email: "alice@gmail.com".to_string(),
    display_name: Some("Alice (Gmail)".to_string()),
    now_ts: now,
})?;

// 계정 2: 비밀번호가 있는 업무용 이메일
let work_id = repo.create_account(&NewAccount {
    email: "alice@company.com".to_string(),
    display_name: Some("Alice (Work)".to_string()),
    now_ts: now,
})?;
```

## 기능 플래그

Email은 계정별로 어떤 기능이 활성화되는지 제어하기 위해 기능 플래그를 사용합니다. 새 기능의 단계적 롤아웃을 지원합니다.

### 사용 가능한 기능 플래그

| 플래그 | 설명 |
|--------|------|
| `inbox_read` | 메시지 목록 조회 및 읽기 허용 |
| `inbox_search` | 메시지 검색 허용 |
| `email_send` | 새 이메일 전송 허용 |
| `email_reply` | 이메일 답장 허용 |
| `outbox_retry` | 실패한 아웃박스 메시지 재시도 허용 |

### 기능 플래그 관리

```rust
// 특정 계정에 대해 기능 활성화
plugin.set_account_feature(account_id, "email_send", true, now)?;

// 기능 비활성화
plugin.set_account_feature(account_id, "email_send", false, now)?;

// 모든 계정의 전역 기본값 설정
plugin.set_feature_default("inbox_read", true, now)?;

// 기능이 활성화되어 있는지 확인
let enabled = plugin.is_feature_enabled(account_id, "email_send")?;
```

### 퍼센트 기반 롤아웃

계정의 일정 비율로 기능을 롤아웃합니다:

```rust
// 계정의 50%에 email_send 활성화
let enabled = plugin.apply_percentage_rollout(
    account_id,
    "email_send",
    50,  // percentage
    now,
)?;
println!("Feature enabled for this account: {}", enabled);
```

롤아웃은 `account_id % 100`을 사용하여 계정을 버킷에 결정론적으로 할당하여 재시작 시에도 일관된 동작을 보장합니다.

## 폴더 관리

폴더는 IMAP 동기화 중에 자동으로 생성되거나 수동으로 생성할 수 있습니다:

```rust
use prx_email::db::NewFolder;

let folder_id = repo.create_folder(&NewFolder {
    account_id,
    name: "INBOX".to_string(),
    path: "INBOX".to_string(),
    now_ts: now,
})?;
```

### 폴더 목록 조회

```rust
let folders = repo.list_folders(account_id)?;
for folder in &folders {
    println!("{}: {} ({})", folder.id, folder.name, folder.path);
}
```

## 다음 단계

- [IMAP 설정](#imap) -- IMAP 서버 연결 설정
- [SMTP 설정](#smtp) -- SMTP 전송 파이프라인 설정
- [OAuth 인증](#oauth) -- Gmail 및 Outlook을 위한 OAuth 설정

---

## IMAP 설정 {#imap}

Email은 `rustls` 라이브러리를 사용하여 TLS를 통해 IMAP 서버에 연결합니다. 비밀번호 인증과 Gmail 및 Outlook을 위한 XOAUTH2를 지원합니다. 받은 편지함 동기화는 UID 기반이고 증분적이며, SQLite 데이터베이스에 커서를 퍼시스턴스합니다.

### 기본 IMAP 설정

```rust
use prx_email::plugin::{ImapConfig, AuthConfig};

let imap = ImapConfig {
    host: "imap.example.com".to_string(),
    port: 993,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### 설정 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `host` | `String` | 예 | IMAP 서버 호스트명 (빈 값 불가) |
| `port` | `u16` | 예 | IMAP 서버 포트 (TLS의 경우 일반적으로 993) |
| `user` | `String` | 예 | IMAP 사용자 이름 (보통 이메일 주소) |
| `auth.password` | `Option<String>` | 둘 중 하나 | IMAP LOGIN을 위한 앱 비밀번호 |
| `auth.oauth_token` | `Option<String>` | 둘 중 하나 | XOAUTH2를 위한 OAuth 액세스 토큰 |

::: warning 인증
`password` 또는 `oauth_token` 중 정확히 하나만 설정해야 합니다. 둘 다 설정하거나 둘 다 설정하지 않으면 유효성 검사 오류가 발생합니다.
:::

### 일반 프로바이더 설정

| 프로바이더 | 호스트 | 포트 | 인증 방법 |
|---------|------|------|---------|
| Gmail | `imap.gmail.com` | 993 | 앱 비밀번호 또는 XOAUTH2 |
| Outlook / Office 365 | `outlook.office365.com` | 993 | XOAUTH2 (권장) |
| Yahoo | `imap.mail.yahoo.com` | 993 | 앱 비밀번호 |
| Fastmail | `imap.fastmail.com` | 993 | 앱 비밀번호 |
| ProtonMail Bridge | `127.0.0.1` | 1143 | 브릿지 비밀번호 |

### 받은 편지함 동기화

`sync` 메서드는 IMAP 서버에 연결하고, 폴더를 선택하고, UID로 새 메시지를 페칭하고, SQLite에 저장합니다:

```rust
use prx_email::plugin::SyncRequest;

plugin.sync(SyncRequest {
    account_id: 1,
    folder: Some("INBOX".to_string()),
    cursor: None,        // 마지막 저장된 커서에서 재개
    now_ts: now,
    max_messages: 100,   // 동기화당 최대 100개 메시지 페칭
})?;
```

#### 동기화 흐름

```mermaid
sequenceDiagram
    participant Plugin as EmailPlugin
    participant DB as SQLite
    participant IMAP as IMAP Server

    Plugin->>DB: Load sync cursor for account/folder
    Plugin->>IMAP: TLS Connect + Login/XOAUTH2
    Plugin->>IMAP: SELECT folder
    Plugin->>IMAP: UID SEARCH (from cursor+1)
    IMAP-->>Plugin: UID list
    loop Each UID
        Plugin->>IMAP: UID FETCH (RFC822)
        IMAP-->>Plugin: Raw message
        Plugin->>Plugin: Parse MIME (headers, body, attachments)
        Plugin->>DB: UPSERT message
    end
    Plugin->>DB: Update sync cursor
    Plugin->>IMAP: LOGOUT
```

#### 증분 동기화

Email은 메시지 재페칭을 방지하기 위해 UID 기반 커서를 사용합니다. 각 동기화 후:

1. 확인된 가장 높은 UID가 커서로 저장됩니다
2. 다음 동기화는 `cursor + 1`에서 시작합니다
3. 기존 `(account_id, message_id)` 쌍이 있는 메시지는 업데이트됩니다 (UPSERT)

커서는 복합 키 `(account_id, folder_id)`와 함께 `sync_state` 테이블에 저장됩니다.

### 멀티 폴더 동기화

동일한 계정의 여러 폴더를 동기화합니다:

```rust
for folder in &["INBOX", "Sent", "Drafts", "Archive"] {
    plugin.sync(SyncRequest {
        account_id,
        folder: Some(folder.to_string()),
        cursor: None,
        now_ts: now,
        max_messages: 100,
    })?;
}
```

### 동기화 스케줄러

주기적인 동기화를 위해 내장된 동기화 러너를 사용합니다:

```rust
use prx_email::plugin::{SyncJob, SyncRunnerConfig};

let jobs = vec![
    SyncJob { account_id: 1, folder: "INBOX".into(), max_messages: 100 },
    SyncJob { account_id: 1, folder: "Sent".into(), max_messages: 50 },
    SyncJob { account_id: 2, folder: "INBOX".into(), max_messages: 100 },
];

let config = SyncRunnerConfig {
    max_concurrency: 4,         // 러너 틱당 최대 작업 수
    base_backoff_seconds: 10,   // 실패 시 초기 백오프
    max_backoff_seconds: 300,   // 최대 백오프 (5분)
};

let report = plugin.run_sync_runner(&jobs, now, &config);
println!(
    "Run {}: attempted={}, succeeded={}, failed={}",
    report.run_id, report.attempted, report.succeeded, report.failed
);
```

#### 스케줄러 동작

- **동시성 제한**: 틱당 최대 `max_concurrency`개의 작업만 실행됨
- **실패 백오프**: `base * 2^failures` 공식의 지수적 백오프, `max_backoff_seconds`로 제한됨
- **기한 확인**: 백오프 윈도우가 경과하지 않은 경우 작업 건너뜀
- **상태 추적**: `account::folder` 키별로 `(next_allowed_at, failure_count)` 추적

### 메시지 파싱

수신 메시지는 다음 추출이 있는 `mail-parser` 크레이트를 사용하여 파싱됩니다:

| 필드 | 소스 | 비고 |
|------|------|------|
| `message_id` | `Message-ID` 헤더 | 원시 바이트의 SHA-256으로 폴백 |
| `subject` | `Subject` 헤더 | |
| `sender` | `From` 헤더의 첫 번째 주소 | |
| `recipients` | `To` 헤더의 모든 주소 | 쉼표로 구분 |
| `body_text` | 첫 번째 `text/plain` 파트 | |
| `body_html` | 첫 번째 `text/html` 파트 | 폴백: 원시 섹션 추출 |
| `snippet` | body_text 또는 body_html의 첫 120자 | |
| `references_header` | `References` 헤더 | 스레딩용 |
| `attachments` | MIME 첨부 파트 | JSON 직렬화된 메타데이터 |

### TLS

모든 IMAP 연결은 `webpki-roots` 인증서 번들이 있는 `rustls`를 통해 TLS를 사용합니다. TLS를 비활성화하거나 STARTTLS를 사용하는 옵션은 없습니다 -- 연결은 항상 처음부터 암호화됩니다.

### 다음 단계

- [SMTP 설정](#smtp) -- 이메일 전송 설정
- [OAuth 인증](#oauth) -- Gmail 및 Outlook을 위한 XOAUTH2 설정
- [SQLite 스토리지](/ko/email/storage/) -- 데이터베이스 스키마 이해

---

## SMTP 설정 {#smtp}

Email은 `rustls` TLS가 있는 `lettre` 크레이트를 사용하여 SMTP를 통해 이메일을 전송합니다. 아웃박스 파이프라인은 원자적 클레임-전송-파이널라이즈 워크플로우를 사용하여 중복 전송을 방지하며, 지수적 백오프 재시도와 결정론적 Message-ID 멱등성 키를 제공합니다.

### 기본 SMTP 설정

```rust
use prx_email::plugin::{SmtpConfig, AuthConfig};

let smtp = SmtpConfig {
    host: "smtp.example.com".to_string(),
    port: 465,
    user: "you@example.com".to_string(),
    auth: AuthConfig {
        password: Some("your-app-password".to_string()),
        oauth_token: None,
    },
};
```

#### 설정 필드

| 필드 | 타입 | 필수 | 설명 |
|------|------|------|------|
| `host` | `String` | 예 | SMTP 서버 호스트명 (빈 값 불가) |
| `port` | `u16` | 예 | SMTP 서버 포트 (암시적 TLS의 경우 465, STARTTLS의 경우 587) |
| `user` | `String` | 예 | SMTP 사용자 이름 (보통 이메일 주소) |
| `auth.password` | `Option<String>` | 둘 중 하나 | SMTP AUTH PLAIN/LOGIN을 위한 비밀번호 |
| `auth.oauth_token` | `Option<String>` | 둘 중 하나 | XOAUTH2를 위한 OAuth 액세스 토큰 |

### 일반 프로바이더 설정

| 프로바이더 | 호스트 | 포트 | 인증 방법 |
|---------|------|------|---------|
| Gmail | `smtp.gmail.com` | 465 | 앱 비밀번호 또는 XOAUTH2 |
| Outlook / Office 365 | `smtp.office365.com` | 587 | XOAUTH2 |
| Yahoo | `smtp.mail.yahoo.com` | 465 | 앱 비밀번호 |
| Fastmail | `smtp.fastmail.com` | 465 | 앱 비밀번호 |

### 이메일 전송

#### 기본 전송

```rust
use prx_email::plugin::SendEmailRequest;

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Hello".to_string(),
    body_text: "Message body here.".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

#### 메시지 답장

```rust
use prx_email::plugin::ReplyEmailRequest;

let response = plugin.reply(ReplyEmailRequest {
    account_id: 1,
    in_reply_to_message_id: "<original-msg-id@example.com>".to_string(),
    body_text: "Thanks for your message!".to_string(),
    now_ts: now,
    attachment: None,
    failure_mode: None,
});
```

답장은 자동으로 다음을 수행합니다:
- `In-Reply-To` 헤더 설정
- 상위 메시지에서 `References` 체인 구축
- 상위 메시지의 발신자에서 수신자 파생
- 제목에 `Re:` 접두사 추가

### 아웃박스 파이프라인

아웃박스 파이프라인은 원자적 상태 머신을 통해 신뢰할 수 있는 이메일 전달을 보장합니다:

```mermaid
stateDiagram-v2
    [*] --> pending: send() / reply()
    pending --> sending: claim (atomic)
    sending --> sent: finalize (success)
    sending --> failed: finalize (error)
    failed --> sending: retry (claim)
    failed --> sending: retry_outbox()
    pending --> sending: retry_outbox()
```

#### 상태 머신 규칙

| 전환 | 조건 | 가드 |
|------|------|------|
| `pending` -> `sending` | `claim_outbox_for_send()` | `status IN ('pending','failed') AND next_attempt_at <= now` |
| `sending` -> `sent` | 프로바이더 수락 | `update_outbox_status_if_current(status='sending')` |
| `sending` -> `failed` | 프로바이더 거부 또는 네트워크 오류 | `update_outbox_status_if_current(status='sending')` |
| `failed` -> `sending` | `retry_outbox()` | `status IN ('pending','failed') AND next_attempt_at <= now` |

#### 멱등성

각 아웃박스 메시지는 결정론적 Message-ID를 받습니다:

```
<outbox-{id}-{retries}@email.local>
```

이를 통해 재시도를 원래 전송과 구별할 수 있으며, Message-ID로 중복을 제거하는 프로바이더는 각 재시도를 수락합니다.

#### 재시도 백오프

실패한 전송은 지수적 백오프를 사용합니다:

```
next_attempt_at = now + base_backoff * 2^retries
```

기본 백오프가 5초인 경우:

| 재시도 | 백오프 |
|--------|--------|
| 1 | 10초 |
| 2 | 20초 |
| 3 | 40초 |
| 4 | 80초 |
| 5 | 160초 |
| 6 | 320초 |
| 7 | 640초 |
| 10 | 5,120초 (~85분) |

#### 수동 재시도

```rust
use prx_email::plugin::RetryOutboxRequest;

let response = plugin.retry_outbox(RetryOutboxRequest {
    outbox_id: 42,
    now_ts: now,
    failure_mode: None,
});
```

다음의 경우 재시도가 거부됩니다:
- 아웃박스 상태가 `sent` 또는 `sending`인 경우 (재시도 불가)
- `next_attempt_at`에 아직 도달하지 않은 경우 (`retry_not_due`)

### 첨부 파일

#### 첨부 파일과 함께 전송

```rust
use prx_email::plugin::{SendEmailRequest, AttachmentInput};

let response = plugin.send(SendEmailRequest {
    account_id: 1,
    to: "recipient@example.com".to_string(),
    subject: "Report attached".to_string(),
    body_text: "Please find the report attached.".to_string(),
    now_ts: now,
    attachment: Some(AttachmentInput {
        filename: "report.pdf".to_string(),
        content_type: "application/pdf".to_string(),
        base64: Some(base64_encoded_content),
        path: None,
    }),
    failure_mode: None,
});
```

#### 첨부 파일 정책

`AttachmentPolicy`는 크기 및 MIME 타입 제한을 적용합니다:

```rust
use prx_email::plugin::AttachmentPolicy;

let policy = AttachmentPolicy {
    max_size_bytes: 25 * 1024 * 1024,  // 25 MiB
    allowed_content_types: [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "text/plain",
        "application/zip",
    ].into_iter().map(String::from).collect(),
};
```

| 규칙 | 동작 |
|------|------|
| 크기가 `max_size_bytes` 초과 | `attachment exceeds size limit`으로 거부 |
| MIME 타입이 `allowed_content_types`에 없음 | `attachment content type is not allowed`으로 거부 |
| `attachment_store` 없이 경로 기반 첨부 파일 | `attachment store not configured`으로 거부 |
| 경로가 스토리지 루트를 벗어남 (`../` 탐색) | `attachment path escapes storage root`으로 거부 |

#### 경로 기반 첨부 파일

디스크에 저장된 첨부 파일의 경우 첨부 파일 스토어를 설정합니다:

```rust
use prx_email::plugin::AttachmentStoreConfig;

let store = AttachmentStoreConfig {
    enabled: true,
    dir: "/var/lib/email/attachments".to_string(),
};
```

경로 해석에는 디렉토리 탐색 가드가 포함됩니다 -- 심볼릭 링크 기반 탈출을 포함하여 설정된 스토리지 루트 외부로 해석되는 모든 경로는 거부됩니다.

### API 응답 형식

모든 전송 작업은 `ApiResponse<SendResult>`를 반환합니다:

```rust
pub struct SendResult {
    pub outbox_id: i64,
    pub status: String,          // "sent" or "failed"
    pub retries: i64,
    pub provider_message_id: Option<String>,
    pub next_attempt_at: i64,
}
```

### 다음 단계

- [OAuth 인증](#oauth) -- XOAUTH2가 필요한 프로바이더를 위한 설정
- [설정 레퍼런스](/ko/email/configuration/) -- 모든 설정 및 환경 변수
- [문제 해결](/ko/email/troubleshooting/) -- 일반적인 SMTP 문제와 해결책

---

## OAuth 인증 {#oauth}

Email은 IMAP 및 SMTP 모두에서 XOAUTH2 메커니즘을 통해 OAuth 2.0 인증을 지원합니다. 이는 Outlook/Office 365에서 필수이며 Gmail에도 권장됩니다. 플러그인은 토큰 만료 추적, 플러그 가능한 갱신 프로바이더, 환경 기반 핫 리로드를 제공합니다.

### XOAUTH2 작동 방식

XOAUTH2는 기존의 비밀번호 인증을 OAuth 액세스 토큰으로 대체합니다. 클라이언트는 IMAP AUTHENTICATE 또는 SMTP AUTH 중에 특별히 형식화된 문자열을 전송합니다:

```
user=<email>\x01auth=Bearer <access_token>\x01\x01
```

`auth.oauth_token`이 설정되면 Email이 이를 자동으로 처리합니다.

### Gmail OAuth 설정

#### 1. Google Cloud 자격 증명 생성

1. [Google Cloud Console](https://console.cloud.google.com/)로 이동합니다
2. 프로젝트를 생성하거나 기존 프로젝트를 선택합니다
3. Gmail API를 활성화합니다
4. OAuth 2.0 자격 증명을 생성합니다 (데스크탑 애플리케이션 유형)
5. **클라이언트 ID**와 **클라이언트 시크릿**을 기록합니다

#### 2. 액세스 토큰 획득

Google의 OAuth playground 또는 자체 OAuth 흐름을 사용하여 다음 범위의 액세스 토큰을 획득합니다:

- `https://mail.google.com/` (전체 IMAP/SMTP 액세스)

#### 3. Email 설정

```rust
use prx_email::plugin::{AuthConfig, ImapConfig, SmtpConfig};

let auth = AuthConfig {
    password: None,
    oauth_token: Some("ya29.your-access-token-here".to_string()),
};

let imap = ImapConfig {
    host: "imap.gmail.com".to_string(),
    port: 993,
    user: "you@gmail.com".to_string(),
    auth: auth.clone(),
};

let smtp = SmtpConfig {
    host: "smtp.gmail.com".to_string(),
    port: 465,
    user: "you@gmail.com".to_string(),
    auth,
};
```

### Outlook OAuth 설정

Email에는 전체 인증 코드 흐름을 처리하는 Outlook/Office 365 OAuth 부트스트랩 스크립트가 포함되어 있습니다.

#### 1. Azure 앱 등록

1. [Azure Portal 앱 등록](https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade)으로 이동합니다
2. 새 애플리케이션을 등록합니다
3. 리디렉션 URI를 설정합니다 (예: `http://localhost:53682/callback`)
4. **애플리케이션 (클라이언트) ID**와 **디렉토리 (테넌트) ID**를 기록합니다
5. API 권한 아래에서 다음을 추가합니다:
   - `offline_access`
   - `https://outlook.office.com/IMAP.AccessAsUser.All`
   - `https://outlook.office.com/SMTP.Send`

#### 2. 부트스트랩 스크립트 실행

```bash
cd /path/to/prx_email
chmod +x scripts/outlook_oauth_bootstrap.sh

CLIENT_ID='your-azure-client-id' \
TENANT='your-tenant-id-or-common' \
REDIRECT_URI='http://localhost:53682/callback' \
./scripts/outlook_oauth_bootstrap.sh
```

스크립트는 다음을 수행합니다:
1. 인증 URL을 출력합니다 -- 브라우저에서 엽니다
2. 콜백 URL 또는 인증 코드를 붙여넣을 때까지 기다립니다
3. 코드를 액세스 및 갱신 토큰으로 교환합니다
4. `chmod 600`으로 `./outlook_oauth.local.env`에 토큰을 저장합니다

#### 스크립트 옵션

| 플래그 | 설명 |
|--------|------|
| `--output <file>` | 사용자 지정 출력 경로 (기본값: `./outlook_oauth.local.env`) |
| `--dry-run` | 인증 URL을 출력하고 종료 |
| `-h`, `--help` | 사용법 정보 표시 |

#### 환경 변수

| 변수 | 필수 | 설명 |
|------|------|------|
| `CLIENT_ID` | 예 | Azure 애플리케이션 클라이언트 ID |
| `TENANT` | 예 | 테넌트 ID 또는 `common`/`organizations`/`consumers` |
| `REDIRECT_URI` | 예 | Azure 앱에 등록된 리디렉션 URI |
| `SCOPE` | 아니오 | 사용자 지정 범위 (기본값: IMAP + SMTP + offline_access) |

::: warning 보안
생성된 토큰 파일을 커밋하지 마세요. `.gitignore`에 `*.local.env`를 추가합니다.
:::

#### 3. 토큰 로드

부트스트랩 스크립트가 토큰을 생성한 후 env 파일을 소스로 지정하고 Email을 설정합니다:

```bash
source ./outlook_oauth.local.env
```

```rust
let auth = AuthConfig {
    password: None,
    oauth_token: Some(std::env::var("OUTLOOK_ACCESS_TOKEN")?),
};
```

### 토큰 수명 주기 관리

#### 만료 추적

Email은 프로토콜(IMAP/SMTP)별로 OAuth 토큰 만료 타임스탬프를 추적합니다:

```rust
// 환경을 통해 만료 설정
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800000000");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800000000");
```

각 작업 전에 플러그인은 토큰이 60초 이내에 만료되는지 확인합니다. 만료되는 경우 갱신이 시도됩니다.

#### 플러그 가능한 갱신 프로바이더

자동 토큰 갱신을 처리하기 위해 `OAuthRefreshProvider` 트레이트를 구현합니다:

```rust
use prx_email::plugin::{
    OAuthRefreshProvider, RefreshedOAuthToken, ApiError, ErrorCode,
};

struct MyRefreshProvider {
    client_id: String,
    client_secret: String,
    refresh_token: String,
}

impl OAuthRefreshProvider for MyRefreshProvider {
    fn refresh_token(
        &self,
        protocol: &str,
        user: &str,
        current_token: &str,
    ) -> Result<RefreshedOAuthToken, ApiError> {
        // OAuth 프로바이더의 토큰 엔드포인트 호출
        // 새 액세스 토큰과 선택적 만료 반환
        Ok(RefreshedOAuthToken {
            token: "new-access-token".to_string(),
            expires_at: Some(now + 3600),
        })
    }
}
```

플러그인을 생성할 때 프로바이더를 첨부합니다:

```rust
let plugin = EmailPlugin::new_with_config(repo, config)
    .with_refresh_provider(Box::new(MyRefreshProvider {
        client_id: "...".to_string(),
        client_secret: "...".to_string(),
        refresh_token: "...".to_string(),
    }));
```

#### 환경에서 핫 리로드

재시작 없이 런타임에 OAuth 토큰을 재로드합니다:

```rust
// 환경에서 새 토큰 설정
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_TOKEN", "new-imap-token");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_TOKEN", "new-smtp-token");
std::env::set_var("PRX_EMAIL_IMAP_OAUTH_EXPIRES_AT", "1800003600");
std::env::set_var("PRX_EMAIL_SMTP_OAUTH_EXPIRES_AT", "1800003600");

// 재로드 트리거
plugin.reload_auth_from_env("PRX_EMAIL");
```

`reload_auth_from_env` 메서드는 주어진 접두사가 있는 환경 변수를 읽고 IMAP/SMTP OAuth 토큰과 만료 타임스탬프를 업데이트합니다. OAuth 토큰이 로드되면 두 인증 중 하나의 불변성을 유지하기 위해 해당 비밀번호가 지워집니다.

#### 전체 설정 재로드

완전한 전송 재설정을 위해:

```rust
plugin.reload_config(new_transport_config)?;
```

이는 새 설정을 유효성 검사하고 전체 전송 설정을 원자적으로 교체합니다.

### OAuth 환경 변수

| 변수 | 설명 |
|------|------|
| `{PREFIX}_IMAP_OAUTH_TOKEN` | IMAP OAuth 액세스 토큰 |
| `{PREFIX}_SMTP_OAUTH_TOKEN` | SMTP OAuth 액세스 토큰 |
| `{PREFIX}_IMAP_OAUTH_EXPIRES_AT` | IMAP 토큰 만료 (Unix 초) |
| `{PREFIX}_SMTP_OAUTH_EXPIRES_AT` | SMTP 토큰 만료 (Unix 초) |

접두사는 `reload_auth_from_env()`에 전달됩니다. 기본 Email 설정의 경우 접두사로 `PRX_EMAIL`을 사용합니다.

### 보안 모범 사례

1. **토큰을 절대 로그에 기록하지 마세요.** Email은 디버그 메시지를 정화하고 인증 관련 내용을 수정합니다.
2. **갱신 토큰을 사용하세요.** 액세스 토큰은 만료됩니다; 프로덕션 사용을 위해 항상 갱신 프로바이더를 구현하세요.
3. **토큰을 안전하게 저장하세요.** 파일 권한 (`chmod 600`)을 사용하고 버전 관리에 토큰 파일을 커밋하지 마세요.
4. **토큰을 정기적으로 순환하세요.** 자동 갱신에도 불구하고 토큰이 순환되고 있는지 주기적으로 확인하세요.

### 다음 단계

- [계정 관리](/ko/email/accounts/) -- 계정 및 기능 플래그 관리
- [설정 레퍼런스](/ko/email/configuration/) -- 모든 환경 변수 및 설정
- [문제 해결](/ko/email/troubleshooting/) -- OAuth 관련 오류 해결
