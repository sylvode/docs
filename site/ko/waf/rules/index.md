---
title: 규칙 엔진
description: "탐지 규칙 소스, 파라노이아 레벨, 핫 리로드, 규칙 우선순위를 포함한 WAF 규칙 엔진 개요."
---
# 규칙 엔진

WAF 규칙 엔진은 4개의 소스에서 총 **398개의 기본 제공 규칙**을 로드하며, 무제한의 사용자 정의 규칙을 지원합니다.

## 규칙 소스

| 소스 | 규칙 수 | 설명 |
|------|---------|------|
| OWASP CRS | 310 | OWASP Core Rule Set — 업계 표준 웹 공격 탐지 |
| ModSecurity | 46 | 서버 측 요청 위조, 파일 업로드, 세션 고정 |
| CVE 패치 | 39 | 알려진 CVE에 대한 가상 패치 (Log4Shell, Spring4Shell 등) |
| 내장 검사기 | - | SQLi, XSS, 경로 순회, 명령 인젝션 전용 파서 |

## 파라노이아 레벨

OWASP CRS 규칙은 4개의 파라노이아 레벨로 구성됩니다:

| 레벨 | 설명 | 오탐률 |
|------|------|--------|
| **1** (기본값) | 핵심 보호만 — 모든 애플리케이션에 적합 | 낮음 |
| **2** | 고급 탐지 추가 — 일부 맞춤화 필요할 수 있음 | 중간 |
| **3** | 공격적인 탐지 — 테스트 후 배포 | 높음 |
| **4** | 최대 보호 — 세심한 조정 필요 | 매우 높음 |

::: tip
파라노이아 레벨 1로 시작하여 애플리케이션의 트래픽을 모니터링한 후 레벨을 높이세요. 새 규칙은 `action: log`로 배포하여 오탐 가능성을 미리 확인하는 것이 좋습니다.
:::

## 규칙 평가 순서

요청이 들어오면 규칙 엔진은 다음 순서로 규칙을 평가합니다:

1. **IP 허용 목록** — IP 허용 규칙은 다른 모든 것보다 우선함
2. **IP 차단 목록** — 명시적 차단 규칙
3. **내장 검사기** — 빠른 SQLi/XSS/경로 순회 파싱
4. **YAML 규칙** — 우선순위 필드 순서대로 (높은 값이 먼저)
5. **사용자 정의 규칙** — 사용자 정의 YAML 파일의 규칙

## 핫 리로드

WAF는 서버 재시작 없이 규칙 파일 변경을 감시하고 다시 로드합니다:

```toml
[rules]
hot_reload = true
reload_debounce_ms = 500    # 파일 변경 후 다시 로드 전 대기 시간
```

수동으로 다시 로드를 트리거하려면:

```bash
prx-waf rules reload
```

또는 SIGHUP을 보냅니다:

```bash
kill -HUP $(pgrep waf)
```

## 규칙 관리

```bash
# 모든 로드된 규칙 나열
prx-waf rules list

# 카테고리별 필터링
prx-waf rules list --category sqli

# 규칙 비활성화 (오탐 감소)
prx-waf rules disable CRS-942100

# 규칙 활성화
prx-waf rules enable CRS-942100

# 규칙 통계 보기
prx-waf rules stats
```

## 규칙 디렉토리 구조

```
rules/
  owasp-crs/          # OWASP Core Rule Set
    sqli.yaml
    xss.yaml
    rfi.yaml
    ...
  modsecurity/        # ModSecurity 규칙
  cve-patches/        # CVE 가상 패치
  custom/             # 사용자 정의 규칙
    myapp.yaml
```

## 다음 단계

- [YAML 구문](#yaml-syntax) — 규칙 스키마 완전 레퍼런스
- [내장 규칙](#builtin-rules) — 제공되는 규칙에 대한 세부 정보
- [사용자 정의 규칙](#custom-rules) — 자체 탐지 규칙 작성

---

## YAML 규칙 구문 {#yaml-syntax}

WAF 규칙은 YAML 파일로 정의됩니다. 각 파일은 여러 규칙을 포함할 수 있습니다.

### 규칙 구조

```yaml
- id: "CUSTOM-001"
  name: "Block SQL Injection in query params"
  description: "Detects classic SQL injection patterns in URL query strings"
  category: "sqli"
  severity: "high"
  priority: 100
  enabled: true
  action: "block"
  conditions:
    - field: "query_string"
      operator: "regex"
      value: "(?i)(union|select|insert|update|delete|drop|exec)"
  tags: ["sqli", "owasp"]
```

### 규칙 필드

| 필드 | 유형 | 필수 | 설명 |
|------|------|------|------|
| `id` | `string` | 예 | 고유 규칙 식별자 (예: `"CUSTOM-001"`) |
| `name` | `string` | 예 | 사람이 읽을 수 있는 규칙 이름 |
| `description` | `string` | 아니오 | 규칙이 탐지하는 내용에 대한 설명 |
| `category` | `string` | 예 | 규칙 카테고리: `sqli`, `xss`, `rfi`, `rce`, `bot`, `scanner`, `custom` |
| `severity` | `string` | 예 | 위협 심각도: `low`, `medium`, `high`, `critical` |
| `priority` | `integer` | 아니오 | 평가 순서 (높을수록 먼저 평가됨, 기본값: `0`) |
| `enabled` | `boolean` | 아니오 | 규칙 활성화 여부 (기본값: `true`) |
| `action` | `string` | 예 | 탐지 시 취할 액션 (아래 액션 참조) |
| `conditions` | `array` | 예 | 일치 조건 목록 (아래 조건 참조) |
| `tags` | `string[]` | 아니오 | 검색 및 필터링을 위한 태그 |

### 조건 필드

각 조건에는 다음이 포함됩니다:

| 필드 | 유형 | 필수 | 설명 |
|------|------|------|------|
| `field` | `string` | 예 | 검사할 요청 필드 (아래 필드 참조) |
| `operator` | `string` | 예 | 비교 연산자 (아래 연산자 참조) |
| `value` | `string` | 예 | 비교 값 |
| `negate` | `boolean` | 아니오 | `true`이면 매칭을 반전 (기본값: `false`) |
| `transform` | `string[]` | 아니오 | 비교 전 적용할 변환 (예: `["lowercase", "url_decode"]`) |

### 요청 필드

| 필드 | 설명 |
|------|------|
| `method` | HTTP 메서드 (GET, POST 등) |
| `uri` | 전체 요청 URI |
| `path` | URI 경로 부분 |
| `query_string` | 원시 쿼리 문자열 |
| `header.<name>` | 특정 헤더 값 (예: `header.user-agent`) |
| `headers` | 모든 헤더 (연결됨) |
| `body` | 요청 바디 (원시) |
| `ip` | 클라이언트 IP 주소 |
| `host` | 호스트 헤더 값 |
| `cookie.<name>` | 특정 쿠키 값 |

### 연산자

| 연산자 | 설명 |
|--------|------|
| `equals` | 정확한 문자열 매칭 |
| `contains` | 부분 문자열 포함 여부 |
| `starts_with` | 지정된 접두사로 시작 |
| `ends_with` | 지정된 접미사로 끝남 |
| `regex` | 정규식 매칭 (Rust regex 구문) |
| `ip_range` | IP가 CIDR 범위 내에 있는지 확인 |
| `length_gt` | 길이가 값보다 큼 |
| `length_lt` | 길이가 값보다 작음 |
| `exists` | 필드가 존재하고 비어 있지 않음 |
| `not_exists` | 필드가 존재하지 않거나 비어 있음 |
| `in_list` | 쉼표로 구분된 목록에서 값과 일치 |

### 액션

| 액션 | 설명 |
|------|------|
| `block` | 요청을 403 Forbidden으로 거부 |
| `allow` | 추가 처리 없이 즉시 허용 |
| `log` | 이벤트 로깅만 (차단 없음) |
| `challenge` | JavaScript 챌린지 제공 (봇 탐지) |
| `redirect` | 다른 URL로 리디렉션 |
| `rate_limit` | 클라이언트에 속도 제한 적용 |

### 여러 조건

규칙에 여러 조건이 있으면 **모두** 참이어야 합니다 (AND 논리):

```yaml
- id: "CUSTOM-002"
  name: "Block POST with SQL in body from non-admin IPs"
  category: "sqli"
  severity: "high"
  action: "block"
  conditions:
    - field: "method"
      operator: "equals"
      value: "POST"
    - field: "body"
      operator: "regex"
      value: "(?i)(union.*select|select.*from)"
    - field: "ip"
      operator: "ip_range"
      negate: true
      value: "10.0.0.0/8"
```

### 변환

조건에 `transform`을 사용하여 비교 전에 필드 값을 전처리합니다:

```yaml
conditions:
  - field: "query_string"
    operator: "regex"
    value: "(?i)script"
    transform:
      - "url_decode"        # URL 디코딩 먼저
      - "html_entity_decode" # HTML 엔티티 디코딩
      - "lowercase"         # 소문자 변환
```

사용 가능한 변환: `lowercase`, `uppercase`, `url_decode`, `base64_decode`, `html_entity_decode`, `remove_whitespace`

### Rhai 스크립팅

복잡한 탐지 로직에는 인라인 Rhai 스크립트를 사용합니다:

```yaml
- id: "CUSTOM-003"
  name: "Complex custom detection"
  category: "custom"
  severity: "medium"
  action: "log"
  script: |
    let score = 0;
    if request.header("user-agent").contains("bot") { score += 10; }
    if request.query_string().len() > 1000 { score += 20; }
    score > 25
```

### 다음 단계

- [내장 규칙](#builtin-rules) — 제공되는 규칙에 대한 세부 정보
- [사용자 정의 규칙](#custom-rules) — 사용자 정의 규칙 작성 예제 및 모범 사례

---

## 내장 규칙 {#builtin-rules}

WAF는 4개의 소스에서 **398개의 기본 제공 탐지 규칙**이 포함됩니다. 모든 규칙은 서버 재시작 없이 핫 리로드됩니다.

### OWASP Core Rule Set (310개 규칙)

업계 표준 웹 애플리케이션 방화벽 규칙 세트입니다.

| 카테고리 | 규칙 수 | 설명 |
|---------|---------|------|
| SQLi | 78 | SQL 인젝션 — UNION, 블라인드, 에러 기반, 시간 기반 |
| XSS | 41 | 크로스 사이트 스크립팅 — 반사형, 저장형, DOM 기반 |
| RFI/LFI | 29 | 원격/로컬 파일 포함 |
| 경로 순회 | 22 | 디렉토리 순회 공격 |
| RCE | 18 | 원격 코드 실행 패턴 |
| PHP 인젝션 | 15 | PHP 코드 인젝션 |
| Java 공격 | 12 | Java 직렬화, EL 인젝션 |
| 노드 인젝션 | 11 | Node.js 프로토타입 오염 |
| 세션 고정 | 9 | 세션 하이재킹 패턴 |
| 기타 | 75 | HTTP 프로토콜 위반, 리퀘스터 이상 등 |

#### 설정

```toml
[rules]
enable_builtin_owasp = true
paranoia_level = 1    # 1-4, 기본값 1
```

파라노이아 레벨:
- **레벨 1**: 높은 신뢰도 규칙만 (오탐 최소)
- **레벨 2**: 더 광범위한 탐지 추가
- **레벨 3**: 공격적인 패턴 매칭
- **레벨 4**: 최대 적용 범위 (전문가용)

### ModSecurity 규칙 (46개 규칙)

OWASP CRS에 포함되지 않은 추가 보호 규칙입니다:

| 카테고리 | 규칙 수 | 탐지 내용 |
|---------|---------|----------|
| SSRF | 14 | 서버 측 요청 위조 패턴 |
| 파일 업로드 | 11 | 악의적인 파일 업로드 탐지 |
| 세션 고정 | 9 | 세션 토큰 조작 |
| HTTP 오염 | 8 | HTTP 파라미터 오염 공격 |
| XXE | 4 | XML 외부 엔티티 인젝션 |

#### 설정

```toml
[rules]
enable_builtin_modsecurity = true
```

### CVE 가상 패치 (39개 규칙)

고위험 알려진 취약점에 대한 즉각적인 보호입니다:

| CVE | CVSS | 설명 |
|-----|------|------|
| CVE-2021-44228 | 10.0 | Log4Shell — JNDI 인젝션 |
| CVE-2022-22965 | 9.8 | Spring4Shell — Spring MVC RCE |
| CVE-2021-26855 | 9.8 | ProxyLogon — Exchange SSRF |
| CVE-2022-1388 | 9.8 | F5 BIG-IP iControl RCE |
| CVE-2021-21985 | 9.8 | VMware vCenter RCE |
| CVE-2022-26134 | 9.8 | Confluence OGNL 인젝션 |
| CVE-2019-0708 | 9.8 | BlueKeep RDP 사전 인증 RCE |
| 기타 32개 CVE | - | Apache, Nginx, WordPress, Drupal 패치 |

#### 설정

```toml
[rules]
enable_builtin_cve_patches = true
```

### 내장 탐지 검사기

전용 파서를 사용한 고성능 탐지 검사기입니다:

#### 봇 탐지

```toml
[rules]
enable_builtin_bot = true
```

탐지 내용:
- 알려진 악의적인 봇 User-Agent 패턴
- 검색 엔진 봇 식별 (Googlebot, Bingbot 등)
- 봇넷 C&C 통신 패턴
- 취약점 스캐너 서명

#### 스캐너 탐지

```toml
[rules]
enable_builtin_scanner = true
```

탐지 내용:
- Nikto, Nmap, Nuclei, SQLMap 서명
- 일반적인 취약점 스캐닝 패턴
- 크롤러 및 웹 스캐퍼

### 규칙 관리

```bash
# 카테고리별 규칙 나열
prx-waf rules list --category sqli

# 특정 규칙 정보 조회
prx-waf rules info CRS-942100

# 오탐을 일으키는 규칙 비활성화
prx-waf rules disable CRS-942100

# 규칙 통계 보기
prx-waf rules stats
```

### 다음 단계

- [YAML 구문](#yaml-syntax) — 자체 규칙 작성 방법
- [사용자 정의 규칙](#custom-rules) — 사용자 정의 탐지 예제
- [설정 레퍼런스](/ko/waf/configuration/#reference) — 규칙 설정 옵션

---

## 사용자 정의 규칙 {#custom-rules}

WAF는 YAML 파일 또는 인라인 Rhai 스크립트로 사용자 정의 탐지 규칙 작성을 지원합니다.

### 첫 번째 규칙 작성

`rules/custom/` 디렉토리에 YAML 파일을 생성합니다:

```bash
mkdir -p rules/custom
cat > rules/custom/myapp.yaml << 'EOF'
- id: "MYAPP-001"
  name: "Block requests to admin endpoint from non-internal IPs"
  description: "Protects the admin panel from external access"
  category: "custom"
  severity: "high"
  priority: 200
  action: "block"
  conditions:
    - field: "path"
      operator: "starts_with"
      value: "/admin"
    - field: "ip"
      operator: "ip_range"
      negate: true
      value: "10.0.0.0/8"
EOF
```

규칙을 로드하려면:

```bash
prx-waf rules reload
```

### 일반적인 사용자 정의 규칙 예제

#### 사용자 에이전트 차단

```yaml
- id: "CUSTOM-UA-001"
  name: "Block known attack tools"
  category: "scanner"
  severity: "high"
  action: "block"
  conditions:
    - field: "header.user-agent"
      operator: "regex"
      value: "(?i)(sqlmap|nikto|nessus|nuclei|dirbuster|gobuster)"
```

#### 대형 요청 바디 속도 제한

```yaml
- id: "CUSTOM-BODY-001"
  name: "Rate limit large POST bodies"
  category: "custom"
  severity: "medium"
  action: "rate_limit"
  conditions:
    - field: "method"
      operator: "equals"
      value: "POST"
    - field: "body"
      operator: "length_gt"
      value: "102400"    # 100KB
```

#### 특정 경로에 대한 헤더 요구

```yaml
- id: "CUSTOM-API-001"
  name: "Require API key header on /api/ paths"
  category: "custom"
  severity: "medium"
  action: "block"
  conditions:
    - field: "path"
      operator: "starts_with"
      value: "/api/"
    - field: "header.x-api-key"
      operator: "not_exists"
```

#### PowerShell 다운로더 탐지

```yaml
- id: "CUSTOM-PS-001"
  name: "Detect PowerShell download cradles"
  category: "rce"
  severity: "critical"
  action: "block"
  conditions:
    - field: "body"
      operator: "regex"
      value: "(?i)(invoke-webrequest|iwr|wget|curl).*http"
      transform:
        - "url_decode"
        - "base64_decode"
```

### Rhai 스크립팅

복잡한 다단계 탐지 로직에 Rhai 스크립트를 사용합니다:

```yaml
- id: "CUSTOM-SCRIPT-001"
  name: "Multi-factor bot detection"
  category: "bot"
  severity: "medium"
  action: "log"
  script: |
    // 여러 신호에 기반한 봇 점수 계산
    let score = 0;

    // 봇 같은 User-Agent 확인
    let ua = request.header("user-agent");
    if ua.len() == 0 { score += 30; }
    if ua.contains("bot") || ua.contains("crawler") { score += 20; }

    // 쿼리 문자열이 비정상적으로 긴지 확인
    if request.query_string().len() > 2000 { score += 15; }

    // Accept 헤더가 없는지 확인 (실제 브라우저는 항상 보냄)
    if !request.header("accept").exists() { score += 25; }

    score >= 50  // 50점 이상이면 차단
```

#### 사용 가능한 Rhai 함수

```
request.method()              - HTTP 메서드
request.path()                - URI 경로
request.query_string()        - 원시 쿼리 문자열
request.header(name)          - 헤더 값
request.body()                - 요청 바디
request.ip()                  - 클라이언트 IP
request.host()                - 호스트 헤더
```

### ModSecurity 규칙 가져오기

기존 ModSecurity 규칙 파일을 WAF YAML 형식으로 가져옵니다:

```bash
prx-waf rules import /path/to/modsec_rules.conf
```

또는 URL에서 직접 가져오기:

```bash
prx-waf rules import https://example.com/custom-rules.conf
```

::: tip
ModSecurity 가져오기는 SecRule 구문을 지원합니다. 복잡한 변환이나 지원되지 않는 지시문이 있는 규칙은 수동 검토가 필요할 수 있습니다.
:::

### 규칙 검증

배포 전에 규칙 파일을 검증합니다:

```bash
# 단일 파일 검증
prx-waf rules validate rules/custom/myapp.yaml

# 전체 디렉토리 검증
prx-waf rules validate rules/
```

### 모범 사례

1. **로그 모드로 시작** — 새 규칙은 `action: log`로 배포하여 오탐 가능성을 미리 확인

2. **우선순위 사용** — 더 구체적인 규칙에는 더 높은 `priority` 값 사용

3. **규칙 ID 네이밍** — 애플리케이션별 접두사 사용 (예: `MYAPP-`, `API-`, `CORP-`)

4. **변환 체이닝** — 난독화 우회를 방지하기 위해 `url_decode`와 `html_entity_decode` 모두 적용

5. **IP 허용 목록 우선** — 모든 검사를 건너뛰려면 내부 IP에 `action: allow` 규칙 사용:

```yaml
- id: "ALLOW-INTERNAL"
  name: "Allow all internal traffic"
  category: "custom"
  severity: "low"
  priority: 1000    # 높은 우선순위 — 먼저 평가됨
  action: "allow"
  conditions:
    - field: "ip"
      operator: "ip_range"
      value: "10.0.0.0/8"
```

### 다음 단계

- [YAML 구문](#yaml-syntax) — 완전한 규칙 스키마 레퍼런스
- [내장 규칙](#builtin-rules) — 기존 보호 기능 이해
- [규칙 엔진](/ko/waf/rules/) — 규칙 평가 순서 및 파라노이아 레벨
