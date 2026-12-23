---
title: 채널 개요
description: PRX는 19개 메시징 플랫폼에 연결됩니다. 모든 채널의 개요, 비교 매트릭스, 설정 패턴, DM 정책을 설명합니다.
---
# 채널

채널은 PRX를 외부 세계에 연결하는 메시징 플랫폼 통합입니다. 각 채널은 메시지 송수신, 미디어 처리, 타이핑 표시 관리, 상태 점검을 위한 통합 인터페이스를 구현합니다. PRX는 단일 데몬 프로세스에서 여러 채널을 동시에 실행할 수 있습니다.

## 지원되는 채널

PRX는 소비자 플랫폼, 엔터프라이즈 도구, 오픈 소스 프로토콜, 개발자 인터페이스에 걸쳐 19개 메시징 채널을 지원합니다.

### 채널 비교 매트릭스

| 채널 | DM | 그룹 | 미디어 | 음성 | E2EE | 플랫폼 | 상태 |
|------|:--:|:----:|:------:|:----:|:----:|--------|:----:|
| [Telegram](/ko/prx/channels/messaging#telegram) | 예 | 예 | 예 | 아니오 | 아니오 | 크로스 플랫폼 | 안정 |
| [Discord](/ko/prx/channels/messaging#discord) | 예 | 예 | 예 | 아니오 | 아니오 | 크로스 플랫폼 | 안정 |
| [Slack](/ko/prx/channels/messaging#slack) | 예 | 예 | 예 | 아니오 | 아니오 | 크로스 플랫폼 | 안정 |
| [WhatsApp](/ko/prx/channels/messaging#whatsapp) | 예 | 예 | 예 | 아니오 | 예 | Cloud API | 안정 |
| [WhatsApp Web](/ko/prx/channels/messaging#whatsapp-web) | 예 | 예 | 예 | 아니오 | 예 | 멀티 디바이스 | 베타 |
| [Signal](/ko/prx/channels/messaging#signal) | 예 | 예 | 예 | 아니오 | 예 | 크로스 플랫폼 | 안정 |
| [iMessage](/ko/prx/channels/messaging#imessage) | 예 | 예 | 예 | 아니오 | 예 | macOS 전용 | 베타 |
| [Matrix](/ko/prx/channels/enterprise#matrix) | 예 | 예 | 예 | 아니오 | 예 | 페더레이션 | 안정 |
| [Email](/ko/prx/channels/enterprise#email) | 예 | 아니오 | 예 | 아니오 | 아니오 | IMAP/SMTP | 안정 |
| [Lark / Feishu](/ko/prx/channels/enterprise#lark) | 예 | 예 | 예 | 아니오 | 아니오 | 크로스 플랫폼 | 안정 |
| [DingTalk](/ko/prx/channels/enterprise#dingtalk) | 예 | 예 | 예 | 아니오 | 아니오 | 크로스 플랫폼 | 안정 |
| [QQ](/ko/prx/channels/enterprise#qq) | 예 | 예 | 예 | 아니오 | 아니오 | 크로스 플랫폼 | 베타 |
| [Mattermost](/ko/prx/channels/enterprise#mattermost) | 예 | 예 | 예 | 아니오 | 아니오 | 셀프 호스팅 | 안정 |
| [Nextcloud Talk](/ko/prx/channels/enterprise#nextcloud-talk) | 예 | 예 | 예 | 아니오 | 아니오 | 셀프 호스팅 | 베타 |
| [IRC](/ko/prx/channels/enterprise#irc) | 예 | 예 | 아니오 | 아니오 | 아니오 | 페더레이션 | 안정 |
| [LINQ](/ko/prx/channels/enterprise#linq) | 예 | 예 | 예 | 아니오 | 아니오 | 파트너 API | 알파 |
| [CLI](#cli) | 예 | 아니오 | 아니오 | 아니오 | 해당없음 | 터미널 | 안정 |
| Terminal | 예 | 아니오 | 아니오 | 아니오 | 해당없음 | 터미널 | 안정 |
| Wacli | 예 | 예 | 예 | 아니오 | 예 | JSON-RPC | 베타 |

**범례:**
- **안정** -- 프로덕션 준비 완료, 완전히 테스트됨
- **베타** -- 기능적이나 알려진 제한 사항 있음
- **알파** -- 실험적, API 변경 가능

## 공통 설정 패턴

모든 채널은 `~/.openprx/config.toml`의 `[channels_config]` 섹션에서 구성됩니다. 각 채널에는 플랫폼별 설정이 포함된 자체 하위 섹션이 있습니다.

### 기본 구조

```toml
[channels_config]
# 내장 CLI 채널 활성화 (기본값: true)
cli = true

# 메시지당 처리 타임아웃(초) (기본값: 300)
message_timeout_secs = 300

# ── Telegram ──────────────────────────────────────────────
[channels_config.telegram]
bot_token = "123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
allowed_users = ["alice", "bob"]
stream_mode = "edit"            # "edit" | "append" | "none"
mention_only = false

# ── Discord ───────────────────────────────────────────────
[channels_config.discord]
bot_token = "MTIzNDU2Nzg5.XXXXXX.XXXXXXXXXX"
guild_id = "1234567890"         # 선택 사항: 하나의 서버로 제한
allowed_users = []              # 비어 있으면 = 모두 허용
listen_to_bots = false
mention_only = false

# ── Slack ─────────────────────────────────────────────────
[channels_config.slack]
bot_token = "xoxb-..."
app_token = "xapp-..."
allowed_users = []
mention_only = true
```

### 채널별 예시

**Lark / Feishu:**

```toml
[channels_config.lark]
app_id = "cli_xxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
allowed_users = []
use_feishu = false              # Feishu(중국)은 true, Lark(국제)는 false
receive_mode = "websocket"      # "websocket" | "webhook"
mention_only = false
```

**Signal:**

```toml
[channels_config.signal]
phone_number = "+1234567890"
signal_cli_path = "/usr/local/bin/signal-cli"
allowed_users = ["+1987654321"]
```

**Matrix (E2EE 포함):**

```toml
[channels_config.matrix]
homeserver_url = "https://matrix.org"
username = "@prx-bot:matrix.org"
password = "secure-password"
allowed_users = ["@alice:matrix.org"]
```

**Email (IMAP/SMTP):**

```toml
[channels_config.email]
imap_host = "imap.gmail.com"
imap_port = 993
smtp_host = "smtp.gmail.com"
smtp_port = 587
username = "prx-bot@gmail.com"
password = "app-specific-password"
allowed_from = ["alice@example.com"]
```

**DingTalk:**

```toml
[channels_config.dingtalk]
app_key = "dingxxxxxxxxxxxxxxxx"
app_secret = "xxxxxxxxxxxxxxxxxxxxxxxx"
robot_code = "dingxxxxxxxxx"
allowed_users = []
```

## DM 정책

PRX는 에이전트에게 다이렉트 메시지를 보낼 수 있는 사람을 세밀하게 제어할 수 있습니다. DM 정책은 채널별로 구성되며 수신 다이렉트 메시지가 처리되는 방식을 결정합니다.

### 정책 유형

| 정책 | 동작 |
|------|------|
| `pairing` | 발신자가 수락되기 전에 페어링 핸드셰이크가 필요합니다. 사용자는 인증을 위한 챌린지-응답 흐름을 완료해야 합니다. 향후 기능 -- 현재 `allowlist`로 대체됩니다. |
| `allowlist` | **(기본값)** 채널의 `allowed_users` 배열에 나열된 발신자만 에이전트와 상호작용할 수 있습니다. 목록에 없는 발신자의 메시지는 조용히 무시됩니다. |
| `open` | 모든 사용자가 에이전트에게 다이렉트 메시지를 보낼 수 있습니다. 프로덕션에서는 주의하여 사용하세요. |
| `disabled` | 모든 다이렉트 메시지가 무시됩니다. PRX가 그룹에서만 응답해야 할 때 유용합니다. |

### 설정

DM 정책은 채널 설정의 최상위에서 설정합니다:

```toml
[channels_config]
dm_policy = "allowlist"         # "pairing" | "allowlist" | "open" | "disabled"
```

각 채널의 `allowed_users` 배열이 해당 채널의 허용 목록입니다:

```toml
[channels_config.telegram]
bot_token = "..."
allowed_users = ["alice", "bob"]  # 이 사용자만 DM 가능
```

`dm_policy = "open"`인 경우 `allowed_users` 필드는 무시되고 모든 발신자가 수락됩니다.

## 그룹 정책

DM 정책과 유사하게 PRX는 에이전트가 참여하는 그룹 대화를 제어합니다:

| 정책 | 동작 |
|------|------|
| `allowlist` | **(기본값)** 채널의 그룹 허용 목록에 나열된 그룹만 모니터링됩니다. |
| `open` | 에이전트는 추가된 모든 그룹에서 응답합니다. |
| `disabled` | 모든 그룹 메시지가 무시됩니다. |

```toml
[channels_config]
group_policy = "allowlist"

[channels_config.telegram]
bot_token = "..."
# 그룹 허용 목록은 채널별로 구성됩니다
```

## 멘션 전용 모드

대부분의 채널은 `mention_only` 플래그를 지원합니다. 활성화되면 에이전트는 @멘션, 답장 또는 플랫폼별 트리거로 명시적으로 언급한 메시지에만 응답합니다. 그룹 채팅에서 에이전트가 모든 메시지에 응답하는 것을 방지하는 데 유용합니다.

```toml
[channels_config.discord]
bot_token = "..."
mention_only = true   # @멘션할 때만 응답
```

## 스트림 모드

일부 채널은 LLM 응답을 실시간으로 스트리밍하는 것을 지원합니다. `stream_mode` 설정은 스트리밍 출력이 표시되는 방식을 제어합니다:

| 모드 | 동작 |
|------|------|
| `edit` | 토큰이 도착하면 같은 메시지를 편집합니다 (Telegram, Discord) |
| `append` | 메시지에 새 텍스트를 추가합니다 |
| `none` | 전체 응답을 기다린 후 전송합니다 |

```toml
[channels_config.telegram]
bot_token = "..."
stream_mode = "edit"
draft_update_interval_ms = 1000   # 초안 업데이트 빈도(ms)
```

## 새 채널 추가

PRX 채널은 `Channel` 트레이트를 기반으로 합니다. 새 채널을 연결하려면:

1. `prx.toml`에 채널 설정을 추가합니다
2. 데몬을 재시작합니다: `prx daemon`

또는 대화형 채널 마법사를 사용합니다:

```bash
prx channel add telegram
```

활성 채널을 나열하려면:

```bash
prx channel list
```

채널 연결 문제를 진단하려면:

```bash
prx channel doctor
```

## 채널 아키텍처

내부적으로 각 채널은:

1. 플랫폼에서 수신 메시지를 **수신**합니다 (폴링, 웹훅 또는 WebSocket을 통해)
2. DM/그룹 정책 및 허용 목록을 기반으로 메시지를 **필터링**합니다
3. 수락된 메시지를 처리를 위해 에이전트 루프로 **라우팅**합니다
4. 에이전트의 응답을 플랫폼 API를 통해 다시 **전송**합니다
5. 상태를 **보고**하고 지수 백오프로 자동 재연결합니다

모든 채널은 데몬 프로세스 내에서 동시에 실행되며, 에이전트 런타임, 메모리, 도구 하위 시스템을 공유합니다.

## 다음 단계

채널을 선택하여 구체적인 설정에 대해 알아보세요:

- [Telegram](/ko/prx/channels/messaging#telegram) -- Bot API 통합
- [Discord](/ko/prx/channels/messaging#discord) -- 슬래시 명령이 있는 봇
- [Slack](/ko/prx/channels/messaging#slack) -- Socket Mode가 있는 Slack 앱
- [WhatsApp](/ko/prx/channels/messaging#whatsapp) -- Cloud API 통합
- [Signal](/ko/prx/channels/messaging#signal) -- Signal CLI 브릿지
- [Matrix](/ko/prx/channels/enterprise#matrix) -- E2EE가 포함된 페더레이션 채팅
- [Lark / Feishu](/ko/prx/channels/enterprise#lark) -- 엔터프라이즈 메시징
- [Email](/ko/prx/channels/enterprise#email) -- IMAP/SMTP 통합

---

## CLI {#cli}

> 외부 서비스 종속성 없이 대화형 대화를 위해 stdin/stdout으로 터미널에서 PRX를 직접 사용합니다.

### 사전 요구 사항

- PRX가 설치되고 하나 이상의 LLM 프로바이더가 설정되어 있어야 합니다
- stdin/stdout을 지원하는 터미널

### 빠른 설정

#### 1. 설정

CLI 채널은 기본적으로 활성화되어 있습니다. 추가 설정이 필요하지 않습니다.

```toml
[channels_config]
cli = true  # 기본값, 생략 가능
```

#### 2. 시작

```bash
prx
```

PRX가 대화형 모드로 시작되어 stdin에서 읽고 stdout에 응답을 출력합니다.

#### 3. 사용법

메시지를 입력하고 Enter를 누릅니다. 특수 명령:

```
> Hello, how are you?
[PRX가 응답합니다...]

> /quit    # 세션을 종료합니다
> /exit    # 세션을 종료합니다 (대안)
```

### 설정 레퍼런스

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `cli` | `bool` | `true` | CLI 대화형 채널을 활성화 또는 비활성화합니다 |

### 기능

- **무 종속성** -- LLM 프로바이더 외에 외부 계정, 토큰, API가 필요하지 않습니다
- **항상 사용 가능** -- 기본적으로 활성화되어 있으며 설치 후 즉시 작동합니다
- **stdin/stdout 인터페이스** -- 쉬운 스크립팅 및 파이핑을 위한 표준 Unix I/O
- **빈 줄 필터링** -- 빈 줄은 자동으로 무시됩니다
- **우아한 종료** -- `/quit` 또는 `/exit`를 입력하여 세션을 깨끗하게 종료합니다
- **전체 도구 접근** -- 설정된 모든 도구 (shell, file, browser, memory 등)를 사용할 수 있습니다

### 제한 사항

- 단일 사용자, 단일 세션만 지원합니다
- 세션 간 대화 기록이 유지되지 않습니다 (전역적으로 세션 지속성이 활성화된 경우 제외)
- 미디어 또는 파일 첨부를 지원하지 않습니다 (텍스트 전용 입력)
- 스트리밍/점진적 출력이 없습니다 (생성 완료 후 전체 응답이 출력됩니다)
- 명시적으로 설정하지 않는 한 동일 프로세스에서 다른 채널과 동시에 실행할 수 없습니다

### 문제 해결

#### PRX가 CLI 모드로 시작되지 않음
- `[channels_config]`에서 `cli = true`인지 확인합니다 (기본값이 `true`이므로 생략해도 됩니다)
- 다른 채널이 설정되어 있으면 PRX가 해당 채널을 우선할 수 있습니다; 시작 로그를 확인합니다
- 하나 이상의 LLM 프로바이더가 설정되어 있는지 확인합니다

#### 입력이 처리되지 않음
- PRX가 실행 중인 터미널에서 입력하고 있는지 확인합니다 (백그라운드 프로세스가 아닌)
- 빈 줄은 무시됩니다; 비어 있지 않은 메시지를 입력합니다
- stdin이 연결되어 있는지 확인합니다 (`/dev/null`에서 리디렉션되지 않아야 함)

#### 파이프와 함께 CLI 사용 방법
- PRX는 stdin에서 줄 단위로 읽으므로 입력을 파이프할 수 있습니다:
  ```bash
  echo "What is 2 + 2?" | prx
  ```
- 스크립트를 통한 멀티 턴 대화는 FIFO 또는 `expect` 기반 접근 방식을 사용합니다
