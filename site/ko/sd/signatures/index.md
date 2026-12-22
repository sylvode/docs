---
title: 위협 인텔리전스 개요
description: "해시 시그니처, YARA 규칙, IOC 피드, ClamAV 통합을 포함한 SD 시그니처 데이터베이스 아키텍처."
---
# 위협 인텔리전스 개요

SD는 여러 오픈소스 및 커뮤니티 소스의 위협 인텔리전스를 통합 로컬 데이터베이스로 집계합니다. 이 다층적 접근 방식은 알려진 악성코드 해시에서 행동 패턴 규칙, 네트워크 침해 지표까지 광범위한 커버리지를 보장합니다.

## 시그니처 범주

SD는 위협 인텔리전스를 네 가지 범주로 구성합니다:

| 범주 | 소스 | 수량 | 조회 속도 | 저장 용량 |
|----------|---------|-------|-------------|---------|
| **해시 시그니처** | 7개 소스 | 수백만 개의 SHA-256/MD5 | LMDB를 통한 O(1) | ~500 MB |
| **YARA 규칙** | 8개 소스 | 38,800개 이상의 규칙 | 패턴 매칭 | ~15 MB |
| **IOC 피드** | 5개 소스 | 585,000개 이상의 지표 | Trie / 해시 맵 | ~25 MB |
| **ClamAV 데이터베이스** | 1개 소스 | 11,000,000개 이상의 시그니처 | ClamAV 엔진 | ~300 MB |

### 해시 시그니처

가장 빠른 탐지 레이어입니다. 각 파일은 스캔 시 해시되어 알려진 악성 파일 해시가 포함된 로컬 LMDB 데이터베이스와 대조됩니다:

- **abuse.ch MalwareBazaar** -- 최신 악성코드 샘플의 SHA-256 해시 (48시간 롤링 창)
- **abuse.ch URLhaus** -- 악성 URL을 통해 배포된 파일의 SHA-256 해시
- **abuse.ch Feodo Tracker** -- 뱅킹 트로이목마 SHA-256 해시 (Emotet, Dridex, TrickBot)
- **abuse.ch ThreatFox** -- 커뮤니티 제출의 SHA-256 IOC
- **abuse.ch SSL Blacklist** -- 악성 SSL 인증서의 SHA-1 지문
- **VirusShare** -- 2,000만개 이상의 MD5 해시 (`--full` 업데이트로 사용 가능)
- **내장 차단 목록** -- EICAR 테스트 파일, WannaCry, NotPetya, Emotet의 하드코딩된 해시

### YARA 규칙

정확한 해시가 아닌 코드 패턴, 문자열, 구조로 악성코드를 식별하는 패턴 매칭 규칙입니다. 이를 통해 악성코드의 변종과 계열을 탐지합니다:

- **내장 규칙** -- 랜섬웨어, 트로이목마, 백도어, 루트킷, 마이너, 웹셸에 대한 64개의 선별된 규칙
- **Yara-Rules/rules** -- Emotet, TrickBot, CobaltStrike, Mirai, LockBit에 대한 커뮤니티 유지 규칙
- **Neo23x0/signature-base** -- APT29, Lazarus, 암호화폐 채굴, 웹셸을 위한 고품질 규칙
- **ReversingLabs YARA** -- 트로이목마, 랜섬웨어, 백도어를 위한 상업급 오픈소스 규칙
- **ESET IOC** -- Turla, Interception 및 기타 고급 위협에 대한 APT 추적 규칙
- **InQuest** -- 악성 문서(OLE, DDE 익스플로잇)를 위한 전문 규칙
- **Elastic Security** -- Elastic의 위협 연구팀의 탐지 규칙
- **Google GCTI** -- Google Cloud Threat Intelligence의 YARA 규칙

### IOC 피드

알려진 악성 인프라에 대한 연결을 탐지하기 위한 네트워크 침해 지표:

- **IPsum** -- 집계된 악성 IP 평판 목록 (다중 소스 점수)
- **FireHOL** -- 여러 위협 레벨의 선별된 IP 차단 목록
- **Emerging Threats** -- IP/도메인 IOC로 변환된 Suricata/Snort 규칙
- **SANS ISC** -- Internet Storm Center의 일일 의심스러운 IP 피드
- **URLhaus** -- 피싱, 악성코드 배포를 위한 활성 악성 URL

### ClamAV 데이터베이스

가장 큰 오픈소스 시그니처 세트를 제공하는 ClamAV 바이러스 데이터베이스와의 선택적 통합:

- **main.cvd** -- 핵심 바이러스 시그니처
- **daily.cvd** -- 매일 업데이트되는 시그니처
- **bytecode.cvd** -- 바이트코드 탐지 시그니처

## 데이터 디렉토리 구조

모든 시그니처 데이터는 `~/.sd/signatures/` 하에 저장됩니다:

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOC
    virusshare.lmdb           # VirusShare MD5 (--full 전용)
    custom.lmdb               # 사용자 가져온 해시
  yara/
    builtin/                  # 내장 규칙 (바이너리와 함께 제공)
    community/                # 다운로드된 커뮤니티 규칙
    custom/                   # 사용자 작성 사용자 정의 규칙
    compiled.yarc             # 사전 컴파일된 규칙 캐시
  ioc/
    ipsum.dat                 # IPsum IP 평판
    firehol.dat               # FireHOL 차단 목록
    et_compromised.dat        # Emerging Threats IP
    sans_isc.dat              # SANS ISC 의심스러운 IP
    urlhaus_urls.dat          # URLhaus 악성 URL
  clamav/
    main.cvd                  # ClamAV 주요 시그니처
    daily.cvd                 # ClamAV 일일 업데이트
    bytecode.cvd              # ClamAV 바이트코드 시그니처
  metadata.json               # 업데이트 타임스탬프 및 버전 정보
```

::: tip
`sd info`를 사용하여 소스 수, 마지막 업데이트 시간, 디스크 사용량을 포함한 모든 시그니처 데이터베이스의 현재 상태를 확인합니다.
:::

## 시그니처 상태 조회

```bash
sd info
```

```
SD 시그니처 데이터베이스
  해시 시그니처:      1,247,832개 항목 (7개 소스)
  YARA 규칙:         38,847개 규칙 (8개 소스, 64개 내장)
  IOC 지표:          585,221개 항목 (5개 소스)
  ClamAV 시그니처:   설치되지 않음
  마지막 업데이트:    2026-03-21 08:00:12 UTC
  데이터베이스 버전:  2026.0321.1
  디스크 사용량:      542 MB
```

## 다음 단계

- [시그니처 업데이트](#update) -- 데이터베이스를 최신 상태로 유지
- [시그니처 소스](#sources) -- 각 소스에 대한 상세 정보
- [해시 가져오기](#import) -- 자체 해시 차단 목록 추가
- [사용자 정의 YARA 규칙](#custom-rules) -- 사용자 정의 규칙 작성 및 배포

---

## 시그니처 업데이트 {#update}

`sd update` 명령어는 설정된 모든 소스에서 최신 위협 시그니처를 다운로드합니다. 정기적인 업데이트는 매우 중요합니다 -- 새로운 악성코드 샘플이 매 분마다 나타나며, 오래된 시그니처 데이터베이스는 보호에 허점을 남깁니다.

### 사용법

```bash
sd update [OPTIONS]
```

### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--check-only` | | `false` | 다운로드 없이 사용 가능한 업데이트 확인 |
| `--force` | `-f` | `false` | 캐시를 무시하고 모든 시그니처 강제 재다운로드 |
| `--source` | `-s` | 전체 | 특정 소스 범주만 업데이트: `hashes`, `yara`, `ioc`, `clamav` |
| `--full` | | `false` | 대용량 데이터셋 포함 (VirusShare 2,000만개 이상 MD5 해시) |
| `--server-url` | | 공식 | 사용자 정의 업데이트 서버 URL |
| `--no-verify` | | `false` | Ed25519 시그니처 검증 건너뜀 (권장하지 않음) |
| `--timeout` | `-t` | `300` | 소스별 다운로드 타임아웃 (초) |
| `--parallel` | `-p` | `4` | 병렬 다운로드 수 |
| `--quiet` | `-q` | `false` | 진행 출력 억제 |

### 업데이트 작동 방식

#### 업데이트 흐름

```
sd update
  1. 업데이트 서버에서 metadata.json 가져오기
  2. 로컬 버전과 원격 버전 비교
  3. 각 오래된 소스에 대해:
     a. 증분 diff 다운로드 (diff를 사용할 수 없으면 전체 파일)
     b. Ed25519 시그니처 검증
     c. 로컬 데이터베이스에 적용
  4. YARA 규칙 재컴파일
  5. 로컬 metadata.json 업데이트
```

#### 증분 업데이트

SD는 대역폭을 최소화하기 위해 증분 업데이트를 사용합니다:

| 소스 유형 | 업데이트 방법 | 일반 크기 |
|-------------|--------------|-------------|
| 해시 데이터베이스 | 델타 diff (추가 + 제거) | 50-200 KB |
| YARA 규칙 | Git 스타일 패치 | 10-50 KB |
| IOC 피드 | 전체 교체 (소형 파일) | 1-5 MB |
| ClamAV | cdiff 증분 업데이트 | 100-500 KB |

증분 업데이트를 사용할 수 없을 때(최초 설치, 손상 또는 `--force`), 전체 데이터베이스가 다운로드됩니다.

#### Ed25519 시그니처 검증

모든 다운로드된 파일은 적용되기 전에 Ed25519 시그니처에 대해 검증됩니다. 이는 다음을 방지합니다:

- **변조** -- 수정된 파일이 거부됩니다
- **손상** -- 불완전한 다운로드가 감지됩니다
- **재생 공격** -- 오래된 시그니처를 재생할 수 없습니다 (타임스탬프 검증)

서명 공개 키는 컴파일 시 `sd` 바이너리에 임베드됩니다.

::: warning
프로덕션에서 `--no-verify`를 사용하지 마세요. 시그니처 검증은 손상된 업데이트 서버 또는 중간자 공격을 통한 공급망 공격을 방지하기 위해 존재합니다.
:::

### 업데이트 확인

다운로드 없이 사용 가능한 업데이트를 확인하려면:

```bash
sd update --check-only
```

```
업데이트 확인 중...
  MalwareBazaar:    업데이트 사용 가능 (v2026.0321.2, +847개 해시)
  URLhaus:          최신 상태 (v2026.0321.1)
  Feodo Tracker:    업데이트 사용 가능 (v2026.0321.3, +12개 해시)
  ThreatFox:        최신 상태 (v2026.0321.1)
  YARA Community:   업데이트 사용 가능 (v2026.0320.1, +3개 규칙)
  IOC Feeds:        업데이트 사용 가능 (v2026.0321.1, +1,204개 지표)
  ClamAV:           설정되지 않음

3개 소스에 업데이트가 있습니다.
다운로드하려면 'sd update'를 실행하세요.
```

### 사용자 정의 업데이트 서버

에어갭 환경이나 비공개 미러를 운영하는 조직의 경우:

```bash
sd update --server-url https://signatures.internal.corp/sd
```

`config.toml`에서 서버를 영구적으로 설정합니다:

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
`sd-mirror` 도구를 사용하여 로컬 시그니처 미러를 설정합니다. 자세한 내용은 [자체 호스팅 가이드](https://github.com/Sylvode/sd-signatures)를 참조하세요.
:::

### 셸 스크립트 대안

`sd`가 설치되지 않은 시스템의 경우 번들된 셸 스크립트를 사용합니다:

```bash
# 표준 업데이트 (해시 + YARA)
./tools/update-signatures.sh

# VirusShare를 포함한 전체 업데이트
./tools/update-signatures.sh --full

# 해시만 업데이트
./tools/update-signatures.sh --source hashes

# YARA 규칙만 업데이트
./tools/update-signatures.sh --source yara
```

### 예제

```bash
# 표준 업데이트
sd update

# 모든 것의 전체 재다운로드 강제
sd update --force

# YARA 규칙만 업데이트
sd update --source yara

# VirusShare를 포함한 전체 업데이트 (대용량 다운로드)
sd update --full

# cron 작업을 위한 조용한 모드
sd update --quiet

# 먼저 사용 가능한 것 확인
sd update --check-only

# 증가된 병렬 처리로 사용자 정의 서버 사용
sd update --server-url https://mirror.example.com --parallel 8
```

### 업데이트 자동화

#### sd daemon 사용

데몬이 자동으로 업데이트를 처리합니다. 간격을 설정합니다:

```bash
sd daemon start --update-hours 4
```

#### cron 사용

```bash
# 6시간마다 시그니처 업데이트
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### systemd 타이머 사용

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### 다음 단계

- [시그니처 소스](#sources) -- 각 위협 인텔리전스 소스에 대한 세부 정보
- [해시 가져오기](#import) -- 사용자 정의 해시 차단 목록 추가
- [데몬](/ko/sd/realtime/#daemon) -- 자동 백그라운드 업데이트
- [위협 인텔리전스 개요](/ko/sd/signatures/) -- 데이터베이스 아키텍처 개요

---

## 시그니처 소스 {#sources}

SD는 20개 이상의 오픈소스 및 커뮤니티 소스의 위협 인텔리전스를 집계합니다. 이 페이지는 각 소스, 커버리지, 업데이트 빈도 및 데이터 유형에 대한 상세 정보를 제공합니다.

### abuse.ch 소스

abuse.ch 프로젝트는 무료로 사용할 수 있는 고품질 위협 피드를 여러 개 제공합니다:

| 소스 | 데이터 유형 | 내용 | 업데이트 빈도 | 라이선스 |
|--------|-----------|---------|-----------------|---------|
| **MalwareBazaar** | SHA-256 | 전 세계 연구자들이 제출한 악성코드 샘플. 최신 제출의 48시간 롤링 창. | 5분마다 | CC0 |
| **URLhaus** | SHA-256 | 악성코드를 배포하는 URL과 연관된 파일 해시. 드라이브-바이 다운로드, 피싱 페이로드, 익스플로잇 킷 드롭 포함. | 매시간 | CC0 |
| **Feodo Tracker** | SHA-256 | 뱅킹 트로이목마 및 로더: Emotet, Dridex, TrickBot, QakBot, BazarLoader, IcedID. | 5분마다 | CC0 |
| **ThreatFox** | SHA-256 | 여러 악성코드 계열에 걸친 커뮤니티 제출 IOC. 파일 해시, 도메인, IP 포함. | 매시간 | CC0 |
| **SSL Blacklist** | SHA-1 (인증서) | 봇넷 C2 서버에서 사용하는 SSL 인증서의 SHA-1 지문. 네트워크 IOC 매칭에 사용. | 매일 | CC0 |

::: tip
모든 abuse.ch 피드는 등록 또는 API 키 없이 사용할 수 있습니다. SD는 공개 API 엔드포인트에서 직접 다운로드합니다.
:::

### VirusShare

| 필드 | 세부 정보 |
|-------|---------|
| **데이터 유형** | MD5 해시 |
| **수량** | 2,000만개 이상 |
| **내용** | 가장 큰 공개 악성코드 해시 저장소 중 하나. 번호가 매겨진 목록 파일(VirusShare_00000.md5부터 VirusShare_00500+.md5)로 구성된 MD5 해시 포함. |
| **업데이트 빈도** | 새 목록 파일이 주기적으로 추가됨 |
| **접근** | 무료 (다운로드 크기로 인해 `--full` 플래그 필요) |
| **라이선스** | 비상업적 사용에 무료 |

::: warning
전체 VirusShare 다운로드는 약 500 MB이며 가져오는 데 상당한 시간이 걸립니다. 포함하려면 `sd update --full`을 사용하거나, VirusShare 없이 표준 업데이트를 위해 `sd update`를 사용하세요.
:::

### YARA 규칙 소스

| 소스 | 규칙 수 | 초점 영역 | 품질 |
|--------|-----------|------------|---------|
| **내장 규칙** | 64 | Linux, macOS, Windows에서의 랜섬웨어, 트로이목마, 백도어, 루트킷, 마이너, 웹셸 | SD 팀이 선별 |
| **Yara-Rules/rules** | 커뮤니티 | Emotet, TrickBot, CobaltStrike, Mirai, LockBit, APT | 커뮤니티 유지 |
| **Neo23x0/signature-base** | 고용량 | APT29, Lazarus Group, 암호화폐 채굴, 웹셸, 랜섬웨어 계열 | 고품질, Florian Roth |
| **ReversingLabs YARA** | 상업급 | 트로이목마, 랜섬웨어, 백도어, 해킹 도구, 익스플로잇 | 전문급, 오픈소스 |
| **Elastic Security** | 증가 중 | Windows, Linux, macOS 위협을 포함하는 엔드포인트 탐지 규칙 | Elastic 위협 연구팀 |
| **Google GCTI** | 선택적 | Google Cloud Threat Intelligence의 고신뢰도 규칙 | 매우 높은 품질 |
| **ESET IOC** | 선택적 | APT 추적: Turla, Interception, InvisiMole 및 기타 고급 위협 | APT 중심 |
| **InQuest** | 전문화됨 | 악성 문서: OLE 익스플로잇, DDE 주입, 매크로 기반 악성코드 | 문서 특화 |

#### YARA 규칙 범주

결합된 규칙 세트는 다음 악성코드 범주를 포함합니다:

| 범주 | 예제 계열 | 플랫폼 커버리지 |
|----------|-----------------|------------------|
| 랜섬웨어 | WannaCry, LockBit, Conti, REvil, Akira, BlackCat | Windows, Linux |
| 트로이목마 | Emotet, TrickBot, QakBot, Agent Tesla, RedLine | Windows |
| 백도어 | CobaltStrike, Metasploit, ShadowPad, PlugX | 크로스 플랫폼 |
| 루트킷 | Reptile, Diamorphine, Horse Pill | Linux |
| 마이너 | XMRig, CCMiner 변종 | 크로스 플랫폼 |
| 웹셸 | China Chopper, WSO, b374k, c99, r57 | 크로스 플랫폼 |
| APT | APT29, Lazarus, Turla, Sandworm, OceanLotus | 크로스 플랫폼 |
| 익스플로잇 | EternalBlue, PrintNightmare, Log4Shell 페이로드 | 크로스 플랫폼 |
| 해킹 도구 | Mimikatz, Rubeus, BloodHound, Impacket | Windows |
| 문서 | 악성 Office 매크로, PDF 익스플로잇, RTF 익스플로잇 | 크로스 플랫폼 |

### IOC 피드 소스

| 소스 | 지표 유형 | 수량 | 내용 | 업데이트 빈도 |
|--------|---------------|-------|---------|-----------------|
| **IPsum** | IP 주소 | 150,000+ | 50개 이상의 차단 목록에서 집계된 악성 IP 평판. 다중 레벨 점수 (해당 IP를 인용하는 목록 수에 따라 레벨 1-8). | 매일 |
| **FireHOL** | IP 주소 | 200,000+ | 위협 레벨별 선별된 IP 차단 목록 (level1~level4). 높은 레벨일수록 더 엄격한 포함 기준. | 6시간마다 |
| **Emerging Threats** | IP 주소 | 100,000+ | Suricata 및 Snort IDS 규칙에서 추출한 IP. 봇넷 C2, 스캐닝, 브루트 포스, 익스플로잇 시도 포함. | 매일 |
| **SANS ISC** | IP 주소 | 50,000+ | Internet Storm Center의 DShield 센서 네트워크에서의 의심스러운 IP. | 매일 |
| **URLhaus (URL)** | URL | 85,000+ | 악성코드 배포, 피싱, 익스플로잇 전달에 사용되는 활성 악성 URL. | 매시간 |

### ClamAV 데이터베이스

| 필드 | 세부 정보 |
|-------|---------|
| **데이터 유형** | 다형식 시그니처 (해시, 바이트코드, 정규식, 논리) |
| **수량** | 11,000,000개 이상의 시그니처 |
| **파일** | `main.cvd` (핵심), `daily.cvd` (일일 업데이트), `bytecode.cvd` (바이트코드 규칙) |
| **내용** | 가장 큰 오픈소스 바이러스 시그니처 데이터베이스. 바이러스, 트로이목마, 웜, 피싱, PUA 포함. |
| **업데이트 빈도** | 하루에 여러 번 |
| **접근** | freshclam 또는 직접 다운로드를 통해 무료 |

ClamAV 통합을 활성화하려면:

```bash
# ClamAV 데이터베이스 가져오기
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

자세한 ClamAV 가져오기 지침은 [해시 가져오기](#import)를 참조하세요.

### 소스 설정

`config.toml`에서 개별 소스를 활성화하거나 비활성화합니다:

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # sd update --full로 활성화
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # ClamAV DB 가져온 후 활성화
```

### 다음 단계

- [시그니처 업데이트](#update) -- 모든 소스 다운로드 및 업데이트
- [해시 가져오기](#import) -- 사용자 정의 해시 및 ClamAV 데이터베이스 추가
- [사용자 정의 YARA 규칙](#custom-rules) -- 자체 탐지 규칙 작성
- [위협 인텔리전스 개요](/ko/sd/signatures/) -- 아키텍처 및 데이터 디렉토리 레이아웃

---

## 해시 가져오기 {#import}

SD는 사용자 정의 해시 차단 목록과 ClamAV 시그니처 데이터베이스를 가져와 자체 위협 인텔리전스나 조직 차단 목록으로 탐지 커버리지를 확장할 수 있습니다.

### 사용자 정의 해시 가져오기

#### 사용법

```bash
sd import [OPTIONS] <FILE>
```

#### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--format` | `-f` | 자동 감지 | 해시 형식: `sha256`, `sha1`, `md5`, `auto` |
| `--label` | `-l` | 파일명 | 가져온 세트의 레이블 |
| `--replace` | | `false` | 같은 레이블의 기존 항목 교체 |
| `--dry-run` | | `false` | 가져오지 않고 파일 검증 |
| `--quiet` | `-q` | `false` | 진행 출력 억제 |

#### 지원되는 해시 파일 형식

SD는 여러 가지 일반적인 형식을 허용합니다:

**일반 목록** -- 한 줄에 한 해시:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**레이블이 있는 해시** -- 해시 다음에 공백과 선택적 설명:

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**CSV 형식** -- 헤더가 있는 쉼표로 구분:

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**주석 줄** -- `#`으로 시작하는 줄은 무시됩니다:

```
# 사용자 정의 차단 목록 - 2026-03-21 업데이트
# 출처: 내부 위협 추적 팀
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
해시 형식은 길이를 기반으로 자동 감지됩니다: 32자 = MD5, 40자 = SHA-1, 64자 = SHA-256. 감지가 실패하면 `--format`을 사용하여 재정의하세요.
:::

#### 가져오기 예제

```bash
# SHA-256 차단 목록 가져오기
sd import threat_hashes.txt

# 명시적 형식과 레이블로 가져오기
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# 파일을 검증하기 위한 드라이 런
sd import --dry-run suspicious_hashes.csv

# 기존 가져오기 세트 교체
sd import --replace --label "daily-feed" today_hashes.txt
```

#### 가져오기 출력

```
threat_hashes.txt에서 해시 가져오는 중...
  형식:      SHA-256 (자동 감지)
  레이블:    threat_hashes
  전체:      1,247줄
  유효:      1,203개 해시
  건너뜀:    44개 (중복: 38개, 유효하지 않음: 6개)
  가져옴:    1,203개 새 항목
  데이터베이스:  ~/.sd/signatures/hashes/custom.lmdb
```

### ClamAV 데이터베이스 가져오기

#### 사용법

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### 옵션

| 플래그 | 축약 | 기본값 | 설명 |
|------|-------|---------|-------------|
| `--type` | `-t` | 자동 감지 | 데이터베이스 유형: `cvd`, `cld`, `hdb`, `hsb`, `auto` |
| `--quiet` | `-q` | `false` | 진행 출력 억제 |

#### 지원되는 ClamAV 형식

| 형식 | 확장자 | 설명 |
|--------|-----------|-------------|
| **CVD** | `.cvd` | ClamAV 바이러스 데이터베이스 (압축, 서명됨) |
| **CLD** | `.cld` | ClamAV 로컬 데이터베이스 (증분 업데이트) |
| **HDB** | `.hdb` | MD5 해시 데이터베이스 (일반 텍스트) |
| **HSB** | `.hsb` | SHA-256 해시 데이터베이스 (일반 텍스트) |
| **NDB** | `.ndb` | 확장 시그니처 형식 (본문 기반) |

::: warning
CVD/CLD 파일은 매우 클 수 있습니다. `main.cvd` 파일만 해도 600만 개 이상의 시그니처를 포함하며 가져온 후 약 300 MB의 디스크 공간이 필요합니다.
:::

#### ClamAV 가져오기 예제

```bash
# 주요 ClamAV 데이터베이스 가져오기
sd import-clamav /var/lib/clamav/main.cvd

# 일일 업데이트 데이터베이스 가져오기
sd import-clamav /var/lib/clamav/daily.cvd

# 일반 텍스트 해시 데이터베이스 가져오기
sd import-clamav custom_sigs.hdb

# SHA-256 해시 데이터베이스 가져오기
sd import-clamav my_hashes.hsb
```

#### ClamAV 통합 설정

SD와 ClamAV 시그니처를 사용하려면:

1. freshclam 설치 (ClamAV 업데이터):

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. 데이터베이스 다운로드:

```bash
sudo freshclam
```

3. SD로 가져오기:

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. 설정에서 ClamAV 활성화:

```toml
[signatures.sources]
clamav = true
```

### 가져온 해시 관리

가져온 해시 세트 보기:

```bash
sd info --imports
```

```
사용자 정의 해시 가져오기:
  threat_hashes       1,203 SHA-256  2026-03-21 가져옴
  partner-feed-2026Q1   847 MD5      2026-03-15 가져옴
  daily-feed          2,401 SHA-256  2026-03-21 가져옴

ClamAV 가져오기:
  main.cvd            6,234,109 시그니처  2026-03-20 가져옴
  daily.cvd           1,847,322 시그니처  2026-03-21 가져옴
```

가져온 세트 제거:

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### 다음 단계

- [사용자 정의 YARA 규칙](#custom-rules) -- 패턴 기반 탐지 규칙 작성
- [시그니처 소스](#sources) -- 모든 사용 가능한 위협 인텔리전스 소스
- [시그니처 업데이트](#update) -- 데이터베이스 최신 상태 유지
- [위협 인텔리전스 개요](/ko/sd/signatures/) -- 데이터베이스 아키텍처

---

## 사용자 정의 YARA 규칙 {#custom-rules}

YARA는 악성코드 탐지를 위해 설계된 패턴 매칭 언어입니다. SD는 내장 및 커뮤니티 규칙과 함께 사용자 정의 YARA 규칙을 로드하는 것을 지원하여, 특정 위협 환경에 맞는 탐지 로직을 만들 수 있습니다.

### 규칙 파일 위치

사용자 정의 YARA 규칙을 `~/.sd/yara/` 디렉토리에 놓습니다:

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SD는 시작 시 및 시그니처 업데이트 중에 이 디렉토리에서 모든 `.yar` 및 `.yara` 파일을 로드합니다. 규칙은 빠른 스캔을 위해 최적화된 캐시(`compiled.yarc`)로 컴파일됩니다.

::: tip
하위 디렉토리가 지원됩니다. 더 쉬운 관리를 위해 범주별로 규칙을 구성합니다:
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### YARA 규칙 구문

YARA 규칙은 **meta**, **strings**, **condition** 세 섹션으로 구성됩니다.

#### 기본 규칙 구조

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### 주요 구문 요소

| 요소 | 구문 | 설명 |
|---------|--------|-------------|
| 16진수 문자열 | `{ 4D 5A ?? 00 }` | 와일드카드(`??`)가 있는 바이트 패턴 |
| 텍스트 문자열 | `"text" ascii` | 일반 ASCII 문자열 |
| 와이드 문자열 | `"text" wide` | UTF-16LE 인코딩 문자열 |
| 대소문자 무시 | `"text" nocase` | 대소문자에 관계없이 매칭 |
| 정규식 | `/pattern/` | 정규 표현식 패턴 |
| 태그 | `rule Name : tag1 tag2` | 분류 태그 |
| 파일 크기 | `filesize < 1MB` | 파일 크기 조건 |
| 진입점 | `entrypoint` | PE/ELF 진입점 오프셋 |
| 오프셋에서 | `$str at 0x100` | 특정 오프셋의 문자열 |
| 범위 내 | `$str in (0..1024)` | 바이트 범위 내 문자열 |
| 개수 | `#str > 3` | 문자열 출현 횟수 |

#### 심각도 레벨

SD는 `severity` 메타 필드를 읽어 위협 분류를 결정합니다:

| 심각도 | SD 판정 |
|----------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| (미설정) | SUSPICIOUS |

### 예제 규칙

#### 의심스러운 스크립트 탐지

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### 암호화폐 마이너 탐지

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### 웹셸 탐지

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### 규칙 테스트

배포 전에 규칙을 검증합니다:

```bash
# 규칙 파일 컴파일 확인 (구문 검증)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# 특정 파일에 대해 규칙 테스트
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# 샘플 디렉토리에 대해 모든 사용자 정의 규칙 테스트
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# 사용자 정의 규칙만 사용하여 드라이 런 스캔
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
프로덕션 모니터링에 배포하기 전에 항상 알려진 깨끗한 파일 세트에 대해 새 규칙을 테스트하여 오탐을 확인하세요.
:::

### 규칙 다시 로드

규칙을 추가하거나 수정한 후 데몬을 재시작하지 않고 다시 로드합니다:

```bash
# 규칙 재컴파일 및 다시 로드
sd yara reload

# 데몬으로 실행 중인 경우 SIGHUP 전송
kill -HUP $(cat ~/.sd/sd.pid)
```

### 규칙 기여

SD 커뮤니티와 규칙을 공유합니다:

1. [sd-signatures](https://github.com/Sylvode/sd-signatures) 저장소 포크
2. 적절한 범주 디렉토리에 규칙 추가
3. 포괄적인 `meta` 필드 포함 (author, description, severity, reference)
4. 악성 샘플과 깨끗한 파일 모두에 대해 테스트
5. 검증을 위한 샘플 해시와 함께 pull request 제출

### 다음 단계

- [시그니처 소스](#sources) -- 커뮤니티 및 서드파티 YARA 규칙 소스
- [해시 가져오기](#import) -- 해시 기반 차단 목록 추가
- [시그니처 업데이트](#update) -- 모든 규칙 최신 상태 유지
- [위협 인텔리전스 개요](/ko/sd/signatures/) -- 전체 시그니처 아키텍처
