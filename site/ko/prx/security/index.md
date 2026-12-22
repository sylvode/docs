---
title: 보안
description: 정책 엔진, 샌드박스, 시크릿 관리, 위협 모델을 포함한 PRX 보안 모델 개요입니다.
---
# 보안

보안은 PRX의 근본적인 관심사입니다. 자율 에이전트 프레임워크로서 PRX는 에이전트가 수행할 수 있는 작업, 접근할 수 있는 데이터, 외부 시스템과 상호작용하는 방식을 신중하게 제어해야 합니다.

## 보안 레이어

PRX는 여러 보안 레이어를 통해 심층 방어를 구현합니다:

| 레이어 | 컴포넌트 | 목적 |
|--------|---------|------|
| 정책 | [정책 엔진](/ko/prx/security/policy-engine) | 도구 접근 및 데이터 흐름에 대한 선언적 규칙 |
| 격리 | [샌드박스](#sandbox) | 도구 실행을 위한 프로세스/컨테이너 격리 |
| 인증 | [페어링](/ko/prx/security/policy-engine#pairing) | 디바이스 페어링 및 신원 확인 |
| 시크릿 | [시크릿 관리](#secrets) | API 키 및 자격 증명의 안전한 저장 |

## 설정

```toml
[security]
sandbox_backend = "bubblewrap"  # "docker" | "firejail" | "bubblewrap" | "landlock" | "none"
require_tool_approval = true
max_tool_calls_per_turn = 10

[security.policy]
default_action = "deny"
```

## 위협 모델

PRX의 [위협 모델](#threat-model)은 적대적 입력, 프롬프트 인젝션, 도구 남용, 데이터 유출을 주요 위협 벡터로 고려합니다.

## 관련 페이지

- [정책 엔진](/ko/prx/security/policy-engine)
- [페어링](/ko/prx/security/policy-engine#pairing)
- [샌드박스](#sandbox)
- [시크릿 관리](#secrets)
- [위협 모델](#threat-model)

---

## 위협 모델 {#threat-model}

이 페이지는 PRX 위협 모델 -- 고려하는 위협 세트, 보안 가정, 적용된 완화 조치를 문서화합니다.

### 위협 카테고리

#### 1. 프롬프트 인젝션

**위협**: 사용자 입력 또는 검색된 데이터의 적대적 콘텐츠가 에이전트를 조종하여 의도하지 않은 작업을 수행하게 합니다.

**완화 조치**:
- 도구 호출 승인 워크플로우
- 정책 엔진이 사용 가능한 작업 제한
- 알려진 인젝션 패턴에 대한 입력 정제

#### 2. 도구 남용

**위협**: 에이전트가 의도하지 않은 방식으로 도구를 사용합니다 (예: 민감한 파일 읽기, 무단 네트워크 요청).

**완화 조치**:
- 도구 실행을 위한 샌드박스 격리
- 기본 거부 규칙이 적용된 정책 엔진
- 도구별 레이트 리밋
- 모든 도구 호출의 감사 로깅

#### 3. 데이터 유출

**위협**: 로컬 시스템의 민감한 데이터가 LLM 컨텍스트나 도구 호출을 통해 외부 서비스로 전송됩니다.

**완화 조치**:
- 샌드박스의 네트워크 허용 목록
- 민감한 패턴 (API 키, 비밀번호)에 대한 콘텐츠 필터링
- 데이터 흐름을 제한하는 정책 규칙

#### 4. 공급망

**위협**: 악성 플러그인이나 의존성이 에이전트를 손상시킵니다.

**완화 조치**:
- 플러그인을 위한 WASM 샌드박스
- 플러그인 권한 매니페스트
- 의존성 감사 (cargo audit)

### 보안 가정

- 호스트 운영 체제는 신뢰됩니다
- LLM 프로바이더가 API 키를 안전하게 처리합니다
- 사용자는 승인이 필요한 경우 에이전트 작업을 검토할 책임이 있습니다

### 취약점 보고

보안 취약점을 발견하시면 `soc@sylvode.org`로 보고해 주세요.

### 관련 페이지

- [보안 개요](/ko/prx/security/)
- [정책 엔진](/ko/prx/security/policy-engine)
- [샌드박스](#sandbox)

---

## 샌드박스 {#sandbox}

PRX 샌드박스는 도구 실행을 위한 프로세스 및 파일시스템 격리를 제공합니다. 에이전트가 외부 명령을 실행하는 도구를 호출하면 샌드박스는 명령이 제한된 환경에서 실행되도록 합니다.

### 샌드박스 백엔드

PRX는 여러 샌드박스 백엔드를 지원합니다:

| 백엔드 | 플랫폼 | 격리 수준 | 오버헤드 |
|--------|--------|----------|---------|
| **Docker** | Linux, macOS | 전체 컨테이너 | 높음 |
| **Bubblewrap** | Linux | 네임스페이스 + seccomp | 낮음 |
| **Firejail** | Linux | 네임스페이스 + seccomp | 낮음 |
| **Landlock** | Linux (5.13+) | 커널 LSM | 최소 |
| **None** | 모두 | 격리 없음 | 없음 |

### 설정

```toml
[security.sandbox]
backend = "bubblewrap"

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]
```

### 작동 방식

1. 에이전트가 도구 호출을 요청합니다 (예: 셸 명령 실행)
2. 정책 엔진이 호출 허용 여부를 확인합니다
3. 샌드박스가 설정된 백엔드로 실행을 래핑합니다
4. 도구가 제한된 파일시스템 및 네트워크 접근으로 실행됩니다
5. 결과가 캡처되어 에이전트에 반환됩니다

### 관련 페이지

- [보안 개요](/ko/prx/security/)
- [정책 엔진](/ko/prx/security/policy-engine)
- [세션 워커](/ko/prx/agent/runtime#session-worker)

---

## 시크릿 관리 {#secrets}

PRX는 API 키, 토큰, 자격 증명과 같은 민감한 데이터에 대한 안전한 저장을 제공합니다. 시크릿은 저장 시 암호화되며 제어된 API를 통해 접근됩니다.

### 개요

시크릿 시스템:

- AES-256-GCM을 사용하여 저장 시 시크릿 암호화
- 마스터 비밀번호 또는 시스템 키링에서 암호화 키 파생
- 도구 실행을 위한 환경 변수 주입 제공
- 시크릿 로테이션 및 만료 지원

### 저장

시크릿은 `~/.local/share/prx/secrets.enc`에 암호화된 파일로 저장됩니다. 암호화 키는 다음에서 파생됩니다:

1. 시스템 키링 (사용 가능한 경우 선호)
2. 마스터 비밀번호 (대화형 프롬프트)
3. 환경 변수 `PRX_MASTER_KEY` (자동화용)

### 설정

```toml
[security.secrets]
store_path = "~/.local/share/prx/secrets.enc"
key_derivation = "argon2id"
auto_rotate_days = 90
```

### CLI 명령어

```bash
prx secret set OPENAI_API_KEY      # 시크릿 설정 (값 입력 프롬프트)
prx secret get OPENAI_API_KEY      # 시크릿 조회
prx secret list                    # 시크릿 이름 목록 (값은 제외)
prx secret delete OPENAI_API_KEY   # 시크릿 삭제
prx secret rotate                  # 마스터 키 로테이션
```

### 관련 페이지

- [보안 개요](/ko/prx/security/)
- [인증](/ko/prx/auth/)
