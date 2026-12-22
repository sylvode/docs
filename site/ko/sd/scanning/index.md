---
title: 스캔
---

# 스캔

---

## 파일 및 디렉토리 스캔 {#file-scan}

`sd scan` 명령어는 파일과 디렉토리에서 악성코드를 검사하는 기본 방법입니다. 모든 파일을 다층 탐지 파이프라인 -- 해시 매칭, YARA 규칙, 휴리스틱 분석 -- 을 통해 실행하고 각 파일에 대한 판정을 보고합니다.

### 기본 사용법

단일 파일 스캔:

```bash
sd scan /path/to/file
```

디렉토리 스캔 (기본적으로 비재귀):

```bash
sd scan /home/user/downloads
```

디렉토리와 모든 하위 디렉토리 스캔:

```bash
sd scan /home --recursive
```

### 명령어 옵션

| 옵션 | 축약 | 기본값 | 설명 |
|--------|-------|---------|-------------|
| `--recursive` | `-r` | 끄기 | 하위 디렉토리 재귀 |
| `--json` | `-j` | 끄기 | JSON 형식으로 결과 출력 |
| `--threads` | `-t` | CPU 코어 수 | 병렬 스캔 스레드 수 |
| `--auto-quarantine` | `-q` | 끄기 | 탐지된 위협 자동 격리 |
| `--remediate` | | 끄기 | 자동 수정 시도 (정책 기반 삭제/격리) |
| `--exclude` | `-e` | 없음 | 파일 또는 디렉토리를 제외하는 글로브 패턴 |
| `--report` | | 없음 | 파일 경로에 스캔 보고서 저장 |
| `--max-size-mb` | | 100 | 이 크기(MB)보다 큰 파일 건너뜀 |
| `--no-yara` | | 끄기 | YARA 규칙 스캔 건너뜀 |
| `--no-heuristics` | | 끄기 | 휴리스틱 분석 건너뜀 |
| `--min-severity` | | `suspicious` | 보고할 최소 심각도 (`suspicious` 또는 `malicious`) |

### 탐지 흐름

`sd scan`이 파일을 처리할 때 순서대로 탐지 파이프라인을 통과합니다:

```
파일 → 매직 넘버 탐지 → 파일 유형 결정
  │
  ├─ 레이어 1: SHA-256 해시 조회 (LMDB)
  │   히트 → MALICIOUS (즉시, 파일당 ~1μs)
  │
  ├─ 레이어 2: YARA-X 규칙 스캔 (38,800개 이상의 규칙)
  │   히트 → 규칙 이름과 함께 MALICIOUS
  │
  ├─ 레이어 3: 휴리스틱 분석 (파일 유형별)
  │   점수 ≥ 60 → MALICIOUS
  │   점수 30-59 → SUSPICIOUS
  │   점수 < 30 → CLEAN
  │
  └─ 결과 집계 → 최고 심각도 우선
```

파이프라인은 단락됩니다: 해시 매치가 발견되면 해당 파일에 대한 YARA 및 휴리스틱 분석이 건너뜁니다. 이로 인해 대형 디렉토리 스캔이 빠릅니다 -- 대부분의 깨끗한 파일이 마이크로초 단위로 해시 레이어에서 해결됩니다.

### 출력 형식

#### 사람이 읽을 수 있는 형식 (기본값)

```bash
sd scan /home/user/downloads --recursive
```

```
SD 스캔 보고서
==================
스캔됨: 3,421개 파일 (1.2 GB)
건너뜀: 14개 파일 (최대 크기 초과)
위협: 3개 (악성 2개, 의심 1개)

  [MALICIOUS] /home/user/downloads/invoice.exe
    레이어:   해시 매치 (SHA-256)
    소스:  MalwareBazaar
    패밀리:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    레이어:   YARA 규칙
    규칙:    win_ransomware_lockbit3
    소스:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    레이어:   휴리스틱 분석
    점수:   42/100
    발견:
      - 높은 섹션 엔트로피: 7.91 (패킹됨)
      - 의심스러운 API 임포트: VirtualAllocEx, WriteProcessMemory
      - 비표준 PE 타임스탬프

소요 시간: 5.8s (589파일/s)
```

#### JSON 출력

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### 보고서 파일

보관을 위해 결과를 파일에 저장:

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### 제외 패턴

`--exclude`를 사용하여 글로브 패턴과 일치하는 파일이나 디렉토리를 건너뜁니다. 여러 패턴을 지정할 수 있습니다:

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip 성능
`node_modules`, `.git`, 가상 머신 이미지 같은 대형 디렉토리를 제외하면 스캔 속도가 크게 향상됩니다.
:::

### 자동 격리

`--auto-quarantine` 플래그는 스캔 중 탐지된 위협을 격리 저장소로 이동합니다:

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → 격리됨 (QR-20260321-007)
```

격리된 파일은 AES-256으로 암호화되어 `~/.local/share/sd/quarantine/`에 저장됩니다. 실수로 실행될 수 없습니다. 자세한 내용은 [격리 문서](/ko/sd/quarantine/)를 참조하세요.

### 예제 시나리오

#### CI/CD 파이프라인 스캔

배포 전 빌드 아티팩트 스캔:

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

자동화를 위한 종료 코드 사용: `0` = 깨끗, `1` = 위협 발견, `2` = 스캔 오류.

#### 웹 서버 일간 스캔

웹 접근 가능한 디렉토리의 야간 스캔 예약:

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### 포렌식 조사

읽기 전용으로 마운트된 디스크 이미지 스캔:

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning 대형 스캔
수백만 개의 파일을 스캔할 때 `--threads`를 사용하여 리소스 사용량을 제어하고 `--max-size-mb`를 사용하여 스캔을 느리게 할 수 있는 대형 파일을 건너뛰세요.
:::

#### 홈 디렉토리 빠른 확인

일반적인 위협 위치의 빠른 스캔:

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### 성능 튜닝

| 파일 수 | 대략적인 시간 | 참고 |
|-------|-------------------|-------|
| 1,000개 | < 1초 | 해시 레이어가 대부분의 파일 해결 |
| 10,000개 | 2-5초 | YARA 규칙이 파일당 ~0.3ms 추가 |
| 100,000개 | 20-60초 | 파일 크기 및 유형에 따라 다름 |
| 1,000,000개+ | 5-15분 | `--threads`와 `--exclude` 사용 |

스캔 속도에 영향을 미치는 요인:

- **디스크 I/O** -- SSD는 무작위 읽기에서 HDD보다 5-10배 빠름
- **파일 크기 분포** -- 많은 작은 파일이 몇 개의 큰 파일보다 빠름
- **탐지 레이어** -- 해시 전용 스캔(`--no-yara --no-heuristics`)이 가장 빠름
- **스레드 수** -- 빠른 저장소를 가진 멀티코어 시스템에서 더 많은 스레드가 도움

### 다음 단계

- [메모리 스캔](#memory-scan) -- 실행 중인 프로세스 메모리 스캔
- [루트킷 탐지](#rootkit) -- 커널 레벨 위협 확인
- [USB 스캔](#usb-scan) -- 이동식 미디어 스캔
- [탐지 엔진](/ko/sd/detection/) -- 각 탐지 레이어 작동 방식

---

## 프로세스 메모리 스캔 {#memory-scan}

`sd scan-memory` 명령어는 실행 중인 프로세스의 메모리를 스캔하여 디스크에 닿지 않는 파일리스 악성코드, 주입된 셸코드, 메모리 내 위협을 탐지합니다. 이는 전통적인 파일 기반 스캔을 회피하는 고급 위협을 잡는 데 필수적입니다.

::: warning 요구 사항
- **루트 권한 필요** -- 메모리 스캔은 `/proc/<pid>/mem`을 읽어야 하며 root 또는 `CAP_SYS_PTRACE`가 필요합니다.
- **Linux 전용** -- 프로세스 메모리 스캔은 현재 Linux에서만 지원됩니다. macOS 지원이 계획되어 있습니다.
:::

### 작동 방식

프로세스 메모리 스캔은 실행 중인 프로세스의 가상 메모리 매핑을 읽고 파일 스캔에 사용되는 동일한 탐지 파이프라인을 적용합니다:

1. **메모리 영역 열거** -- `/proc/<pid>/maps`를 파싱하여 읽을 수 있는 메모리 세그먼트(힙, 스택, 익명 매핑, 매핑된 파일)를 찾습니다.
2. **메모리 내용 읽기** -- `/proc/<pid>/mem`에서 각 영역을 읽습니다.
3. **YARA 규칙 스캔** -- 메모리에서 셸코드 패턴, 주입된 DLL, 알려진 악성코드 시그니처를 탐지하기 위해 최적화된 메모리 내 YARA 규칙을 적용합니다.
4. **패턴 분석** -- RWX 메모리 영역, 파일 기반이 아닌 매핑의 PE 헤더, 알려진 익스플로잇 페이로드 같은 의심스러운 패턴을 확인합니다.

### 기본 사용법

모든 실행 중인 프로세스 스캔:

```bash
sudo sd scan-memory
```

PID로 특정 프로세스 스캔:

```bash
sudo sd scan-memory --pid 1234
```

여러 특정 프로세스 스캔:

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### 명령어 옵션

| 옵션 | 축약 | 기본값 | 설명 |
|--------|-------|---------|-------------|
| `--pid` | `-p` | 모두 | 지정된 프로세스 ID만 스캔 (반복 가능) |
| `--json` | `-j` | 끄기 | JSON 형식으로 결과 출력 |
| `--exclude-pid` | | 없음 | 스캔에서 특정 PID 제외 |
| `--exclude-user` | | 없음 | 특정 사용자가 소유한 프로세스 제외 |
| `--min-region-size` | | 4096 | 스캔할 최소 메모리 영역 크기 (바이트) |
| `--skip-mapped-files` | | 끄기 | 파일 기반 메모리 영역 건너뜀 |

### 출력 예제

```bash
sudo sd scan-memory
```

```
SD 메모리 스캔 보고서
=========================
스캔된 프로세스: 142개
스캔된 메모리 영역: 8,451개
총 스캔된 메모리: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    영역:  0x7f4a00000000-0x7f4a00040000 (익명, RWX)
    매치:   YARA 규칙: memory_cobalt_strike_beacon
    세부 정보: 익명 RWX 매핑에서 CobaltStrike Beacon 셸코드 탐지

  [SUSPICIOUS] PID 12045 (python3)
    영역:  0x7f8b10000000-0x7f8b10010000 (익명, RWX)
    매치:   패턴 분석
    세부 정보: 익명 RWX 영역의 실행 가능 코드, 가능한 셸코드 주입

소요 시간: 12.4s
```

#### JSON 출력

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### 사용 사례

#### 인시던트 대응

활성 조사 중에 모든 프로세스를 스캔하여 손상된 서비스 찾기:

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### 파일리스 악성코드 탐지

현대 악성코드는 종종 디스크에 쓰지 않고 완전히 메모리에서 실행됩니다. 일반적인 기술에는 다음이 포함됩니다:

- **프로세스 주입** -- 악성코드가 `ptrace` 또는 `/proc/pid/mem` 쓰기를 사용하여 합법적인 프로세스에 코드 주입
- **반사적 DLL 로딩** -- 파일시스템을 건드리지 않고 메모리에서 DLL 로드
- **셸코드 실행** -- 원시 셸코드가 RWX 메모리에 할당되어 직접 실행

`sd scan-memory`는 다음을 찾아 이러한 패턴을 탐지합니다:

| 지표 | 설명 |
|-----------|-------------|
| RWX 익명 매핑 | 파일 기반이 아닌 메모리의 실행 가능 코드 |
| 메모리의 PE 헤더 | Linux 프로세스 메모리의 Windows PE 구조 (크로스플랫폼 페이로드) |
| 알려진 셸코드 시그니처 | Metasploit, CobaltStrike, Sliver 비콘 패턴 |
| 의심스러운 syscall 스텁 | 후킹되거나 패치된 syscall 진입점 |

#### 서버 상태 확인

프로덕션 서버에서 주기적인 메모리 스캔 실행:

```bash
# cron에 추가: 6시간마다 스캔
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip 성능 영향
메모리 스캔은 프로세스 메모리를 읽으며 I/O를 잠깐 증가시킬 수 있습니다. 프로덕션 서버에서는 낮은 트래픽 기간에 스캔하거나 비핵심 프로세스를 제외하는 것을 고려하세요.
:::

### 한계

- 메모리 스캔은 스캔 시점에 프로세스 메모리의 스냅샷을 읽습니다. 빠르게 변하는 메모리 영역은 불완전한 결과를 낼 수 있습니다.
- 커널 메모리는 `scan-memory`로 스캔되지 않습니다. 커널 레벨 위협 탐지에는 `sd check-rootkit`을 사용하세요.
- 심하게 난독화되거나 암호화된 메모리 내 페이로드는 YARA 규칙을 회피할 수 있습니다. 패턴 분석 레이어가 보조 탐지 메커니즘을 제공합니다.

### 다음 단계

- [루트킷 탐지](#rootkit) -- 커널 및 사용자 공간 루트킷 탐지
- [파일 및 디렉토리 스캔](#file-scan) -- 전통적인 파일 기반 스캔
- [YARA 규칙](/ko/sd/detection/#yara-rules) -- 메모리 스캔에 사용되는 규칙 엔진 이해
- [탐지 엔진](/ko/sd/detection/) -- 모든 탐지 레이어가 함께 작동하는 방식

---

## 루트킷 탐지 {#rootkit}

`sd check-rootkit` 명령어는 커널 레벨 및 사용자 공간 루트킷을 탐지하기 위한 심층 시스템 무결성 검사를 수행합니다. 루트킷은 표준 시스템 도구에서 자신의 존재를 숨기기 때문에 가장 위험한 악성코드 유형 중 하나입니다.

::: warning 요구 사항
- **루트 권한 필요** -- 루트킷 탐지는 커널 데이터 구조와 시스템 내부를 읽습니다.
- **Linux 전용** -- 이 기능은 `/proc`, `/sys`, Linux 특정 커널 인터페이스에 의존합니다.
:::

### 탐지 항목

SD는 여러 벡터에서 루트킷 존재를 확인합니다:

#### 커널 레벨 검사

| 검사 | 설명 |
|-------|-------------|
| 숨겨진 커널 모듈 | `/proc/modules`의 로드된 모듈을 `sysfs` 항목과 비교하여 불일치 찾기 |
| 시스템 콜 테이블 훅 | 알려진 양호한 커널 심볼에 대해 syscall 테이블 항목 확인 |
| `/proc` 불일치 | `/proc`에서 숨겨지지만 다른 인터페이스를 통해 볼 수 있는 프로세스 탐지 |
| 커널 심볼 변조 | 주요 커널 구조의 수정된 함수 포인터 확인 |
| 인터럽트 디스크립터 테이블 | 예상치 못한 수정을 위한 IDT 항목 확인 |

#### 사용자 공간 검사

| 검사 | 설명 |
|-------|-------------|
| 숨겨진 프로세스 | `readdir(/proc)` 결과와 무차별 PID 열거 상호 참조 |
| LD_PRELOAD 주입 | `LD_PRELOAD` 또는 `/etc/ld.so.preload`를 통해 로드된 악성 공유 라이브러리 확인 |
| 바이너리 교체 | 중요한 시스템 바이너리 무결성 확인 (`ls`, `ps`, `netstat`, `ss`, `lsof`) |
| 숨겨진 파일 | `getdents` syscall을 가로채어 숨겨진 파일 탐지 |
| 의심스러운 cron 항목 | 난독화되거나 인코딩된 명령어에 대한 crontab 스캔 |
| Systemd 서비스 변조 | 비인가 또는 수정된 systemd 유닛 확인 |
| SSH 백도어 | 비인가 SSH 키, 수정된 `sshd_config`, 백도어된 `sshd` 바이너리 찾기 |
| 네트워크 리스너 | `ss`/`netstat`에 표시되지 않는 숨겨진 네트워크 소켓 식별 |

### 기본 사용법

전체 루트킷 검사 실행:

```bash
sudo sd check-rootkit
```

예제 출력:

```
SD 루트킷 검사
====================
시스템: Linux 6.12.48 x86_64
검사: 14개 수행

커널 검사:
  [PASS] 커널 모듈 목록 일관성
  [PASS] 시스템 콜 테이블 무결성
  [PASS] /proc 파일시스템 일관성
  [PASS] 커널 심볼 확인
  [PASS] 인터럽트 디스크립터 테이블

사용자 공간 검사:
  [PASS] 숨겨진 프로세스 탐지
  [WARN] LD_PRELOAD 검사
    /etc/ld.so.preload에 항목 존재: /usr/lib/libfakeroot.so
  [PASS] 중요 바이너리 무결성
  [PASS] 숨겨진 파일 탐지
  [PASS] Cron 항목 감사
  [PASS] Systemd 서비스 감사
  [PASS] SSH 설정 확인
  [PASS] 네트워크 리스너 확인
  [PASS] /dev 의심스러운 항목

요약: 13개 통과, 1개 경고, 0개 심각
```

### 명령어 옵션

| 옵션 | 축약 | 기본값 | 설명 |
|--------|-------|---------|-------------|
| `--json` | `-j` | 끄기 | JSON 형식으로 결과 출력 |
| `--kernel-only` | | 끄기 | 커널 레벨 검사만 실행 |
| `--userspace-only` | | 끄기 | 사용자 공간 검사만 실행 |
| `--baseline` | | 없음 | 비교를 위한 기준선 파일 경로 |
| `--save-baseline` | | 없음 | 현재 상태를 기준선으로 저장 |

### 기준선 비교

지속적인 모니터링을 위해 알려진 양호한 시스템 상태의 기준선을 만들고 향후 검사에서 비교합니다:

```bash
# 알려진 깨끗한 시스템에서 기준선 만들기
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# 향후 검사에서 기준선과 비교
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

기준선은 커널 모듈 목록, syscall 테이블 해시, 중요 바이너리 체크섬, 네트워크 리스너 상태를 기록합니다. 어떤 편차도 알림을 트리거합니다.

### JSON 출력

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142개 모듈, 모두 일관됨"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload 포함: /usr/lib/libfakeroot.so",
      "recommendation": "이 항목이 예상된 것인지 확인하세요. 비인가 시 제거하세요."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### 예제: 커널 모듈 루트킷 탐지

루트킷이 커널 모듈을 숨길 때 `sd check-rootkit`이 불일치를 탐지합니다:

```
커널 검사:
  [CRITICAL] 커널 모듈 목록 일관성
    /sys/module/에서 발견되었지만 /proc/modules에서 누락:
      - syskit (크기: 45056, 로드 위치: 0xffffffffc0a00000)
    이것은 숨겨진 커널 모듈 루트킷의 강력한 지표입니다.
    권장 사항: 신뢰할 수 있는 미디어에서 부팅하고 조사하세요.
```

::: warning 심각 발견 사항
루트킷 검사기의 `CRITICAL` 발견 사항은 심각한 보안 인시던트로 취급해야 합니다. 잠재적으로 손상된 시스템에서 수정을 시도하지 마세요. 대신 머신을 격리하고 신뢰할 수 있는 미디어에서 조사하세요.
:::

### 정기적인 검사 예약

모니터링 루틴에 루트킷 검사 추가:

```bash
# Cron: 4시간마다 검사
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### 다음 단계

- [메모리 스캔](#memory-scan) -- 실행 중인 프로세스에서 메모리 내 위협 탐지
- [파일 및 디렉토리 스캔](#file-scan) -- 전통적인 파일 기반 스캔
- [USB 스캔](#usb-scan) -- 연결 시 이동식 미디어 스캔
- [탐지 엔진](/ko/sd/detection/) -- 모든 탐지 레이어 개요

---

## USB 장치 스캔 {#usb-scan}

`sd scan-usb` 명령어는 연결된 이동식 USB 저장 장치를 탐지하고 악성코드를 위해 내용을 스캔합니다. 이는 에어갭 네트워크, 공유 워크스테이션, 산업 제어 시스템과 같이 USB 드라이브가 악성코드 전달의 일반적인 벡터인 환경에서 매우 중요합니다.

### 작동 방식

호출되면 `sd scan-usb`는 다음 단계를 수행합니다:

1. **장치 탐지** -- `/sys/block/`을 통해 블록 장치를 열거하고 이동식 장치(USB 대용량 저장소)를 식별합니다.
2. **마운트 탐지** -- 장치가 이미 마운트되었는지 확인합니다. 그렇지 않으면 선택적으로 임시 디렉토리에 읽기 전용 모드로 마운트할 수 있습니다.
3. **전체 스캔** -- 장치의 모든 파일에 완전한 탐지 파이프라인(해시 매칭, YARA 규칙, 휴리스틱 분석)을 실행합니다.
4. **보고서** -- 파일별 판정이 있는 스캔 보고서를 생성합니다.

::: tip 자동 마운트
기본적으로 `sd scan-usb`는 이미 마운트된 장치를 스캔합니다. `--auto-mount`를 사용하여 마운트되지 않은 USB 장치를 스캔을 위해 읽기 전용 모드로 자동 마운트합니다.
:::

### 기본 사용법

모든 연결된 USB 저장 장치 스캔:

```bash
sd scan-usb
```

예제 출력:

```
SD USB 스캔
===============
탐지된 USB 장치:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

/media/user/USB_DRIVE 스캔 중...
스캔됨: 847개 파일 (2.1 GB)
위협: 1개

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    레이어:   YARA 규칙
    규칙:    win_worm_usb_spreader
    세부 정보: autorun.inf 익스플로잇을 사용하는 USB 웜

소요 시간: 4.2s
```

### 명령어 옵션

| 옵션 | 축약 | 기본값 | 설명 |
|--------|-------|---------|-------------|
| `--auto-quarantine` | `-q` | 끄기 | 탐지된 위협 자동 격리 |
| `--auto-mount` | | 끄기 | 마운트되지 않은 USB 장치를 읽기 전용 모드로 마운트 |
| `--device` | `-d` | 모두 | 특정 장치만 스캔 (예: `/dev/sdb1`) |
| `--json` | `-j` | 끄기 | JSON 형식으로 결과 출력 |
| `--eject-after` | | 끄기 | 스캔 후 장치 안전하게 꺼내기 |
| `--max-size-mb` | | 100 | 이 크기보다 큰 파일 건너뜀 |

### 자동 격리

USB 장치에서 발견된 위협 자동 격리:

```bash
sd scan-usb --auto-quarantine
```

```
/media/user/USB_DRIVE 스캔 중...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → 격리됨 (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → 격리됨 (QR-20260321-013)

격리된 위협: 2개
사용 안전: 나머지 파일을 열기 전에 검토하세요.
```

::: warning 중요
`--auto-quarantine`을 USB 스캔과 함께 사용하면 악성 파일이 호스트 머신의 로컬 격리 저장소로 이동되고 USB 장치에서 삭제되지 않습니다. USB의 원본 파일은 `--remediate`를 함께 사용하지 않으면 그대로 유지됩니다.
:::

### 특정 장치 스캔

여러 USB 장치가 연결된 경우 특정 장치만 스캔:

```bash
sd scan-usb --device /dev/sdb1
```

스캔하지 않고 탐지된 USB 장치 목록:

```bash
sd scan-usb --list
```

```
탐지된 USB 저장 장치:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  마운트됨: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat 마운트되지 않음
```

### JSON 출력

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### 일반적인 USB 위협

USB 장치는 다음과 같은 유형의 악성코드를 전달하는 데 자주 사용됩니다:

| 위협 유형 | 설명 | 탐지 레이어 |
|-------------|-------------|-----------------|
| Autorun 웜 | Windows에서 실행하기 위해 `autorun.inf`를 익스플로잇 | YARA 규칙 |
| USB 드로퍼 | 위장된 실행 파일 (예: `document.pdf.exe`) | 휴리스틱 + YARA |
| BadUSB 페이로드 | HID 에뮬레이션 공격을 대상으로 하는 스크립트 | 파일 분석 |
| 랜섬웨어 캐리어 | 복사 시 활성화되는 암호화된 페이로드 | 해시 + YARA |
| 데이터 유출 도구 | 데이터를 수집하고 추출하도록 설계된 유틸리티 | 휴리스틱 분석 |

### 실시간 모니터링과의 통합

`sd monitor` 데몬과 USB 스캔을 결합하여 USB 장치가 연결될 때 자동으로 스캔할 수 있습니다:

```bash
sd monitor --watch-usb /home /tmp
```

이것은 실시간 파일 모니터를 시작하고 USB 자동 스캔 기능을 추가합니다. udev를 통해 새 USB 장치가 탐지되면 자동으로 스캔됩니다.

::: tip 키오스크 모드
공공 터미널이나 공유 워크스테이션의 경우 `--watch-usb`와 `--auto-quarantine`을 결합하여 사용자 개입 없이 USB 장치의 위협을 자동으로 무력화합니다.
:::

### 다음 단계

- [파일 및 디렉토리 스캔](#file-scan) -- `sd scan`의 전체 레퍼런스
- [메모리 스캔](#memory-scan) -- 실행 중인 프로세스 메모리 스캔
- [루트킷 탐지](#rootkit) -- 시스템 레벨 위협 확인
- [탐지 엔진](/ko/sd/detection/) -- 다층 파이프라인 작동 방식
