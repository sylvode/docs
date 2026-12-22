---
title: 격리 관리
description: "AES-256-GCM 암호화 저장소로 격리된 위협 관리, 파일 복원, 격리 통계 검토."
---
# 격리 관리

SD가 위협을 탐지하면 암호화된 격리 저장소에 파일을 격리할 수 있습니다. 격리된 파일은 AES-256-GCM으로 암호화되고, 이름이 변경되며, 실수로 실행될 수 없는 보안 디렉토리로 이동됩니다. 모든 원본 메타데이터는 포렌식 분석을 위해 보존됩니다.

## 격리 작동 방식

```
위협 탐지됨
  1. 임의 AES-256-GCM 키 생성
  2. 파일 내용 암호화
  3. 암호화된 blob을 vault.bin에 저장
  4. 메타데이터(원본 경로, 해시, 탐지 정보)를 JSON으로 저장
  5. 디스크에서 원본 파일 삭제
  6. 격리 이벤트 로깅
```

격리 저장소는 `~/.sd/quarantine/`에 저장됩니다:

```
~/.sd/quarantine/
  vault.bin                    # 암호화된 파일 저장소 (추가 전용)
  index.json                   # 메타데이터와 함께 격리 인덱스
  entries/
    a1b2c3d4.json             # 항목별 메타데이터
    e5f6g7h8.json
```

각 격리 항목에는 다음이 포함됩니다:

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
격리 저장소는 인증된 암호화(AES-256-GCM)를 사용합니다. 이는 격리된 악성코드의 우발적인 실행과 증거 변조를 모두 방지합니다.
:::

## 격리된 파일 목록

```bash
sd quarantine list [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--json` | | `false` | JSON으로 출력 |
| `--sort` | `-s` | `date` | 정렬 기준: `date`, `name`, `size`, `severity` |
| `--filter` | `-f` | | 심각도별 필터링: `malicious`, `suspicious` |
| `--limit` | `-n` | 전체 | 표시할 최대 항목 수 |

### 예제

```bash
sd quarantine list
```

```
격리 저장소 (4개 항목, 1.2 MB)

ID        날짜                 크기     심각도     탐지                   원본 경로
a1b2c3d4  2026-03-21 10:15:32  240 KB   악성       Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   악성       Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    의심스러움  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   악성       SHA256_Match          /tmp/dropper.bin
```

## 파일 복원

격리된 파일을 원래 위치 또는 지정된 경로로 복원합니다:

```bash
sd quarantine restore <ID> [OPTIONS]
```

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--to` | `-t` | 원본 경로 | 다른 위치로 복원 |
| `--force` | `-f` | `false` | 대상이 존재하면 덮어쓰기 |

::: warning
격리된 파일을 복원하면 알려진 악성 또는 의심스러운 파일이 디스크에 다시 놓입니다. 오탐으로 확인되었거나 격리된 환경에서 분석이 필요한 경우에만 파일을 복원하세요.
:::

### 예제

```bash
# 원래 위치로 복원
sd quarantine restore a1b2c3d4

# 분석을 위해 특정 디렉토리로 복원
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# 대상에 파일이 존재하면 강제 덮어쓰기
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## 격리된 파일 삭제

격리 항목을 영구적으로 삭제합니다:

```bash
# 단일 항목 삭제
sd quarantine delete <ID>

# 모든 항목 삭제
sd quarantine delete-all

# 30일보다 오래된 항목 삭제
sd quarantine delete --older-than 30d

# 특정 심각도의 모든 항목 삭제
sd quarantine delete --filter malicious
```

삭제 시 암호화된 데이터는 저장소에서 제거되기 전에 0으로 덮어쓰여집니다.

::: warning
삭제는 영구적입니다. 암호화된 파일 데이터와 메타데이터는 삭제 후 복구할 수 없습니다. 삭제 전에 보관을 위해 항목을 내보내는 것을 고려하세요.
:::

## 격리 통계

격리 저장소에 대한 집계 통계 보기:

```bash
sd quarantine stats
```

```
격리 통계
  총 항목:           47
  총 크기:           28.4 MB (암호화됨)
  가장 오래된 항목:   2026-02-15
  가장 최근 항목:    2026-03-21

  심각도별:
    악성:            31 (65.9%)
    의심스러움:       16 (34.1%)

  탐지 엔진별:
    YARA 규칙:       22 (46.8%)
    해시 매칭:       15 (31.9%)
    휴리스틱:         7 (14.9%)
    랜섬웨어:         3 (6.4%)

  상위 탐지:
    Win_Trojan_Agent    8개 항목
    Ransom_LockBit3     5개 항목
    SHA256_Match        5개 항목
    Suspicious_Script   4개 항목
```

## 자동 격리

스캔 또는 모니터링 중 자동 격리 활성화:

```bash
# 자동 격리로 스캔
sd scan /tmp --auto-quarantine

# 자동 격리로 모니터링
sd monitor --auto-quarantine /home /tmp

# 자동 격리로 데몬
sd daemon start --auto-quarantine
```

또는 기본 정책으로 설정:

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## 격리 데이터 내보내기

보고 또는 SIEM 통합을 위해 격리 메타데이터 내보내기:

```bash
# 모든 메타데이터를 JSON으로 내보내기
sd quarantine list --json > quarantine_report.json

# 통계를 JSON으로 내보내기
sd quarantine stats --json > quarantine_stats.json
```

## 다음 단계

- [위협 대응](#remediation) -- 격리 외 대응 정책 설정
- [파일 모니터링](/ko/sd/realtime/#monitor) -- 자동 격리가 포함된 실시간 보호
- [웹훅 알림](/ko/sd/alerts/#webhook) -- 파일 격리 시 알림 받기
- [위협 인텔리전스](/ko/sd/signatures/) -- 시그니처 데이터베이스 개요

---

## 위협 대응 {#remediation}

SD의 수정 엔진은 단순한 탐지를 넘어 자동화된 위협 대응을 제공합니다. 위협이 식별되면 설정된 정책에 따라 로깅에서 전체 네트워크 격리까지 단계적인 조치를 취할 수 있습니다.

### 대응 유형

| 조치 | 설명 | 되돌릴 수 있음 | 루트 필요 |
|--------|-------------|-----------|--------------|
| **보고** | 탐지를 로깅하고 계속 진행합니다. 파일에 대한 조치는 없습니다. | 해당 없음 | 아니오 |
| **격리** | 파일을 암호화하여 격리 저장소로 이동합니다. | 예 | 아니오 |
| **차단** | fanotify를 통해 파일 접근/실행을 거부합니다 (Linux 실시간 전용). | 예 | 예 |
| **종료** | 악성 파일을 생성했거나 사용 중인 프로세스를 종료합니다. | 아니오 | 예 |
| **정리** | 원본을 보존하면서 파일에서 악성 내용을 제거합니다 (예: Office 문서에서 매크로 제거). | 부분적 | 아니오 |
| **삭제** | 디스크에서 악성 파일을 영구적으로 삭제합니다. | 아니오 | 아니오 |
| **격리** | 방화벽 규칙을 사용하여 머신의 모든 네트워크 접근을 차단합니다. | 예 | 예 |
| **차단 목록** | 향후 스캔을 위해 로컬 차단 목록에 파일 해시를 추가합니다. | 예 | 아니오 |

### 정책 설정

#### sd policy 명령어 사용

```bash
# 현재 정책 표시
sd policy show

# 악성 탐지에 대한 정책 설정
sd policy set on_malicious quarantine

# 의심스러운 탐지에 대한 정책 설정
sd policy set on_suspicious report

# 기본값으로 재설정
sd policy reset
```

#### 예제 출력

```bash
sd policy show
```

```
위협 대응 정책
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### 설정 파일

`~/.sd/config.toml`에서 정책 설정:

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # 악성 해시를 로컬 차단 목록에 자동 추가
clean_persistence = true        # 악성 탐지 시 지속성 메커니즘 제거
network_isolate = false         # 심각한 위협에 대한 네트워크 격리 활성화

[policy.notify]
webhook = true
email = false

[policy.escalation]
# 동일한 위협이 다시 나타나면 더 강한 조치로 에스컬레이션
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
`on_malicious`와 `on_suspicious` 정책은 서로 다른 조치 세트를 허용합니다. `kill`과 `delete` 같은 파괴적인 조치는 `on_malicious`에서만 사용할 수 있습니다.
:::

### 지속성 정리

`clean_persistence`가 활성화되면 SD는 악성코드가 설치했을 수 있는 지속성 메커니즘을 검색하고 제거합니다. 이 기능은 위협을 격리하거나 삭제한 후 자동으로 실행됩니다.

#### Linux 지속성 지점

| 위치 | 기법 | 정리 조치 |
|----------|-----------|----------------|
| `/etc/cron.d/`, `/var/spool/cron/` | Cron 작업 | 악성 cron 항목 제거 |
| `/etc/systemd/system/` | systemd 서비스 | 악성 유닛 비활성화 및 제거 |
| `~/.config/systemd/user/` | 사용자 systemd 서비스 | 비활성화 및 제거 |
| `~/.bashrc`, `~/.profile` | 셸 RC 주입 | 주입된 줄 제거 |
| `~/.ssh/authorized_keys` | SSH 백도어 키 | 비인가 키 제거 |
| `/etc/ld.so.preload` | LD_PRELOAD 하이재킹 | 악성 프리로드 항목 제거 |
| `/etc/init.d/` | SysV init 스크립트 | 악성 스크립트 제거 |

#### macOS 지속성 지점

| 위치 | 기법 | 정리 조치 |
|----------|-----------|----------------|
| `~/Library/LaunchAgents/` | LaunchAgent plists | 언로드 및 제거 |
| `/Library/LaunchDaemons/` | LaunchDaemon plists | 언로드 및 제거 |
| `~/Library/Application Support/` | 로그인 항목 | 악성 항목 제거 |
| `/Library/StartupItems/` | 시작 항목 | 제거 |
| `~/.zshrc`, `~/.bash_profile` | 셸 RC 주입 | 주입된 줄 제거 |
| Keychain | Keychain 남용 | 경고 (자동 정리 없음) |

#### Windows 지속성 지점

| 위치 | 기법 | 정리 조치 |
|----------|-----------|----------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | 레지스트리 Run 키 | 악성 값 제거 |
| `HKLM\SYSTEM\CurrentControlSet\Services` | 악성 서비스 | 중지, 비활성화 및 제거 |
| `Startup` 폴더 | 시작 바로 가기 | 악성 바로 가기 제거 |
| Task Scheduler | 예약된 작업 | 악성 작업 삭제 |
| WMI 구독 | WMI 이벤트 소비자 | 악성 구독 제거 |

::: warning
지속성 정리는 시스템 설정 파일과 레지스트리 항목을 수정합니다. 각 작업 후 `~/.sd/remediation.log`의 정리 로그를 검토하여 악성 항목만 제거되었는지 확인하세요.
:::

### 네트워크 격리

심각한 위협(활성 랜섬웨어, 데이터 유출)의 경우 SD는 머신을 네트워크에서 격리할 수 있습니다:

#### Linux (iptables)

```bash
# SD는 격리 시 이 규칙들을 자동으로 추가합니다
iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD는 pf 규칙을 설정합니다
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

격리 해제:

```bash
sd isolate lift
```

::: warning
네트워크 격리는 SSH를 포함한 모든 네트워크 트래픽을 차단합니다. 자동 네트워크 격리를 활성화하기 전에 물리적 또는 대역 외 콘솔 접근이 가능한지 확인하세요.
:::

### 수정 로그

모든 수정 조치는 `~/.sd/remediation.log`에 로깅됩니다:

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### 예제

```bash
# 서버를 위한 공격적인 정책 설정
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# 워크스테이션을 위한 보수적인 정책 설정
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# 명시적 수정으로 스캔
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# 네트워크 격리 확인 및 해제
sd isolate status
sd isolate lift

# 수정 기록 보기
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### 다음 단계

- [격리 관리](/ko/sd/quarantine/) -- 격리된 파일 관리
- [랜섬웨어 보호](/ko/sd/realtime/#ransomware) -- 특수 랜섬웨어 대응
- [웹훅 알림](/ko/sd/alerts/#webhook) -- 수정 조치에 대한 알림
- [이메일 알림](/ko/sd/alerts/#email) -- 위협에 대한 이메일 알림
