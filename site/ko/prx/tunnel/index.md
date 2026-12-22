---
title: 터널 & NAT 트래버설
description: 외부 웹훅, 채널, 서비스에 로컬 에이전트 인스턴스를 노출하기 위한 PRX 터널링 시스템 개요입니다.
---
# 터널 & NAT 트래버설

PRX 에이전트는 종종 인바운드 연결을 수신해야 합니다 -- GitHub의 웹훅 콜백, Telegram 업데이트, Slack 이벤트 또는 노드 간 통신. NAT 또는 방화벽 뒤에서 실행할 때, 터널 서브시스템은 터널 프로바이더로의 아웃바운드 연결을 설정하고 공개 URL을 로컬 PRX 인스턴스에 매핑하여 자동 인그레스를 제공합니다.

## 터널링이 중요한 이유

많은 PRX 기능에는 공개적으로 접근 가능한 엔드포인트가 필요합니다:

- **웹훅 채널** -- Telegram, Discord, Slack, GitHub 모두 사용자가 제공한 URL로 이벤트를 푸시합니다. 공개 엔드포인트 없이는 이러한 채널이 에이전트에 메시지를 전달할 수 없습니다.
- **OAuth2 콜백** -- 프로바이더 인증 플로우가 브라우저를 로컬 URL로 리디렉션합니다. 터널은 PRX가 프라이빗 네트워크에서 실행되는 경우에도 이를 가능하게 합니다.
- **노드 간 통신** -- 분산 PRX 배포에서 노드가 서로에게 도달해야 합니다. 터널은 다른 네트워크에 있는 노드를 연결합니다.
- **MCP 서버 호스팅** -- PRX가 외부 클라이언트를 위한 MCP 서버로 동작할 때, 터널이 공개 엔드포인트를 제공합니다.

## 지원 백엔드

PRX는 4개의 터널 백엔드와 no-op 폴백을 내장하고 있습니다:

| 백엔드 | 프로바이더 | 무료 티어 | 커스텀 도메인 | 인증 필요 | 제로 트러스트 |
|--------|-----------|-----------|--------------|-----------|-------------|
| [Cloudflare Tunnel](#cloudflare) | Cloudflare | 예 | 예 (존 필요) | 예 (`cloudflared`) | 예 |
| [Tailscale Funnel](#tailscale) | Tailscale | 예 (개인) | MagicDNS 경유 | 예 (Tailscale 계정) | 예 |
| [ngrok](#ngrok) | ngrok | 예 (제한적) | 예 (유료) | 예 (인증 토큰) | 아니오 |
| 커스텀 명령 | 모든 | 다양 | 다양 | 다양 | 다양 |
| None | -- | -- | -- | -- | -- |

## 아키텍처

터널 서브시스템은 `Tunnel` 트레이트를 중심으로 구축됩니다:

```rust
#[async_trait]
pub trait Tunnel: Send + Sync {
    /// Start the tunnel and return the public URL.
    async fn start(&mut self) -> Result<String>;

    /// Stop the tunnel and clean up resources.
    async fn stop(&mut self) -> Result<()>;

    /// Check if the tunnel is healthy and the public URL is reachable.
    async fn health_check(&self) -> Result<bool>;
}
```

각 백엔드가 이 트레이트를 구현합니다. `TunnelProcess` 구조체는 기본 자식 프로세스(예: `cloudflared`, `tailscale`, `ngrok`)를 관리합니다 -- 스폰, stdout/stderr 캡처, 정상적인 종료, 실패 시 자동 재시작을 처리합니다.

```
┌─────────────────────────────────────────────┐
│                PRX 게이트웨이                  │
│            (localhost:8080)                   │
└──────────────────┬──────────────────────────┘
                   │ (로컬)
┌──────────────────▼──────────────────────────┐
│              TunnelProcess                   │
│  ┌──────────────────────────────────┐       │
│  │  cloudflared / tailscale / ngrok │       │
│  │  (자식 프로세스)                  │       │
│  └──────────────┬───────────────────┘       │
└─────────────────┼───────────────────────────┘
                  │ (아웃바운드 TLS)
┌─────────────────▼───────────────────────────┐
│         터널 프로바이더 에지 네트워크           │
│    https://your-agent.example.com            │
└──────────────────────────────────────────────┘
```

## 설정

`config.toml`에서 터널을 설정합니다:

```toml
[tunnel]
# 백엔드 선택: "cloudflare" | "tailscale" | "ngrok" | "custom" | "none"
backend = "cloudflare"

# 터널이 트래픽을 전달할 로컬 주소.
# 게이트웨이 리슨 주소와 일치해야 합니다.
local_addr = "127.0.0.1:8080"

# 상태 점검 간격(초). `max_failures`회 연속 상태 점검이
# 실패하면 터널이 재시작됩니다.
health_check_interval_secs = 30
max_failures = 3

# 자동 감지: backend = "auto"이면 PRX가 사용 가능한
# 터널 바이너리를 순서대로 탐색합니다: cloudflared, tailscale, ngrok.
# 아무것도 찾지 못하면 경고와 함께 "none"으로 폴백합니다.
```

### 백엔드별 설정

각 백엔드에는 자체 설정 섹션이 있습니다. 자세한 내용은 개별 백엔드 페이지를 참조하세요:

- [Cloudflare Tunnel](#cloudflare) -- `[tunnel.cloudflare]`
- [Tailscale Funnel](#tailscale) -- `[tunnel.tailscale]`
- [ngrok](#ngrok) -- `[tunnel.ngrok]`

### 커스텀 명령 백엔드

네이티브로 지원되지 않는 터널 프로바이더의 경우 `custom` 백엔드를 사용합니다:

```toml
[tunnel]
backend = "custom"

[tunnel.custom]
# 실행할 명령. local_addr에서 트래픽을 수신하고
# startup_timeout_secs 내에 공개 URL을 stdout에 출력해야 합니다.
command = "bore"
args = ["local", "8080", "--to", "bore.pub"]
startup_timeout_secs = 15

# 선택 사항: stdout에서 공개 URL을 추출하는 정규식.
# 첫 번째 캡처 그룹이 URL로 사용됩니다.
url_pattern = "listening at (https?://[\\S]+)"
```

## 자동 감지

`backend = "auto"`일 때, PRX는 `$PATH`에서 다음 순서로 터널 바이너리를 검색합니다:

1. `cloudflared` -- 제로 트러스트 기능으로 인해 선호됨
2. `tailscale` -- 프라이빗 메시 네트워킹으로 인해 선호됨
3. `ngrok` -- 널리 사용 가능하고 설정이 쉬움

아무것도 찾지 못하면 터널이 비활성화되고 PRX가 경고를 로그합니다. 터널이나 공개 IP 없이는 웹훅 의존 채널이 작동하지 않습니다.

## TunnelProcess 수명주기

`TunnelProcess` 구조체는 자식 프로세스 수명주기를 관리합니다:

| 단계 | 설명 |
|------|------|
| **스폰** | 설정된 인자로 터널 바이너리 시작 |
| **URL 추출** | stdout에서 공개 URL 파싱 (`startup_timeout_secs` 내) |
| **모니터링** | 공개 URL로의 HTTP GET을 통한 주기적 상태 점검 |
| **재시작** | `max_failures`회 연속 상태 점검 실패 시 중지 후 재시작 |
| **종료** | SIGTERM 전송, 5초 대기, 여전히 실행 중이면 SIGKILL |

## 환경 변수

터널 설정은 환경 변수로도 설정할 수 있으며, `config.toml`보다 우선합니다:

| 변수 | 설명 |
|------|------|
| `PRX_TUNNEL_BACKEND` | 터널 백엔드 재정의 |
| `PRX_TUNNEL_LOCAL_ADDR` | 로컬 포워딩 주소 재정의 |
| `PRX_TUNNEL_URL` | 터널 시작을 건너뛰고 이 URL 사용 |
| `CLOUDFLARE_TUNNEL_TOKEN` | Cloudflare Tunnel 토큰 |
| `NGROK_AUTHTOKEN` | ngrok 인증 토큰 |

`PRX_TUNNEL_URL` 설정은 이미 리버스 프록시나 로드 밸런서로 PRX를 공개적으로 노출한 경우에 유용합니다. 터널 서브시스템은 프로세스 관리를 건너뛰고 제공된 URL을 직접 사용합니다.

## 보안 고려사항

- **TLS 종료** -- 지원되는 모든 백엔드는 프로바이더 에지에서 TLS를 종료합니다. 프로바이더와 로컬 PRX 인스턴스 간의 트래픽은 암호화된 터널을 통해 전달됩니다.
- **접근 제어** -- Cloudflare와 Tailscale은 ID 기반 접근 정책을 지원합니다. 민감한 에이전트 엔드포인트를 노출할 때 이를 사용하세요.
- **자격 증명 저장** -- 터널 토큰과 인증 키는 PRX 시크릿 매니저에 저장됩니다. 버전 관리에 절대 커밋하지 마세요.
- **프로세스 격리** -- `TunnelProcess`는 별도의 자식 프로세스로 실행됩니다. PRX 에이전트 런타임과 메모리를 공유하지 않습니다.

## 문제 해결

| 증상 | 원인 | 해결 방법 |
|------|------|----------|
| 터널은 시작되지만 웹훅이 실패 | URL이 채널 설정에 전파되지 않음 | `tunnel.public_url`이 채널에서 사용되고 있는지 확인 |
| 터널이 반복적으로 재시작 | 상태 점검이 잘못된 엔드포인트에 접속 | `local_addr`가 게이트웨이 리슨 주소와 일치하는지 확인 |
| "binary not found" 오류 | 터널 CLI가 설치되지 않음 | 적절한 바이너리 설치 (`cloudflared`, `tailscale`, `ngrok`) |
| URL 추출 중 타임아웃 | 터널 바이너리 시작이 너무 오래 걸림 | `startup_timeout_secs` 증가 |

## 관련 페이지

- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [게이트웨이 설정](/ko/prx/gateway/)
- [보안 개요](/ko/prx/security/)

---

## Cloudflare Tunnel {#cloudflare}

Cloudflare Tunnel(이전 Argo Tunnel)은 PRX 인스턴스에서 Cloudflare의 에지 네트워크로의 암호화된 아웃바운드 전용 연결을 생성합니다. 공개 IP, 방화벽 포트 개방 또는 포트 포워딩이 필요하지 않습니다. Cloudflare가 TLS를 종료하고 터널을 통해 트래픽을 로컬 에이전트로 라우팅합니다.

### 개요

Cloudflare Tunnel은 프로덕션 PRX 배포에 권장되는 백엔드입니다. 다음을 제공합니다:

- **제로 트러스트 접근** -- Cloudflare Access와 통합하여 에이전트에 도달하기 전에 ID 인증을 요구
- **커스텀 도메인** -- 자동 HTTPS 인증서와 함께 자체 도메인 사용
- **DDoS 보호** -- 트래픽이 Cloudflare 네트워크를 통과하여 원본을 보호
- **높은 안정성** -- Cloudflare가 이중화를 위해 여러 에지 연결을 유지
- **무료 티어** -- Cloudflare Tunnel은 무료 플랜에서 사용 가능

### 사전 요구사항

1. Cloudflare 계정 (무료 티어로 충분)
2. PRX가 실행되는 머신에 `cloudflared` CLI 설치
3. Cloudflare 계정에 추가된 도메인 (명명된 터널용)

#### cloudflared 설치

```bash
# Debian / Ubuntu
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg \
  | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] \
  https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install -y cloudflared

# macOS
brew install cloudflared

# 바이너리 다운로드 (모든 플랫폼)
# https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
```

### 설정

#### 퀵 터널 (도메인 불필요)

가장 간단한 설정은 Cloudflare의 퀵 터널을 사용하며, 무작위 `*.trycloudflare.com` 서브도메인이 할당됩니다. `cloudflared` 설치 외에 Cloudflare 계정 설정이 필요하지 않습니다:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
# 퀵 터널 모드: 토큰 없음, 명명된 터널 없음.
# 시작할 때마다 무작위 trycloudflare.com URL이 할당됩니다.
mode = "quick"
```

퀵 터널은 개발과 테스트에 이상적입니다. 재시작할 때마다 URL이 변경되므로 웹훅 등록을 그에 맞게 업데이트해야 합니다.

#### 명명된 터널 (영구 도메인)

프로덕션에서는 안정적인 호스트명으로 명명된 터널을 사용합니다:

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"

[tunnel.cloudflare]
mode = "named"

# `cloudflared tunnel create`에서 얻은 터널 토큰.
# CLOUDFLARE_TUNNEL_TOKEN 환경 변수로도 설정 가능합니다.
token = "eyJhIjoiNjY..."

# 이 터널로 라우팅되는 공개 호스트명.
# Cloudflare 대시보드 또는 cloudflared CLI에서 설정해야 합니다.
hostname = "agent.example.com"
```

#### 명명된 터널 생성

```bash
# 1. Cloudflare 계정으로 cloudflared 인증
cloudflared tunnel login

# 2. 명명된 터널 생성
cloudflared tunnel create prx-agent
# 출력: Created tunnel prx-agent with id <TUNNEL_ID>

# 3. 터널을 가리키는 DNS 레코드 생성
cloudflared tunnel route dns prx-agent agent.example.com

# 4. 터널 토큰 가져오기 (config.toml용)
cloudflared tunnel token prx-agent
# 출력: eyJhIjoiNjY...
```

### 설정 참조

| 파라미터 | 타입 | 기본값 | 설명 |
|----------|------|--------|------|
| `mode` | string | `"quick"` | `"quick"`: 무작위 URL, `"named"`: 영구 호스트명 |
| `token` | string | -- | 명명된 터널 토큰 (`mode = "named"`에 필수) |
| `hostname` | string | -- | 명명된 터널의 공개 호스트명 |
| `cloudflared_path` | string | `"cloudflared"` | `cloudflared` 바이너리 경로 |
| `protocol` | string | `"auto"` | 전송 프로토콜: `"auto"`, `"quic"`, `"http2"` |
| `edge_ip_version` | string | `"auto"` | 에지 연결 IP 버전: `"auto"`, `"4"`, `"6"` |
| `retries` | integer | `5` | 포기 전 연결 재시도 횟수 |
| `grace_period_secs` | integer | `30` | 활성 연결 종료 전 대기 시간(초) |
| `metrics_port` | integer | -- | 설정 시 이 포트에서 `cloudflared` 메트릭 노출 |
| `log_level` | string | `"info"` | `cloudflared` 로그 수준: `"debug"`, `"info"`, `"warn"`, `"error"` |

### 제로 트러스트 접근

Cloudflare Access는 터널 앞에 ID 레이어를 추가합니다. 사용자는 PRX 인스턴스에 도달하기 전에 인증(SSO, 이메일 OTP 또는 서비스 토큰을 통해)해야 합니다.

#### 접근 정책 설정

1. Cloudflare Zero Trust 대시보드로 이동
2. 터널 호스트명에 대한 Access 애플리케이션 생성
3. 원하는 ID 요구사항으로 Access 정책 추가

```
Cloudflare Access 정책 예시:
  애플리케이션: agent.example.com
  규칙: 허용
  포함:
    - 이메일 끝: @yourcompany.com
    - 서비스 토큰: prx-webhook-token
```

서비스 토큰은 대화형 인증을 수행할 수 없는 자동화된 웹훅 발신자(GitHub, Slack)에 유용합니다. 웹훅 프로바이더의 헤더에 토큰을 설정합니다:

```
CF-Access-Client-Id: <client-id>
CF-Access-Client-Secret: <client-secret>
```

### 상태 점검

PRX는 다음을 통해 Cloudflare Tunnel 상태를 모니터링합니다:

1. `cloudflared` 자식 프로세스가 실행 중인지 확인
2. 공개 URL에 HTTP GET을 보내고 2xx 응답을 확인
3. `cloudflared` 메트릭 파싱 (`metrics_port`가 설정된 경우) 연결 상태 확인

터널이 비정상이 되면 PRX가 경고를 로그하고 `cloudflared` 재시작을 시도합니다. 재시작은 지수 백오프 전략을 따릅니다: 5초, 10초, 20초, 40초, 최대 시도 간 5분.

### 로그 및 디버깅

`cloudflared` stdout과 stderr은 `TunnelProcess`에 의해 캡처되고 `DEBUG` 수준으로 PRX 로그에 기록됩니다. 상세도를 높이려면:

```toml
[tunnel.cloudflare]
log_level = "debug"
```

일반적인 로그 메시지와 의미:

| 로그 메시지 | 의미 |
|-------------|------|
| `Connection registered` | Cloudflare 에지에 터널 설정됨 |
| `Retrying connection` | 에지 연결이 끊어져 재연결 시도 중 |
| `Serve tunnel error` | 치명적 오류, 터널이 재시작됨 |
| `Registered DNS record` | DNS 라우트가 성공적으로 생성됨 |

### 예시: 전체 프로덕션 설정

```toml
[tunnel]
backend = "cloudflare"
local_addr = "127.0.0.1:8080"
health_check_interval_secs = 30
max_failures = 3

[tunnel.cloudflare]
mode = "named"
token = "${CLOUDFLARE_TUNNEL_TOKEN}"
hostname = "agent.mycompany.com"
protocol = "quic"
retries = 5
grace_period_secs = 30
log_level = "info"
```

```bash
# 환경 변수로 토큰 설정
export CLOUDFLARE_TUNNEL_TOKEN="eyJhIjoiNjY..."

# PRX 시작 -- 터널이 자동으로 시작됨
prx start
```

### 보안 참고

- 터널 토큰은 명명된 터널에 대한 전체 접근 권한을 부여합니다. PRX 시크릿 매니저에 저장하거나 환경 변수로 전달하세요. 버전 관리에 절대 커밋하지 마세요.
- 퀵 터널은 Access 정책을 지원하지 않습니다. 프로덕션에는 명명된 터널을 사용하세요.
- `cloudflared`는 PRX와 동일한 사용자 권한의 자식 프로세스로 실행됩니다. 최소 권한의 전용 서비스 계정으로 PRX를 실행하는 것을 고려하세요.
- `cloudflared`와 Cloudflare 에지 간의 모든 트래픽은 TLS 1.3 또는 QUIC으로 암호화됩니다.

### 관련 페이지

- [터널 개요](/ko/prx/tunnel/)
- [Tailscale Funnel](#tailscale)
- [ngrok](#ngrok)
- [보안 개요](/ko/prx/security/)
- [시크릿 관리](/ko/prx/security/#secrets)

---

## Tailscale Funnel {#tailscale}

Tailscale Funnel을 사용하면 Tailscale의 릴레이 인프라를 통해 로컬 PRX 인스턴스를 공개 인터넷에 노출할 수 있습니다. 서드파티 에지 네트워크가 필요한 기존 터널과 달리, Funnel은 기존 Tailscale 메시를 활용합니다 -- PRX 노드가 이미 Tailscale을 통해 통신하는 경우 탁월한 선택입니다.

### 개요

Tailscale은 PRX 연결을 위한 두 가지 보완적인 기능을 제공합니다:

| 기능 | 범위 | 사용 사례 |
|------|------|----------|
| **Tailscale Serve** | 프라이빗 (테일넷 전용) | Tailscale 네트워크의 다른 디바이스에 PRX 노출 |
| **Tailscale Funnel** | 공개 (인터넷) | 외부 웹훅과 서비스에 PRX 노출 |

PRX는 웹훅 인그레스에 Funnel을, 테일넷 내 노드 간 통신에 Serve를 사용합니다.

#### Funnel 작동 방식

```
외부 서비스 (GitHub, Telegram 등)
         │
         ▼ HTTPS
┌─────────────────────┐
│  Tailscale DERP 릴레이│
│  (Tailscale 인프라)   │
└────────┬────────────┘
         │ WireGuard
┌────────▼────────────┐
│  tailscaled          │
│  (사용자 머신)        │
└────────┬────────────┘
         │ localhost
┌────────▼────────────┐
│  PRX 게이트웨이       │
│  (127.0.0.1:8080)   │
└─────────────────────┘
```

트래픽은 Tailscale MagicDNS 호스트명(예: `prx-host.tailnet-name.ts.net`)으로 도착하고, WireGuard를 통해 Tailscale의 DERP 릴레이 네트워크로 라우팅된 후, 로컬 PRX 게이트웨이로 전달됩니다.

### 사전 요구사항

1. PRX가 실행되는 머신에 Tailscale 설치 및 인증
2. 테일넷에 대해 Tailscale Funnel 활성화 (관리자 승인 필요)
3. 머신의 Tailscale 노드가 ACL 정책에서 Funnel 기능을 보유해야 함

#### Tailscale 설치

```bash
# Debian / Ubuntu
curl -fsSL https://tailscale.com/install.sh | sh

# macOS
brew install tailscale

# 인증
sudo tailscale up
```

#### ACL 정책에서 Funnel 활성화

Funnel은 테일넷의 ACL 정책에서 명시적으로 허용되어야 합니다. Tailscale ACL 파일(관리 콘솔 경유)에 다음을 추가합니다:

```json
{
  "nodeAttrs": [
    {
      "target": ["autogroup:member"],
      "attr": ["funnel"]
    }
  ]
}
```

이렇게 하면 모든 멤버에게 Funnel 기능이 부여됩니다. 더 엄격하게 제어하려면 `autogroup:member`를 특정 사용자나 태그로 교체합니다:

```json
{
  "target": ["tag:prx-agent"],
  "attr": ["funnel"]
}
```

### 설정

#### 기본 Funnel 설정

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
# Funnel은 서비스를 공개 인터넷에 노출합니다.
# false로 설정하면 Serve를 사용합니다 (테일넷 전용 접근).
funnel = true

# Funnel을 통해 노출할 포트. Tailscale Funnel은
# 포트 443, 8443, 10000을 지원합니다.
port = 443

# HTTPS는 Funnel에 필수입니다. Tailscale이
# Let's Encrypt를 통해 자동으로 인증서를 프로비저닝합니다.
```

#### 테일넷 전용 (Serve) 설정

공개 노출 없이 프라이빗 노드 간 통신을 위해:

```toml
[tunnel]
backend = "tailscale"
local_addr = "127.0.0.1:8080"

[tunnel.tailscale]
funnel = false
port = 443
```

### 설정 참조

| 파라미터 | 타입 | 기본값 | 설명 |
|----------|------|--------|------|
| `funnel` | boolean | `true` | `true`: 공개 Funnel, `false`: 테일넷 전용 Serve |
| `port` | integer | `443` | 공개 포트 (Funnel은 443, 8443, 10000 지원) |
| `tailscale_path` | string | `"tailscale"` | `tailscale` CLI 바이너리 경로 |
| `hostname` | string | 자동 감지 | MagicDNS 호스트명 재정의 |
| `reset_on_stop` | boolean | `true` | PRX 중지 시 Funnel/Serve 설정 제거 |
| `background` | boolean | `true` | `tailscale serve`를 백그라운드 모드로 실행 |

### PRX의 Tailscale 관리 방식

터널이 시작되면 PRX가 다음을 실행합니다:

```bash
# Funnel (공개)
tailscale funnel --bg --https=443 http://127.0.0.1:8080

# Serve (프라이빗)
tailscale serve --bg --https=443 http://127.0.0.1:8080
```

`--bg` 플래그는 `tailscaled` 데몬 내에서 serve/funnel을 백그라운드로 실행합니다. PRX는 자식 프로세스를 유지할 필요가 없습니다 -- `tailscaled`가 포워딩을 처리합니다.

PRX가 중지되면 다음을 실행하여 정리합니다:

```bash
tailscale funnel --https=443 off
# 또는
tailscale serve --https=443 off
```

이 동작은 `reset_on_stop` 파라미터로 제어됩니다.

### 공개 URL

Funnel의 공개 URL은 MagicDNS 패턴을 따릅니다:

```
https://<machine-name>.<tailnet-name>.ts.net
```

예를 들어, 머신 이름이 `prx-host`이고 테일넷이 `example`이면 URL은 다음과 같습니다:

```
https://prx-host.example.ts.net
```

PRX는 `tailscale status --json` 출력을 파싱하여 이 호스트명을 자동으로 감지하고 전체 공개 URL을 구성합니다.

### 상태 점검

PRX는 두 가지 점검으로 Tailscale 터널을 모니터링합니다:

1. **Tailscale 데몬 상태** -- `tailscale status --json`이 노드를 연결됨으로 보고해야 함
2. **Funnel 접근성** -- 공개 URL에 대한 HTTP GET이 2xx 응답을 반환해야 함

상태 점검이 실패하면 PRX가 `tailscale funnel` 명령을 다시 실행하여 Funnel을 재설정하려 시도합니다. `tailscaled` 자체가 다운된 경우 PRX가 오류를 로그하고 데몬이 복구될 때까지 터널을 비활성화합니다.

### ACL 고려사항

Tailscale ACL은 어떤 디바이스가 통신할 수 있고 어떤 디바이스가 Funnel을 사용할 수 있는지 제어합니다. PRX 배포를 위한 주요 고려사항:

#### PRX 노드로 Funnel 제한

PRX 머신에 태그를 지정하고 Funnel 접근을 제한합니다:

```json
{
  "tagOwners": {
    "tag:prx-agent": ["autogroup:admin"]
  },
  "nodeAttrs": [
    {
      "target": ["tag:prx-agent"],
      "attr": ["funnel"]
    }
  ]
}
```

#### 노드 간 트래픽 허용

분산 PRX 배포에서 PRX 노드 간 트래픽을 허용합니다:

```json
{
  "acls": [
    {
      "action": "accept",
      "src": ["tag:prx-agent"],
      "dst": ["tag:prx-agent:443"]
    }
  ]
}
```

### 문제 해결

| 증상 | 원인 | 해결 방법 |
|------|------|----------|
| "Funnel not available" | ACL 정책에 funnel 속성 누락 | ACL에서 노드 또는 사용자에 `funnel` 속성 추가 |
| "not connected" 상태 | `tailscaled`가 실행되지 않음 | Tailscale 데몬 시작: `sudo tailscale up` |
| 인증서 오류 | DNS가 전파되지 않음 | MagicDNS 전파 대기 (보통 1분 이내) |
| 포트가 이미 사용 중 | 같은 포트에 다른 Serve/Funnel 존재 | 기존 것 제거: `tailscale funnel --https=443 off` |
| 502 Bad Gateway | PRX 게이트웨이가 리스닝하지 않음 | `local_addr`가 게이트웨이의 리슨 주소와 일치하는지 확인 |

### 관련 페이지

- [터널 개요](/ko/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [ngrok](#ngrok)
- [노드 페어링](/ko/prx/nodes/#pairing)
- [보안 개요](/ko/prx/security/)

---

## ngrok 통합 {#ngrok}

ngrok은 로컬 PRX 인스턴스로의 보안 인그레스를 생성하는 인기 있는 터널링 서비스입니다. 웹훅과 외부 통합을 시작하는 가장 빠른 방법입니다 -- 단일 명령으로 로컬 에이전트를 가리키는 공개 HTTPS URL을 얻을 수 있습니다.

### 개요

ngrok은 다음에 가장 적합합니다:

- **개발 및 테스트** -- 계정 설정 없이 몇 초 만에 공개 URL 획득
- **웹훅 프로토타이핑** -- Telegram, Discord, GitHub 또는 Slack 통합을 빠르게 테스트
- **데모 및 프레젠테이션** -- 에이전트를 보여주기 위한 임시 공개 URL 공유
- **Cloudflare나 Tailscale을 사용할 수 없는 환경**

프로덕션 배포에는 더 나은 안정성, 커스텀 도메인, 제로 트러스트 접근 제어를 제공하는 [Cloudflare Tunnel](#cloudflare) 또는 [Tailscale Funnel](#tailscale)을 고려하세요.

### 사전 요구사항

1. PRX가 실행되는 머신에 ngrok CLI 설치
2. 인증 토큰이 있는 ngrok 계정 (무료 티어로 충분)

#### ngrok 설치

```bash
# Debian / Ubuntu (snap 경유)
sudo snap install ngrok

# macOS
brew install ngrok

# 바이너리 다운로드 (모든 플랫폼)
# https://ngrok.com/download

# 인증 (최초 1회 설정)
ngrok config add-authtoken <YOUR_AUTH_TOKEN>
```

[ngrok 대시보드](https://dashboard.ngrok.com/get-started/your-authtoken)에서 인증 토큰을 받을 수 있습니다.

### 설정

#### 기본 설정

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
# 인증 토큰. NGROK_AUTHTOKEN 환경 변수로도 설정 가능합니다.
# 생략하면 ngrok이 로컬 설정 파일의 토큰을 사용합니다.
authtoken = ""

# 터널 엔드포인트의 리전.
# 옵션: "us", "eu", "ap", "au", "sa", "jp", "in"
region = "us"
```

#### 커스텀 도메인 (유료 플랜)

ngrok 유료 플랜은 영구 커스텀 도메인을 지원합니다:

```toml
[tunnel]
backend = "ngrok"
local_addr = "127.0.0.1:8080"

[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# 커스텀 도메인 (ngrok 유료 플랜 필요)
domain = "agent.example.com"

# 또는 고정 ngrok 서브도메인 사용 (일부 플랜에서 무료)
# subdomain = "my-prx-agent"
```

#### 예약 도메인

무료 티어에서 안정적인 URL을 위해 ngrok은 예약 도메인을 제공합니다:

```toml
[tunnel.ngrok]
authtoken = "${NGROK_AUTHTOKEN}"

# ngrok이 할당한 예약 도메인 (예: "example-agent.ngrok-free.app")
domain = "example-agent.ngrok-free.app"
```

### 설정 참조

| 파라미터 | 타입 | 기본값 | 설명 |
|----------|------|--------|------|
| `authtoken` | string | -- | ngrok 인증 토큰 |
| `region` | string | `"us"` | 터널 리전: `"us"`, `"eu"`, `"ap"`, `"au"`, `"sa"`, `"jp"`, `"in"` |
| `domain` | string | -- | 커스텀 도메인 또는 예약 도메인 (유료 기능) |
| `subdomain` | string | -- | `ngrok-free.app`의 고정 서브도메인 |
| `ngrok_path` | string | `"ngrok"` | `ngrok` 바이너리 경로 |
| `inspect` | boolean | `true` | ngrok 검사 대시보드 활성화 (localhost:4040) |
| `log_level` | string | `"info"` | ngrok 로그 수준: `"debug"`, `"info"`, `"warn"`, `"error"` |
| `metadata` | string | -- | 터널 세션에 첨부되는 임의 메타데이터 문자열 |
| `basic_auth` | string | -- | `user:password` 형식의 HTTP Basic Auth |
| `ip_restrictions` | list | `[]` | 허용된 CIDR 범위 목록 (예: `["203.0.113.0/24"]`) |
| `circuit_breaker` | float | -- | 서킷 브레이커를 트리거하는 오류율 임계값 (0.0-1.0) |
| `compression` | boolean | `false` | 응답 압축 활성화 |

### PRX의 ngrok 관리 방식

터널이 시작되면 PRX가 ngrok을 자식 프로세스로 스폰합니다:

```bash
ngrok http 127.0.0.1:8080 \
  --authtoken=<token> \
  --region=us \
  --log=stdout \
  --log-format=json
```

PRX는 ngrok 로컬 API(`http://127.0.0.1:4040/api/tunnels`)를 쿼리하여 할당된 공개 URL을 검색합니다. 이 URL은 저장되어 웹훅 등록과 채널 설정에 사용됩니다.

#### URL 추출

ngrok은 포트 4040에서 로컬 API를 노출합니다. PRX는 타임아웃과 함께 이 엔드포인트를 폴링합니다:

```
GET http://localhost:4040/api/tunnels
```

응답에 공개 URL이 포함됩니다:

```json
{
  "tunnels": [
    {
      "public_url": "https://abc123.ngrok-free.app",
      "config": {
        "addr": "http://localhost:8080"
      }
    }
  ]
}
```

`startup_timeout_secs` 내에 API를 사용할 수 없으면 PRX가 stdout에서 URL을 파싱하는 것으로 폴백합니다.

### 무료 티어 제한

ngrok 무료 티어에는 알아야 할 여러 제한이 있습니다:

| 제한 | 무료 티어 | PRX에 미치는 영향 |
|------|-----------|-------------------|
| 동시 터널 | 1 | ngrok 계정당 하나의 PRX 인스턴스만 |
| 분당 연결 | 40 | 트래픽이 많은 웹훅이 스로틀될 수 있음 |
| 커스텀 도메인 | 사용 불가 | 재시작할 때마다 URL 변경 |
| IP 제한 | 사용 불가 | 소스 IP를 제한할 수 없음 |
| 대역폭 | 제한적 | 대용량 파일 전송이 스로틀될 수 있음 |
| 중간 페이지 | 첫 방문 시 표시 | 일부 웹훅 프로바이더에 간섭할 수 있음 |

중간 페이지(ngrok의 브라우저 경고 페이지)는 API/웹훅 트래픽에는 영향을 미치지 않습니다 -- 브라우저가 시작한 요청에만 나타납니다. 그러나 일부 웹훅 프로바이더가 이를 포함하는 응답을 거부할 수 있습니다. 프로덕션에는 유료 플랜이나 다른 백엔드를 사용하세요.

### ngrok 검사 대시보드

`inspect = true`(기본값)이면 ngrok이 `http://localhost:4040`에서 로컬 웹 대시보드를 실행합니다. 이 대시보드는 다음을 제공합니다:

- **요청 검사기** -- 헤더, 본문, 응답과 함께 모든 수신 요청 보기
- **리플레이** -- 디버깅을 위해 모든 요청을 재실행
- **터널 상태** -- 연결 상태, 리전, 공개 URL

이는 개발 중 웹훅 통합을 디버깅할 때 매우 유용합니다.

### 보안 고려사항

- **인증 토큰 보호** -- ngrok 인증 토큰은 계정에 대한 터널 생성 접근 권한을 부여합니다. PRX 시크릿 매니저에 저장하거나 `NGROK_AUTHTOKEN` 환경 변수로 전달하세요.
- **무료 티어 URL은 공개** -- URL이 있는 모든 사람이 에이전트에 접근할 수 있습니다. `basic_auth` 또는 `ip_restrictions`(유료)를 사용하여 접근을 제한하세요.
- **URL 교체** -- 무료 티어 URL은 재시작 시 변경됩니다. 웹훅 프로바이더가 이전 URL을 캐시하면 이벤트 전달에 실패합니다. 안정적인 URL을 위해 예약 도메인이나 다른 백엔드를 사용하세요.
- **TLS 종료** -- ngrok이 에지에서 TLS를 종료합니다. ngrok과 로컬 PRX 간의 트래픽은 ngrok의 인프라를 통해 전달됩니다.
- **데이터 검사** -- ngrok의 검사 대시보드는 요청/응답 본문을 표시합니다. 민감한 데이터가 전송되는 프로덕션에서는 `inspect = false`로 비활성화하세요.

### 웹훅 통합 패턴

개발을 위한 일반적인 패턴: ngrok으로 PRX를 시작하고, 웹훅 URL을 등록하고, 테스트합니다:

```bash
# 1. PRX 시작 (터널이 자동으로 시작)
prx start

# 2. PRX가 공개 URL을 로그
# [INFO] Tunnel started: https://abc123.ngrok-free.app

# 3. 서비스에 웹훅 URL 등록
# Telegram: https://abc123.ngrok-free.app/webhook/telegram
# GitHub:   https://abc123.ngrok-free.app/webhook/github

# 4. http://localhost:4040에서 요청 검사
```

### 다른 백엔드와의 비교

| 기능 | ngrok | Cloudflare Tunnel | Tailscale Funnel |
|------|-------|-------------------|------------------|
| 설정 시간 | 초 | 분 | 분 |
| 커스텀 도메인 | 유료 | 무료 (존 필요) | MagicDNS만 |
| 제로 트러스트 | 아니오 | 예 (Access) | 예 (ACL) |
| 무료 티어 | 예 (제한적) | 예 | 예 (개인) |
| 검사 대시보드 | 예 | 아니오 | 아니오 |
| 프로덕션 준비 | 유료 플랜 | 예 | 예 |

### 문제 해결

| 증상 | 원인 | 해결 방법 |
|------|------|----------|
| "authentication failed" | 유효하지 않거나 누락된 인증 토큰 | `ngrok config add-authtoken <token>` 실행 |
| URL이 감지되지 않음 | ngrok API가 :4040에서 응답하지 않음 | 포트 4040이 다른 프로세스에 의해 사용되고 있지 않은지 확인 |
| "tunnel session limit" | 무료 티어는 1개 터널 허용 | 다른 ngrok 세션 중지 또는 업그레이드 |
| 웹훅이 502 반환 | PRX 게이트웨이가 리스닝하지 않음 | `local_addr`가 게이트웨이와 일치하는지 확인 |
| 중간 페이지 표시 | 무료 티어 브라우저 경고 | `--domain` 사용 또는 유료 플랜으로 업그레이드 |
| 무작위 연결 끊김 | 무료 티어 연결 제한 | 업그레이드 또는 Cloudflare/Tailscale로 전환 |

### 관련 페이지

- [터널 개요](/ko/prx/tunnel/)
- [Cloudflare Tunnel](#cloudflare)
- [Tailscale Funnel](#tailscale)
- [보안 개요](/ko/prx/security/)
