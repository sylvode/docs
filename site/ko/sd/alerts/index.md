---
title: 알림 및 예약
---

# 알림 및 예약

---

## 웹훅 알림 {#webhook}

SD는 위협이 탐지되거나, 파일이 격리되거나, 스캔이 완료될 때 웹훅 엔드포인트에 실시간 알림을 보낼 수 있습니다. 웹훅은 Slack, Discord, Microsoft Teams, PagerDuty 또는 사용자 정의 HTTP 엔드포인트와 통합됩니다.

### 사용법

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### 서브 커맨드

| 서브 커맨드 | 설명 |
|------------|-------------|
| `add` | 새 웹훅 엔드포인트 등록 |
| `remove` | 등록된 웹훅 제거 |
| `list` | 등록된 모든 웹훅 나열 |
| `test` | 웹훅에 테스트 알림 전송 |

### 웹훅 추가

```bash
sd webhook add [OPTIONS] <URL>
```

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--format` | `-f` | `generic` | 페이로드 형식: `slack`, `discord`, `teams`, `generic` |
| `--name` | `-n` | 자동 | 이 웹훅의 사람이 읽을 수 있는 이름 |
| `--events` | `-e` | 전체 | 알림을 받을 이벤트의 쉼표로 구분된 목록 |
| `--secret` | `-s` | | 페이로드 검증을 위한 HMAC-SHA256 서명 비밀 |
| `--min-severity` | | `suspicious` | 트리거할 최소 심각도: `suspicious`, `malicious` |

#### 지원되는 이벤트

| 이벤트 | 설명 |
|-------|-------------|
| `threat_detected` | 악성 또는 의심스러운 파일이 발견됨 |
| `file_quarantined` | 파일이 격리로 이동됨 |
| `scan_completed` | 스캔 작업이 완료됨 |
| `update_completed` | 시그니처 업데이트 완료 |
| `ransomware_alert` | 랜섬웨어 동작이 탐지됨 |
| `daemon_status` | 데몬이 시작, 중지 또는 오류를 만남 |

#### 예제

```bash
# Slack 웹훅 추가
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Discord 웹훅 추가
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# HMAC 서명이 있는 일반 웹훅 추가
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# 악성 전용 알림을 위한 웹훅 추가
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### 웹훅 목록

```bash
sd webhook list
```

```
등록된 웹훅 (3개)

이름              형식     이벤트              최소 심각도  URL
security-alerts   slack    전체                suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord  전체                suspicious    https://discord.com/...defg
siem-ingest       generic  전체                suspicious    https://siem.example.com/...
```

### 웹훅 제거

```bash
# 이름으로 제거
sd webhook remove security-alerts

# URL로 제거
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### 웹훅 테스트

연결을 확인하기 위해 테스트 알림을 전송합니다:

```bash
# 특정 웹훅 테스트
sd webhook test security-alerts

# 모든 웹훅 테스트
sd webhook test --all
```

테스트는 형식과 전달을 확인할 수 있도록 샘플 위협 탐지 페이로드를 전송합니다.

### 페이로드 형식

#### 일반 형식

기본 `generic` 형식은 HTTP POST를 통해 JSON 페이로드를 전송합니다:

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

일반 페이로드에 포함된 헤더:

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (비밀이 설정된 경우)
```

#### Slack 형식

Slack 웹훅은 색상 코딩된 심각도가 있는 형식화된 메시지를 받습니다:

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### Discord 형식

Discord 웹훅은 embeds 형식을 사용합니다:

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### 설정 파일

웹훅은 `~/.sd/config.toml`에서도 설정할 수 있습니다:

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
웹훅 비밀은 설정 파일에 암호화되어 저장됩니다. 설정 파일을 직접 편집하는 것보다 `sd webhook add --secret`을 사용하여 안전하게 설정하세요.
:::

### 재시도 동작

실패한 웹훅 전달은 지수 백오프로 재시도됩니다:

| 시도 | 지연 |
|---------|-------|
| 1번째 재시도 | 5초 |
| 2번째 재시도 | 30초 |
| 3번째 재시도 | 5분 |
| 4번째 재시도 | 30분 |
| (포기) | 이벤트가 전달 불가로 로깅됨 |

### 다음 단계

- [이메일 알림](#email) -- 이메일 알림 설정
- [예약 스캔](#schedule) -- 반복 스캔 작업 설정
- [위협 대응](/ko/sd/quarantine/#remediation) -- 자동화된 수정 설정
- [데몬](/ko/sd/realtime/#daemon) -- 알림과 함께 백그라운드 모니터링

---

## 이메일 알림 {#email}

SD는 위협이 탐지되거나, 스캔이 완료되거나, 심각한 이벤트가 발생할 때 이메일 알림을 보낼 수 있습니다. 이메일 알림은 이메일이 주요 커뮤니케이션 채널인 환경이나 대기 중인 담당자에게 연락하기 위해 웹훅을 보완합니다.

### 사용법

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### 서브 커맨드

| 서브 커맨드 | 설명 |
|------------|-------------|
| `configure` | SMTP 서버 및 수신자 설정 구성 |
| `test` | 설정을 확인하기 위한 테스트 이메일 전송 |
| `send` | 수동으로 알림 이메일 전송 |
| `status` | 현재 이메일 설정 상태 표시 |

### 이메일 설정

#### 대화형 설정

```bash
sd email-alert configure
```

대화형 마법사는 다음을 묻습니다:

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### 명령줄 설정

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### 설정 파일

이메일 설정은 `~/.sd/config.toml`에 저장됩니다:

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# 비밀번호는 암호화되어 저장됨 - 설정하려면 'sd email-alert configure' 사용

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
Gmail의 경우 계정 비밀번호 대신 앱 비밀번호를 사용하세요. Google 계정 > 보안 > 2단계 인증 > 앱 비밀번호로 이동하여 생성합니다.
:::

### 이메일 테스트

설정을 확인하기 위한 테스트 이메일을 전송합니다:

```bash
sd email-alert test
```

```
security@example.com, oncall@example.com에 테스트 이메일 전송 중...
  SMTP 연결:    OK (smtp.gmail.com:587, TLS)
  인증:          OK
  전달:          OK (Message-ID: <sd-test-a1b2c3@example.com>)

테스트 이메일이 성공적으로 전송되었습니다.
```

### 수동 알림 전송

수동으로 알림 이메일을 트리거합니다 (통합 테스트 또는 발견 사항 전달에 유용):

```bash
# 특정 파일에 대한 알림 전송
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# 스캔 요약 전송
sd email-alert send --scan-report /tmp/scan-results.json
```

### 이메일 내용

#### 위협 탐지 이메일

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### 스캔 요약 이메일

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### 지원되는 이벤트

| 이벤트 | 기본 포함 | 설명 |
|-------|-----------------|-------------|
| `threat_detected` | 예 | 악성 또는 의심스러운 파일이 발견됨 |
| `ransomware_alert` | 예 | 랜섬웨어 동작이 탐지됨 |
| `scan_completed` | 아니오 | 스캔 작업이 완료됨 (위협이 발견된 경우에만) |
| `update_completed` | 아니오 | 시그니처 업데이트가 완료됨 |
| `update_failed` | 예 | 시그니처 업데이트가 실패함 |
| `daemon_error` | 예 | 데몬이 심각한 오류를 만남 |

어떤 이벤트가 이메일을 트리거하는지 설정합니다:

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### 속도 제한

대규모 발생 시 이메일 홍수를 방지하려면:

```toml
[email.rate_limit]
max_per_hour = 10            # 시간당 최대 이메일 수
digest_mode = true           # 여러 알림을 단일 이메일로 일괄 처리
digest_interval_mins = 15    # 다이제스트 일괄 처리 창
```

`digest_mode`가 활성화되면 다이제스트 창 내의 알림이 개별 알림 대신 단일 요약 이메일로 결합됩니다.

### 상태 확인

```bash
sd email-alert status
```

```
이메일 알림 상태
  활성화됨:      true
  SMTP 서버:    smtp.gmail.com:587 (TLS)
  보내는 주소:  sd@example.com
  수신자:        security@example.com, oncall@example.com
  최소 심각도:  malicious
  이벤트:        threat_detected, ransomware_alert, daemon_error
  마지막 전송:  2026-03-21 10:15:32 UTC
  오늘 이메일:  2개
```

### 다음 단계

- [웹훅 알림](#webhook) -- 실시간 웹훅 알림
- [예약 스캔](#schedule) -- 반복 스캔 자동화
- [위협 대응](/ko/sd/quarantine/#remediation) -- 자동화된 수정 정책
- [데몬](/ko/sd/realtime/#daemon) -- 알림과 함께 백그라운드 보호

---

## 예약 스캔 {#schedule}

`sd schedule` 명령어는 정해진 간격으로 실행되는 반복 스캔 작업을 관리합니다. 예약 스캔은 실시간 모니터링을 보완하여 지정된 디렉토리의 정기적인 전체 스캔을 수행하고, 모니터링이 비활성화된 동안 누락되거나 도입된 위협을 잡습니다.

### 사용법

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### 서브 커맨드

| 서브 커맨드 | 설명 |
|------------|-------------|
| `add` | 새 예약 스캔 작업 생성 |
| `remove` | 예약 스캔 작업 제거 |
| `list` | 모든 예약 스캔 작업 나열 |
| `status` | 마지막 실행 및 다음 실행을 포함한 예약 작업 상태 표시 |
| `run` | 예약 작업 즉시 수동 트리거 |

### 예약 스캔 추가

```bash
sd schedule add <PATH> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--frequency` | `-f` | `daily` | 스캔 빈도: `hourly`, `4h`, `12h`, `daily`, `weekly` |
| `--name` | `-n` | 자동 생성 | 이 작업의 사람이 읽을 수 있는 이름 |
| `--recursive` | `-r` | `true` | 디렉토리를 재귀적으로 스캔 |
| `--auto-quarantine` | `-q` | `false` | 탐지된 위협 격리 |
| `--exclude` | `-e` | | 제외할 글로브 패턴 (반복 가능) |
| `--notify` | | `true` | 탐지 시 알림 전송 |
| `--time` | `-t` | 임의 | 선호하는 시작 시간 (HH:MM, 24시간 형식) |
| `--day` | `-d` | `monday` | 주간 스캔의 요일 |

#### 빈도 옵션

| 빈도 | 간격 | 사용 사례 |
|-----------|----------|----------|
| `hourly` | 60분마다 | 고위험 디렉토리 (업로드, 임시) |
| `4h` | 4시간마다 | 공유 디렉토리, 웹 루트 |
| `12h` | 12시간마다 | 사용자 홈 디렉토리 |
| `daily` | 24시간마다 | 범용 전체 스캔 |
| `weekly` | 7일마다 | 저위험 아카이브, 백업 검증 |

#### 예제

```bash
# 홈 디렉토리의 일일 스캔
sd schedule add /home --frequency daily --name "home-daily"

# 자동 격리로 업로드 디렉토리의 시간별 스캔
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# 대형 미디어 파일을 제외한 주간 전체 스캔
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# 임시 디렉토리의 4시간 스캔
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# 특정 시간의 일일 스캔
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# 일요일 주간 스캔
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### 예약 스캔 나열

```bash
sd schedule list
```

```
예약 스캔 작업 (4개)

이름              경로              빈도     자동-격리  다음 실행
home-daily        /home             daily    아니오      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly   예          2026-03-21 11:00
tmp-4h            /tmp              4h       예          2026-03-21 14:00
full-weekly       /                 weekly   아니오      2026-03-23 03:00 (일)
```

### 작업 상태 확인

```bash
sd schedule status
```

```
예약 스캔 상태

이름              마지막 실행            시간      파일     위협     상태
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        깨끗함
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        위협 발견
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        깨끗함
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        위협 발견
```

특정 작업에 대한 상세 상태 가져오기:

```bash
sd schedule status home-daily
```

```
작업: home-daily
  경로:           /home
  빈도:           daily (24시간마다)
  선호 시간:     02:00
  자동 격리:     아니오
  재귀:           예
  제외:           (없음)

  마지막 실행:   2026-03-21 02:00:12 UTC
  소요 시간:     8분 32초
  스캔된 파일:  45,231개
  발견된 위협:  0개
  결과:          깨끗함

  다음 실행:    2026-03-22 02:00 UTC
  총 실행:       47회
  총 위협:       3개 (모든 실행에 걸쳐)
```

### 예약 스캔 제거

```bash
# 이름으로 제거
sd schedule remove home-daily

# 모든 예약 스캔 제거
sd schedule remove --all
```

### 스캔 수동 트리거

다음 간격을 기다리지 않고 예약 작업을 즉시 실행합니다:

```bash
sd schedule run home-daily
```

이것은 설정된 모든 옵션(격리, 제외, 알림)으로 스캔을 실행하고 작업의 마지막 실행 타임스탬프를 업데이트합니다.

### 스케줄링 작동 방식

SD는 시스템 cron이 아닌 내부 스케줄러를 사용합니다. 스케줄러는 데몬 프로세스의 일부로 실행됩니다:

```
sd daemon start
  └── 스케줄러 스레드
        ├── 60초마다 작업 간격 확인
        ├── 간격이 경과하면 스캔 작업 시작
        ├── 결과를 ~/.sd/schedule/에 직렬화
        └── 완료 시 알림 전송
```

::: warning
예약 스캔은 데몬이 활성화된 경우에만 실행됩니다. 데몬이 중지된 동안 누락된 스캔은 다음 데몬 시작 시 실행됩니다. 지속적인 스케줄링을 위해 `sd daemon start`를 사용하세요.
:::

### 설정 파일

예약 작업은 `~/.sd/schedule.json`에 저장되며 `config.toml`에서도 정의할 수 있습니다:

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### 스캔 보고서

각 예약 스캔은 `~/.sd/reports/`에 저장된 보고서를 생성합니다:

```bash
# 작업의 최신 보고서 보기
sd schedule report home-daily

# JSON으로 보고서 내보내기
sd schedule report home-daily --json > report.json

# 모든 보고서 나열
sd schedule report --list
```

::: tip
예약 스캔을 이메일 알림과 결합하여 자동 보고서를 받습니다. 이메일 이벤트에서 `scan_completed`를 설정하여 각 예약 스캔 후 요약을 받습니다.
:::

### 다음 단계

- [웹훅 알림](#webhook) -- 예약 스캔이 위협을 발견했을 때 알림 받기
- [이메일 알림](#email) -- 예약 스캔의 이메일 보고서
- [데몬](/ko/sd/realtime/#daemon) -- 예약 스캔 실행에 필요
- [위협 대응](/ko/sd/quarantine/#remediation) -- 위협이 발견될 때 발생할 일 설정
