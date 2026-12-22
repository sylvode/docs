---
title: 실시간 보호
---

# 실시간 보호

---

## 파일 모니터링 {#monitor}

`sd monitor` 명령어는 파일 시스템 활동을 위해 디렉토리를 감시하고 실시간으로 새로 생성되거나 수정된 파일을 스캔합니다. 이것은 악성코드가 실행되기 전에 디스크에 착지하는 순간 잡는 기본 방법입니다.

### 사용법

```bash
sd monitor [OPTIONS] [PATHS...]
```

경로가 지정되지 않으면 `sd monitor`는 현재 작업 디렉토리를 감시합니다.

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--recursive` | `-r` | `true` | 디렉토리를 재귀적으로 감시 |
| `--block` | `-b` | `false` | 스캔 완료까지 파일 실행 차단 (Linux 전용) |
| `--daemon` | `-d` | `false` | 백그라운드 데몬 프로세스로 실행 |
| `--pid-file` | | | 지정된 파일에 PID 저장 (`--daemon` 의미) |
| `--exclude` | `-e` | | 제외할 글로브 패턴 (반복 가능) |
| `--log-file` | | | 로그 출력을 stderr 대신 파일에 저장 |
| `--auto-quarantine` | `-q` | `false` | 탐지된 위협 자동 격리 |
| `--events` | | 모두 | 감시할 이벤트의 쉼표로 구분된 목록 |
| `--json` | | `false` | 이벤트를 JSON 라인으로 출력 |

### 플랫폼 메커니즘

SD는 각 플랫폼에서 사용 가능한 가장 능력 있는 파일 시스템 API를 사용합니다:

| 플랫폼 | API | 기능 |
|----------|-----|-------------|
| **Linux** | fanotify (커널 5.1+) | 시스템 전체 모니터링, 실행 권한 제어, 파일 디스크립터 패스스루 |
| **Linux (폴백)** | inotify | 디렉토리별 감시, 블록 지원 없음 |
| **macOS** | FSEvents | 저지연 재귀 모니터링, 이력 이벤트 재생 |
| **Windows** | ReadDirectoryChangesW | 완료 포트와 함께 디렉토리별 비동기 모니터링 |

::: tip
Linux에서 `sd monitor`는 fanotify를 사용하기 위해 `CAP_SYS_ADMIN` 기능(또는 root)이 필요합니다. 사용할 수 없으면 경고와 함께 자동으로 inotify로 폴백합니다.
:::

### 모니터링 이벤트

다음 파일 시스템 이벤트가 스캔을 트리거합니다:

| 이벤트 | 설명 | 플랫폼 |
|-------|-------------|-----------|
| `Create` | 새 파일 생성 | 모두 |
| `Modify` | 파일 내용 쓰기 | 모두 |
| `CloseWrite` | 쓰기 후 파일 닫힘 (부분 스캔 방지) | Linux |
| `Delete` | 파일 제거 | 모두 |
| `Rename` | 파일 이름 변경 또는 이동 | 모두 |
| `Open` | 읽기를 위해 파일 열림 | Linux (fanotify) |
| `Execute` | 파일이 실행될 예정 | Linux (fanotify) |

`--events`로 스캔을 트리거하는 이벤트 필터링:

```bash
# 새 파일 및 수정에서만 스캔
sd monitor --events Create,CloseWrite /home
```

### 블록 모드

fanotify가 있는 Linux에서 `--block`은 `FAN_OPEN_EXEC_PERM` 모드를 활성화합니다. 이 모드에서 커널은 SD가 판정을 반환할 때까지 프로세스 실행을 일시 중지합니다:

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
블록 모드는 모니터링된 경로의 모든 프로그램 실행에 지연 시간을 추가합니다. `/usr` 또는 `/lib` 같은 시스템 전체 경로가 아닌 `/tmp` 또는 다운로드 폴더 같은 고위험 디렉토리에만 사용하세요.
:::

블록 모드에서 위협이 탐지되면:

1. 파일 열기/실행이 커널에 의해 **거부**됨
2. 이벤트가 판정 `BLOCKED`로 로깅됨
3. `--auto-quarantine`이 설정된 경우 파일이 격리 저장소로 이동됨

### 데몬 모드

`--daemon`을 사용하여 터미널에서 모니터를 분리합니다:

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

`SIGTERM`을 전송하여 데몬 중지:

```bash
kill $(cat /var/run/sd-monitor.pid)
```

또는 데몬 관리자를 통해 실행 중인 경우 `sd daemon stop`을 사용합니다. 자세한 내용은 [데몬](#daemon)을 참조하세요.

### 예제

```bash
# 홈과 tmp 디렉토리 감시
sd monitor /home /tmp

# 자동 격리로 감시
sd monitor --auto-quarantine /home/downloads

# Linux에서 민감한 디렉토리에 블록 모드
sudo sd monitor --block --auto-quarantine /tmp

# 빌드 아티팩트와 node_modules 제외
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# JSON 로깅으로 데몬으로 실행
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# 특정 이벤트만으로 모니터링
sd monitor --events Create,Modify,Rename /var/www
```

### JSON 출력

`--json`이 활성화되면 각 이벤트가 단일 JSON 라인을 생성합니다:

```json
{
  "timestamp": "2026-03-21T10:15:32.456Z",
  "event": "CloseWrite",
  "path": "/tmp/payload.exe",
  "verdict": "malicious",
  "threat": "Win.Trojan.Agent-123456",
  "action": "quarantined",
  "scan_ms": 12
}
```

### 다음 단계

- [데몬](#daemon) -- 관리되는 백그라운드 서비스로 모니터링 실행
- [랜섬웨어 보호](#ransomware) -- 특수 랜섬웨어 행동 탐지
- [격리 관리](/ko/sd/quarantine/) -- 격리된 파일 관리
- [위협 대응](/ko/sd/quarantine/#remediation) -- 자동 대응 정책 설정

---

## 데몬 프로세스 {#daemon}

`sd daemon` 명령어는 실시간 파일 모니터링과 자동 시그니처 업데이트를 결합한 장기 실행 백그라운드 프로세스로 SD를 시작합니다. 이것은 지속적인 보호가 필요한 서버와 워크스테이션에서 SD를 실행하는 권장 방법입니다.

### 사용법

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### 서브 커맨드

| 서브 커맨드 | 설명 |
|------------|-------------|
| `start` | 데몬 시작 (서브 커맨드 없으면 기본값) |
| `stop` | 실행 중인 데몬 중지 |
| `restart` | 데몬 중지 및 재시작 |
| `status` | 데몬 상태 및 통계 표시 |

### 옵션 (start)

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--watch` | `-w` | `/home,/tmp` | 모니터링할 쉼표로 구분된 경로 |
| `--update-hours` | `-u` | `6` | 자동 시그니처 업데이트 간격 (시간) |
| `--no-update` | | `false` | 자동 시그니처 업데이트 비활성화 |
| `--block` | `-b` | `false` | 블록 모드 활성화 (Linux fanotify) |
| `--auto-quarantine` | `-q` | `false` | 위협 자동 격리 |
| `--pid-file` | | `~/.sd/sd.pid` | PID 파일 위치 |
| `--log-file` | | `~/.sd/daemon.log` | 로그 파일 위치 |
| `--log-level` | `-l` | `info` | 로그 상세도: `trace`, `debug`, `info`, `warn`, `error` |
| `--config` | `-c` | `~/.sd/config.toml` | 설정 파일 경로 |

### 데몬이 관리하는 것

시작 시 `sd daemon`은 두 가지 서브시스템을 시작합니다:

1. **파일 모니터** -- 파일 시스템 이벤트를 위해 설정된 경로를 감시하고 새로 생성되거나 수정된 파일을 스캔합니다. 동일한 경로로 `sd monitor`를 실행하는 것과 동일합니다.
2. **업데이트 스케줄러** -- 주기적으로 새로운 위협 시그니처(해시 데이터베이스, YARA 규칙, IOC 피드)를 확인하고 다운로드합니다. 설정된 간격으로 `sd update`를 실행하는 것과 동일합니다.

### 기본 모니터링 경로

`--watch`가 지정되지 않으면 데몬은 다음을 모니터링합니다:

| 플랫폼 | 기본 경로 |
|----------|--------------|
| Linux | `/home`, `/tmp` |
| macOS | `/Users`, `/tmp`, `/private/tmp` |
| Windows | `C:\Users`, `C:\Windows\Temp` |

설정 파일 또는 `--watch`로 이 기본값을 재정의합니다:

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### 상태 확인

`sd daemon status`(또는 단축형 `sd status`)를 사용하여 데몬 상태를 봅니다:

```bash
sd status
```

```
SD 데몬 상태
  상태:          실행 중 (PID 48231)
  업타임:         3일, 14시간, 22분
  감시 경로:  /home, /tmp
  스캔된 파일:  12,847개
  발견된 위협:  3개 (2개 격리됨, 1개 보고됨)
  마지막 업데이트:    2026-03-21 08:00:12 UTC (시그니처 v2026.0321.1)
  다음 업데이트:    2026-03-21 14:00:12 UTC
  메모리 사용량:   42 MB
```

### systemd 통합 (Linux)

자동 시작을 위한 systemd 서비스 만들기:

```ini
[Unit]
Description=SD Antivirus Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
ExecStart=/usr/local/bin/sd daemon start
ExecStop=/usr/local/bin/sd daemon stop
ExecReload=/bin/kill -HUP $MAINPID
PIDFile=/var/lib/sd/sd.pid
Restart=on-failure
RestartSec=10
User=root

# 보안 강화
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/sd /home /tmp

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sd
sudo systemctl status sd
sudo journalctl -u sd -f
```

::: tip
데몬은 fanotify 블록 모드를 사용하기 위해 root가 필요합니다. 비블록 모니터링의 경우 감시된 경로에 대한 읽기 접근 권한이 있는 비특권 사용자로 실행할 수 있습니다.
:::

### launchd 통합 (macOS)

`/Library/LaunchDaemons/com.sylvode.sd.plist`에 런치 데몬 plist 만들기:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.sylvode.sd</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/sd</string>
        <string>daemon</string>
        <string>start</string>
        <string>--watch</string>
        <string>/Users,/tmp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/var/log/sd.log</string>
    <key>StandardErrorPath</key>
    <string>/var/log/sd.log</string>
</dict>
</plist>
```

```bash
sudo launchctl load /Library/LaunchDaemons/com.sylvode.sd.plist
sudo launchctl list | grep sylvode
```

### 시그널

| 시그널 | 동작 |
|--------|----------|
| `SIGHUP` | 전체 재시작 없이 설정 재로드 및 감시 재시작 |
| `SIGTERM` | 정상적인 종료 -- 현재 스캔 완료, 로그 플러시 |
| `SIGINT` | `SIGTERM`과 동일 |
| `SIGUSR1` | 즉시 시그니처 업데이트 트리거 |

```bash
# 즉시 업데이트 강제
kill -USR1 $(cat ~/.sd/sd.pid)
```

### 예제

```bash
# 기본값으로 데몬 시작
sd daemon start

# 사용자 정의 감시 경로와 4시간 업데이트 주기로 시작
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# 블록 모드와 자동 격리로 시작
sudo sd daemon start --block --auto-quarantine

# 데몬 상태 확인
sd status

# 데몬 재시작
sd daemon restart

# 데몬 중지
sd daemon stop
```

::: warning
데몬 중지는 모든 실시간 보호를 비활성화합니다. 데몬이 중지된 동안 발생하는 파일 시스템 이벤트는 소급하여 스캔되지 않습니다.
:::

### 다음 단계

- [파일 모니터링](#monitor) -- 상세 모니터링 설정
- [랜섬웨어 보호](#ransomware) -- 행동 랜섬웨어 탐지
- [시그니처 업데이트](/ko/sd/signatures/#update) -- 수동 시그니처 업데이트
- [웹훅 알림](/ko/sd/alerts/#webhook) -- 위협 발견 시 알림 받기

---

## 랜섬웨어 보호 {#ransomware}

SD에는 실시간으로 랜섬웨어 행동을 식별하는 전용 `RansomwareDetector` 엔진이 포함되어 있습니다. 알려진 샘플이 필요한 시그니처 기반 탐지와 달리 랜섬웨어 탐지기는 행동 휴리스틱을 사용하여 파일 암호화를 완료하기 전에 제로데이 랜섬웨어를 잡습니다.

### 작동 방식

랜섬웨어 탐지기는 실시간 모니터의 일부로 실행되며 활성 암호화를 나타내는 패턴을 위해 파일 시스템 이벤트를 분석합니다. 세 가지 탐지 축에서 작동합니다:

#### 1. 일괄 암호화 탐지

탐지기는 프로세스별 및 디렉토리별 파일 수정 속도를 추적합니다. 단일 프로세스가 짧은 시간 내에 비정상적으로 많은 수의 파일을 수정하면 알림을 트리거합니다.

| 매개변수 | 기본값 | 설명 |
|-----------|---------|-------------|
| `batch_threshold` | `20` | 탐지를 트리거할 파일 수정 수 |
| `batch_window_secs` | `10` | 일괄 계산을 위한 시간 창 (초) |
| `min_files_affected` | `5` | 알림 전 최소 고유 파일 수 |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. 확장자 변경 모니터링

랜섬웨어는 일반적으로 암호화 후 새 확장자로 파일 이름을 바꿉니다. 탐지기는 알려진 랜섬웨어 확장자로의 대량 확장자 변경을 감시합니다:

```
.encrypted, .enc, .locked, .crypto, .crypt, .crypted,
.ransomware, .ransom, .rans, .pay, .pay2key,
.locky, .zepto, .cerber, .cerber3, .dharma, .wallet,
.onion, .wncry, .wcry, .wannacry, .petya, .notpetya,
.ryuk, .conti, .lockbit, .revil, .sodinokibi,
.maze, .egregor, .darkside, .blackmatter, .hive,
.deadbolt, .akira, .alphv, .blackcat, .royal,
.rhysida, .medusa, .bianlian, .clop, .8base
```

::: warning
확장자 모니터링만으로는 충분하지 않습니다 -- 정교한 랜섬웨어는 임의 또는 합법적으로 보이는 확장자를 사용할 수 있습니다. SD는 신뢰할 수 있는 탐지를 위해 확장자 변경과 엔트로피 분석을 결합합니다.
:::

#### 3. 높은 엔트로피 탐지

암호화된 파일은 거의 최대 Shannon 엔트로피를 가집니다(바이트 레벨 분석에서 8.0에 가까움). 탐지기는 수정 전후의 파일 엔트로피를 비교합니다:

| 지표 | 임계값 | 의미 |
|--------|-----------|---------|
| 파일 엔트로피 | > 7.8 | 파일 내용이 암호화되거나 압축된 가능성이 높음 |
| 엔트로피 델타 | > 3.0 | 파일이 낮은 엔트로피에서 높은 엔트로피로 변경됨 (암호화) |
| 헤더 엔트로피 | > 7.5 | 처음 4KB가 높은 엔트로피 (원래 매직 바이트 파괴) |

수정 후 파일의 엔트로피가 크게 증가하고 파일이 이전에 알려진 문서 유형(PDF, DOCX, 이미지)이었다면 이것은 암호화의 강력한 지표입니다.

### 탐지 점수

각 탐지 축은 복합 랜섬웨어 점수에 기여합니다:

| 신호 | 가중치 | 설명 |
|--------|--------|-------------|
| 일괄 파일 수정 | 40 | 하나의 프로세스에 의한 많은 파일의 빠른 수정 |
| 알려진 랜섬웨어 확장자로의 변경 | 30 | 랜섬웨어 확장자로 파일 이름 변경 |
| 알 수 없는 확장자로의 변경 | 15 | 비정상적인 새 확장자로 파일 이름 변경 |
| 높은 엔트로피 델타 | 25 | 파일 엔트로피가 극적으로 증가함 |
| 높은 절대 엔트로피 | 10 | 파일이 거의 최대 엔트로피를 가짐 |
| 랜섬 노트 생성 | 35 | 랜섬 노트 패턴과 매칭되는 파일 탐지 |
| 섀도우 복사본 삭제 | 50 | 볼륨 섀도우 복사본 삭제 시도 |

복합 점수 **60** 이상은 `MALICIOUS` 판정을 트리거합니다. **30-59** 사이의 점수는 `SUSPICIOUS` 알림을 생성합니다.

### 랜섬 노트 탐지

탐지기는 일반적인 랜섬 노트 패턴과 매칭되는 파일 생성을 감시합니다:

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
랜섬 노트 탐지는 패턴 기반이며 노트 파일 자체가 악성일 필요는 없습니다. 이러한 패턴과 매칭되는 파일의 생성만으로도 다른 신호와 결합하여 랜섬웨어 점수에 기여합니다.
:::

### 자동 대응

랜섬웨어가 탐지되면 설정된 정책에 따라 대응합니다:

| 조치 | 설명 |
|--------|-------------|
| **알림** | 이벤트 로깅 및 알림 전송 (웹훅, 이메일) |
| **차단** | 파일 작업 거부 (Linux fanotify 블록 모드만) |
| **종료** | 악성 프로세스 종료 |
| **격리** | 영향받은 파일을 암호화된 격리 저장소로 이동 |
| **격리** | 머신의 모든 네트워크 접근 차단 (비상) |

`config.toml`에서 대응 설정:

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # 증거로 수정된 파일 격리
notify_webhook = true           # 웹훅 알림 전송
notify_email = true             # 이메일 알림 전송
snapshot_process_tree = true    # 포렌식을 위한 프로세스 트리 캡처
```

### 설정

완전한 랜섬웨어 탐지기 설정:

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
entropy_threshold = 7.8
entropy_delta_threshold = 3.0
score_threshold_malicious = 60
score_threshold_suspicious = 30

# 더 높은 민감도로 보호할 디렉토리
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# 모니터링에서 제외할 프로세스 (예: 백업 소프트웨어)
exempt_processes = [
    "borgbackup",
    "restic",
    "rsync",
]

[ransomware.response]
on_detection = "kill"
quarantine_affected = true
notify_webhook = true
notify_email = false
```

### 예제

```bash
# 랜섬웨어 보호로 모니터링 시작
sd monitor --auto-quarantine /home

# 랜섬웨어 탐지기는 데몬 모드에서 기본으로 활성화됨
sd daemon start

# 랜섬웨어 탐지기 상태 확인
sd status --verbose
```

### 다음 단계

- [파일 모니터링](#monitor) -- 실시간 모니터링 설정
- [데몬](#daemon) -- 백그라운드 서비스로 실행
- [위협 대응](/ko/sd/quarantine/#remediation) -- 전체 수정 정책 설정
- [웹훅 알림](/ko/sd/alerts/#webhook) -- 즉각적인 알림 받기
