---
title: 설치
description: 설치 스크립트, Cargo, 소스 빌드 또는 Docker를 사용하여 Linux, macOS 또는 Windows WSL2에 SD를 설치합니다.
---
# 설치

SD는 네 가지 설치 방법을 지원합니다. 워크플로우에 가장 적합한 방법을 선택하세요.

::: tip 권장 방법
**설치 스크립트**가 가장 빠른 시작 방법입니다. 플랫폼을 자동으로 감지하고 올바른 바이너리를 다운로드하여 PATH에 설치합니다.
:::

## 필수 요건

| 요건 | 최소 | 비고 |
|-------------|---------|-------|
| 운영 체제 | Linux (x86_64, aarch64), macOS (12+), Windows (WSL2) | 네이티브 Windows는 지원되지 않음 |
| 디스크 공간 | 200 MB | ~50 MB 바이너리 + ~150 MB 시그니처 데이터베이스 |
| RAM | 512 MB | 대용량 디렉토리 스캔에는 2 GB 이상 권장 |
| Rust (소스 빌드 전용) | 1.98 | 스크립트 또는 Docker 설치에는 필요 없음 |
| Git (소스 빌드 전용) | 2.30+ | 저장소 클론용 |
| Docker (Docker 전용) | 20.10+ | 또는 Podman 3.0+ |

## 방법 1: 설치 스크립트 (권장)

설치 스크립트는 플랫폼에 맞는 최신 릴리스 바이너리를 다운로드하여 `/usr/local/bin`에 설치합니다.

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

특정 버전을 설치하려면:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

스크립트는 다음 환경 변수를 지원합니다:

| 변수 | 기본값 | 설명 |
|----------|---------|-------------|
| `INSTALL_DIR` | `/usr/local/bin` | 사용자 정의 설치 디렉토리 |
| `VERSION` | `latest` | 특정 릴리스 버전 |
| `ARCH` | 자동 감지 | 아키텍처 재정의 (`x86_64`, `aarch64`) |

## 방법 2: Cargo 설치

Rust가 설치된 경우 crates.io에서 직접 설치할 수 있습니다:

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

이 방법은 소스에서 컴파일하여 `~/.cargo/bin/`에 `sd` 바이너리를 설치합니다.

::: warning 빌드 의존성
Cargo 설치는 네이티브 의존성을 컴파일합니다. Debian/Ubuntu에서는 다음이 필요할 수 있습니다:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
macOS에서는 Xcode 커맨드 라인 도구가 필요합니다:
```bash
xcode-select --install
```
:::

## 방법 3: 소스에서 빌드

저장소를 클론하고 릴리스 모드로 빌드합니다:

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

바이너리는 `target/release/sd`에 위치합니다. PATH에 복사합니다:

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### 빌드 옵션

| 기능 플래그 | 기본값 | 설명 |
|-------------|---------|-------------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

ML 추론 지원으로 빌드하려면:

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

데스크톱 GUI를 빌드하려면:

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## 방법 4: Docker

공식 Docker 이미지를 가져옵니다:

```bash
docker pull ghcr.io/sylvode/sd:latest
```

대상 디렉토리를 마운트하여 스캔을 실행합니다:

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

실시간 모니터링을 위해 데몬으로 실행합니다:

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
자동 시그니처 업데이트가 포함된 프로덕션 배포를 위해 저장소 루트에 `docker-compose.yml`이 있습니다.
:::

## 플랫폼별 참고 사항

### Linux

SD는 모든 최신 Linux 배포판에서 작동합니다. 실시간 모니터링에는 `inotify` 서브시스템이 사용됩니다. 대규모 디렉토리 트리의 경우 감시 한도를 높여야 할 수 있습니다:

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

루트킷 탐지 및 메모리 스캐닝에는 루트 권한이 필요합니다.

### macOS

SD는 macOS에서 실시간 모니터링에 FSEvents를 사용합니다. Apple Silicon(aarch64)과 Intel(x86_64) 모두 지원됩니다. 설치 스크립트가 아키텍처를 자동으로 감지합니다.

::: warning macOS Gatekeeper
macOS가 바이너리를 차단하는 경우 격리 속성을 제거합니다:
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows (WSL2)

SD는 Linux 바이너리를 사용하여 WSL2 내에서 실행됩니다. 먼저 Linux 배포판과 함께 WSL2를 설치한 다음 Linux 설치 단계를 따릅니다. 네이티브 Windows 지원은 향후 릴리스에서 계획되어 있습니다.

## 설치 확인

설치 후 `sd`가 작동하는지 확인합니다:

```bash
sd --version
```

예상 출력:

```
sd 0.3.0
```

시그니처 데이터베이스를 포함한 전체 시스템 상태를 확인합니다:

```bash
sd info
```

설치된 버전, 시그니처 수, YARA 규칙 수, 데이터베이스 경로가 표시됩니다.

## 제거

### 스크립트 / Cargo 설치

```bash
# 바이너리 제거
sudo rm /usr/local/bin/sd
# 또는 Cargo로 설치한 경우
rm -f ~/.local/bin/sd

# 시그니처 데이터베이스 및 설정 제거
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## 다음 단계

- [빠른 시작](#quickstart) -- 5분 안에 스캔 시작
- [파일 및 디렉토리 스캔](/ko/sd/scanning/#file-scan) -- `sd scan` 명령어 전체 레퍼런스
- [탐지 엔진 개요](/ko/sd/detection/) -- 다층 파이프라인 이해

---

## 빠른 시작 {#quickstart}

이 가이드는 5분 이내에 첫 번째 악성코드 스캔을 완료하도록 안내합니다. 완료 후 SD가 설치되고, 시그니처가 업데이트되며, 실시간 모니터링이 실행됩니다.

::: tip 필수 요건
`curl`이 설치된 Linux 또는 macOS 시스템이 필요합니다. 다른 방법 및 플랫폼 세부 정보는 [설치 가이드](/ko/sd/getting-started/installation)를 참조하세요.
:::

### 1단계: SD 설치

설치 스크립트로 최신 릴리스를 다운로드하고 설치합니다:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

설치를 확인합니다:

```bash
sd --version
```

다음과 같은 출력이 표시되어야 합니다:

```
sd 0.3.0
```

### 2단계: 시그니처 데이터베이스 업데이트

SD에는 내장 블록리스트가 포함되어 있지만 완전한 보호를 위해 최신 위협 인텔리전스를 다운로드해야 합니다. `update` 명령어는 설정된 모든 소스에서 해시 시그니처와 YARA 규칙을 가져옵니다:

```bash
sd update
```

예상 출력:

```
[INFO] 해시 시그니처 업데이트 중...
[INFO]   MalwareBazaar: 12,847개 해시 (최근 48시간)
[INFO]   URLhaus: 8,234개 해시
[INFO]   Feodo Tracker: 1,456개 해시
[INFO]   ThreatFox: 5,891개 해시
[INFO] YARA 규칙 업데이트 중...
[INFO]   내장 규칙: 64개
[INFO]   Yara-Rules/rules: 12,400개
[INFO]   Neo23x0/signature-base: 8,200개
[INFO]   ReversingLabs: 9,500개
[INFO]   ESET IOC: 3,800개
[INFO]   InQuest: 4,836개
[INFO] 시그니처 데이터베이스가 성공적으로 업데이트되었습니다.
[INFO] 합계: 28,428개 해시, 38,800개 YARA 규칙
```

::: tip 전체 업데이트
VirusShare 데이터베이스(20M+ MD5 해시)를 포함하려면 다음을 실행하세요:
```bash
sd update --full
```
시간이 더 걸리지만 최대 해시 커버리지를 제공합니다.
:::

### 3단계: 파일 또는 디렉토리 스캔

단일 의심스러운 파일을 스캔합니다:

```bash
sd scan /path/to/suspicious_file
```

전체 디렉토리를 재귀적으로 스캔합니다:

```bash
sd scan /home --recursive
```

깨끗한 디렉토리의 예상 출력:

```
SD 스캔 보고서
==================
스캔된 파일: 1,847개
위협: 0개
상태:  CLEAN

소요 시간: 2.3s
```

위협이 발견된 경우의 예상 출력:

```
SD 스캔 보고서
==================
스캔된 파일: 1,847개
위협: 2개

  [MALICIOUS] /home/user/downloads/invoice.exe
    매치: SHA-256 해시 (MalwareBazaar)
    패밀리: Emotet
    조치: 없음 (격리하려면 --auto-quarantine 사용)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    매치: 휴리스틱 분석
    점수: 45/100
    발견: 높은 엔트로피 (7.8), UPX 패킹됨
    조치: 없음

소요 시간: 3.1s
```

### 4단계: 결과 검토 및 조치

자동화 또는 로그 수집에 적합한 상세 JSON 보고서:

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

스캔 중 탐지된 위협을 자동으로 격리하려면:

```bash
sd scan /home --recursive --auto-quarantine
```

격리된 파일은 안전하고 암호화된 디렉토리로 이동됩니다. 목록을 확인하고 복원할 수 있습니다:

```bash
# 격리된 파일 목록 조회
sd quarantine list

# 격리 ID로 파일 복원
sd quarantine restore QR-20260321-001
```

::: warning 격리
격리된 파일은 암호화되어 실수로 실행될 수 없습니다. 파일이 오탐지임을 확인한 경우에만 `sd quarantine restore`를 사용하세요.
:::

### 5단계: 실시간 모니터링 활성화

새로 생성되거나 수정된 파일을 감시하는 실시간 모니터를 시작합니다:

```bash
sd monitor /home /tmp /var/www
```

모니터는 포그라운드에서 실행되며 파일이 생성되거나 변경될 때 스캔합니다:

```
[INFO] 3개 디렉토리 모니터링 중...
[INFO] 중지하려면 Ctrl+C를 누르세요.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

백그라운드 서비스로 모니터를 실행하려면:

```bash
# systemd 서비스 설치 및 시작
sd service install
sd service start

# 서비스 상태 확인
sd service status
```

### 현재 상태

이 단계를 완료하면 시스템에 다음이 설치됩니다:

| 구성 요소 | 상태 |
|-----------|--------|
| `sd` 바이너리 | PATH에 설치됨 |
| 해시 데이터베이스 | LMDB에 28,000개 이상의 SHA-256/MD5 해시 |
| YARA 규칙 | 8개 소스의 38,800개 이상의 규칙 |
| 실시간 모니터 | 지정된 디렉토리 감시 중 |

### 다음 단계

- [파일 및 디렉토리 스캔](/ko/sd/scanning/#file-scan) -- 스레드, 제외, 크기 제한을 포함한 모든 `sd scan` 옵션 탐색
- [메모리 스캔](/ko/sd/scanning/#memory-scan) -- 메모리 내 위협에 대한 실행 중인 프로세스 메모리 스캔
- [루트킷 탐지](/ko/sd/scanning/#rootkit) -- 커널 및 사용자 공간 루트킷 확인
- [탐지 엔진](/ko/sd/detection/) -- 다층 파이프라인 작동 방식 이해
- [YARA 규칙](/ko/sd/detection/#yara-rules) -- 규칙 소스 및 사용자 정의 규칙에 대해 알아보기
