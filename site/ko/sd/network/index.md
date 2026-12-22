---
title: 네트워크 보호
---

# 네트워크 보호

---

## 광고 및 악성 도메인 차단 {#adblock}

SD에는 광고, 트래커, 알려진 악성 도메인을 시스템 hosts 파일(`/etc/hosts` - Linux/macOS, `C:\Windows\System32\drivers\etc\hosts` - Windows)에 항목을 작성하여 DNS 수준에서 차단하는 내장 adblock 엔진이 포함되어 있습니다. 필터 목록은 `~/.sd/adblock/` 하에 로컬로 저장되며 Adblock Plus(ABP) 구문과 hosts 파일 형식을 모두 지원합니다.

### 작동 방식

adblock을 활성화하면 SD가:

1. 설정된 필터 목록 다운로드 (EasyList, abuse.ch URLhaus 등)
2. ABP 규칙(`||domain.com^`) 및 hosts 항목(`0.0.0.0 domain.com`) 파싱
3. 차단된 모든 도메인을 `0.0.0.0`을 가리키도록 시스템 hosts 파일에 작성
4. 모든 차단된 도메인 조회를 `~/.sd/adblock/blocked_log.jsonl`에 로깅

::: tip
업스트림 전달이 포함된 전체 DNS 수준 필터링을 위해 adblock을 [DNS 프록시](#dns-proxy)와 결합합니다. 프록시는 adblock 규칙, IOC 도메인 피드, 사용자 정의 차단 목록을 단일 리졸버에 통합합니다.
:::

### 명령어

#### 보호 활성화

필터 목록을 다운로드하고 hosts 파일을 통해 DNS 차단을 설치합니다. 루트/관리자 권한이 필요합니다.

```bash
sudo sd adblock enable
```

출력:

```
>>> adblock 보호 활성화 중...
  4개 목록 로드됨 (128432개 규칙)
success: Adblock 활성화됨: /etc/hosts를 통해 95211개 도메인 차단됨
  목록: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  로그: /home/user/.sd/adblock/blocked_log.jsonl
```

#### 보호 비활성화

hosts 파일에서 모든 SD 항목을 제거합니다. 자격 증명과 캐시된 목록은 보존됩니다.

```bash
sudo sd adblock disable
```

#### 필터 목록 동기화

설정된 모든 필터 목록을 강제로 재다운로드합니다. adblock이 현재 활성화된 경우 hosts 파일이 새 규칙으로 자동으로 업데이트됩니다.

```bash
sudo sd adblock sync
```

#### 통계 보기

현재 상태, 로드된 목록, 규칙 수, 차단 로그 크기를 표시합니다.

```bash
sd adblock stats
```

출력:

```
Adblock 엔진 통계
  상태:           활성화됨
  로드된 목록:    4개
  총 규칙:        128432개
  캐시 디렉토리:  /home/user/.sd/adblock
  마지막 동기화:  2026-03-20T14:30:00Z
  차단 로그:      1842개 항목

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### URL 또는 도메인 확인

특정 URL 또는 도메인이 현재 필터 목록에 의해 차단되는지 테스트합니다.

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

도메인에 스킴이 완전히 지정되지 않은 경우 SD가 자동으로 `https://`를 앞에 붙입니다.

출력:

```
BLOCKED ads.example.com -> Ads
```

또는:

```
ALLOWED docs.example.com
```

#### 차단 로그 보기

영구 JSONL 로그에서 최근 차단된 항목을 표시합니다. `--count` 플래그는 표시할 항목 수를 제어합니다 (기본값: 50).

```bash
sd adblock log
sd adblock log --count 100
```

각 로그 항목에는 타임스탬프, 도메인, URL, 범주 및 소스가 포함됩니다.

#### 사용자 정의 필터 목록 추가

이름과 URL로 서드파티 또는 사용자 정의 필터 목록을 추가합니다. `--category` 플래그는 목록을 분류합니다 (기본값: `unknown`).

사용 가능한 범주: `ads`, `tracking`, `malware`, `social`.

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### 필터 목록 제거

이름으로 이전에 추가된 필터 목록을 제거합니다.

```bash
sd adblock remove my-blocklist
```

### 기본 필터 목록

SD는 다음 내장 필터 소스를 제공합니다:

| 목록 | 범주 | 설명 |
|------|----------|-------------|
| EasyList | 광고 | 커뮤니티 유지 광고 필터 목록 |
| EasyPrivacy | 추적 | 트래커 및 지문 채취 방지 |
| URLhaus Domains | 악성코드 | abuse.ch 악성 URL 도메인 |
| Malware Domains | 악성코드 | 알려진 악성코드 배포 도메인 |

### 필터 목록 형식

사용자 정의 목록은 Adblock Plus(ABP) 구문이나 hosts 파일 형식을 사용할 수 있습니다:

**ABP 형식:**

```
||ads.example.com^
||tracker.analytics.io^
```

**Hosts 형식:**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

`!`, `#` 또는 `[`로 시작하는 줄은 주석으로 처리되어 무시됩니다.

### 데이터 디렉토리 구조

```
~/.sd/adblock/
  enabled           # 플래그 파일 (adblock이 활성화될 때 존재)
  config.json       # 소스 목록 설정
  blocked_log.jsonl # 영구 차단 로그
  lists/            # 캐시된 필터 목록 파일
```

::: warning
adblock을 활성화하고 비활성화하면 시스템 hosts 파일이 수정됩니다. hosts 파일을 수동으로 편집하는 대신 항상 `sd adblock disable`을 사용하여 항목을 깔끔하게 제거하세요. 명령어는 루트/관리자 권한이 필요합니다.
:::

### 예제

**전체 설정 워크플로우:**

```bash
# 기본 목록으로 활성화
sudo sd adblock enable

# 사용자 정의 악성코드 차단 목록 추가
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# 새 목록을 다운로드하기 위해 재동기화
sudo sd adblock sync

# 알려진 악성 도메인이 차단되는지 확인
sd adblock check malware-c2.example.com

# 통계 확인
sd adblock stats

# 최근 차단 보기
sd adblock log --count 20
```

**비활성화 및 정리:**

```bash
sudo sd adblock disable
```

### 다음 단계

- 업스트림 전달을 통한 전체 DNS 수준 필터링을 위해 [DNS 프록시](#dns-proxy)를 설정합니다
- 도메인이 차단될 때 알림을 받으려면 [웹훅 알림](../alerts/)을 설정합니다
- 전체 명령어 목록은 [CLI 레퍼런스](/ko/sd/cli/)를 탐색합니다

---

## DNS 프록시 {#dns-proxy}

`sd dns-proxy` 명령어는 DNS 쿼리를 가로채고 업스트림 리졸버에 전달하기 전에 세 가지 엔진을 통해 필터링하는 로컬 DNS 프록시 서버를 시작합니다:

1. **Adblock 엔진** -- 필터 목록에서 광고, 트래커, 악성 도메인 차단
2. **IOC 도메인 피드** -- 위협 인텔리전스 침해 지표의 도메인 차단
3. **사용자 정의 DNS 차단 목록** -- 사용자 정의 목록의 도메인 차단

어떤 필터와 일치하는 쿼리는 `0.0.0.0` (NXDOMAIN)으로 응답됩니다. 다른 모든 쿼리는 설정된 업스트림 DNS 서버로 전달됩니다. 모든 쿼리와 해결 상태는 JSONL 파일에 로깅됩니다.

### 빠른 시작

```bash
# 기본값으로 DNS 프록시 시작 (127.0.0.1:53 수신, 업스트림 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
프록시는 기본적으로 포트 53에서 수신하며, 이는 루트 권한이 필요합니다. 비특권 테스트를 위해 `--listen 127.0.0.1:5353`과 같이 높은 포트를 사용하세요.
:::

### 명령어 옵션

```bash
sd dns-proxy [OPTIONS]
```

| 옵션 | 기본값 | 설명 |
|--------|---------|-------------|
| `--listen` | `127.0.0.1:53` | 수신할 주소와 포트 |
| `--upstream` | `8.8.8.8:53` | 차단되지 않은 쿼리를 전달할 업스트림 DNS 서버 |
| `--log-path` | `/tmp/sd-dns.log` | JSONL 쿼리 로그 파일 경로 |

### 사용 예제

#### 기본 사용법

기본 주소에서 Google DNS를 업스트림으로 프록시를 시작합니다:

```bash
sudo sd dns-proxy
```

출력:

```
>>> DNS 프록시 시작 중 (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> 필터 엔진: adblock + dns_blocklist + ioc_domains
>>> 중지하려면 Ctrl+C를 누르세요.
```

#### 사용자 정의 수신 주소와 업스트림

Cloudflare DNS를 업스트림으로 사용하고 사용자 정의 포트에서 수신:

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### 사용자 정의 로그 경로

쿼리 로그를 특정 위치에 작성합니다:

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### Adblock과 결합

DNS 프록시는 `~/.sd/adblock/`에서 adblock 필터 목록을 자동으로 로드합니다. 최상의 커버리지를 위해:

```bash
# 1단계: adblock 목록 활성화 및 동기화
sudo sd adblock enable
sd adblock sync

# 2단계: DNS 프록시 시작 (adblock 규칙을 자동으로 가져옴)
sudo sd dns-proxy
```

프록시는 `sd adblock`에서 사용하는 동일한 캐시된 필터 목록을 읽습니다. `sd adblock add`를 통해 추가된 모든 목록은 프록시를 재시작한 후 자동으로 사용할 수 있습니다.

### 프록시를 사용하도록 시스템 설정

#### Linux (systemd-resolved)

`/etc/systemd/resolved.conf`를 편집합니다:

```ini
[Resolve]
DNS=127.0.0.1
```

그런 다음 재시작합니다:

```bash
sudo systemctl restart systemd-resolved
```

#### Linux (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

되돌리려면:

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
모든 DNS 트래픽을 로컬 프록시로 리디렉션하면 프록시가 중지될 경우 원래 설정을 복원하거나 프록시를 재시작할 때까지 DNS 해결이 실패합니다.
:::

### 로그 형식

DNS 프록시는 설정된 로그 경로에 JSONL(줄당 하나의 JSON 객체)을 작성합니다. 각 항목에는 다음이 포함됩니다:

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| 필드 | 설명 |
|-------|-------------|
| `timestamp` | 쿼리의 ISO 8601 타임스탬프 |
| `query` | 조회된 도메인 이름 |
| `type` | DNS 레코드 유형 (A, AAAA, CNAME 등) |
| `action` | `blocked` 또는 `forwarded` |
| `filter` | 일치한 필터: `adblock`, `ioc`, `blocklist` 또는 `null` |
| `upstream_ms` | 업스트림 DNS로의 왕복 시간 (차단된 경우 null) |

### 아키텍처

```
클라이언트 DNS 쿼리 (포트 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> 차단됨? --> 0.0.0.0으로 응답
  |  2. IOC 도메인   |---> 차단됨? --> 0.0.0.0으로 응답
  |  3. DNS 차단 목록 |---> 차단됨? --> 0.0.0.0으로 응답
  |                  |
  |  차단되지 않음:  |
  |  업스트림으로    |---> 업스트림 DNS (예: 8.8.8.8)
  |  전달           |<--- 응답
  |                  |
  |  JSONL에 로깅    |
  +------------------+
        |
        v
  클라이언트가 응답 받음
```

### 서비스로 실행

DNS 프록시를 영구 systemd 서비스로 실행하려면:

```bash
# systemd 유닛 파일 생성
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# 활성화 및 시작
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
완전히 관리된 백그라운드 환경을 위해 실시간 파일 모니터링, 자동 시그니처 업데이트를 결합하고 DNS 프록시 기능을 포함하도록 확장할 수 있는 `sd daemon`을 사용하는 것을 고려하세요.
:::

### 다음 단계

- 포괄적인 도메인 차단을 위해 [Adblock 필터 목록](#adblock) 설정
- DNS 필터링과 함께 파일 시스템 보호를 위해 [실시간 모니터링](../realtime/) 설정
- 프록시 관련 설정은 [설정 레퍼런스](/ko/sd/configuration/#reference) 검토
