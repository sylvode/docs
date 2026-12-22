---
title: CLI 명령어 레퍼런스
description: "카테고리별로 정리된 27개의 sd CLI 서브 커맨드 전체 레퍼런스: 전역 옵션과 빠른 사용 예제 포함."
---
# CLI 명령어 레퍼런스

`sd` 커맨드라인 인터페이스는 10개 카테고리로 구성된 27개의 서브 커맨드를 제공합니다. 이 페이지는 빠른 참조 인덱스 역할을 합니다. 각 명령어는 상세 문서 페이지로 연결됩니다.

## 전역 옵션

이 플래그는 모든 서브 커맨드에 전달할 수 있습니다:

| 플래그 | 기본값 | 설명 |
|------|---------|-------------|
| `--log-level <LEVEL>` | `warn` | 로깅 상세도: `trace`, `debug`, `info`, `warn`, `error` |
| `--data-dir <PATH>` | `~/.sd` | 시그니처, 격리, 설정, 플러그인을 위한 기본 데이터 디렉토리 |
| `--help` | -- | 모든 명령어 또는 서브 커맨드에 대한 도움말 표시 |
| `--version` | -- | 엔진 버전 표시 |

```bash
# 디버그 로깅 활성화
sd --log-level debug scan /tmp

# 사용자 정의 데이터 디렉토리 사용
sd --data-dir /opt/sd scan /home
```

## 스캔

온디맨드 파일 및 시스템 스캐닝을 위한 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd scan <PATH>` | 파일 또는 디렉토리에서 위협 스캔 |
| `sd scan-memory` | 실행 중인 프로세스 메모리 스캔 (Linux 전용, root 필요) |
| `sd scan-usb [DEVICE]` | USB/이동식 장치 스캔 |
| `sd check-rootkit` | 루트킷 지표 확인 (Linux 전용) |

```bash
# 자동 격리로 디렉토리 재귀 스캔
sd scan /home --auto-quarantine

# 자동화를 위한 JSON 출력으로 스캔
sd scan /tmp --json

# 4개 스레드와 HTML 보고서로 스캔
sd scan /var --threads 4 --report /tmp/report.html

# 패턴 제외
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# 스캔 및 자동 수정 (프로세스 종료, 격리, 지속성 정리)
sd scan /tmp --remediate

# 프로세스 메모리 스캔
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# USB 장치 스캔
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# 루트킷 확인
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## 실시간 모니터링

지속적인 파일 시스템 모니터링 및 백그라운드 데몬 운영을 위한 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd monitor <PATHS...>` | 실시간 파일 시스템 모니터링 시작 |
| `sd daemon [PATHS...]` | 모니터링 및 자동 업데이트와 함께 백그라운드 데몬으로 실행 |

```bash
# /home과 /tmp의 변경 사항 모니터링
sd monitor /home /tmp

# 블록 모드로 모니터링 (fanotify, root 필요)
sudo sd monitor /home --block

# 기본 경로로 데몬 실행 (/home, /tmp)
sd daemon

# 사용자 정의 업데이트 간격으로 데몬 실행 (2시간마다)
sd daemon /home /tmp /var --update-hours 2
```

## 격리 관리

AES-256-GCM 암호화된 격리 저장소 관리를 위한 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd quarantine list` | 모든 격리된 파일 목록 조회 |
| `sd quarantine restore <ID>` | 격리된 파일을 원래 위치로 복원 |
| `sd quarantine delete <ID>` | 격리된 파일 영구 삭제 |
| `sd quarantine delete-all` | 모든 격리된 파일 영구 삭제 |
| `sd quarantine stats` | 격리 저장소 통계 표시 |

```bash
# 격리된 파일 목록 조회
sd quarantine list

# 파일 복원 (ID의 처음 8자 사용)
sd quarantine restore a1b2c3d4

# 대체 경로로 복원
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# 특정 항목 삭제
sd quarantine delete a1b2c3d4

# 모든 항목 삭제 (확인 프롬프트 포함)
sd quarantine delete-all

# 확인 없이 모두 삭제
sd quarantine delete-all --yes

# 격리 통계 보기
sd quarantine stats
```

## 시그니처 관리

위협 시그니처 업데이트 및 가져오기 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd update` | 시그니처 데이터베이스 업데이트 확인 및 적용 |
| `sd import <FILE>` | 블록리스트 파일에서 해시 시그니처 가져오기 |
| `sd import-clamav <FILES...>` | ClamAV 시그니처 파일 가져오기 (.cvd, .hdb, .hsb) |
| `sd info` | 엔진 버전, 시그니처 상태, 시스템 정보 표시 |

```bash
# 시그니처 업데이트
sd update

# 다운로드 없이 업데이트 확인
sd update --check-only

# 강제 재다운로드
sd update --force

# 사용자 정의 해시 파일 가져오기
sd import /path/to/hashes.txt

# ClamAV 시그니처 가져오기
sd import-clamav main.cvd daily.cvd

# 엔진 정보 표시
sd info
```

## 설정

엔진 설정 및 수정 정책 관리 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd config show` | 현재 설정 표시 |
| `sd config set <KEY> <VALUE>` | 설정 값 지정 |
| `sd config reset` | 설정을 기본값으로 초기화 |
| `sd policy show` | 수정 정책 표시 |
| `sd policy set <KEY> <VALUE>` | 수정 정책 값 지정 |
| `sd policy reset` | 수정 정책을 기본값으로 초기화 |

```bash
# 설정 표시
sd config show

# 스캔 스레드 설정
sd config set scan.threads 8

# 기본값으로 초기화
sd config reset

# 수정 정책 표시
sd policy show
```

자세한 내용은 [설정 개요](/ko/sd/configuration/)와 [설정 레퍼런스](/ko/sd/configuration/#reference)를 참조하세요.

## 예약 스캔

systemd 타이머 또는 cron을 통한 주기적 예약 스캔 관리 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd schedule add <PATH>` | 반복 예약 스캔 등록 |
| `sd schedule remove` | 예약 스캔 제거 |
| `sd schedule status` | 현재 일정 상태 표시 |

```bash
# /home의 주간 스캔 예약
sd schedule add /home --frequency weekly

# 일간 스캔 예약
sd schedule add /var --frequency daily

# 사용 가능한 빈도: hourly, 4h, 12h, daily, weekly
sd schedule add /tmp --frequency 4h

# 일정 제거
sd schedule remove

# 일정 상태 확인
sd schedule status
```

## 알림 및 웹훅

웹훅 및 이메일을 통한 알림 설정 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd webhook list` | 설정된 웹훅 엔드포인트 목록 |
| `sd webhook add <NAME> <URL>` | 웹훅 엔드포인트 추가 |
| `sd webhook remove <NAME>` | 웹훅 엔드포인트 제거 |
| `sd webhook test` | 모든 웹훅으로 테스트 알림 전송 |
| `sd email-alert configure` | SMTP 이메일 알림 설정 |
| `sd email-alert test` | 테스트 알림 이메일 전송 |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | 사용자 정의 알림 이메일 전송 |

```bash
# Slack 웹훅 추가
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# Discord 웹훅 추가
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# 일반 웹훅 추가
sd webhook add my-webhook https://example.com/webhook

# 모든 웹훅 목록 조회
sd webhook list

# 모든 웹훅 테스트
sd webhook test

# 이메일 알림 설정
sd email-alert configure

# 이메일 알림 테스트
sd email-alert test
```

## 네트워크 보호

DNS 레벨 광고 및 악성 도메인 차단 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd adblock enable` | hosts 파일을 통한 광고 차단 보호 활성화 |
| `sd adblock disable` | 광고 차단 보호 비활성화 |
| `sd adblock sync` | 모든 필터 목록 재다운로드 |
| `sd adblock stats` | 광고 차단 엔진 통계 표시 |
| `sd adblock check <URL>` | URL/도메인이 차단되었는지 확인 |
| `sd adblock log` | 최근 차단된 항목 표시 |
| `sd adblock add <NAME> <URL>` | 사용자 정의 필터 목록 추가 |
| `sd adblock remove <NAME>` | 필터 목록 제거 |
| `sd dns-proxy` | 필터링을 사용한 로컬 DNS 프록시 시작 |

```bash
# 광고 차단 활성화
sudo sd adblock enable

# DNS 프록시 시작
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

자세한 내용은 [광고 차단](/ko/sd/network/#adblock)과 [DNS 프록시](/ko/sd/network/#dns-proxy)를 참조하세요.

## 보고

| 명령어 | 설명 |
|---------|-------------|
| `sd report <OUTPUT>` | JSON 스캔 결과에서 HTML 보고서 생성 |

```bash
# JSON 출력으로 스캔한 후 HTML 보고서 생성
sd scan /home --json > results.json
sd report report.html --input results.json

# 또는 --report 플래그 직접 사용
sd scan /home --report /tmp/scan-report.html
```

## 시스템

엔진 유지 관리, 통합, 자체 업데이트 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd status` | 데몬 상태 표시 (실행 중/중지됨, PID, 차단된 위협) |
| `sd install-integration` | 파일 관리자 우클릭 스캔 통합 설치 |
| `sd self-update` | 엔진 바이너리 업데이트 확인 및 적용 |

```bash
# 데몬 상태 확인
sd status

# 데스크톱 통합 설치
sd install-integration

# 엔진 업데이트 확인
sd self-update --check-only

# 엔진 업데이트 적용
sd self-update
```

## 커뮤니티

커뮤니티 위협 인텔리전스 공유 명령어.

| 명령어 | 설명 |
|---------|-------------|
| `sd community status` | 커뮤니티 공유 설정 표시 |
| `sd community enroll` | 이 머신을 커뮤니티 API에 등록 |
| `sd community disable` | 커뮤니티 공유 비활성화 |

```bash
# 등록 상태 확인
sd community status

# 커뮤니티 공유에 등록
sd community enroll

# 공유 비활성화 (자격증명 보존)
sd community disable
```

## 다음 단계

- [빠른 시작 가이드](/ko/sd/getting-started/installation#quickstart)로 5분 안에 스캔 시작
- [설정](/ko/sd/configuration/)으로 엔진 동작 커스터마이징
- 지속적인 보호를 위한 [실시간 모니터링](../realtime/) 설정
- [탐지 엔진](/ko/sd/detection/) 파이프라인에 대해 알아보기

---

## WASM 플러그인 개발 {#plugins}

SD에는 Rust, Go, C, AssemblyScript 등 WebAssembly로 컴파일되는 모든 언어로 작성된 사용자 정의 스캐너로 탐지 엔진을 확장할 수 있는 [Wasmtime](https://wasmtime.dev/) 기반의 플러그인 시스템이 포함되어 있습니다. 플러그인은 설정 가능한 리소스 제한이 있는 샌드박스된 WASM 환경에서 실행됩니다.

### 아키텍처

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # 플러그인 매니페스트
    my_scanner.wasm      # 컴파일된 WASM 모듈
  another-plugin/
    plugin.json
    another_plugin.wasm
```

스캔 엔진이 시작될 때 `PluginRegistry`는 플러그인 디렉토리를 탐색하고, `plugin.json`이 포함된 모든 하위 디렉토리를 로드하고, WASM 모듈을 컴파일하고, 플러그인의 `on_load` 내보내기를 호출합니다. 스캔 중에 현재 파일과 `file_types` 및 `platforms`가 일치하는 각 플러그인이 순서대로 호출됩니다.

#### 실행 흐름

1. **발견** -- `PluginRegistry`가 `~/.sd/plugins/`에서 `plugin.json` 파일을 찾습니다
2. **컴파일** -- Wasmtime이 연료 미터링과 메모리 제한으로 `.wasm` 모듈을 컴파일합니다
3. **초기화** -- `on_load()`가 호출되며, `plugin_name()`과 `plugin_version()`이 읽힙니다
4. **스캔** -- 각 파일에 대해 `scan(ptr, len) -> score`가 파일 데이터와 함께 호출됩니다
5. **보고** -- 플러그인은 `report_finding()`을 호출하여 위협을 등록하거나 0이 아닌 점수를 반환합니다

### 플러그인 매니페스트 (`plugin.json`)

모든 플러그인 디렉토리에는 플러그인과 샌드박스 제약 조건을 설명하는 `plugin.json`이 있어야 합니다:

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### 매니페스트 필드

| 필드 | 유형 | 필수 | 설명 |
|-------|------|----------|-------------|
| `name` | `string` | 예 | 사람이 읽을 수 있는 플러그인 이름 |
| `version` | `string` | 예 | 플러그인의 시맨틱 버전 |
| `author` | `string` | 예 | 플러그인 작성자 또는 조직 |
| `description` | `string` | 예 | 플러그인이 탐지하는 내용의 간단한 설명 |
| `wasm_file` | `string` | 예 | 컴파일된 WASM 모듈의 파일명 (플러그인 디렉토리 기준) |
| `platforms` | `string[]` | 예 | 대상 플랫폼: `"linux"`, `"macos"`, `"windows"` 또는 `"all"` |
| `file_types` | `string[]` | 예 | 검사할 파일 유형: `"pe"`, `"elf"`, `"macho"`, `"pdf"` 또는 `"all"` |
| `min_engine_version` | `string` | 예 | 필요한 최소 SD 엔진 버전 |
| `permissions.network` | `boolean` | 아니오 | 플러그인이 네트워크에 접근할 수 있는지 여부 (기본값: `false`) |
| `permissions.filesystem` | `boolean` | 아니오 | 플러그인이 WASI를 통해 호스트 파일 시스템에 접근할 수 있는지 여부 (기본값: `false`) |
| `permissions.max_memory_mb` | `integer` | 아니오 | MiB 단위의 최대 선형 메모리 (기본값: `64`) |
| `permissions.max_exec_ms` | `integer` | 아니오 | ms 단위의 최대 벽시계 실행 시간 (기본값: `5000`) |

### 필수 WASM 내보내기

WASM 모듈은 다음 함수를 내보내야 합니다:

#### `scan(ptr: i32, len: i32) -> i32`

주요 스캔 진입점입니다. 게스트 메모리의 파일 데이터에 대한 포인터와 길이를 받습니다. 0에서 100까지의 위협 점수를 반환합니다:

- `0` = 깨끗함
- `1-29` = 정보성
- `30-59` = 의심스러움
- `60-100` = 악성

#### `memory`

호스트가 파일 데이터를 쓰고 결과를 읽을 수 있도록 모듈은 선형 메모리를 `memory`로 내보내야 합니다.

### 선택적 WASM 내보내기

| 내보내기 | 서명 | 설명 |
|--------|-----------|-------------|
| `on_load() -> i32` | `() -> i32` | 컴파일 후 한 번 호출됩니다. 성공 시 `0`을 반환합니다. |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | 버퍼에 플러그인 이름을 씁니다. 실제 길이를 반환합니다. |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | 버퍼에 플러그인 버전을 씁니다. 실제 길이를 반환합니다. |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | `size` 바이트의 게스트 메모리를 할당합니다. 포인터를 반환합니다. |

### 플러그인에서 사용 가능한 호스트 함수

호스트는 `"env"` 네임스페이스에서 다음 함수를 제공합니다:

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

위협 발견을 보고합니다. 단일 스캔 중에 여러 번 호출할 수 있습니다.

- `name_ptr` / `name_len` -- 위협 이름 문자열의 포인터와 길이 (예: `"Trojan.Marker"`)
- `score` -- 위협 점수 (0-100, 클램핑)
- `detail_ptr` / `detail_len` -- 세부 문자열의 포인터와 길이

#### `log_message(level, msg_ptr, msg_len)`

엔진의 추적 시스템에 로그 메시지를 씁니다.

- `level` -- `0`=trace, `1`=debug, `2`=info, `3`=warn, `4`=error
- `msg_ptr` / `msg_len` -- 메시지 문자열의 포인터와 길이

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

스캔 중인 파일의 경로를 게스트 버퍼로 읽습니다.

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

탐지된 파일 유형(예: `"pe"`, `"elf"`, `"pdf"`)을 게스트 버퍼로 읽습니다.

### PluginFinding 구조

플러그인이 발견을 보고하면(either via `report_finding()` 또는 0이 아닌 점수를 반환하여) 엔진이 `PluginFinding`을 생성합니다:

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // 플러그인 이름
    pub threat_name: String,   // 예: "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // 자유 형식 세부 문자열
}
```

플러그인이 0이 아닌 점수를 반환하지만 `report_finding()`을 호출하지 않은 경우 엔진이 자동으로 발견을 합성합니다:

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### 개발 워크플로우

#### 1. 플러그인 디렉토리 생성

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. 매니페스트 작성

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. 플러그인 작성 (Rust 예제)

새 Rust 라이브러리 프로젝트 생성:

```bash
cargo new --lib my-scanner
cd my-scanner
```

`Cargo.toml`에 추가:

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

`src/lib.rs` 작성:

```rust
// Host function imports
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // Example: look for a known malicious marker
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. WASM으로 컴파일

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. 플러그인 테스트

```bash
# 마커가 있는 테스트 파일 생성
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# 플러그인 활동을 보기 위해 디버그 로깅으로 스캔
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
`--log-level debug`를 사용하여 연료 소비 및 메모리 사용량을 포함하여 상세한 플러그인 로딩 및 실행 메시지를 확인합니다.
:::

### 샌드박스 보안

플러그인은 다음 제약 조건이 있는 Wasmtime 샌드박스 내에서 실행됩니다:

| 제약 조건 | 적용 방법 |
|-----------|-------------|
| **메모리 제한** | 매니페스트의 `max_memory_mb`; Wasmtime이 선형 메모리 상한 적용 |
| **CPU 제한** | `max_exec_ms`가 연료 단위로 변환됨; 연료가 소진되면 실행 중단 |
| **네트워크** | 기본적으로 비활성화; `permissions.network: true` 필요 |
| **파일 시스템** | 기본적으로 비활성화; `permissions.filesystem: true` 필요 (WASI preopens) |
| **플랫폼 확인** | 일치하지 않는 `platforms`를 가진 플러그인은 로드 시 건너뜀 |
| **파일 유형 필터** | 일치하지 않는 `file_types`를 가진 플러그인은 파일별로 건너뜀 |

::: warning
`network: true` 또는 `filesystem: true`가 있더라도 WASI 샌드박스는 특정 디렉토리 및 엔드포인트에 대한 접근을 제한합니다. 이러한 권한은 포괄적인 접근 권한이 아니라 의도 선언입니다.
:::

### 핫 리로드

`~/.sd/plugins/`에 새 플러그인 디렉토리를 추가하면 레지스트리가 다음 스캔 시 이를 가져옵니다. 데몬의 경우 `sd update`를 호출하거나 데몬을 재시작하여 리로드를 트리거합니다.

### 다음 단계

- 저장소에서 [예제 플러그인](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin) 검토
- 플러그인 발견이 어떻게 집계되는지 이해하기 위해 [탐지 엔진](/ko/sd/detection/) 파이프라인에 대해 알아보기
- 모든 사용 가능한 명령어는 [CLI 레퍼런스](/ko/sd/cli/) 참조

---

## 데스크톱 애플리케이션 (GUI) {#gui}

SD에는 **Tauri 2**(Rust 백엔드)와 **Vue 3**(TypeScript 프론트엔드)로 구축된 크로스 플랫폼 데스크톱 애플리케이션이 포함되어 있습니다. GUI는 명령줄 없이 모든 핵심 엔진 기능에 대한 시각적 인터페이스를 제공합니다.

### 아키텍처

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   System Tray Icon (32x32)                    |
+----------------------------------------------+
```

Tauri 백엔드는 Vue 프론트엔드가 스캔 엔진, 격리 저장소, 시그니처 데이터베이스, adblock 필터 엔진과 상호 작용하기 위해 호출하는 18개의 IPC 명령어를 노출합니다. 모든 무거운 작업(스캔, YARA 매칭, 해시 조회)은 Rust에서 실행되며, 프론트엔드는 렌더링만 담당합니다.

### 기능

#### 실시간 대시보드

대시보드는 한눈에 볼 수 있는 보안 상태를 표시합니다:

- **총 스캔** 수행 횟수
- **발견된 위협** 수
- **격리된 파일** 수
- **마지막 스캔 시간**
- **모니터링 상태** (활성/비활성)
- **스캔 기록 차트** (지난 7일)
- **최근 위협** 목록 (경로, 위협 이름, 심각도 포함)

<!-- Screenshot placeholder: dashboard.png -->

#### 드래그 앤 드롭 스캔

파일이나 폴더를 애플리케이션 창에 드롭하여 즉시 스캔을 시작합니다. 결과는 경로, 위협 수준, 탐지 유형, 위협 이름, 스캔 시간 열이 있는 정렬 가능한 테이블에 표시됩니다.

<!-- Screenshot placeholder: scan-results.png -->

#### 격리 관리

시각적 인터페이스를 통해 격리된 파일을 보고, 복원하고, 삭제합니다:

- ID, 원본 경로, 위협 이름, 날짜, 파일 크기가 있는 정렬 가능한 테이블
- 원래 위치로 한 번 클릭으로 복원
- 한 번 클릭으로 영구 삭제
- 저장소 통계 (총 파일, 총 크기, 가장 오래된/최신 항목)

#### 설정 편집기

양식 기반 인터페이스를 통해 모든 엔진 설정을 편집합니다. 변경 사항은 `~/.sd/config.json`에 저장되며 다음 스캔 시 적용됩니다.

#### 시그니처 업데이트

GUI에서 시그니처 데이터베이스 업데이트를 트리거합니다. 백엔드가 최신 매니페스트를 다운로드하고, SHA-256 무결성을 검증하고, 업데이트를 설치합니다. 엔진은 새 시그니처로 자동으로 재초기화됩니다.

#### Adblock 패널

광고 및 악성 도메인 차단 관리:

- adblock 보호 활성화/비활성화
- 필터 목록 동기화
- 개별 도메인 확인
- 차단 로그 보기 (최근 50개 항목)
- 목록 설정 및 통계 보기

#### 시스템 트레이

SD는 시스템 트레이에 영구 아이콘과 함께 상주하며 빠른 접근을 제공합니다:

- 메인 창 열기
- 실시간 모니터링 시작/중지
- 데몬 상태 확인
- 빠른 스캔 트리거
- 애플리케이션 종료

::: tip
시스템 트레이 아이콘은 32x32 픽셀로 설정됩니다. 고DPI 디스플레이에서 Tauri는 자동으로 `128x128@2x.png` 변형을 사용합니다.
:::

### 소스에서 빌드

#### 필수 조건

- **Rust** 1.85.0 이상
- **Node.js** 18+ (npm 포함)
- **시스템 종속성** (Linux):

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### 개발 모드

핫 리로드로 프론트엔드 개발 서버와 Tauri 백엔드를 함께 실행합니다:

```bash
cd gui
npm install
npm run tauri dev
```

이는 다음을 시작합니다:
- `http://localhost:1420`에서 Vite 개발 서버
- 개발 URL을 로드하는 Tauri 백엔드

#### 프로덕션 빌드

배포 가능한 애플리케이션 번들 빌드:

```bash
cd gui
npm install
npm run tauri build
```

빌드 출력은 플랫폼에 따라 다릅니다:

| 플랫폼 | 출력 |
|----------|--------|
| Linux | `src-tauri/target/release/bundle/`에 `.deb`, `.AppImage`, `.rpm` |
| macOS | `src-tauri/target/release/bundle/`에 `.dmg`, `.app` |
| Windows | `src-tauri\target\release\bundle\`에 `.msi`, `.exe` |

### 애플리케이션 설정

Tauri 앱은 `gui/src-tauri/tauri.conf.json`을 통해 설정됩니다:

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### IPC 명령어

백엔드는 다음 Tauri 명령어를 프론트엔드에 노출합니다:

| 명령어 | 설명 |
|---------|-------------|
| `scan_path` | 파일 또는 디렉토리 스캔, 결과 반환 |
| `scan_directory` | 디렉토리를 재귀적으로 스캔 |
| `start_monitor` | 실시간 모니터링 검증 및 시작 |
| `stop_monitor` | 모니터링 데몬 중지 |
| `get_quarantine_list` | 모든 격리 항목 나열 |
| `restore_quarantine` | ID로 격리된 파일 복원 |
| `delete_quarantine` | ID로 격리 항목 삭제 |
| `get_config` | 현재 스캔 설정 읽기 |
| `save_config` | 스캔 설정을 디스크에 저장 |
| `get_engine_info` | 엔진 버전, 시그니처 수, YARA 규칙 가져오기 |
| `update_signatures` | 최신 시그니처 다운로드 및 설치 |
| `get_alert_history` | 감사 로그에서 알림 기록 읽기 |
| `get_dashboard_stats` | 대시보드 통계 집계 |
| `get_adblock_stats` | adblock 상태 및 규칙 수 가져오기 |
| `adblock_enable` | hosts 파일 광고 차단 활성화 |
| `adblock_disable` | hosts 파일 광고 차단 비활성화 |
| `adblock_sync` | 필터 목록 재다운로드 |
| `adblock_check` | 도메인이 차단되는지 확인 |
| `get_adblock_log` | 최근 차단 로그 항목 읽기 |

### 데이터 디렉토리

GUI는 CLI와 동일한 `~/.sd/` 데이터 디렉토리를 사용합니다. GUI에서 만든 설정 변경은 `sd` 명령어에서 볼 수 있으며 그 반대도 마찬가지입니다.

::: warning
GUI와 CLI는 동일한 스캔 엔진 상태를 공유합니다. 데몬이 `sd daemon`을 통해 실행 중인 경우 GUI의 "모니터 시작" 버튼은 준비 상태를 검증하지만 실제 모니터링은 데몬 프로세스에서 처리됩니다. 동일한 파일에서 GUI 스캐너와 데몬 스캐너를 동시에 실행하지 마세요.
:::

### 기술 스택

| 컴포넌트 | 기술 |
|-----------|-----------|
| 백엔드 | Tauri 2, Rust |
| 프론트엔드 | Vue 3, TypeScript, Vite 6 |
| IPC | Tauri 명령어 프로토콜 |
| 트레이 | Tauri 트레이 플러그인 |
| 번들러 | Tauri 번들러 (deb/AppImage/dmg/msi) |
| API 바인딩 | `@tauri-apps/api` v2 |

### 다음 단계

- [설치 가이드](/ko/sd/getting-started/installation)를 따라 SD 설치
- 스크립팅 및 자동화를 위해 [CLI](/ko/sd/cli/)에 대해 알아보기
- [설정 레퍼런스](/ko/sd/configuration/#reference)를 통해 엔진 설정
- [WASM 플러그인](#plugins)으로 탐지 확장
