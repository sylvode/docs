---
title: 엔터프라이즈 및 오픈 프로토콜
---

# 엔터프라이즈 및 오픈 프로토콜

---

## Lark / Feishu {#lark}

> WebSocket 장기 연결 또는 HTTP 웹훅 이벤트 전달을 사용하는 Open Platform API를 통해 PRX를 Lark (국제) 또는 Feishu (중국 본토)에 연결합니다.

### 사전 요구 사항

- Lark 또는 Feishu 테넌트 (조직)
- [Lark 개발자 콘솔](https://open.larksuite.com/app) 또는 [Feishu 개발자 콘솔](https://open.feishu.cn/app)에서 생성된 앱
- 개발자 콘솔의 App ID, App Secret, Verification Token

### 빠른 설정

#### 1. 봇 앱 생성

1. 개발자 콘솔에서 새 Custom App을 생성합니다
2. "Credentials"에서 **App ID**와 **App Secret**을 복사합니다
3. "Event Subscriptions"에서 **Verification Token**을 복사합니다
4. 봇 기능을 추가하고 권한을 설정합니다:
   - `im:message`, `im:message.group_at_msg`, `im:message.p2p_msg`

#### 2. 설정

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["ou_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"]
```

Feishu (중국)의 경우:

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
verification_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
use_feishu = true
allowed_users = ["*"]
```

#### 3. 확인

```bash
prx channel doctor lark
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `app_id` | `String` | *필수* | Lark/Feishu 개발자 콘솔의 App ID |
| `app_secret` | `String` | *필수* | 개발자 콘솔의 App Secret |
| `verification_token` | `String` | `null` | 웹훅 검증을 위한 Verification Token |
| `encrypt_key` | `String` | `null` | 웹훅 메시지 복호화를 위한 Encrypt Key |
| `allowed_users` | `[String]` | `[]` | 허용된 사용자 ID 또는 Union ID. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |
| `mention_only` | `bool` | `false` | true일 때 그룹에서 @멘션에만 응답합니다. DM은 항상 처리됩니다 |
| `use_feishu` | `bool` | `false` | true일 때 Lark (국제) 대신 Feishu (중국) API 엔드포인트를 사용합니다 |
| `receive_mode` | `String` | `"websocket"` | 이벤트 수신 모드: `"websocket"` (기본값, 공개 URL 불필요) 또는 `"webhook"` |
| `port` | `u16` | `null` | 웹훅 모드 전용 HTTP 포트. `receive_mode = "webhook"`일 때 필수이며 websocket에서는 무시됩니다 |

### 기능

- **WebSocket 장기 연결** -- 공개 URL 없이 실시간 이벤트를 위한 영구 WSS 연결 (기본 모드)
- **HTTP 웹훅 모드** -- 필요한 환경을 위한 HTTP 콜백을 통한 대체 이벤트 전달
- **Lark 및 Feishu 지원** -- Lark (국제)과 Feishu (중국) 간 API 엔드포인트를 자동으로 전환합니다
- **확인 리액션** -- 수신 메시지에 로케일에 맞는 리액션으로 응답합니다 (zh-CN, zh-TW, en, ja)
- **DM 및 그룹 메시징** -- 개인 채팅과 그룹 대화를 모두 처리합니다
- **테넌트 액세스 토큰 관리** -- 테넌트 액세스 토큰을 자동으로 획득하고 갱신합니다
- **메시지 중복 제거** -- 30분 윈도우 내에서 WebSocket 메시지의 이중 전달을 방지합니다

### 제한 사항

- WebSocket 모드는 Lark/Feishu 서버로의 안정적인 아웃바운드 연결이 필요합니다
- 웹훅 모드는 공개 접근 가능한 HTTPS 엔드포인트가 필요합니다
- 봇이 그룹 메시지를 수신하려면 그룹에 추가되어야 합니다
- Feishu와 Lark는 서로 다른 API 도메인을 사용합니다; `use_feishu`가 테넌트 지역과 일치하는지 확인하세요
- 테넌트의 관리자 정책에 따라 기업 앱 승인이 필요할 수 있습니다

### 문제 해결

#### 봇이 메시지를 수신하지 않음
- websocket 모드에서 `open.larksuite.com` (또는 `open.feishu.cn`)으로의 아웃바운드 연결이 허용되는지 확인합니다
- 앱에 필요한 `im:message` 권한이 있고 승인/배포되었는지 확인합니다
- 봇이 그룹에 추가되었거나 사용자가 봇과 DM을 시작했는지 확인합니다

#### 웹훅 이벤트에서 "Verification failed"
- `verification_token`이 개발자 콘솔의 값과 일치하는지 확인합니다
- `encrypt_key`를 사용하는 경우 콘솔 설정과 정확히 일치하는지 확인합니다

#### 잘못된 API 지역
- Feishu (중국) 테넌트를 사용하는 경우 `use_feishu = true`를 설정합니다
- Lark (국제) 테넌트를 사용하는 경우 `use_feishu = false` (기본값)인지 확인합니다

---

## DingTalk {#dingtalk}

> Alibaba 워크플레이스 플랫폼에서 실시간 봇 메시징을 위해 Stream Mode WebSocket API를 사용하여 PRX를 DingTalk에 연결합니다.

### 사전 요구 사항

- DingTalk 조직 (기업 또는 팀)
- [DingTalk 개발자 콘솔](https://open-dev.dingtalk.com/)에서 생성된 봇 애플리케이션
- 개발자 콘솔의 Client ID (AppKey) 및 Client Secret (AppSecret)

### 빠른 설정

#### 1. DingTalk 봇 생성

1. [DingTalk Open Platform](https://open-dev.dingtalk.com/)에 접속하여 로그인합니다
2. 새 "기업 내부 애플리케이션" (또는 "H5 Micro Application")을 생성합니다
3. 애플리케이션에 "Robot" 기능을 추가합니다
4. "Credentials"에서 **Client ID** (AppKey)와 **Client Secret** (AppSecret)을 복사합니다
5. 봇 설정에서 "Stream Mode"를 활성화합니다

#### 2. 설정

```toml
[channels_config.dingtalk]
client_id = "dingxxxxxxxxxxxxxxxxxx"
client_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["manager1234"]
```

#### 3. 확인

```bash
prx channel doctor dingtalk
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `client_id` | `String` | *필수* | DingTalk 개발자 콘솔의 Client ID (AppKey) |
| `client_secret` | `String` | *필수* | 개발자 콘솔의 Client Secret (AppSecret) |
| `allowed_users` | `[String]` | `[]` | 허용된 DingTalk 직원 ID. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |

### 기능

- **Stream Mode WebSocket** -- 실시간 메시지 전달을 위한 DingTalk 게이트웨이와의 영구 WebSocket 연결
- **공개 URL 불필요** -- Stream Mode는 아웃바운드 연결을 설정하므로 인바운드 웹훅 설정이 필요 없습니다
- **개인 및 그룹 채팅** -- 1:1 대화와 그룹 채팅 메시지를 모두 처리합니다
- **세션 웹훅** -- DingTalk에서 제공하는 메시지별 세션 웹훅 URL을 통해 답장합니다
- **자동 게이트웨이 등록** -- DingTalk 게이트웨이에 등록하여 WebSocket 엔드포인트와 티켓을 획득합니다
- **대화 유형 감지** -- 개인 채팅과 그룹 대화를 구분합니다

### 제한 사항

- Stream Mode는 DingTalk 서버로의 안정적인 아웃바운드 WebSocket 연결이 필요합니다
- 답장은 메시지별 세션 웹훅을 사용하며, 즉시 사용하지 않으면 만료될 수 있습니다
- 봇이 그룹 채팅 메시지를 수신하려면 관리자가 그룹에 추가해야 합니다
- DingTalk API는 주로 중국어로 문서화되어 있으며 국제 지원이 제한적입니다
- 내부 애플리케이션 배포를 위해 기업 관리자 승인이 필요할 수 있습니다

### 문제 해결

#### 봇이 DingTalk에 연결되지 않음
- `client_id`와 `client_secret`이 올바른지 확인합니다
- DingTalk 개발자 콘솔의 봇 설정에서 "Stream Mode"가 활성화되어 있는지 확인합니다
- DingTalk 서버로의 아웃바운드 연결이 방화벽에 의해 차단되지 않는지 확인합니다

#### 메시지를 수신하지만 답장이 실패함
- 세션 웹훅은 메시지별이며 만료될 수 있으므로 답장을 신속히 전송해야 합니다
- 봇에 개발자 콘솔에서 필요한 API 권한이 있는지 확인합니다

#### 그룹 메시지가 수신되지 않음
- 봇이 관리자에 의해 그룹에 명시적으로 추가되어야 합니다
- 발신자의 직원 ID가 `allowed_users`에 있는지 확인하거나 `allowed_users = ["*"]`를 설정합니다

---

## Mattermost {#mattermost}

> 오픈소스 자체 호스팅 Slack 대안에서 메시징을 위해 REST API v4를 사용하여 PRX를 Mattermost에 연결합니다.

### 사전 요구 사항

- Mattermost 서버 (자체 호스팅 또는 클라우드)
- 개인 액세스 토큰이 있는 Mattermost 봇 계정
- 봇이 작동할 채널에 초대

### 빠른 설정

#### 1. 봇 계정 생성

1. **System Console > Integrations > Bot Accounts**에서 봇 계정을 활성화합니다
2. **Integrations > Bot Accounts > Add Bot Account**로 이동합니다
3. 사용자명, 표시 이름, 역할을 설정합니다
4. 생성된 **Access Token**을 복사합니다

또는 일반 사용자 계정을 생성하고 **Profile > Security > Personal Access Tokens**에서 개인 액세스 토큰을 생성합니다.

#### 2. 설정

```toml
[channels_config.mattermost]
url = "https://mattermost.example.com"
bot_token = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
channel_id = "abc123def456ghi789"
allowed_users = ["user123456"]
```

#### 3. 확인

```bash
prx channel doctor mattermost
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `url` | `String` | *필수* | Mattermost 서버 URL (예: `"https://mattermost.example.com"`) |
| `bot_token` | `String` | *필수* | 봇 액세스 토큰 또는 개인 액세스 토큰 |
| `channel_id` | `String` | `null` | 봇을 단일 채널로 제한하기 위한 선택적 채널 ID |
| `allowed_users` | `[String]` | `[]` | 허용된 Mattermost 사용자 ID. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |
| `thread_replies` | `bool` | `true` | true일 때 원본 게시물에 스레드로 답장합니다. false일 때 채널 루트에 답장합니다 |
| `mention_only` | `bool` | `false` | true일 때 봇을 @멘션하는 메시지에만 응답합니다 |

### 기능

- **REST API v4** -- 메시지 송수신을 위해 표준 Mattermost API를 사용합니다
- **스레드 답장** -- 원래 스레드 내에서 자동으로 답장합니다
- **타이핑 표시** -- 응답 생성 중 타이핑 상태를 표시합니다
- **자체 호스팅 친화적** -- 외부 종속성 없이 모든 Mattermost 배포에서 작동합니다
- **채널 제한** -- `channel_id`로 봇을 단일 채널로 제한할 수 있습니다
- **멘션 필터링** -- 바쁜 채널에서 @멘션에만 응답합니다

### 제한 사항

- 메시지 전달에 WebSocket 대신 폴링을 사용하여 약간의 지연이 있습니다
- 봇이 메시지를 읽고 보내려면 채널의 멤버여야 합니다
- 봇 계정은 Mattermost System Console에서 시스템 관리자가 활성화해야 합니다
- 파일 첨부 처리는 현재 지원되지 않습니다
- URL의 후행 슬래시는 자동으로 제거됩니다

### 문제 해결

#### 봇이 응답하지 않음
- `url`에 후행 슬래시가 없는지 확인합니다 (자동 제거되지만 재확인)
- 봇 토큰이 유효한지 확인합니다: `curl -H "Authorization: Bearer <token>" https://your-mm.com/api/v4/users/me`
- 봇이 채널에 추가되었는지 확인합니다

#### 답장이 잘못된 위치에 게시됨
- `thread_replies = true`이면 원본 게시물의 `root_id`에 스레드로 답장합니다
- 원본 메시지가 스레드에 없으면 새 스레드가 생성됩니다
- 항상 채널 루트에 게시하려면 `thread_replies = false`를 설정합니다

#### 봇이 채널의 모든 메시지에 응답함
- @멘션 시에만 응답하려면 `mention_only = true`를 설정합니다
- 또는 `channel_id`로 전용 채널로 제한합니다

---

## Nextcloud Talk {#nextcloud-talk}

> 자체 호스팅 팀 메시징을 위해 OCS API와 웹훅 기반 메시지 전달을 사용하여 PRX를 Nextcloud Talk에 연결합니다.

### 사전 요구 사항

- Talk 앱이 활성화된 Nextcloud 인스턴스 (버전 25 이상 권장)
- OCS API 인증을 위한 봇 앱 토큰
- 수신 메시지 전달을 위한 웹훅 설정

### 빠른 설정

#### 1. 봇 앱 토큰 생성

Nextcloud에서 앱 비밀번호를 생성합니다:
1. **설정 > 보안 > 기기 및 세션**으로 이동합니다
2. 설명적인 이름 (예: "PRX Bot")으로 새 앱 비밀번호를 생성합니다
3. 생성된 토큰을 복사합니다

또는 Nextcloud Talk Bot API (Nextcloud 27 이상)의 경우:
1. `occ`를 사용하여 봇을 등록합니다: `php occ talk:bot:setup "PRX" <secret> <webhook-url>`

#### 2. 설정

```toml
[channels_config.nextcloud_talk]
base_url = "https://cloud.example.com"
app_token = "xxxxx-xxxxx-xxxxx-xxxxx-xxxxx"
allowed_users = ["admin", "alice"]
```

#### 3. 웹훅 설정

Nextcloud Talk 봇이 PRX의 게이트웨이 엔드포인트로 웹훅 이벤트를 전송하도록 설정합니다:

```
POST https://your-prx-domain.com/nextcloud-talk
```

#### 4. 확인

```bash
prx channel doctor nextcloud_talk
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `base_url` | `String` | *필수* | Nextcloud 기본 URL (예: `"https://cloud.example.com"`) |
| `app_token` | `String` | *필수* | OCS API Bearer 인증을 위한 봇 앱 토큰 |
| `webhook_secret` | `String` | `null` | HMAC-SHA256 웹훅 서명 검증을 위한 공유 시크릿. `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` 환경 변수로도 설정 가능 |
| `allowed_users` | `[String]` | `[]` | 허용된 Nextcloud 액터 ID. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |

### 기능

- **웹훅 기반 전달** -- Nextcloud Talk의 HTTP 웹훅 푸시로 메시지를 수신합니다
- **OCS API 응답** -- Nextcloud Talk OCS REST API를 통해 응답을 전송합니다
- **HMAC-SHA256 검증** -- `webhook_secret`으로 선택적 웹훅 서명 검증
- **다중 페이로드 형식** -- 레거시/커스텀 형식과 Activity Streams 2.0 형식 (Nextcloud Talk 봇 웹훅)을 모두 지원합니다
- **자체 호스팅** -- 모든 데이터를 자체 인프라에 유지하면서 모든 Nextcloud 인스턴스에서 작동합니다

### 제한 사항

- 웹훅 전달을 위해 공개 접근 가능한 HTTPS 엔드포인트 (또는 리버스 프록시)가 필요합니다
- Nextcloud Talk 봇 API는 Nextcloud 27 이상에서 사용 가능합니다; 이전 버전은 커스텀 웹훅 설정이 필요합니다
- 봇이 메시지를 수신하려면 Talk 룸에 등록되어야 합니다
- 파일 및 미디어 첨부 처리는 현재 지원되지 않습니다
- 밀리초 타임스탬프를 사용하는 웹훅 페이로드는 자동으로 초 단위로 정규화됩니다

### 문제 해결

#### 웹훅 이벤트가 수신되지 않음
- 웹훅 URL이 공개 접근 가능하고 `https://your-domain/nextcloud-talk`을 가리키는지 확인합니다
- 봇이 Talk 룸에 등록되어 있는지 확인합니다
- Nextcloud 서버 로그에서 웹훅 전달 오류를 확인합니다

#### 서명 검증 실패
- `webhook_secret`이 봇 등록 시 사용된 시크릿과 일치하는지 확인합니다
- 시크릿은 설정 파일 또는 `ZEROCLAW_NEXTCLOUD_TALK_WEBHOOK_SECRET` 환경 변수로 설정할 수 있습니다

#### 답장이 게시되지 않음
- `base_url`이 올바르고 PRX 서버에서 접근 가능한지 확인합니다
- `app_token`이 룸에서 메시지를 게시할 권한이 있는지 확인합니다
- OCS API 응답에서 인증 또는 권한 오류를 검토합니다

---

## QQ {#qq}

> 개인 메시지, 그룹 채팅, 길드, 미디어 첨부를 지원하는 공식 Bot API를 사용하여 PRX를 QQ에 연결합니다.

### 사전 요구 사항

- QQ 계정 (개인 또는 기업)
- [QQ Open Platform](https://q.qq.com/)에 등록된 봇 애플리케이션
- 개발자 콘솔의 App ID 및 App Secret
- 봇이 승인 및 배포되어야 합니다 (테스트용 샌드박스 모드 사용 가능)

### 빠른 설정

#### 1. QQ 봇 생성

1. [QQ Open Platform](https://q.qq.com/)에 접속하여 QQ 계정으로 로그인합니다
2. "Applications"로 이동하여 새 봇 애플리케이션을 생성합니다
3. 봇 이름, 설명, 아바타를 입력합니다
4. "Development Settings"에서 **App ID**와 **App Secret**을 복사합니다
5. 봇의 인텐트 (봇이 수신할 메시지 유형)를 설정합니다
6. 테스트를 위해 지정된 테스트 길드로 봇을 제한하는 샌드박스 모드를 활성화합니다

#### 2. 설정

PRX 설정 파일에 다음을 추가합니다:

```toml
[channels_config.qq]
app_id = "102012345"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = ["user_openid_1", "user_openid_2"]
sandbox = true
```

봇이 프로덕션 사용 승인을 받으면 `sandbox = false`로 설정합니다.

#### 3. 확인

```bash
prx channel doctor qq
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `app_id` | `String` | *필수* | QQ Open Platform 개발자 콘솔의 Application ID |
| `app_secret` | `String` | *필수* | 개발자 콘솔의 Application Secret |
| `allowed_users` | `[String]` | `[]` | 허용된 사용자 OpenID. 비어 있으면 = 페어링 모드. `"*"` = 모두 허용 |
| `sandbox` | `bool` | `false` | true일 때 테스트용 샌드박스 게이트웨이에 연결합니다 |
| `intents` | `[String]` | `["guilds", "guild_messages", "direct_messages"]` | 구독할 이벤트 인텐트 |
| `stream_mode` | `String` | `"none"` | 스트리밍 모드: `"none"` 또는 `"typing"`. typing 모드는 생성 중 타이핑 표시를 전송합니다 |
| `interrupt_on_new_message` | `bool` | `false` | true일 때 동일 발신자의 새 메시지가 진행 중인 요청을 취소합니다 |
| `mention_only` | `bool` | `false` | true일 때 그룹 또는 길드 채널에서 @멘션에만 응답합니다. DM은 항상 처리됩니다 |
| `ack_reactions` | `bool` | *상속* | 전역 `ack_reactions` 설정의 오버라이드. 미설정 시 `[channels_config].ack_reactions`로 폴백됩니다 |

### 작동 방식

PRX는 WebSocket 기반 이벤트 스트림을 사용하여 QQ Bot API에 연결합니다. 연결 생명주기는 다음과 같습니다:

1. **인증** -- PRX가 OAuth2 클라이언트 자격 증명을 통해 App ID와 App Secret으로 액세스 토큰을 획득합니다
2. **게이트웨이 검색** -- 봇이 QQ API에서 WebSocket 게이트웨이 URL을 요청합니다
3. **세션 설정** -- 액세스 토큰으로 게이트웨이에 WebSocket 연결을 엽니다
4. **인텐트 구독** -- 봇이 수신하려는 이벤트 유형을 선언합니다
5. **이벤트 루프** -- 수신 메시지가 PRX 에이전트 루프로 전달되고, 응답은 REST API를 통해 전송됩니다

```
QQ Gateway (WSS) ──► PRX Channel Handler ──► Agent Loop
                                                │
QQ REST API ◄───── Reply with message ◄────────┘
```

### 기능

- **길드 및 그룹 메시징** -- QQ 길드 (채널)과 그룹 채팅의 메시지에 응답합니다
- **다이렉트 메시지** -- 사용자와의 1:1 개인 대화를 처리합니다
- **페어링 모드** -- 허용된 사용자가 설정되지 않은 경우 안전한 일회용 코드 바인딩
- **미디어 첨부** -- 이미지, 파일, 리치 미디어 카드의 송수신을 지원합니다
- **Markdown 응답** -- QQ 봇은 응답에서 Markdown 포맷팅의 하위 집합을 지원합니다
- **확인 리액션** -- 활성화 시 수신 확인을 위해 수신 메시지에 리액션합니다
- **샌드박스 모드** -- 프로덕션 배포 전 격리된 길드 환경에서 봇을 테스트합니다
- **자동 토큰 갱신** -- 만료 전 자동으로 액세스 토큰을 갱신합니다
- **크로스 플랫폼** -- QQ 데스크톱, 모바일, QQ for Linux에서 작동합니다

### 메시지 유형

QQ Bot API는 여러 메시지 콘텐츠 유형을 지원합니다:

| 유형 | 방향 | 설명 |
|------|------|------|
| Text | 송신 / 수신 | 일반 텍스트 메시지, 최대 2,048자 |
| Markdown | 송신 | QQ의 Markdown 하위 집합으로 포맷팅된 텍스트 |
| Image | 송신 / 수신 | 이미지 첨부 (JPEG, PNG, GIF) |
| File | 수신 | 사용자의 파일 첨부 |
| Rich embed | 송신 | 제목, 설명, 썸네일이 있는 구조화된 카드 메시지 |
| Ark template | 송신 | QQ의 Ark 시스템을 사용한 템플릿 기반 리치 메시지 |

### 인텐트

인텐트는 봇이 수신하는 이벤트를 제어합니다. 사용 가능한 인텐트:

| 인텐트 | 이벤트 | 참고 |
|--------|--------|------|
| `guilds` | 길드 생성, 수정, 삭제 | 길드 메타데이터 변경 |
| `guild_members` | 멤버 추가, 수정, 제거 | 상위 권한 필요 |
| `guild_messages` | 길드 텍스트 채널의 메시지 | 가장 일반적인 인텐트 |
| `guild_message_reactions` | 길드의 리액션 추가/제거 | 이모지 리액션 |
| `direct_messages` | 봇과의 개인 DM | 항상 권장 |
| `group_and_c2c` | 그룹 채팅 및 C2C 메시지 | 별도 승인 필요 |
| `interaction` | 버튼 클릭 및 인터랙션 | 대화형 메시지 컴포넌트용 |

### 제한 사항

- QQ Bot API는 지역 제한이 있으며 봇은 주로 중국 본토에서 사용 가능합니다
- 샌드박스 모드는 소수의 멤버가 있는 단일 테스트 길드로 봇을 제한합니다
- 프로덕션 봇은 QQ Open Platform 심사팀의 승인이 필요합니다
- 그룹 채팅 및 C2C 메시징은 별도의 권한 신청이 필요합니다
- 파일 업로드는 첨부당 20 MB로 제한됩니다
- QQ에 의해 콘텐츠 검수가 적용되며 금지된 콘텐츠를 포함하는 메시지는 자동으로 삭제됩니다
- 속도 제한이 적용됩니다: 길드당 초당 약 5개 메시지, DM의 경우 초당 2개
- 봇은 대화를 먼저 시작할 수 없으며 사용자 또는 관리자가 먼저 봇을 추가해야 합니다

### 문제 해결

#### 봇이 QQ 게이트웨이에 연결되지 않음

- `prx channel doctor qq`로 `app_id`와 `app_secret`이 올바른지 확인합니다
- 샌드박스 모드를 사용하는 경우 `sandbox = true`가 설정되어 있는지 확인합니다 (샌드박스와 프로덕션은 서로 다른 게이트웨이를 사용합니다)
- `api.sgroup.qq.com` 및 WebSocket 게이트웨이로의 아웃바운드 연결이 차단되지 않는지 확인합니다

#### 봇이 연결되지만 메시지를 수신하지 않음

- 사용 사례에 맞는 올바른 `intents`가 설정되어 있는지 확인합니다
- 길드 채널에서 봇이 길드 관리자에 의해 "메시지 수신" 권한을 부여받아야 할 수 있습니다
- 발신 사용자의 OpenID가 `allowed_users`에 있는지 확인하거나 `allowed_users = ["*"]`를 설정합니다

#### 답장이 전달되지 않음

- QQ는 콘텐츠 검수를 적용합니다; PRX 로그에서 API의 거부 응답을 확인합니다
- 봇이 대상 길드 또는 그룹에서 "메시지 전송" 권한을 가지고 있는지 확인합니다
- DM 답장의 경우 사용자가 먼저 봇에 메시지를 보내 대화를 열어야 합니다

#### 토큰 갱신 실패

- 개발자 콘솔에서 App Secret이 변경되었을 수 있습니다; 새 시크릿으로 설정을 업데이트합니다
- 네트워크 문제로 토큰 갱신이 방해될 수 있습니다; `bots.qq.com`과의 연결을 확인합니다

### 관련 페이지

- [채널 개요](/ko/prx/channels/)
- [DingTalk](#dingtalk) -- DingTalk 플랫폼에 대한 유사한 설정
- [Lark](#lark) -- Lark / Feishu에 대한 유사한 설정
- [보안: 페어링](/ko/prx/security/policy-engine#pairing) -- 일회용 바인드 코드 페어링에 대한 자세한 내용

---

## LINQ {#linq}

> 멀티 프로토콜 모바일 메시징을 위해 Linq Partner V3 API를 통해 PRX를 iMessage, RCS, SMS 메시징에 연결합니다.

### 사전 요구 사항

- API 접근이 가능한 [Linq](https://linqapp.com) Partner 계정
- Linq API 토큰
- 메시지 전송을 위해 Linq를 통해 프로비저닝된 전화번호

### 빠른 설정

#### 1. API 자격 증명 획득

1. [linqapp.com](https://linqapp.com)에서 Linq Partner 계정에 가입합니다
2. 파트너 대시보드에서 **API Token**을 획득합니다
3. 계정에 할당된 발신용 **전화번호**를 기록합니다

#### 2. 설정

```toml
[channels_config.linq]
api_token = "your-linq-api-token"
from_phone = "+15551234567"
allowed_senders = ["+1987654321"]
```

#### 3. 웹훅 설정

Linq가 PRX의 게이트웨이 엔드포인트로 웹훅 이벤트를 전송하도록 설정합니다:

```
POST https://your-prx-domain.com/linq
```

#### 4. 확인

```bash
prx channel doctor linq
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `api_token` | `String` | *필수* | Linq Partner API 토큰 (Bearer 인증으로 사용) |
| `from_phone` | `String` | *필수* | 발신 전화번호 (E.164 형식, 예: `"+15551234567"`) |
| `signing_secret` | `String` | `null` | HMAC 서명 검증을 위한 웹훅 서명 시크릿 |
| `allowed_senders` | `[String]` | `[]` | E.164 형식의 허용된 발신자 전화번호. `"*"` = 모두 허용 |

### 기능

- **멀티 프로토콜 메시징** -- 단일 통합을 통해 iMessage, RCS, SMS로 송수신합니다
- **웹훅 기반 전달** -- Linq의 HTTP 웹훅 푸시로 메시지를 수신합니다
- **이미지 지원** -- 수신 이미지 첨부를 처리하고 이미지 마커로 렌더링합니다
- **발신/수신 감지** -- 자체 발신 메시지를 자동으로 필터링합니다
- **서명 검증** -- `signing_secret`으로 선택적 HMAC 웹훅 서명 검증
- **E.164 전화번호 필터링** -- 특정 발신자 전화번호로 접근을 제한합니다

### 제한 사항

- 웹훅 전달을 위해 공개 접근 가능한 HTTPS 엔드포인트가 필요합니다
- Linq Partner API 접근은 파트너 계정이 필요합니다 (일반 소비자 계정이 아님)
- 메시지 전달은 수신자의 메시징 프로토콜에 따라 다릅니다 (iMessage, RCS 또는 SMS 폴백)
- 인라인 첨부의 경우 이미지 MIME 유형만 처리됩니다; 다른 미디어 유형은 건너뜁니다
- API 속도 제한은 Linq Partner 티어에 따라 다릅니다

### 문제 해결

#### 웹훅 이벤트가 수신되지 않음
- 웹훅 URL이 공개 접근 가능하고 `https://your-domain/linq`를 가리키는지 확인합니다
- Linq 파트너 대시보드에서 웹훅 전달 로그와 오류를 확인합니다
- PRX 게이트웨이가 실행 중이고 올바른 포트에서 수신하고 있는지 확인합니다

#### 메시지를 전송하지만 답장이 실패함
- `api_token`이 유효하고 만료되지 않았는지 확인합니다
- `from_phone`이 Linq 계정에서 유효하고 프로비저닝된 전화번호인지 확인합니다
- 오류 세부 사항에 대해 Linq API 응답을 검토합니다

#### 봇이 자체 메시지에 답장함
- 이 현상은 발생하지 않아야 합니다; PRX가 `is_from_me`와 `direction` 필드를 사용하여 발신 메시지를 자동으로 필터링합니다
- 발생하는 경우 웹훅 페이로드 형식이 예상되는 Linq V3 구조와 일치하는지 확인합니다

---

## Matrix {#matrix}

> 선택적 종단 간 암호화(E2EE)와 룸 기반 메시징을 갖춘 Client-Server API를 사용하여 PRX를 Matrix 네트워크에 연결합니다.

### 사전 요구 사항

- Matrix 홈서버 (예: [matrix.org](https://matrix.org) 또는 자체 호스팅 Synapse/Dendrite)
- 액세스 토큰이 있는 홈서버의 봇 계정
- 봇이 수신할 룸 ID
- `[channels_config]` 기능 플래그로 빌드된 PRX

### 빠른 설정

#### 1. 봇 계정 생성

홈서버에서 봇용 계정을 생성합니다. Element 또는 커맨드 라인을 사용할 수 있습니다:

```bash
# 홈서버 API에 curl 사용
curl -X POST "https://matrix.org/_matrix/client/v3/register" \
  -H "Content-Type: application/json" \
  -d '{"username": "prx-bot", "password": "secure-password", "auth": {"type": "m.login.dummy"}}'
```

#### 2. 액세스 토큰 획득

```bash
curl -X POST "https://matrix.org/_matrix/client/v3/login" \
  -H "Content-Type: application/json" \
  -d '{"type": "m.login.password", "user": "prx-bot", "password": "secure-password"}'
```

#### 3. 봇을 룸에 초대

Matrix 클라이언트에서 봇이 작동할 룸에 봇 계정을 초대합니다. 룸 ID를 기록합니다 (형식: `!abc123:matrix.org`).

#### 4. 설정

```toml
[channels_config.matrix]
homeserver = "https://matrix.org"
access_token = "syt_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
room_id = "!abc123def456:matrix.org"
allowed_users = ["@alice:matrix.org", "@bob:matrix.org"]
```

#### 5. 확인

```bash
prx channel doctor matrix
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `homeserver` | `String` | *필수* | Matrix 홈서버 URL (예: `"https://matrix.org"`) |
| `access_token` | `String` | *필수* | 봇 계정의 Matrix 액세스 토큰 |
| `user_id` | `String` | `null` | Matrix 사용자 ID (예: `"@bot:matrix.org"`). 세션 복원에 사용됩니다 |
| `device_id` | `String` | `null` | Matrix 기기 ID. E2EE 세션 연속성에 사용됩니다 |
| `room_id` | `String` | *필수* | 수신할 룸 ID (예: `"!abc123:matrix.org"`) |
| `allowed_users` | `[String]` | `[]` | 허용된 Matrix 사용자 ID. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |

### 기능

- **종단 간 암호화** -- Vodozemac이 포함된 matrix-sdk를 사용하여 암호화된 룸을 지원합니다
- **룸 기반 메시징** -- 특정 Matrix 룸에서 수신하고 응답합니다
- **메시지 리액션** -- 수신 확인 및 완료를 위해 메시지에 리액션합니다
- **읽음 확인** -- 처리된 메시지에 대해 읽음 확인을 전송합니다
- **세션 지속성** -- 재시작 후에도 E2EE 연속성을 위해 암호화 세션을 로컬에 저장합니다
- **홈서버 불문** -- 모든 Matrix 홈서버 (Synapse, Dendrite, Conduit 등)에서 작동합니다

### 제한 사항

- 현재 단일 룸에서만 수신합니다 (`room_id`로 설정)
- 컴파일 시 `[channels_config]` 기능 플래그가 필요합니다
- E2EE 키 백업 및 교차 서명 검증은 아직 지원되지 않습니다
- 메시지 양이 많은 대규모 룸에서는 리소스 사용량이 증가할 수 있습니다
- 봇이 수신하기 전에 룸에 초대되어야 합니다

### 문제 해결

#### 암호화된 룸에서 봇이 응답하지 않음
- 적절한 E2EE 세션 관리를 위해 `user_id`와 `device_id`가 설정되어 있는지 확인합니다
- 로컬 암호화 저장소를 삭제하고 재시작하여 암호화 세션을 재설정합니다
- 봇 계정이 룸 멤버에 의해 검증/신뢰되었는지 확인합니다

#### "Room not found" 오류
- 룸 ID 형식이 올바른지 확인합니다 (`!` 접두사, `:homeserver` 접미사)
- 봇이 룸에 초대되어 참여했는지 확인합니다
- 룸 별칭 (예: `#room:matrix.org`)은 지원되지 않습니다; 룸 ID를 사용하세요

#### 액세스 토큰 거부
- 액세스 토큰이 만료될 수 있습니다; 로그인 API를 통해 새 토큰을 생성합니다
- 토큰이 올바른 홈서버에 속하는지 확인합니다

---

## Email {#email}

> 실시간 전달을 위한 IDLE 푸시 지원과 함께 수신용 IMAP과 발신용 SMTP를 사용하여 PRX를 모든 이메일 제공업체에 연결합니다.

### 사전 요구 사항

- IMAP 및 SMTP 접근이 활성화된 이메일 계정
- IMAP/SMTP 서버 호스트명 및 포트
- 이메일 자격 증명 (사용자명과 비밀번호 또는 앱 전용 비밀번호)

### 빠른 설정

#### 1. IMAP 접근 활성화

대부분의 이메일 제공업체:
- **Gmail**: Gmail 설정 > 전달 및 POP/IMAP에서 IMAP을 활성화하고, [앱 비밀번호](https://myaccount.google.com/apppasswords)를 생성합니다
- **Outlook**: IMAP은 기본적으로 활성화되어 있습니다; 2FA가 활성화된 경우 앱 비밀번호를 사용합니다
- **자체 호스팅**: 메일 서버에서 IMAP이 활성화되어 있는지 확인합니다

#### 2. 설정

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 465
username = "your-bot@gmail.com"
password = "your-app-password"
from_address = "your-bot@gmail.com"
allowed_senders = ["trusted-user@example.com"]
```

#### 3. 확인

```bash
prx channel doctor email
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `imap_host` | `String` | *필수* | IMAP 서버 호스트명 (예: `"imap.gmail.com"`) |
| `imap_port` | `u16` | `993` | IMAP 서버 포트 (TLS의 경우 993) |
| `imap_folder` | `String` | `"INBOX"` | 새 메시지를 폴링할 IMAP 폴더 |
| `smtp_host` | `String` | *필수* | SMTP 서버 호스트명 (예: `"smtp.gmail.com"`) |
| `smtp_port` | `u16` | `465` | SMTP 서버 포트 (암시적 TLS의 경우 465, STARTTLS의 경우 587) |
| `smtp_tls` | `bool` | `true` | SMTP 연결에 TLS를 사용합니다 |
| `username` | `String` | *필수* | IMAP/SMTP 인증을 위한 이메일 사용자명 |
| `password` | `String` | *필수* | 이메일 비밀번호 또는 앱 전용 비밀번호 |
| `from_address` | `String` | *필수* | 발신 이메일의 보낸 사람 주소 |
| `idle_timeout_secs` | `u64` | `1740` | 재연결 전 IDLE 타임아웃 (초 단위, 기본값: RFC 2177에 따라 29분) |
| `allowed_senders` | `[String]` | `[]` | 허용된 발신자 주소 또는 도메인. 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |
| `default_subject` | `String` | `"PRX Message"` | 발신 이메일의 기본 제목 |

### 기능

- **IMAP IDLE** -- 새 이메일에 대한 실시간 푸시 알림 (RFC 2177), 폴링 지연 없음
- **TLS 암호화** -- IMAP 및 SMTP 서버와의 연결이 TLS로 암호화됩니다
- **MIME 파싱** -- 멀티파트 이메일을 처리하고 텍스트 콘텐츠와 첨부 파일을 추출합니다
- **도메인 수준 필터링** -- 발신자 허용 목록에서 전체 도메인 (예: `"@company.com"`)을 허용합니다
- **자동 재연결** -- 29분 타임아웃 후 IDLE 연결을 재설정합니다
- **답장 스레딩** -- 적절한 `In-Reply-To` 헤더로 원본 이메일 스레드에 응답합니다

### 제한 사항

- 설정된 IMAP 폴더 (기본값: INBOX)의 이메일만 처리합니다
- HTML 이메일은 일반 텍스트로 처리됩니다 (HTML 태그가 제거됨)
- 메모리 제약에 따라 대용량 첨부 파일이 완전히 처리되지 않을 수 있습니다
- 일부 이메일 제공업체는 2FA가 활성화된 경우 앱 전용 비밀번호를 요구합니다
- IDLE 지원은 IMAP 서버에 따라 다릅니다; 대부분의 최신 서버는 지원합니다

### 문제 해결

#### IMAP 서버에 연결할 수 없음
- `imap_host`와 `imap_port`가 제공업체에 맞는지 확인합니다
- 이메일 계정 설정에서 IMAP 접근이 활성화되어 있는지 확인합니다
- Gmail을 사용하는 경우 앱 비밀번호를 생성합니다 (2FA가 활성화되면 일반 비밀번호는 차단됨)
- TLS가 방화벽에 의해 차단되지 않는지 확인합니다

#### 이메일이 감지되지 않음
- `imap_folder`가 올바른지 확인합니다 (기본값: `"INBOX"`)
- 발신자의 주소 또는 도메인이 `allowed_senders`에 있는지 확인합니다
- 일부 제공업체는 이메일이 IMAP에 나타나기까지 지연이 있을 수 있습니다

#### 답장이 전송되지 않음
- `smtp_host`, `smtp_port`, `smtp_tls` 설정이 제공업체와 일치하는지 확인합니다
- SMTP 인증 자격 증명을 확인합니다 (IMAP과 동일한 `username`/`password` 또는 별도의 SMTP 자격 증명)
- SMTP 거부 이유 (예: SPF/DKIM 실패)에 대해 서버 로그를 검토합니다

---

## IRC {#irc}

> 채널, DM, 다양한 인증 방법을 지원하며 TLS를 통해 PRX를 Internet Relay Chat (IRC) 서버에 연결합니다.

### 사전 요구 사항

- 연결할 IRC 서버 (예: Libera.Chat, OFTC 또는 사설 서버)
- 봇의 닉네임
- TLS가 활성화된 IRC 서버 (포트 6697이 표준)

### 빠른 설정

#### 1. 서버 선택 및 닉네임 등록 (선택)

Libera.Chat 같은 공개 네트워크에서는 봇의 닉네임을 NickServ에 등록할 수 있습니다:

```
/msg NickServ REGISTER <password> <email>
```

#### 2. 설정

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel"]
allowed_users = ["mynick", "*"]
```

NickServ 인증을 사용하는 경우:

```toml
[channels_config.irc]
server = "irc.libera.chat"
port = 6697
nickname = "prx-bot"
channels = ["#my-channel", "#another-channel"]
allowed_users = ["*"]
nickserv_password = "your-nickserv-password"
```

#### 3. 확인

```bash
prx channel doctor irc
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `server` | `String` | *필수* | IRC 서버 호스트명 (예: `"irc.libera.chat"`) |
| `port` | `u16` | `6697` | IRC 서버 포트 (TLS의 경우 6697) |
| `nickname` | `String` | *필수* | IRC 네트워크에서의 봇 닉네임 |
| `username` | `String` | *nickname* | IRC 사용자명 (미설정 시 닉네임이 기본값) |
| `channels` | `[String]` | `[]` | 연결 시 참여할 IRC 채널 (예: `["#channel1", "#channel2"]`) |
| `allowed_users` | `[String]` | `[]` | 허용된 닉네임 (대소문자 구분 없음). 비어 있으면 = 모두 거부. `"*"` = 모두 허용 |
| `server_password` | `String` | `null` | 서버 비밀번호 (ZNC 같은 바운서용) |
| `nickserv_password` | `String` | `null` | 닉네임 인증을 위한 NickServ IDENTIFY 비밀번호 |
| `sasl_password` | `String` | `null` | IRCv3 인증을 위한 SASL PLAIN 비밀번호 |
| `verify_tls` | `bool` | `true` | 서버의 TLS 인증서를 검증합니다 |

### 기능

- **TLS 암호화** -- 모든 연결이 보안을 위해 TLS를 사용합니다
- **다중 인증 방법** -- 서버 비밀번호, NickServ IDENTIFY, SASL PLAIN (IRCv3)을 지원합니다
- **멀티 채널 지원** -- 여러 채널에 동시에 참여하여 응답합니다
- **채널 및 DM 지원** -- 채널 PRIVMSG와 다이렉트 메시지를 모두 처리합니다
- **일반 텍스트 출력** -- 응답이 자동으로 IRC에 맞게 조정됩니다 (마크다운, 코드 펜스 없음)
- **스마트 메시지 분할** -- 긴 메시지가 IRC의 줄 길이 제한을 준수하며 분할됩니다
- **연결 유지** -- 서버 PING 메시지에 응답하고 끊어진 연결을 감지합니다 (5분 읽기 타임아웃)
- **단조 메시지 ID** -- 버스트 트래픽에서 고유한 메시지 순서를 보장합니다

### 제한 사항

- IRC는 일반 텍스트만 지원합니다; 마크다운, HTML, 리치 포맷팅은 지원되지 않습니다
- 메시지는 IRC 줄 길이 제한 (일반적으로 프로토콜 오버헤드 포함 512 바이트)의 적용을 받습니다
- 내장 미디어 또는 파일 공유 기능이 없습니다
- 서버가 타임아웃 내에 PING 응답을 받지 못하면 연결이 끊어질 수 있습니다
- 일부 IRC 네트워크는 봇의 속도를 제한할 수 있는 flood 방지 조치가 있습니다
- 닉네임 변경 및 네트워크 분리 후 재연결은 처리되지만 잠시 중단될 수 있습니다

### 문제 해결

#### IRC 서버에 연결할 수 없음
- `server` 호스트명과 `port`가 올바른지 확인합니다
- 포트 6697 (TLS)이 방화벽에 의해 차단되지 않는지 확인합니다
- 자체 서명 인증서를 사용하는 경우 `verify_tls = false`를 설정합니다

#### 봇이 채널에 참여하지만 응답하지 않음
- 발신자의 닉네임이 `allowed_users`에 있는지 확인합니다 (대소문자 구분 없음)
- 테스트를 위해 `allowed_users = ["*"]`를 설정하여 모든 사용자를 허용합니다
- 봇에 채널에서 발언 권한이 있는지 확인합니다 (음소거 또는 차단되지 않음)

#### NickServ 인증 실패
- `nickserv_password`가 올바른지 확인합니다
- 봇 닉네임이 식별하기 전에 NickServ에 등록되어 있어야 합니다
- 일부 네트워크는 NickServ 대신 SASL 인증을 요구합니다; 이 경우 `sasl_password`를 사용하세요
