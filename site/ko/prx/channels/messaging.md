---
title: 메시징 앱
---

# 메시징 앱

---

## Telegram {#telegram}

> DM, 그룹, 스트리밍 응답, 미디어 첨부를 지원하는 공식 Bot API를 사용하여 PRX를 Telegram에 연결합니다.

### 사전 요구 사항

- Telegram 계정
- [@BotFather](https://t.me/BotFather)에서 받은 봇 토큰
- 허용할 사용자의 Telegram 사용자 ID 또는 사용자 이름

### 빠른 설정

#### 1. 봇 생성

1. Telegram을 열고 [@BotFather](https://t.me/BotFather)에게 메시지를 보냅니다
2. `/newbot`을 보내고 프롬프트에 따라 봇 이름을 지정합니다
3. 봇 토큰을 복사합니다 (형식: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`)

#### 2. 설정

PRX 설정 파일에 다음을 추가합니다:

```toml
[channels_config.telegram]
bot_token = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
allowed_users = ["123456789", "your_username"]
```

`allowed_users`를 비워두면 PRX는 **페어링 모드**에 진입하여 일회용 바인드 코드를 생성합니다. Telegram 계정에서 `/bind <code>`를 보내 페어링합니다.

#### 3. 확인

```bash
prx channel doctor telegram
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `bot_token` | `String` | *필수* | @BotFather에서 받은 Telegram Bot API 토큰 |
| `allowed_users` | `[String]` | `[]` | Telegram 사용자 ID 또는 사용자 이름. 비어 있으면 = 페어링 모드. `"*"` = 모두 허용 |
| `stream_mode` | `String` | `"none"` | 스트리밍 모드: `"none"`, `"edit"` 또는 `"typing"`. edit 모드는 응답 메시지를 점진적으로 업데이트합니다 |
| `draft_update_interval_ms` | `u64` | `500` | 속도 제한을 피하기 위한 초안 메시지 편집 간 최소 간격(ms) |
| `interrupt_on_new_message` | `bool` | `false` | true이면 같은 발신자의 새 메시지가 진행 중인 요청을 취소합니다 |
| `mention_only` | `bool` | `false` | true이면 그룹에서 @멘션에만 응답합니다. DM은 항상 처리됩니다 |
| `ack_reactions` | `bool` | *상속* | 전역 `ack_reactions` 설정의 재정의. 설정하지 않으면 `[channels_config].ack_reactions`로 대체됩니다 |

### 기능

- **다이렉트 메시지 및 그룹 채팅** -- DM과 그룹 대화에 응답합니다
- **스트리밍 응답** -- 점진적 메시지 편집으로 생성되는 응답을 표시합니다
- **페어링 모드** -- 허용된 사용자가 구성되지 않은 경우 안전한 일회용 코드 바인딩
- **미디어 첨부** -- 문서, 사진, 캡션을 처리합니다
- **긴 메시지 분할** -- Telegram의 4096자 제한을 초과하는 응답을 단어 경계에서 자동 분할합니다
- **확인 리액션** -- 수신 확인을 위해 수신 메시지에 리액션합니다
- **음성 전사** -- STT가 구성된 경우 음성 메시지를 전사합니다

### 제한 사항

- Telegram은 텍스트 메시지를 4,096자로 제한합니다 (PRX가 자동으로 긴 메시지를 분할)
- Bot API 폴링은 웹훅 모드에 비해 약간의 지연이 있습니다
- 봇은 대화를 먼저 시작할 수 없습니다; 사용자가 봇에게 먼저 메시지를 보내야 합니다
- Bot API를 통한 파일 업로드는 50 MB로 제한됩니다

### 문제 해결

#### 봇이 메시지에 응답하지 않음
- `prx channel doctor telegram`으로 봇 토큰이 올바른지 확인합니다
- 발신자의 사용자 ID 또는 사용자 이름이 `allowed_users`에 있는지 확인합니다
- `allowed_users`가 비어 있으면 먼저 `/bind <code>`로 페어링합니다

#### 스트리밍 시 속도 제한 오류
- `draft_update_interval_ms`를 늘립니다 (예: `1000` 이상)
- Telegram은 메시지 편집에 채팅별 속도 제한을 적용합니다

#### 봇이 DM에서는 응답하지만 그룹에서는 응답하지 않음
- `mention_only`가 `false`로 설정되어 있는지 확인하거나 봇을 @멘션합니다
- BotFather에서 "Group Privacy" 모드를 비활성화하여 봇이 모든 그룹 메시지를 볼 수 있도록 합니다

---

## Discord {#discord}

> 서버와 DM에서 실시간 메시징을 위한 Gateway WebSocket을 사용하는 봇 애플리케이션으로 PRX를 Discord에 연결합니다.

### 사전 요구 사항

- Discord 계정
- [Developer Portal](https://discord.com/developers/applications)에서 봇 사용자가 생성된 Discord 애플리케이션
- 적절한 권한으로 서버에 초대된 봇

### 빠른 설정

#### 1. 봇 애플리케이션 생성

1. [Discord Developer Portal](https://discord.com/developers/applications)로 이동합니다
2. "New Application"을 클릭하고 이름을 지정합니다
3. "Bot" 섹션으로 이동하여 "Add Bot"을 클릭합니다
4. 봇 토큰을 복사합니다
5. "Privileged Gateway Intents"에서 **Message Content Intent**를 활성화합니다

#### 2. 봇 초대

"OAuth2 > URL Generator"에서 초대 URL을 생성합니다:
- Scopes: `bot`
- Permissions: `Send Messages`, `Read Message History`, `Add Reactions`, `Attach Files`

#### 3. 설정

```toml
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXXXXXXXXXXXXXXXXXXXX"
allowed_users = ["123456789012345678"]
```

#### 4. 확인

```bash
prx channel doctor discord
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `bot_token` | `String` | *필수* | Developer Portal에서 받은 Discord 봇 토큰 |
| `guild_id` | `String` | `null` | 봇을 단일 서버로 제한하기 위한 선택적 길드(서버) ID |
| `allowed_users` | `[String]` | `[]` | Discord 사용자 ID. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |
| `listen_to_bots` | `bool` | `false` | true이면 다른 봇의 메시지를 처리합니다 (자신의 메시지는 항상 무시) |
| `mention_only` | `bool` | `false` | true이면 봇을 @멘션한 메시지에만 응답합니다 |

### 기능

- **Gateway WebSocket** -- Discord의 Gateway API를 통한 실시간 메시지 전달
- **서버 및 DM 지원** -- 길드 채널과 다이렉트 메시지에서 응답합니다
- **텍스트 첨부 처리** -- `text/*` 첨부를 자동으로 가져와 인라인합니다
- **길드 제한** -- `guild_id`로 선택적으로 봇을 단일 서버로 제한합니다
- **봇 간 통신** -- 멀티 봇 워크플로를 위해 `listen_to_bots`를 활성화합니다
- **타이핑 표시** -- 응답 생성 중 타이핑 상태를 표시합니다

### 제한 사항

- Discord 메시지는 2,000자로 제한됩니다 (PRX가 자동으로 긴 응답을 분할)
- `text/*` MIME 타입 첨부만 가져와 인라인됩니다; 다른 파일 유형은 건너뜁니다
- 봇이 메시지 텍스트를 읽으려면 "Message Content Intent"가 활성화되어야 합니다
- Discord Gateway에 대한 안정적인 WebSocket 연결이 필요합니다

### 문제 해결

#### 봇이 온라인이지만 응답하지 않음
- Developer Portal의 Bot 설정에서 "Message Content Intent"가 활성화되어 있는지 확인합니다
- 발신자의 Discord 사용자 ID가 `allowed_users`에 있는지 확인합니다
- 채널에서 봇에 `Send Messages` 및 `Read Message History` 권한이 있는지 확인합니다

#### 봇이 일부 채널에서만 작동함
- `guild_id`가 설정된 경우 봇은 해당 특정 서버에서만 응답합니다
- 각 채널에 대해 올바른 권한으로 봇이 초대되었는지 확인합니다

#### 다른 봇의 메시지가 무시됨
- 다른 봇 계정의 메시지를 처리하려면 `listen_to_bots = true`로 설정합니다
- 피드백 루프를 방지하기 위해 봇은 항상 자신의 메시지를 무시합니다

---

## Slack {#slack}

> OAuth 토큰, 실시간 이벤트를 위한 Socket Mode, 스레드 대화 지원을 사용하여 PRX를 Slack에 연결합니다.

### 사전 요구 사항

- 앱을 설치할 권한이 있는 Slack 워크스페이스
- [api.slack.com/apps](https://api.slack.com/apps)에서 생성된 Slack 앱
- 봇 토큰(`xoxb-...`)과 선택적으로 Socket Mode용 앱 수준 토큰(`xapp-...`)

### 빠른 설정

#### 1. Slack 앱 생성

1. [api.slack.com/apps](https://api.slack.com/apps)로 이동하여 "Create New App"을 클릭합니다
2. "From scratch"를 선택하고 워크스페이스를 선택합니다
3. "OAuth & Permissions"에서 다음 봇 스코프를 추가합니다:
   - `chat:write`, `channels:history`, `groups:history`, `im:history`, `mpim:history`
   - `files:read`, `files:write`, `reactions:write`, `users:read`
4. 워크스페이스에 앱을 설치하고 **Bot User OAuth Token**(`xoxb-...`)을 복사합니다

#### 2. Socket Mode 활성화 (권장)

1. "Socket Mode"에서 활성화하고 `connections:write` 스코프로 앱 수준 토큰(`xapp-...`)을 생성합니다
2. "Event Subscriptions"에서 구독: `message.channels`, `message.groups`, `message.im`, `message.mpim`

#### 3. 설정

```toml
[channels_config.slack]
bot_token = "xoxb-your-bot-token-here"
app_token = "xapp-your-app-token-here"
allowed_users = ["U01ABCDEF"]
```

#### 4. 확인

```bash
prx channel doctor slack
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `bot_token` | `String` | *필수* | Slack 봇 OAuth 토큰 (`xoxb-...`) |
| `app_token` | `String` | `null` | Socket Mode용 앱 수준 토큰 (`xapp-...`). 이것이 없으면 폴링으로 대체됩니다 |
| `channel_id` | `String` | `null` | 봇을 단일 채널로 제한합니다. 생략하거나 `"*"`로 설정하면 모든 채널에서 수신합니다 |
| `allowed_users` | `[String]` | `[]` | Slack 사용자 ID. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |
| `interrupt_on_new_message` | `bool` | `false` | true이면 같은 발신자의 새 메시지가 진행 중인 요청을 취소합니다 |
| `thread_replies` | `bool` | `true` | true이면 원래 스레드에서 응답합니다. false이면 채널 루트에 응답합니다 |
| `mention_only` | `bool` | `false` | true이면 @멘션에만 응답합니다. DM은 항상 처리됩니다 |

### 기능

- **Socket Mode** -- 공개 URL 없이 실시간 이벤트 전달 (`app_token` 필요)
- **스레드 응답** -- 원래 스레드 내에서 자동으로 응답합니다
- **파일 첨부** -- 텍스트 파일을 다운로드하여 인라인합니다; 5 MB까지 이미지를 처리합니다
- **사용자 표시 이름** -- Slack 사용자 ID를 표시 이름으로 해석하며 캐싱합니다 (6시간 TTL)
- **멀티 채널 지원** -- 여러 채널에서 수신하거나 하나로 제한합니다
- **타이핑 표시** -- 응답 생성 중 타이핑 상태를 표시합니다
- **중단 지원** -- 사용자가 후속 메시지를 보내면 진행 중인 요청을 취소합니다

### 제한 사항

- Slack 메시지는 40,000자로 제한됩니다 (보통 문제가 되지 않음)
- 파일 다운로드는 텍스트의 경우 256 KB, 이미지의 경우 5 MB로 제한됩니다
- 메시지당 최대 8개의 파일 첨부를 처리합니다
- Socket Mode는 앱 수준 토큰에 `connections:write` 스코프가 필요합니다
- Socket Mode(`app_token`) 없이는 더 높은 지연시간의 폴링으로 대체됩니다

### 문제 해결

#### 봇이 메시지를 수신하지 않음
- Socket Mode가 활성화되어 있고 `app_token`이 올바른지 확인합니다
- "Event Subscriptions"에 필요한 `message.*` 이벤트가 포함되어 있는지 확인합니다
- 봇이 채널에 초대되었는지 확인합니다 (`/invite @botname`)

#### 응답이 스레드 대신 채널로 이동
- `thread_replies`가 `false`로 설정되지 않았는지 확인합니다
- 스레드 응답은 원본 메시지에 `thread_ts`가 있어야 합니다

#### 파일 첨부가 처리되지 않음
- 봇에 `files:read` 스코프가 있는지 확인합니다
- `text/*` 및 일반적인 이미지 MIME 타입만 지원됩니다
- 크기 제한을 초과하는 파일은 조용히 건너뜁니다

---

## WhatsApp (Cloud API) {#whatsapp}

> WhatsApp Business 플랫폼과의 웹훅 기반 메시징을 위해 Meta Business Cloud API를 사용하여 PRX를 WhatsApp에 연결합니다.

### 사전 요구 사항

- [Meta Business 계정](https://business.facebook.com/)
- [Meta Developer Portal](https://developers.facebook.com/)에서 설정된 WhatsApp Business API 애플리케이션
- WhatsApp Business API의 전화번호 ID와 액세스 토큰
- 웹훅을 위한 공개 접근 가능한 HTTPS 엔드포인트

### 빠른 설정

#### 1. WhatsApp Business API 설정

1. [Meta Developer Portal](https://developers.facebook.com/)로 이동하여 앱을 만듭니다
2. 앱에 "WhatsApp" 제품을 추가합니다
3. "WhatsApp > API Setup"에서 **Phone Number ID**를 확인하고 **Permanent Access Token**을 생성합니다

#### 2. PRX 설정

```toml
[channels_config.whatsapp]
access_token = "EAAxxxxxxxxxxxxxxxxxxxxxxxx"
phone_number_id = "123456789012345"
verify_token = "my-secret-verify-token"
allowed_numbers = ["+1234567890"]
```

#### 3. 웹훅 설정

1. Meta Developer Portal에서 "WhatsApp > Configuration"으로 이동합니다
2. 웹훅 URL을 `https://your-domain.com/whatsapp`으로 설정합니다
3. PRX에서 구성한 것과 동일한 `verify_token`을 입력합니다
4. `messages` 웹훅 필드를 구독합니다

#### 4. 확인

```bash
prx channel doctor whatsapp
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `access_token` | `String` | *필수* | Meta Business API의 영구 액세스 토큰 |
| `phone_number_id` | `String` | *필수* | Meta Business API의 전화번호 ID. 이 필드가 있으면 Cloud API 모드가 선택됩니다 |
| `verify_token` | `String` | *필수* | 웹훅 검증 핸드셰이크를 위한 공유 시크릿 |
| `app_secret` | `String` | `null` | 웹훅 서명 검증(HMAC-SHA256)을 위한 앱 시크릿. `ZEROCLAW_WHATSAPP_APP_SECRET` 환경 변수로도 설정 가능 |
| `allowed_numbers` | `[String]` | `[]` | E.164 형식의 허용된 전화번호 (예: `"+1234567890"`). `"*"` = 모두 허용 |

### 기능

- **웹훅 기반 메시징** -- Meta 웹훅 푸시 알림으로 메시지를 수신합니다
- **E.164 전화번호 필터링** -- 특정 전화번호로 접근을 제한합니다
- **HTTPS 강제** -- 비 HTTPS URL을 통한 데이터 전송을 거부합니다
- **웹훅 서명 검증** -- `app_secret`으로 선택적 HMAC-SHA256 검증
- **텍스트 및 미디어 메시지** -- 수신 텍스트, 이미지 및 기타 미디어 유형을 처리합니다

### 제한 사항

- 웹훅 전달을 위해 공개 접근 가능한 HTTPS 엔드포인트가 필요합니다
- Meta의 Cloud API는 비즈니스 티어에 따른 속도 제한이 있습니다
- 24시간 메시징 윈도우: 사용자의 마지막 메시지로부터 24시간 이내에만 응답할 수 있습니다 (메시지 템플릿을 사용하지 않는 경우)
- 전화번호는 허용 목록에 E.164 형식이어야 합니다

### 문제 해결

#### 웹훅 검증 실패
- PRX 설정의 `verify_token`이 Meta Developer Portal에 입력한 것과 정확히 일치하는지 확인합니다
- 웹훅 엔드포인트가 `hub.challenge` 매개변수로 GET 요청에 응답해야 합니다

#### 메시지가 수신되지 않음
- 웹훅 구독에 `messages` 필드가 포함되어 있는지 확인합니다
- 웹훅 URL이 HTTPS를 통해 공개 접근 가능한지 확인합니다
- Meta Developer Portal에서 웹훅 전달 로그를 검토합니다

#### "비 HTTPS를 통한 전송 거부" 오류
- 모든 WhatsApp Cloud API 통신은 HTTPS가 필요합니다
- PRX 게이트웨이가 TLS 종료 프록시(예: Caddy, SSL이 있는 Nginx) 뒤에 있는지 확인합니다

::: tip WhatsApp Web 모드
Meta Business API 설정이 필요 없는 네이티브 WhatsApp Web 클라이언트에 대해서는 [WhatsApp Web](#whatsapp-web)을 참조하세요.
:::

---

## WhatsApp Web {#whatsapp-web}

> 종단 간 암호화, QR 코드 또는 페어 코드 연결, 전체 미디어 지원을 갖춘 네이티브 Rust Web 클라이언트(wa-rs)를 사용하여 PRX를 WhatsApp에 연결합니다.

### 사전 요구 사항

- 활성 전화번호가 있는 WhatsApp 계정
- `whatsapp-web` 기능 플래그로 빌드된 PRX
- Meta Business API 계정이 필요하지 않습니다

### 빠른 설정

#### 1. 기능 플래그 활성화

WhatsApp Web 지원으로 PRX를 빌드합니다:

```bash
cargo build --release --features whatsapp-web
```

#### 2. 설정

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
allowed_numbers = ["+1234567890", "*"]
```

페어 코드 연결의 경우 (QR 코드 대신):

```toml
[channels_config.whatsapp]
session_path = "~/.config/prx/whatsapp-session.db"
pair_phone = "15551234567"
allowed_numbers = ["*"]
```

#### 3. 계정 연결

PRX를 시작합니다. 최초 실행 시 다음 중 하나가 표시됩니다:
- WhatsApp 모바일 앱으로 스캔할 **QR 코드**, 또는
- `pair_phone`이 설정된 경우 **페어 코드** (WhatsApp > 연결된 기기에서 코드를 입력)

#### 4. 확인

```bash
prx channel doctor whatsapp
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `session_path` | `String` | *필수* | 세션 SQLite 데이터베이스 경로. 이 필드가 있으면 Web 모드가 선택됩니다 |
| `pair_phone` | `String` | `null` | 페어 코드 연결용 전화번호 (형식: 국가 코드 + 번호, 예: `"15551234567"`). 설정하지 않으면 QR 코드 페어링이 사용됩니다 |
| `pair_code` | `String` | `null` | 연결을 위한 사용자 지정 페어 코드. 비워두면 WhatsApp이 생성합니다 |
| `allowed_numbers` | `[String]` | `[]` | E.164 형식의 허용된 전화번호 (예: `"+1234567890"`). `"*"` = 모두 허용 |

### 기능

- **Meta Business API 불필요** -- WhatsApp Web 프로토콜을 사용하여 연결된 기기로 직접 연결합니다
- **종단 간 암호화** -- 공식 WhatsApp 클라이언트와 동일한 Signal Protocol로 메시지가 암호화됩니다
- **QR 코드 및 페어 코드 연결** -- WhatsApp 계정을 연결하는 두 가지 방법
- **영구 세션** -- 세션 상태가 로컬 SQLite 데이터베이스에 저장되어 재시작 시에도 유지됩니다
- **그룹 및 DM** -- 개인 채팅과 그룹 대화를 모두 지원합니다
- **미디어 메시지** -- 이미지, 문서 및 기타 미디어 유형을 처리합니다
- **음성 메모 지원** -- 수신 음성 메모를 전사(STT 구성 시)하고 선택적으로 음성 메모로 응답합니다(TTS 구성 시)
- **프레즌스 및 리액션** -- 타이핑 표시 및 메시지 리액션을 지원합니다

### 제한 사항

- 컴파일 시 `whatsapp-web` 기능 플래그가 필요합니다
- 전화번호당 하나의 연결된 기기 세션만 지원됩니다 (WhatsApp 제한)
- 장기간 사용하지 않으면 세션이 만료될 수 있으며 재연결이 필요합니다
- macOS, Linux, Windows WSL2만 지원됩니다 (PRX 자체와 동일)
- WhatsApp이 가끔 재인증을 요구할 수 있습니다

### 문제 해결

#### QR 코드가 나타나지 않음
- `session_path`가 설정되어 있고 디렉터리가 쓰기 가능한지 확인합니다
- PRX가 `--features whatsapp-web`으로 빌드되었는지 확인합니다
- 세션 데이터베이스를 삭제하고 재시작하여 새 페어링을 강제합니다

#### 세션 만료 또는 연결 해제
- 구성된 `session_path`의 세션 데이터베이스를 삭제합니다
- PRX를 재시작하여 새 QR 코드 또는 페어 코드 흐름을 트리거합니다

#### 음성 메모가 전사되지 않음
- PRX 설정에서 `[transcription]` 섹션을 구성하여 STT를 활성화합니다
- 지원되는 STT 백엔드: OpenAI Whisper, Deepgram, AssemblyAI, Google STT

::: tip Cloud API 모드
Meta Business 계정이 있고 웹훅 기반 메시징을 선호하는 경우 [WhatsApp (Cloud API)](#whatsapp)를 참조하세요.
:::

---

## Signal {#signal}

> DM과 그룹에서 암호화된 메시징을 위해 signal-cli 데몬의 JSON-RPC 및 SSE API를 사용하여 PRX를 Signal에 연결합니다.

### 사전 요구 사항

- Signal에 등록된 전화번호
- [signal-cli](https://github.com/AsamK/signal-cli) 설치 및 등록 완료
- HTTP API가 활성화된 데몬 모드로 실행 중인 signal-cli

### 빠른 설정

#### 1. signal-cli 설치 및 등록

```bash
# signal-cli 설치 (최신 버전은 https://github.com/AsamK/signal-cli 참조)
# 전화번호 등록
signal-cli -u +1234567890 register
signal-cli -u +1234567890 verify <verification-code>
```

#### 2. signal-cli 데몬 시작

```bash
signal-cli -u +1234567890 daemon --http localhost:8686
```

#### 3. 설정

```toml
[channels_config.signal]
http_url = "http://127.0.0.1:8686"
account = "+1234567890"
allowed_from = ["+1987654321", "*"]
```

#### 4. 확인

```bash
prx channel doctor signal
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `http_url` | `String` | *필수* | signal-cli HTTP 데몬의 기본 URL (예: `"http://127.0.0.1:8686"`) |
| `account` | `String` | *필수* | signal-cli 계정의 E.164 전화번호 (예: `"+1234567890"`) |
| `group_id` | `String` | `null` | 그룹별 메시지 필터. `null` = 모두 수락(DM 및 그룹). `"dm"` = DM만 수락. 특정 그룹 ID = 해당 그룹만 |
| `allowed_from` | `[String]` | `[]` | E.164 형식의 허용된 발신자 전화번호. `"*"` = 모두 허용 |
| `ignore_attachments` | `bool` | `false` | 첨부만 있는(텍스트 본문 없는) 메시지를 건너뜁니다 |
| `ignore_stories` | `bool` | `false` | 수신 스토리 메시지를 건너뜁니다 |

### 기능

- **종단 간 암호화** -- 모든 메시지가 Signal Protocol로 암호화됩니다
- **DM 및 그룹 지원** -- 다이렉트 메시지와 그룹 대화를 모두 처리합니다
- **SSE 이벤트 스트림** -- 실시간 전달을 위해 `/api/v1/events`에서 Server-Sent Events로 수신합니다
- **JSON-RPC 전송** -- `/api/v1/rpc`에서 JSON-RPC로 응답을 전송합니다
- **유연한 그룹 필터링** -- 모든 메시지, DM만 또는 특정 그룹을 수락합니다
- **첨부 처리** -- 선택적으로 첨부만 있는 메시지를 처리하거나 건너뜁니다

### 제한 사항

- signal-cli가 별도의 데몬 프로세스로 실행되어야 합니다
- signal-cli가 유효한 전화번호로 등록 및 인증되어야 합니다
- 하나의 signal-cli 인스턴스는 하나의 전화번호를 지원합니다
- 그룹 메시지 전송은 signal-cli 계정이 그룹의 멤버여야 합니다
- signal-cli는 자체 리소스 요구 사항이 있는 Java 애플리케이션입니다

### 문제 해결

#### signal-cli에 연결할 수 없음
- signal-cli 데몬이 실행 중인지 확인합니다: `curl http://127.0.0.1:8686/api/v1/about`
- `http_url`이 데몬의 바인드 주소 및 포트와 일치하는지 확인합니다
- 방화벽 규칙이 연결을 차단하지 않는지 확인합니다

#### 그룹의 메시지가 무시됨
- `group_id` 필터를 확인합니다 -- `"dm"`으로 설정되면 그룹 메시지가 제외됩니다
- 특정 그룹 ID로 설정되면 해당 그룹의 메시지만 수락됩니다
- 모든 메시지를 수락하려면 `group_id`를 `null`로 설정하거나 생략합니다

#### 첨부만 있는 메시지가 건너뜀
- `ignore_attachments = true`일 때 예상되는 동작입니다
- 첨부만 있는 메시지를 처리하려면 `ignore_attachments = false`로 설정합니다

---

## iMessage {#imessage}

> 네이티브 iMessage 통합을 위해 macOS Messages 데이터베이스와 AppleScript 브릿지를 사용하여 PRX를 iMessage에 연결합니다.

### 사전 요구 사항

- **macOS 전용** -- iMessage 통합은 macOS가 필요합니다 (Monterey 12.0 이상 권장)
- Messages 앱에 로그인된 활성 iMessage 계정
- PRX 프로세스에 부여된 전체 디스크 접근 (Messages 데이터베이스 읽기용)

### 빠른 설정

#### 1. 전체 디스크 접근 부여

1. **시스템 설정 > 개인정보 보호 및 보안 > 전체 디스크 접근**을 엽니다
2. 터미널 애플리케이션 또는 PRX 바이너리를 목록에 추가합니다
3. 터미널 또는 PRX 프로세스를 재시작합니다

#### 2. 설정

```toml
[channels_config.imessage]
allowed_contacts = ["+1234567890", "user@icloud.com"]
```

#### 3. 확인

```bash
prx channel doctor imessage
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `allowed_contacts` | `[String]` | *필수* | 허용된 iMessage 연락처: 전화번호(E.164) 또는 이메일 주소. 비어 있으면 = 모두 거부 |

### 기능

- **네이티브 macOS 통합** -- Messages SQLite 데이터베이스에서 직접 읽습니다
- **AppleScript 브릿지** -- `osascript`를 통해 안정적인 메시지 전달로 응답을 전송합니다
- **전화 및 이메일 연락처** -- 전화번호 또는 Apple ID 이메일 주소로 필터링합니다
- **최신 macOS 지원** -- macOS Ventura 이후에서 사용되는 `attributedBody` typedstream 형식을 처리합니다
- **폴링 기반** -- Messages 데이터베이스에서 새 메시지를 주기적으로 확인합니다

### 제한 사항

- **macOS 전용** -- Linux 또는 Windows에서는 사용할 수 없습니다
- `~/Library/Messages/chat.db` 읽기를 위해 전체 디스크 접근이 필요합니다
- Messages 앱이 실행 중이어야 합니다 (최소한 로그인 상태)
- 새 연락처와의 대화를 먼저 시작할 수 없습니다; 연락처에 기존 대화가 있어야 합니다
- 그룹 iMessage 채팅은 현재 지원되지 않습니다
- 폴링 간격으로 인해 푸시 기반 채널에 비해 약간의 지연이 있습니다
- AppleScript 기반 전송은 헤드리스(SSH 전용) macOS 환경에서 작동하지 않을 수 있습니다

### 문제 해결

#### Messages 데이터베이스 읽기 "권한 거부"
- PRX 프로세스 또는 상위 터미널에 전체 디스크 접근이 부여되었는지 확인합니다
- macOS Ventura 이상에서 **시스템 설정 > 개인정보 보호 및 보안 > 전체 디스크 접근**을 확인합니다
- 권한 부여 후 터미널을 재시작합니다

#### 메시지가 감지되지 않음
- Messages 앱이 Apple ID로 로그인되어 있는지 확인합니다
- 연락처가 `allowed_contacts`에 있는지 확인합니다 (E.164 형식의 전화번호 또는 이메일)
- 새 메시지가 감지되려면 폴링 사이클이 필요할 수 있습니다

#### 응답이 전송되지 않음
- Messages 앱이 실행 중인지 확인합니다 (로그인 상태뿐만 아니라)
- AppleScript 전송은 GUI 접근이 필요합니다; SSH 전용 세션은 실패할 수 있습니다
- macOS Console.app에서 AppleScript 오류를 확인합니다
