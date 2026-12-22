---
title: 웹, 미디어 및 외부 연동
---

# 웹, 미디어 및 외부 연동

---

## 브라우저 도구 {#browser}

브라우저 도구는 PRX 에이전트에 완전한 웹 자동화 기능을 제공합니다 -- 페이지 내비게이션, 폼 입력, 요소 클릭, 콘텐츠 추출, 스크린샷 캡처. 세 가지 자동화 엔진을 지원하는 플러거블 백엔드 아키텍처를 사용하며, 무제한 웹 접근을 방지하기 위해 도메인 제한을 강제합니다.

브라우저 도구는 기능 게이트가 적용되며 설정에서 `browser.enabled = true`가 필요합니다. 활성화하면 PRX는 도구 레지스트리에 `browser`와 `browser_open`을 등록합니다. 브라우저 도구는 복잡한 다단계 웹 워크플로우를 지원하며, `browser_open`은 URL을 열고 콘텐츠를 추출하는 더 간단한 인터페이스를 제공합니다.

PRX에는 시각적 작업에서 브라우저 도구를 보완하는 비전 관련 도구(`screenshot`, `image`, `image_info`)도 포함되어 있습니다. 브라우저 도구로 캡처한 스크린샷은 시각적 추론을 위해 비전 가능 LLM에 전달할 수 있습니다.

### 설정

```toml
[browser]
enabled = true
backend = "agent_browser"       # "agent_browser" | "rust_native" | "computer_use"
allowed_domains = ["github.com", "docs.rs", "*.sylvode.org", "stackoverflow.com"]
session_name = "default"        # 영구 상태를 위한 명명된 브라우저 세션
```

#### 백엔드 옵션

| 백엔드 | 설명 | 의존성 | 적합한 용도 |
|--------|------|--------|-------------|
| `agent_browser` | 외부 헤드리스 브라우저 도구인 `agent-browser` CLI를 호출 | PATH에 `agent-browser` 바이너리 | 일반 웹 자동화, JavaScript 중심 사이트 |
| `rust_native` | 헤드리스 Chrome/Chromium을 사용하는 내장 Rust 브라우저 구현 | Chromium 설치 | 경량 자동화, 외부 의존성 없음 |
| `computer_use` | 전체 데스크톱 상호작용을 위한 computer-use 사이드카 | Anthropic computer-use 사이드카 | OS 수준 상호작용, 복잡한 GUI 워크플로우 |

#### 도메인 제한

`allowed_domains` 리스트는 브라우저가 접근할 수 있는 도메인을 제어합니다. 도메인 매칭은 다음을 지원합니다:

- **정확한 매칭**: `"github.com"`은 `github.com`만 매칭
- **서브도메인 와일드카드**: `"*.sylvode.org"`는 `docs.sylvode.org`, `api.sylvode.org` 등을 매칭
- **와일드카드 없음**: 빈 리스트는 모든 브라우저 내비게이션을 차단

```toml
[browser]
allowed_domains = [
  "github.com",
  "*.github.com",
  "docs.rs",
  "crates.io",
  "stackoverflow.com",
  "*.sylvode.org"
]
```

### 사용법

#### browser 도구

메인 `browser` 도구는 복잡한 웹 워크플로우를 위해 여러 액션을 지원합니다:

**URL로 내비게이션:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "navigate",
    "url": "https://github.com/sylvode/prx"
  }
}
```

**폼 필드 입력:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "fill",
    "selector": "#search-input",
    "value": "PRX documentation"
  }
}
```

**요소 클릭:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "click",
    "selector": "button[type='submit']"
  }
}
```

**스크린샷 캡처:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "screenshot"
  }
}
```

**페이지 콘텐츠 추출:**

```json
{
  "name": "browser",
  "arguments": {
    "action": "content"
  }
}
```

#### browser_open 도구

URL을 열고 콘텐츠를 반환하는 간소화된 도구입니다:

```json
{
  "name": "browser_open",
  "arguments": {
    "url": "https://docs.rs/tokio/latest/tokio/"
  }
}
```

#### 다단계 워크플로우 예시

일반적인 리서치 워크플로우는 여러 브라우저 액션을 체인합니다:

1. 검색 엔진으로 내비게이션
2. 검색창에 쿼리 입력
3. 검색 버튼 클릭
4. 페이지에서 결과 추출
5. 관련 결과로 내비게이션
6. 상세 콘텐츠 추출
7. 시각적 참조를 위한 스크린샷 캡처

### 파라미터

#### browser 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 예 | -- | 수행할 액션: `"navigate"`, `"fill"`, `"click"`, `"screenshot"`, `"content"`, `"scroll"`, `"wait"`, `"back"`, `"forward"` |
| `url` | `string` | 조건부 | -- | 내비게이션할 URL (`"navigate"` 액션에 필수) |
| `selector` | `string` | 조건부 | -- | 대상 요소의 CSS 선택자 (`"fill"`, `"click"`에 필수) |
| `value` | `string` | 조건부 | -- | 입력할 값 (`"fill"` 액션에 필수) |
| `timeout_ms` | `integer` | 아니오 | `30000` | 액션 완료를 위한 최대 대기 시간 |

#### browser_open 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `url` | `string` | 예 | -- | 열고 콘텐츠를 추출할 URL |

#### 비전 도구 파라미터

**screenshot:**

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `target` | `string` | 아니오 | `"screen"` | 캡처 대상: `"screen"` 또는 윈도우 식별자 |

**image:**

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 예 | -- | 이미지 작업: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | 예 | -- | 이미지 파일 경로 |

**image_info:**

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `path` | `string` | 예 | -- | 검사할 이미지 파일 경로 |

### 백엔드 상세

#### agent-browser

`agent_browser` 백엔드는 외부 `agent-browser` CLI 도구에 위임하며, 헤드리스 Chrome 기반 자동화 환경을 제공합니다. 통신은 JSON-RPC 메시지를 사용하여 stdio를 통해 이루어집니다.

장점:
- 완전한 JavaScript 실행
- 쿠키 및 세션 영속성
- 확장 지원

#### rust_native

`rust_native` 백엔드는 Rust 바인딩을 사용하여 로컬 Chromium/Chrome 설치를 직접 제어합니다. Chrome DevTools Protocol (CDP)을 통해 통신합니다.

장점:
- 외부 바이너리 의존성 없음 (Chromium 제외)
- 서브프로세스 스폰보다 낮은 지연
- PRX 내부와의 긴밀한 통합

#### computer_use

`computer_use` 백엔드는 Anthropic의 computer-use 사이드카를 활용하여 마우스 이동, 키보드 입력, 화면 캡처를 포함한 OS 수준 상호작용을 수행합니다. 이는 브라우저 자동화를 넘어 전체 데스크톱 제어로 확장됩니다.

장점:
- 브라우저뿐만 아니라 네이티브 애플리케이션과 상호작용 가능
- 복잡한 GUI 워크플로우 지원
- 팝업, 파일 대화 상자, 시스템 프롬프트 처리

### 보안

#### 도메인 허용 목록

브라우저 도구는 엄격한 도메인 허용 목록을 강제합니다. URL로 내비게이션하기 전에:

1. URL이 파싱되고 호스트명이 추출됨
2. 호스트명이 `allowed_domains`와 대조 확인됨
3. 매칭되지 않으면 내비게이션이 차단되고 오류가 반환됨

이는 에이전트가 임의의 웹사이트에 접근하는 것을 방지하며, 악성 콘텐츠에 노출되거나 인증된 세션에서 의도치 않은 작업이 트리거되는 것을 방지합니다.

#### 세션 격리

브라우저 세션은 이름으로 격리됩니다. 다른 에이전트 세션이나 서브 에이전트는 상태 유출(쿠키, localStorage, 세션 데이터)을 방지하기 위해 별도의 브라우저 컨텍스트를 사용할 수 있습니다.

#### 콘텐츠 추출 제한

페이지 콘텐츠 추출은 과도하게 큰 페이지로 인한 메모리 고갈을 방지하기 위해 `web_search.fetch_max_chars` 제한을 따릅니다.

#### 정책 엔진

브라우저 도구 호출은 보안 정책 엔진을 통과합니다. 도구를 완전히 거부하거나, 각 내비게이션에 승인을 요구하도록 감독할 수 있습니다:

```toml
[security.tool_policy.tools]
browser = "supervised"
browser_open = "allow"
```

#### 자격 증명 안전

브라우저 도구는 브라우저 세션에 자격 증명이나 인증 토큰을 주입하지 않습니다. 에이전트가 웹사이트에서 인증해야 하는 경우 브라우저 도구를 사용하여 로그인 폼을 명시적으로 입력해야 하며, 이는 감독 정책의 적용을 받습니다.

### 관련 페이지

- [웹 검색](#web-search) -- 브라우저 자동화 없이 웹 검색
- [HTTP 요청](#http-request) -- API에 대한 프로그래밍 방식 HTTP 요청
- [셸 실행](/ko/prx/tools/#shell) -- CLI 기반 웹 상호작용(curl, wget)의 대안
- [보안 샌드박스](/ko/prx/security/#sandbox) -- 도구 실행을 위한 프로세스 격리
- [설정 참조](/ko/prx/config/reference) -- `[browser]` 설정 필드
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## 웹 검색 {#web-search}

`web_search_tool`은 PRX 에이전트가 현재 정보를 위해 웹을 검색할 수 있게 합니다. 두 가지 검색 프로바이더 -- DuckDuckGo (무료, API 키 불필요)와 Brave Search (API 키 필요) -- 를 지원하며, 에이전트가 최근 이벤트에 대한 질문에 답하거나, 문서를 조회하거나, 주제를 리서치하는 데 사용할 수 있는 구조화된 검색 결과를 반환합니다.

웹 검색은 기능 게이트가 적용되며 설정에서 `web_search.enabled = true`가 필요합니다. 활성화하면 PRX는 검색 결과에서 찾은 URL의 전체 페이지 콘텐츠를 추출하기 위한 `web_fetch` 도구도 선택적으로 등록합니다.

`web_search_tool`과 `web_fetch`의 조합은 에이전트에 완전한 웹 리서치 파이프라인을 제공합니다: 관련 페이지를 검색한 다음, 가장 유망한 결과에서 콘텐츠를 가져오고 추출합니다.

### 설정

```toml
[web_search]
enabled = true
provider = "duckduckgo"      # "duckduckgo" (무료) 또는 "brave" (API 키 필요)
max_results = 5              # 검색당 최대 결과 (1-10)
timeout_secs = 10            # 요청 타임아웃 (초)

# Brave Search (API 키 필요)
# provider = "brave"
# brave_api_key = "BSA-xxxxxxxxxxxx"

# 웹 페치 (페이지 콘텐츠 추출)
fetch_enabled = true         # web_fetch 도구 활성화
fetch_max_chars = 50000      # web_fetch가 반환하는 최대 문자 수
```

#### 프로바이더 비교

| 기능 | DuckDuckGo | Brave Search |
|------|-----------|-------------|
| 비용 | 무료 | 무료 티어 (월 2000 쿼리), 유료 플랜 가능 |
| API 키 | 불필요 | 필요 (`brave_api_key`) |
| 결과 품질 | 일반 쿼리에 좋음 | 더 높은 품질, 더 나은 구조화 |
| 레이트 리밋 | 암시적 (스로틀링 가능) | 명시적 (플랜에 따름) |
| 프라이버시 | 프라이버시 중심 | 프라이버시 중심 |
| 구조화된 데이터 | 기본 (제목, URL, 스니펫) | 풍부 (제목, URL, 스니펫, 추가 설명) |

#### 프로바이더 선택

- **DuckDuckGo**는 기본이며 `enabled = true` 외에 설정 없이 즉시 사용할 수 있습니다. 대부분의 사용 사례에 적합하며 계정이나 API 키가 필요하지 않습니다.
- **Brave Search**는 더 높은 품질의 결과와 더 풍부한 메타데이터를 제공합니다. 검색 품질이 중요하거나 안정적인 콘텐츠 추출을 위해 `web_fetch` 도구가 필요할 때 사용합니다.

### 사용법

#### web_search_tool

검색 도구는 제목, URL, 스니펫이 포함된 결과 목록을 반환합니다:

```json
{
  "name": "web_search_tool",
  "arguments": {
    "query": "Rust async runtime comparison tokio vs async-std 2026",
    "max_results": 5
  }
}
```

**예시 응답:**

```json
{
  "success": true,
  "output": "1. Comparing Tokio and async-std in 2026 - https://blog.example.com/rust-async\n   Snippet: A detailed comparison of the two main Rust async runtimes...\n\n2. Tokio documentation - https://docs.rs/tokio\n   Snippet: Tokio is an asynchronous runtime for Rust...\n\n..."
}
```

#### web_fetch

검색을 통해 관련 URL을 찾은 후 에이전트가 전체 콘텐츠를 가져오고 추출할 수 있습니다:

```json
{
  "name": "web_fetch",
  "arguments": {
    "url": "https://blog.example.com/rust-async"
  }
}
```

`web_fetch` 도구는:

1. `browser.allowed_domains`에 대해 URL 도메인을 검증
2. 페이지 콘텐츠를 가져옴
3. 읽을 수 있는 텍스트를 추출 (HTML, 스크립트, 스타일 제거)
4. `fetch_max_chars`로 잘림
5. 추출된 콘텐츠를 반환

::: warning
`web_fetch`는 `web_search.fetch_enabled = true` **그리고** `browser.allowed_domains` 설정이 모두 필요합니다. 가져오는 URL은 허용된 도메인 중 하나와 매칭되어야 합니다.
:::

### 파라미터

#### web_search_tool 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `query` | `string` | 예 | -- | 검색 쿼리 문자열 |
| `max_results` | `integer` | 아니오 | 설정 값 (`5`) | 반환할 최대 결과 수 (1-10) |

**반환:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | 검색이 완료되면 `true` |
| `output` | `string` | 제목, URL, 스니펫이 포함된 포맷된 검색 결과 |
| `error` | `string?` | 검색 실패 시 오류 메시지 (타임아웃, 프로바이더 오류 등) |

#### web_fetch 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `url` | `string` | 예 | -- | 콘텐츠를 가져오고 추출할 URL |

**반환:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | 페이지가 가져와지고 파싱되면 `true` |
| `output` | `string` | 추출된 텍스트 콘텐츠, `fetch_max_chars`로 잘림 |
| `error` | `string?` | 가져오기 실패 시 오류 메시지 (도메인 허용되지 않음, 타임아웃 등) |

### 일반적인 리서치 워크플로우

완전한 웹 리서치 워크플로우는 일반적으로 다음 패턴을 따릅니다:

1. **검색**: 에이전트가 `web_search_tool`을 사용하여 관련 페이지 찾기
2. **평가**: 에이전트가 검색 스니펫을 검토하여 가장 관련성 높은 결과 식별
3. **가져오기**: 에이전트가 `web_fetch`를 사용하여 선택된 페이지의 전체 콘텐츠 추출
4. **통합**: 에이전트가 여러 소스의 정보를 응답으로 결합

```
에이전트 사고: 사용자가 최신 Rust 릴리스 기능에 대해 물었음.
  1. [web_search_tool] query="Rust 1.82 release features changelog"
  2. [결과 검토, 상위 2개 URL 선택]
  3. [web_fetch] url="https://blog.rust-lang.org/2026/..."
  4. [web_fetch] url="https://releases.rs/docs/1.82.0/"
  5. [가져온 콘텐츠에서 응답 통합]
```

### 보안

#### 프로바이더 자격 증명

- **DuckDuckGo**: 자격 증명 불필요. 쿼리는 DuckDuckGo의 API 엔드포인트에 전송됩니다.
- **Brave Search**: `brave_api_key`는 설정 파일에 저장됩니다. PRX의 암호화된 시크릿 저장소를 사용하여 보호하세요:

```toml
[web_search]
brave_api_key = "enc:xxxxxxxxxxxxx"  # ChaCha20-Poly1305로 암호화됨
```

#### web_fetch 도메인 제한

`web_fetch` 도구는 `browser.allowed_domains` 리스트를 준수합니다. 이는 에이전트가 임의 URL에서 콘텐츠를 가져오는 것을 방지하며, 다음과 같은 위험을 방지합니다:

- 에이전트를 악성 콘텐츠에 노출 (웹 페이지를 통한 프롬프트 인젝션)
- 에이전트가 내부 URL을 가져오는 경우 서버 측 요청 위조(SSRF) 트리거
- 공격자가 제어하는 도메인으로의 DNS 또는 HTTP 요청을 통한 정보 유출

```toml
[browser]
allowed_domains = ["docs.rs", "crates.io", "github.com", "*.rust-lang.org"]
```

#### 타임아웃 보호

검색과 가져오기 작업 모두 느리거나 응답하지 않는 서버에서의 멈춤을 방지하기 위한 설정 가능한 타임아웃이 있습니다:

- `web_search.timeout_secs` (기본: 10초) -- 검색 쿼리 타임아웃
- `web_fetch`에도 네트워크 수준 타임아웃 적용

#### 콘텐츠 크기 제한

`fetch_max_chars` 설정(기본: 50,000자)은 극도로 큰 웹 페이지로 인한 메모리 고갈을 방지합니다. 이 제한을 넘는 콘텐츠는 잘립니다.

#### 정책 엔진

웹 검색 도구는 보안 정책 엔진을 통과합니다:

```toml
[security.tool_policy.tools]
web_search_tool = "allow"
web_fetch = "supervised"     # 가져오기 전 승인 필요
```

### 관련 페이지

- [HTTP 요청](#http-request) -- API에 대한 프로그래밍 방식 HTTP 요청
- [브라우저 도구](#browser) -- JavaScript 중심 사이트를 위한 전체 브라우저 자동화
- [설정 참조](/ko/prx/config/reference) -- `[web_search]` 및 `[browser]` 필드
- [시크릿 관리](/ko/prx/security/#secrets) -- API 키의 암호화 저장
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## HTTP 요청 {#http-request}

`http_request` 도구는 PRX 에이전트가 외부 API에 직접 HTTP 요청을 할 수 있게 합니다. JSON 데이터 가져오기, REST 엔드포인트 호출, 웹훅 전송과 같은 구조화된 API 상호작용을 위해 설계되었으며, 일반 웹 브라우징이 아닙니다. 이 도구는 거부 기본 도메인 정책을 강제합니다: `allowed_domains`에 명시적으로 나열된 도메인만 접근 가능합니다.

HTTP 요청은 기능 게이트가 적용되며 설정에서 `http_request.enabled = true`가 필요합니다. 웹 페이지를 렌더링하는 브라우저 도구와 달리, HTTP 요청 도구는 프로토콜 수준에서 작동하여 더 빠르고 API 통합에 더 적합합니다.

이 도구는 모든 표준 HTTP 메서드(GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS), 커스텀 헤더, 요청 본문, 설정 가능한 타임아웃을 지원합니다. 응답 본문은 메모리 고갈을 방지하기 위해 설정 가능한 최대 크기까지 캡처됩니다.

### 설정

```toml
[http_request]
enabled = true
allowed_domains = [
  "api.github.com",
  "api.openai.com",
  "api.anthropic.com",
  "httpbin.org"
]
max_response_size = 1000000   # 최대 응답 본문 크기(바이트, 1 MB)
timeout_secs = 30             # 요청 타임아웃(초)
```

#### 도메인 허용 목록

`allowed_domains` 리스트는 HTTP 요청 도구의 주요 보안 제어입니다. 이 리스트에 있는 도메인으로의 요청만 허용됩니다. 도메인 매칭 규칙:

| 패턴 | 예시 | 매칭 |
|------|------|------|
| 정확한 도메인 | `"api.github.com"` | `api.github.com`만 |
| 와일드카드 서브도메인 | `"*.github.com"` | `api.github.com`, `raw.github.com` 등 |
| 최상위 도메인 | `"github.com"` | `github.com`만 (기본적으로 서브도메인 제외) |

::: warning
빈 `allowed_domains` 리스트는 도구가 활성화되어 있어도 HTTP 요청이 허용되지 않음을 의미합니다. 이것이 안전한 기본값입니다.
:::

### 사용법

#### GET 요청

REST API에서 데이터 가져오기:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "GET",
    "url": "https://api.github.com/repos/sylvode/prx/releases/latest",
    "headers": {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer ghp_xxxxxxxxxxxx"
    }
  }
}
```

#### POST 요청

API 엔드포인트에 데이터 전송:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "POST",
    "url": "https://api.example.com/webhooks",
    "headers": {
      "Content-Type": "application/json"
    },
    "body": "{\"event\": \"task_completed\", \"data\": {\"task_id\": 42}}"
  }
}
```

#### PUT 요청

리소스 업데이트:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "PUT",
    "url": "https://api.example.com/config/settings",
    "headers": {
      "Content-Type": "application/json",
      "Authorization": "Bearer token-here"
    },
    "body": "{\"theme\": \"dark\", \"language\": \"en\"}"
  }
}
```

#### DELETE 요청

리소스 제거:

```json
{
  "name": "http_request",
  "arguments": {
    "method": "DELETE",
    "url": "https://api.example.com/items/42",
    "headers": {
      "Authorization": "Bearer token-here"
    }
  }
}
```

### 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `method` | `string` | 아니오 | `"GET"` | HTTP 메서드: `"GET"`, `"POST"`, `"PUT"`, `"PATCH"`, `"DELETE"`, `"HEAD"`, `"OPTIONS"` |
| `url` | `string` | 예 | -- | 요청할 전체 URL. HTTPS 또는 HTTP여야 합니다. 도메인이 `allowed_domains`에 있어야 합니다. |
| `headers` | `object` | 아니오 | `{}` | 요청에 포함할 HTTP 헤더의 키-값 맵 |
| `body` | `string` | 아니오 | -- | 요청 본문 (POST, PUT, PATCH 메서드용) |
| `timeout_secs` | `integer` | 아니오 | 설정 값 (`30`) | 요청별 타임아웃 재정의(초) |

**반환:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | 요청이 완료되면 `true` (2xx 이외의 상태 코드도 포함) |
| `output` | `string` | 응답 본문 (텍스트), `max_response_size`로 잘림. 구조화된 출력에 상태 코드와 헤더 포함. |
| `error` | `string?` | 요청 실패 시 오류 메시지 (도메인 차단, 타임아웃, 연결 오류) |

#### 응답 형식

도구는 다음을 포함하는 구조화된 출력을 반환합니다:

```
Status: 200 OK
Content-Type: application/json

{
  "name": "prx",
  "version": "0.8.0",
  ...
}
```

비텍스트 응답(바이너리 데이터)의 경우 도구는 본문을 포함하지 않고 응답 크기와 콘텐츠 타입을 보고합니다.

### 일반 패턴

#### API 통합

HTTP 요청 도구는 외부 서비스와 통합하는 데 일반적으로 사용됩니다:

```
에이전트 사고: 사용자가 PR의 CI 상태를 확인하고 싶어함.
  1. [http_request] GET https://api.github.com/repos/owner/repo/pulls/42/checks
  2. [JSON 응답 파싱]
  3. [사용자에게 상태 보고]
```

#### 웹훅 전달

외부 시스템에 알림 전송:

```
에이전트 사고: 작업 완료, 웹훅에 알려야 함.
  1. [http_request] POST https://hooks.slack.com/services/T.../B.../xxx
     body: {"text": "Task #42 completed successfully"}
```

#### 데이터 가져오기

분석을 위한 구조화된 데이터 검색:

```
에이전트 사고: 패키지 메타데이터를 조회해야 함.
  1. [http_request] GET https://crates.io/api/v1/crates/tokio
  2. [버전, 다운로드 수, 의존성 추출]
```

### 보안

#### 거부 기본

HTTP 요청 도구는 거부 기본 보안 모델을 사용합니다. 도메인이 `allowed_domains`에 명시적으로 나열되지 않으면 네트워크 연결 전에 요청이 차단됩니다. 이는 다음을 방지합니다:

- **서버 측 요청 위조(SSRF)**: 에이전트가 명시적으로 허용되지 않는 한 내부 네트워크 주소(`localhost`, `10.x.x.x`, `192.168.x.x`)에 요청할 수 없음
- **데이터 유출**: 에이전트가 임의의 외부 서버에 데이터를 전송할 수 없음
- **DNS 리바인딩**: 도메인은 DNS 해석 시점이 아닌 요청 시점에 확인됨

#### 자격 증명 처리

HTTP 요청 도구는 자격 증명을 자동으로 주입하지 않습니다. 에이전트가 API로 인증해야 하는 경우 도구 호출 인자에 인증 헤더를 명시적으로 포함해야 합니다. 이는 다음을 의미합니다:

- API 키가 도구 호출(및 감사 로그)에 표시됨
- 에이전트가 제공받았거나 메모리에서 검색한 자격 증명만 사용 가능
- 도메인 허용 목록에 의해 무단 도메인으로의 자격 증명 유출이 방지됨

민감한 API 호출에는 `[security.tool_policy]`를 사용하여 `http_request`를 감독 모드로 표시하는 것을 고려하세요:

```toml
[security.tool_policy.tools]
http_request = "supervised"
```

#### 응답 크기 제한

`max_response_size` 설정(기본: 1 MB)은 예기치 않게 큰 응답으로 인한 메모리 고갈을 방지합니다. 이 제한을 초과하는 응답은 잘리고 출력에 참고가 추가됩니다.

#### 타임아웃 보호

`timeout_secs` 설정(기본: 30초)은 느리거나 응답하지 않는 서버에서 에이전트가 멈추는 것을 방지합니다. 타임아웃은 연결 수준에서 강제됩니다.

#### 프록시 지원

`[proxy]`가 설정되면 HTTP 요청은 설정된 프록시를 통해 라우팅됩니다:

```toml
[proxy]
enabled = true
https_proxy = "socks5://127.0.0.1:1080"
no_proxy = ["localhost", "127.0.0.1"]
```

#### 감사 로깅

활성화되면 모든 HTTP 요청이 감사 로그에 기록됩니다:

- 요청 메서드 및 URL
- 요청 헤더 (민감한 값은 수정됨)
- 응답 상태 코드
- 응답 크기
- 성공/실패 상태

### 관련 페이지

- [웹 검색](#web-search) -- 웹 검색 및 페이지 콘텐츠 가져오기
- [브라우저 도구](#browser) -- 웹 페이지를 위한 전체 브라우저 자동화
- [MCP 통합](#mcp) -- MCP 프로토콜을 통한 외부 도구 연결
- [설정 참조](/ko/prx/config/reference) -- `[http_request]` 설정 필드
- [프록시 설정](/ko/prx/config/reference#proxy) -- 아웃바운드 프록시 설정
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## 메시징 {#messaging}

PRX는 에이전트가 통신 채널을 통해 메시지를 다시 보낼 수 있게 하는 두 가지 메시징 도구를 제공합니다. `message_send` 도구는 설정된 채널과 수신자에게 텍스트, 미디어, 음성 메시지를 보내기 위한 상위 수준 인터페이스이고, `gateway` 도구는 원시 메시지 전달을 위한 Axum HTTP/WebSocket 게이트웨이에 대한 저수준 접근을 제공합니다.

메시징 도구는 게이트웨이 수준에서 등록되며 채널이 활성일 때 사용할 수 있습니다. `message_send` 도구는 메시지를 활성 채널(Telegram, Discord, Slack, CLI 등)로 자동 라우팅하고, `gateway` 도구는 고급 사용 사례를 위한 직접 게이트웨이 프로토콜 접근을 제공합니다.

이 도구들은 인바운드 채널 시스템을 보완합니다. 채널이 사용자로부터 메시지를 수신하고 에이전트로 라우팅하는 것을 처리하는 반면, 메시징 도구는 아웃바운드 방향 -- 에이전트가 생성한 콘텐츠를 사용자에게 보내는 것을 처리합니다.

### 설정

메시징 도구는 전용 설정 섹션이 없습니다. 가용성은 채널 및 게이트웨이 설정에 따라 달라집니다:

```toml
# 게이트웨이 설정 (메시징 도구가 이에 의존)
[gateway]
host = "127.0.0.1"
port = 16830

# 채널 설정 (message_send가 활성 채널로 라우팅)
[channels_config]
cli = true
message_timeout_secs = 300

[channels_config.telegram]
bot_token = "123456:ABC-DEF..."
allowed_users = ["alice", "bob"]
stream_mode = "partial"
```

`message_send` 도구는 최소 하나의 채널이 활성일 때 사용 가능합니다. `gateway` 도구는 항상 `all_tools()`에 등록됩니다.

### 도구 참조

#### message_send

설정된 채널과 수신자에게 메시지를 보냅니다. 도구는 현재 대화가 이루어지는 채널인 활성 채널로 자동 라우팅합니다.

**텍스트 메시지 전송:**

```json
{
  "name": "message_send",
  "arguments": {
    "text": "The build completed successfully. All 42 tests passed.",
    "channel": "telegram"
  }
}
```

**미디어 (이미지/파일) 전송:**

```json
{
  "name": "message_send",
  "arguments": {
    "media_path": "/tmp/screenshot.png",
    "caption": "Current dashboard state",
    "channel": "telegram"
  }
}
```

**음성 메시지 전송:**

```json
{
  "name": "message_send",
  "arguments": {
    "voice_path": "/tmp/summary.mp3",
    "channel": "telegram"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `text` | `string` | 조건부 | -- | 텍스트 메시지 내용 (미디어/음성이 없을 때 필수) |
| `channel` | `string` | 아니오 | 활성 채널 | 대상 채널 이름 (생략 시 자동 감지) |
| `recipient` | `string` | 아니오 | 현재 사용자 | 수신자 식별자 (사용자 ID, 채팅 ID 등) |
| `media_path` | `string` | 아니오 | -- | 미디어 파일 경로 (이미지, 문서, 동영상) |
| `caption` | `string` | 아니오 | -- | 미디어 메시지 캡션 |
| `voice_path` | `string` | 아니오 | -- | 음성/오디오 파일 경로 |
| `reply_to` | `string` | 아니오 | -- | 답장할 메시지 ID (플랫폼별) |

#### gateway

Axum HTTP/WebSocket 게이트웨이를 통한 원시 메시지 전송을 위한 저수준 게이트웨이 접근. 이 도구는 `message_send`가 불충분한 고급 사용 사례를 위한 것입니다.

```json
{
  "name": "gateway",
  "arguments": {
    "action": "send",
    "payload": {
      "type": "text",
      "content": "Raw gateway message",
      "target": "ws://localhost:16830/ws"
    }
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 예 | -- | 게이트웨이 액션: `"send"`, `"broadcast"`, `"status"` |
| `payload` | `object` | 조건부 | -- | 메시지 페이로드 (`"send"` 및 `"broadcast"`에 필수) |

### 사용법

#### 자동 채널 라우팅

대부분의 경우 에이전트는 채널을 지정할 필요가 없습니다. 사용자가 Telegram을 통해 메시지를 보내면 에이전트의 응답은 자동으로 Telegram으로 라우팅됩니다:

```
사용자 (Telegram 경유): 날씨가 어때?
에이전트: [message_send를 text="현재 상하이 22도이고 맑습니다."로 호출]
       → 같은 채팅의 Telegram으로 자동 전송
```

#### 크로스 채널 메시징

에이전트는 대화가 이루어지는 채널과 다른 채널로 메시지를 보낼 수 있습니다:

```json
{
  "name": "message_send",
  "arguments": {
    "text": "Build failed! Check CI logs.",
    "channel": "discord",
    "recipient": "111222333"
  }
}
```

이는 에이전트가 하나의 채널을 모니터링하고 다른 채널로 알림을 보내는 알림 워크플로우에 유용합니다.

#### 미디어 전달

에이전트는 메시징 채널을 통해 파일, 이미지, 오디오를 보낼 수 있습니다:

1. 미디어 파일 생성 또는 다운로드
2. 임시 경로에 저장
3. `message_send`의 `media_path`로 전송

```
에이전트 사고: 사용자가 데이터 차트를 요청함.
  1. [shell] python3 generate_chart.py --output /tmp/chart.png
  2. [message_send] media_path="/tmp/chart.png", caption="월별 매출 차트"
```

#### 음성 메시지

음성을 지원하는 채널(Telegram, WhatsApp, Discord)에서 에이전트는 오디오 메시지를 보낼 수 있습니다:

```
에이전트 사고: 사용자가 음성 요약을 요청함.
  1. [tts] text="오늘의 일일 요약입니다..." output="/tmp/summary.mp3"
  2. [message_send] voice_path="/tmp/summary.mp3"
```

### 채널 라우팅 상세

명시적 `channel` 파라미터 없이 `message_send`가 호출되면 PRX는 다음 로직으로 대상 채널을 결정합니다:

1. **활성 세션 채널**: 현재 에이전트 세션과 연결된 채널 (들어오는 메시지에 의해 세션이 생성될 때 설정)
2. **기본 채널**: 세션 채널이 설정되지 않으면 첫 번째 활성 채널로 대체
3. **CLI 대체**: 채널이 설정되지 않으면 stdout으로 출력

#### 지원되는 채널 전송

| 채널 | 텍스트 | 미디어 | 음성 | 답장 |
|------|:------:|:------:|:----:|:----:|
| Telegram | 예 | 예 | 예 | 예 |
| Discord | 예 | 예 | 예 | 예 |
| Slack | 예 | 예 | 아니오 | 예 |
| WhatsApp | 예 | 예 | 예 | 예 |
| Signal | 예 | 예 | 아니오 | 예 |
| Matrix | 예 | 예 | 아니오 | 예 |
| Email | 예 | 예 (첨부) | 아니오 | 예 |
| CLI | 예 | 아니오 | 아니오 | 아니오 |

### 보안

#### 채널 인증

아웃바운드 메시지는 인바운드 메시지와 동일한 채널 정책의 적용을 받습니다. 에이전트는 설정되고 활성인 채널에만 메시지를 보낼 수 있습니다. 설정되지 않은 채널로 보내려고 하면 오류가 반환됩니다.

#### 수신자 검증

`recipient`가 지정되면 PRX는 대상 채널을 통해 수신자에 도달할 수 있는지 검증합니다. `allowed_users` 목록이 있는 채널의 경우 목록에 없는 수신자에게의 아웃바운드 메시지가 차단됩니다.

#### 레이트 리밋

아웃바운드 메시지는 채널의 레이트 리밋(플랫폼별 설정)의 적용을 받습니다. 예를 들어, Telegram은 PRX가 자동 백오프로 준수하는 API 레이트 리밋을 강제합니다.

#### 정책 엔진

메시징 도구는 보안 정책을 통해 제어할 수 있습니다:

```toml
[security.tool_policy.tools]
message_send = "allow"
gateway = "supervised"     # 원시 게이트웨이 접근에 승인 필요
```

#### 감사 로깅

모든 아웃바운드 메시지가 감사 로그에 기록됩니다:

- 대상 채널 및 수신자
- 메시지 유형 (텍스트, 미디어, 음성)
- 타임스탬프
- 전달 상태

미디어 파일 경로는 로그되지만 파일 내용은 감사 로그에 저장되지 않습니다.

### 관련 페이지

- [채널 개요](/ko/prx/channels/) -- 지원되는 19개 메시징 플랫폼 전체
- [게이트웨이](/ko/prx/gateway/) -- HTTP API 및 WebSocket 아키텍처
- [게이트웨이 HTTP API](/ko/prx/gateway/#http-api) -- REST API 엔드포인트
- [게이트웨이 WebSocket](/ko/prx/gateway/#websocket) -- 실시간 스트리밍
- [렌더링 도구 (TTS)](#media) -- 음성 메시지를 위한 텍스트 음성 변환
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## 원격 노드 {#nodes}

`nodes` 도구는 PRX 에이전트가 분산 배포에서 원격 PRX 인스턴스와 상호작용할 수 있게 합니다. 노드는 다른 머신에서 실행되는 별도의 PRX 데몬으로, 다른 하드웨어 기능, 네트워크 접근 또는 도구 설정을 가질 수 있으며, 컨트롤러 인스턴스와 페어링되어 있습니다.

`nodes` 도구를 통해 에이전트는 사용 가능한 노드를 검색하고, 상태를 확인하고, 전문 기능(예: GPU 접근)을 가진 노드로 작업을 라우팅하고, 결과를 검색할 수 있습니다. 이를 통해 워크로드 분산, 환경 특수화, 에이전트 작업의 지리적 분산이 가능합니다.

`nodes` 도구는 `all_tools()` 레지스트리에 등록되며 항상 사용할 수 있습니다. 실제 기능은 노드 설정과 원격 피어가 페어링되었는지 여부에 따라 달라집니다.

### 설정

#### 컨트롤러 모드

컨트롤러는 노드 간 작업을 조율하는 기본 PRX 인스턴스입니다:

```toml
[node]
mode = "controller"
node_id = "primary"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"          # "static" | "mdns"
peers = [
  "192.168.1.101:3121",   # GPU 호스트
  "192.168.1.102:3121",   # 스테이징 환경
]
```

#### 노드 모드

노드는 컨트롤러로부터 위임된 작업을 수락하는 PRX 인스턴스입니다:

```toml
[node]
mode = "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.101:3121"
controller = "192.168.1.100:3121"
```

#### 검색 방법

| 방법 | 설명 | 사용 사례 |
|------|------|----------|
| `static` | 설정에 명시적 피어 주소 목록 | 알려진, 안정적인 인프라 |
| `mdns` | 로컬 네트워크에서 멀티캐스트 DNS를 통한 자동 검색 | 동적 환경, 개발 |

```toml
# mDNS 검색
[node.discovery]
method = "mdns"
service_name = "_prx._tcp.local."
```

### 사용법

#### 사용 가능한 노드 나열

페어링된 모든 원격 노드를 상태와 함께 검색하고 나열:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "list"
  }
}
```

**예시 응답:**

```
Nodes:
  1. gpu-host-01 (192.168.1.101:3121) - ONLINE
     Capabilities: gpu, cuda, python
     Load: 23%

  2. staging-01 (192.168.1.102:3121) - ONLINE
     Capabilities: docker, network-access
     Load: 5%
```

#### 노드 상태 확인

특정 노드의 상태와 기능 쿼리:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "health",
    "node_id": "gpu-host-01"
  }
}
```

#### 노드에 작업 전송

실행을 위해 특정 원격 노드로 작업 라우팅:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "send",
    "node_id": "gpu-host-01",
    "task": "Run the ML inference pipeline on the uploaded dataset."
  }
}
```

#### 노드 결과 검색

이전에 전송한 작업의 결과 가져오기:

```json
{
  "name": "nodes",
  "arguments": {
    "action": "result",
    "task_id": "task_xyz789"
  }
}
```

### 파라미터

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 예 | -- | 노드 액션: `"list"`, `"health"`, `"send"`, `"result"`, `"capabilities"` |
| `node_id` | `string` | 조건부 | -- | 대상 노드 식별자 (`"health"`, `"send"`에 필수) |
| `task` | `string` | 조건부 | -- | 작업 설명 (`"send"`에 필수) |
| `task_id` | `string` | 조건부 | -- | 작업 식별자 (`"result"`에 필수) |

**반환:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | `bool` | 작업이 완료되면 `true` |
| `output` | `string` | 작업 결과 (노드 목록, 상태, 작업 결과 등) |
| `error` | `string?` | 작업 실패 시 오류 메시지 (노드 접근 불가, 작업 없음 등) |

### 아키텍처

PRX 노드 시스템은 컨트롤러-노드 토폴로지를 사용합니다:

```
┌──────────────────┐         ┌──────────────────┐
│   컨트롤러       │         │   노드 A         │
│   (기본 PRX)     │◄──────► │   (gpu-host-01)  │
│                  │  mTLS   │   GPU, CUDA      │
│   에이전트 루프  │         │   로컬 도구      │
│   ├── nodes 도구 │         └──────────────────┘
│   └── delegate   │
│                  │         ┌──────────────────┐
│                  │◄──────► │   노드 B         │
│                  │  mTLS   │   (staging-01)   │
│                  │         │   Docker, Net    │
└──────────────────┘         └──────────────────┘
```

#### 통신 프로토콜

노드는 상호 TLS (mTLS) 인증을 사용하는 TCP 상의 커스텀 프로토콜로 통신합니다:

1. **페어링**: 노드가 챌린지-응답 핸드셰이크를 통해 컨트롤러와 페어링됨 ([노드 페어링](/ko/prx/nodes/#pairing) 참조)
2. **하트비트**: 페어링된 노드가 상태와 기능을 보고하는 주기적 하트비트 전송
3. **작업 디스패치**: 컨트롤러가 직렬화된 컨텍스트와 함께 노드에 작업 전송
4. **결과 반환**: 노드가 구조화된 출력과 함께 작업 결과 반환

#### 기능 알림

각 노드는 컨트롤러가 지능적 작업 라우팅에 사용하는 기능을 알립니다:

- **하드웨어**: `gpu`, `cuda`, `tpu`, `high-memory`
- **소프트웨어**: `docker`, `python`, `rust`, `nodejs`
- **네트워크**: `network-access`, `vpn-connected`, `internal-network`
- **도구**: 노드에서 사용 가능한 PRX 도구 목록

### 일반 패턴

#### GPU 가속 작업

GPU 장착 노드로 ML 및 컴퓨팅 집약적 작업 라우팅:

```
에이전트: 사용자가 이미지 분류를 실행하고 싶어함.
  1. [nodes] action="list" → CUDA가 있는 gpu-host-01 발견
  2. [nodes] action="send", node_id="gpu-host-01", task="Run image classification on /data/images/"
  3. [완료 대기]
  4. [nodes] action="result", task_id="task_abc123"
```

#### 환경 격리

특정 환경이 필요한 작업에 노드 사용:

```
에이전트: 스테이징 환경에서 배포 스크립트를 테스트해야 함.
  1. [nodes] action="send", node_id="staging-01", task="Run deploy.sh and verify all services start"
  2. [nodes] action="result", task_id="task_def456"
```

#### 부하 분산

병렬 실행을 위해 여러 노드에 작업 분산:

```
에이전트: 3개 데이터셋을 동시에 처리.
  1. [nodes] action="send", node_id="node-a", task="Process dataset-1.csv"
  2. [nodes] action="send", node_id="node-b", task="Process dataset-2.csv"
  3. [nodes] action="send", node_id="node-c", task="Process dataset-3.csv"
  4. [세 곳 모두에서 결과 수집]
```

### 보안

#### 상호 TLS 인증

모든 노드 통신은 mTLS를 사용합니다. TLS 핸드셰이크 중 컨트롤러와 노드 모두 유효한 인증서를 제시해야 합니다. 인증서는 페어링 과정에서 교환됩니다.

#### 페어링 요구사항

노드는 작업을 교환하기 전에 페어링 핸드셰이크를 완료해야 합니다. 페어링되지 않은 노드는 연결 수준에서 거부됩니다. 페어링 프로토콜은 [노드 페어링](/ko/prx/nodes/#pairing)을 참조하세요.

#### 작업 격리

원격 노드에 전송된 작업은 노드의 보안 정책 내에서 실행됩니다. 노드의 샌드박스 설정, 도구 제한, 리소스 제한이 컨트롤러의 설정과 독립적으로 적용됩니다.

#### 네트워크 보안

- 노드 통신 포트는 알려진 컨트롤러/노드 주소만 허용하도록 방화벽을 설정해야 함
- mDNS 검색은 로컬 네트워크 세그먼트로 제한됨
- 프로덕션 배포에는 정적 피어 목록을 권장

#### 정책 엔진

`nodes` 도구는 보안 정책의 적용을 받습니다:

```toml
[security.tool_policy.tools]
nodes = "supervised"       # 원격 노드에 작업 전송 전 승인 필요
```

### 관련 페이지

- [원격 노드](/ko/prx/nodes/) -- 노드 시스템 아키텍처
- [노드 페어링](/ko/prx/nodes/#pairing) -- 페어링 프로토콜 및 인증서 교환
- [통신 프로토콜](/ko/prx/nodes/#protocol) -- 와이어 프로토콜 상세
- [보안 페어링](/ko/prx/security/policy-engine#pairing) -- 디바이스 페어링 보안 모델
- [세션 및 에이전트](/ko/prx/tools/#sessions) -- 로컬 멀티 에이전트 실행의 대안
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## 미디어 도구 {#media}

PRX는 이미지 처리, 화면 캡처, 텍스트 음성 합성, 구조화된 콘텐츠 렌더링을 포함하는 5개의 미디어 관련 도구를 포함합니다. 이 도구들을 통해 에이전트는 시각적 및 오디오 콘텐츠로 작업할 수 있습니다 -- 이미지 리사이즈, 시각적 추론을 위한 스크린샷 캡처, 음성 메시지 생성, 차트와 다이어그램 렌더링.

미디어 도구는 도구 레지스트리의 두 카테고리에 분산됩니다. 비전 도구(`image`, `image_info`, `screenshot`)는 항상 `all_tools()`에 등록됩니다. 렌더링 도구(`tts`, `canvas`)는 채널이 활성일 때 또는 무조건적으로 등록됩니다.

이 도구들은 PRX 에이전트에 멀티모달 출력 기능을 제공하여 텍스트 응답과 함께 이미지, 오디오, 시각적 아티팩트를 생성할 수 있게 합니다.

### 설정

미디어 도구는 최소한의 설정이 필요합니다. 대부분의 설정은 채널 수준(전달용) 또는 LLM 프로바이더를 통해(비전 모델 기능용) 제어됩니다:

```toml
# 브라우저 설정이 스크린샷 기능에 영향
[browser]
enabled = true
backend = "rust_native"

# 채널 설정이 TTS 전달에 영향
[channels_config.telegram]
bot_token = "..."
stream_mode = "partial"

# 전용 미디어 도구 설정 섹션 없음
# 비전 도구는 all_tools()에서 항상 사용 가능
```

### 도구 참조

#### image

이미지를 처리하고 변환합니다. 리사이즈, 크롭, 포맷 변환 작업을 지원합니다.

**이미지 리사이즈:**

```json
{
  "name": "image",
  "arguments": {
    "action": "resize",
    "path": "/home/user/photo.png",
    "width": 800,
    "height": 600
  }
}
```

**이미지 크롭:**

```json
{
  "name": "image",
  "arguments": {
    "action": "crop",
    "path": "/home/user/photo.png",
    "x": 100,
    "y": 50,
    "width": 400,
    "height": 300
  }
}
```

**포맷 변환:**

```json
{
  "name": "image",
  "arguments": {
    "action": "convert",
    "path": "/home/user/photo.png",
    "format": "jpeg",
    "output": "/home/user/photo.jpg"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 예 | -- | 작업: `"resize"`, `"crop"`, `"convert"` |
| `path` | `string` | 예 | -- | 소스 이미지 파일 경로 |
| `width` | `integer` | 조건부 | -- | 대상 너비 (리사이즈 및 크롭용) |
| `height` | `integer` | 조건부 | -- | 대상 높이 (리사이즈 및 크롭용) |
| `x` | `integer` | 조건부 | -- | 크롭 원점 X 오프셋 |
| `y` | `integer` | 조건부 | -- | 크롭 원점 Y 오프셋 |
| `format` | `string` | 조건부 | -- | 변환 대상 포맷: `"png"`, `"jpeg"`, `"webp"`, `"gif"` |
| `output` | `string` | 아니오 | 소스 덮어쓰기 | 출력 파일 경로 |

#### image_info

이미지 파일을 수정하지 않고 메타데이터와 크기를 추출합니다.

```json
{
  "name": "image_info",
  "arguments": {
    "path": "/home/user/photo.png"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `path` | `string` | 예 | -- | 이미지 파일 경로 |

**반환 정보:**

| 필드 | 설명 |
|------|------|
| Width | 이미지 너비 (픽셀) |
| Height | 이미지 높이 (픽셀) |
| Format | 이미지 포맷 (PNG, JPEG, WebP 등) |
| Color space | RGB, RGBA, 그레이스케일 등 |
| File size | 디스크상 크기 |
| DPI | 해상도 (메타데이터에서 사용 가능한 경우) |

#### screenshot

현재 화면 또는 특정 창의 스크린샷을 캡처합니다. 에이전트가 데스크톱이나 애플리케이션의 현재 상태를 관찰해야 하는 시각적 추론 작업에 유용합니다.

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "screen"
  }
}
```

```json
{
  "name": "screenshot",
  "arguments": {
    "target": "window",
    "window_name": "Firefox"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `target` | `string` | 아니오 | `"screen"` | 캡처 대상: `"screen"` (전체 화면) 또는 `"window"` (특정 창) |
| `window_name` | `string` | 조건부 | -- | 캡처할 창 제목 (`target = "window"`일 때 필수) |
| `output` | `string` | 아니오 | 자동 생성 임시 경로 | 스크린샷 출력 파일 경로 |

스크린샷은 PNG 파일로 저장됩니다. 비전 가능 LLM(GPT-4o, Claude Sonnet 등)과 함께 사용할 때 스크린샷을 시각적 분석을 위해 다음 메시지에 포함할 수 있습니다.

#### tts

텍스트 음성 합성. 텍스트를 오디오 파일로 변환하고 현재 대화에 음성 메시지로 보냅니다. 이 도구는 MP3 생성, 선택적 M4A 변환, 활성 채널을 통한 전달을 처리합니다.

```json
{
  "name": "tts",
  "arguments": {
    "text": "Good morning! Here is your daily briefing. Three tasks are due today."
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `text` | `string` | 예 | -- | 음성으로 변환할 텍스트 |
| `language` | `string` | 아니오 | `"en"` | 음성 합성 언어 코드 |
| `voice` | `string` | 아니오 | 프로바이더 기본값 | 음성 식별자 (프로바이더별) |

TTS 도구는 음성 메시지를 지원하는 활성 채널(Telegram, WhatsApp, Discord)이 필요합니다. 음성을 지원하지 않는 채널에서는 도구가 오류를 반환합니다.

**TTS 파이프라인:**

1. 텍스트가 TTS 프로바이더(내장 또는 외부)에 전송
2. 오디오가 MP3로 생성
3. 채널이 M4A를 요구하면(예: 일부 모바일 클라이언트) 자동 변환 수행
4. 오디오 파일이 `message_send`를 통해 음성 메시지로 전달

#### canvas

시각적 출력을 위한 구조화된 콘텐츠를 렌더링합니다. 테이블, 차트, 다이어그램, 포맷된 레이아웃을 지원합니다.

```json
{
  "name": "canvas",
  "arguments": {
    "type": "table",
    "data": {
      "headers": ["Name", "Status", "Score"],
      "rows": [
        ["Module A", "Passed", "98"],
        ["Module B", "Failed", "45"],
        ["Module C", "Passed", "87"]
      ]
    }
  }
}
```

```json
{
  "name": "canvas",
  "arguments": {
    "type": "diagram",
    "content": "graph LR\n  A[Input] --> B[Process]\n  B --> C[Output]"
  }
}
```

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `type` | `string` | 예 | -- | 콘텐츠 유형: `"table"`, `"chart"`, `"diagram"`, `"code"` |
| `data` | `object` | 조건부 | -- | 테이블 및 차트용 구조화된 데이터 |
| `content` | `string` | 조건부 | -- | 다이어그램(Mermaid 구문) 및 코드 블록용 텍스트 콘텐츠 |
| `format` | `string` | 아니오 | `"png"` | 출력 포맷: `"png"`, `"svg"`, `"html"` |
| `output` | `string` | 아니오 | 자동 생성 임시 경로 | 출력 파일 경로 |

### 사용 패턴

#### 시각적 추론 워크플로우

비전 가능 LLM과 함께 스크린샷을 사용하여 UI 상태 이해:

```
에이전트 사고: 웹 애플리케이션이 올바르게 보이는지 확인해야 함.
  1. [browser] action="navigate", url="https://app.example.com/dashboard"
  2. [screenshot] target="screen"
  3. [LLM 비전 분석의 스크린샷]
  4. "대시보드에 3개의 활성 알림과 하락 메트릭 차트가 표시됩니다..."
```

#### 보고서 생성

차트와 테이블로 시각적 보고서 생성:

```
에이전트 사고: 사용자가 프로젝트 상태 보고서를 원함.
  1. [memory_search] query="project status"
  2. [canvas] type="table", data={프로젝트 상태 데이터}
  3. [canvas] type="chart", data={진행 차트 데이터}
  4. [message_send] media_path="/tmp/status_table.png", caption="프로젝트 상태"
  5. [message_send] media_path="/tmp/progress_chart.png", caption="스프린트 진행"
```

#### 음성 상호작용

핸즈프리 시나리오를 위한 오디오 응답 제공:

```
에이전트 사고: 사용자가 음성 요약을 요청함.
  1. [memory_recall] query="오늘의 회의와 작업"
  2. [tts] text="오늘 3개의 회의가 있습니다. 첫 번째는 오전 10시 엔지니어링 팀..."
  → Telegram을 통해 음성 메시지 전달
```

### 보안

#### 파일시스템 접근

이미지 및 스크린샷 도구는 로컬 파일시스템에서 파일을 읽고 씁니다. 이 작업은 `file_read`와 `file_write`와 동일한 보안 정책의 적용을 받습니다:

- 경로 검증이 허용된 디렉토리 외부 접근을 방지
- 파일 쓰기 작업이 보안 정책 규칙을 준수
- 임시 파일은 기본적으로 `TMPDIR`에 기록

#### TTS 프라이버시

음성 메시지는 대화의 민감한 정보를 포함할 수 있습니다. 고려 사항:

- TTS 콘텐츠가 TTS 프로바이더(외부일 수 있음)에 전송됨
- 생성된 오디오 파일이 디스크에 임시 저장됨
- 음성 메시지가 채널을 통해 전달되며 플랫폼의 개인정보 보호 정책의 적용을 받음

#### 캔버스 콘텐츠 안전

캔버스 도구는 사용자 제공 데이터를 렌더링합니다. Mermaid 구문으로 다이어그램을 렌더링할 때 콘텐츠는 로컬에서 처리되며 외부 서비스를 관여시키지 않습니다.

#### 정책 엔진

미디어 도구는 개별적으로 제어할 수 있습니다:

```toml
[security.tool_policy.tools]
image = "allow"
image_info = "allow"
screenshot = "supervised"    # 스크린샷에 승인 필요
tts = "allow"
canvas = "allow"
```

### 관련 페이지

- [브라우저 도구](#browser) -- 스크린샷 지원이 있는 웹 자동화
- [메시징](#messaging) -- 채널을 통한 미디어 및 음성 전달
- [채널 개요](/ko/prx/channels/) -- 채널 미디어 기능 매트릭스
- [도구 개요](/ko/prx/tools/) -- 모든 도구 및 레지스트리 시스템

---

## MCP 통합 {#mcp}

PRX는 외부 MCP 서버에 연결하고 해당 도구를 에이전트에 노출하는 Model Context Protocol (MCP) 클라이언트를 구현합니다. MCP는 LLM 애플리케이션이 외부 도구 프로바이더와 통신하는 방법을 표준화하는 개방형 프로토콜로, PRX가 파일 시스템, 데이터베이스, API 등을 위한 MCP 호환 서버의 성장하는 생태계와 통합할 수 있게 합니다.

`mcp` 도구는 기능 게이트가 적용되며 `mcp.enabled = true`와 최소 하나의 서버가 정의되어야 합니다. PRX는 stdio 전송(로컬 프로세스 통신)과 HTTP 전송(원격 서버 통신)을 모두 지원합니다. MCP 서버의 도구는 `tools/list` 프로토콜 메서드를 통해 런타임에 동적으로 검색되며, 내장 도구와의 충돌을 피하기 위해 네임스페이스가 지정됩니다.

PRX는 VS Code 및 Claude Desktop에서 사용하는 것과 동일한 형식을 따르는 워크스페이스 로컬 `mcp.json` 검색도 지원하여 도구 간 MCP 서버 설정을 쉽게 공유할 수 있습니다.

### 설정

#### config.toml의 서버 정의

`[mcp.servers]` 섹션에서 MCP 서버를 정의합니다:

```toml
[mcp]
enabled = true

# ── Stdio 전송 (로컬 프로세스) ──────────────────────────
[mcp.servers.filesystem]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/docs"]
enabled = true
startup_timeout_ms = 10000
request_timeout_ms = 30000
tool_name_prefix = "fs"

[mcp.servers.github]
transport = "stdio"
command = "npx"
args = ["-y", "@modelcontextprotocol/server-github"]
env = { GITHUB_PERSONAL_ACCESS_TOKEN = "ghp_xxxxxxxxxxxx" }
tool_name_prefix = "gh"

[mcp.servers.sqlite]
transport = "stdio"
command = "uvx"
args = ["mcp-server-sqlite", "--db-path", "/home/user/data.db"]
tool_name_prefix = "sql"

# ── HTTP 전송 (원격 서버) ───────────────────────────
[mcp.servers.remote-api]
transport = "http"
url = "https://mcp.example.com/sse"
request_timeout_ms = 60000
tool_name_prefix = "api"

[mcp.servers.streamable]
transport = "streamable_http"
url = "http://localhost:8090/mcp"
request_timeout_ms = 30000
```

#### 서버별 설정

| 필드 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `enabled` | `bool` | `true` | 이 서버 활성화 또는 비활성화 |
| `transport` | `string` | `"stdio"` | 전송 유형: `"stdio"`, `"http"`, `"streamable_http"` |
| `command` | `string` | -- | stdio 전송용 명령 (예: `"npx"`, `"uvx"`, `"node"`) |
| `args` | `string[]` | `[]` | stdio 명령의 인자 |
| `url` | `string` | -- | HTTP 전송용 URL |
| `env` | `map` | `{}` | stdio 프로세스의 환경 변수 |
| `startup_timeout_ms` | `u64` | `10000` | 서버 시작을 기다리는 최대 시간 |
| `request_timeout_ms` | `u64` | `30000` | 요청별 타임아웃 |
| `tool_name_prefix` | `string` | `"mcp"` | 도구 이름의 접두사 (예: `"fs"`이면 `"fs_read_file"`) |
| `allow_tools` | `string[]` | `[]` | 도구 허용 목록 (비어있으면 검색된 모든 도구 허용) |
| `deny_tools` | `string[]` | `[]` | 도구 거부 목록 (허용 목록보다 우선) |

#### 워크스페이스 로컬 mcp.json

PRX는 VS Code 및 Claude Desktop과 동일한 형식을 따르는 워크스페이스 로컬 `mcp.json` 파일에서 MCP 서버를 검색합니다:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "node",
      "args": ["./my-mcp-server/index.js"],
      "env": { "API_KEY": "..." }
    },
    "python-tools": {
      "command": "python3",
      "args": ["-m", "my_mcp_module"],
      "env": {}
    }
  }
}
```

이 파일을 워크스페이스 루트 디렉토리에 배치합니다. PRX는 시작 시와 도구가 새로고침될 때 `mcp.json`을 확인합니다.

**안전한 런처 화이트리스트**: `mcp.json`의 명령은 안전한 런처 화이트리스트로 제한됩니다:

| 런처 | 언어 / 플랫폼 |
|------|---------------|
| `npx` | Node.js (npm) |
| `node` | Node.js |
| `python` | Python |
| `python3` | Python 3 |
| `uvx` | Python (uv) |
| `uv` | Python (uv) |
| `deno` | Deno |
| `bun` | Bun |
| `docker` | Docker |
| `cargo` | Rust |
| `go` | Go |
| `ruby` | Ruby |
| `php` | PHP |
| `dotnet` | .NET |
| `java` | Java |

이 화이트리스트에 없는 명령은 `mcp.json` 파일을 통한 임의 명령 실행을 방지하기 위해 거부됩니다.

### 사용법

#### 동적 도구 검색

MCP 도구는 MCP 클라이언트가 서버에 연결할 때 자동으로 검색됩니다. 에이전트는 도구 레지스트리의 일반 도구로 봅니다:

```
사용 가능한 MCP 도구:
  fs_read_file          - 파일 내용 읽기
  fs_write_file         - 파일에 내용 쓰기
  fs_list_directory     - 디렉토리 내용 나열
  gh_create_issue       - GitHub 이슈 생성
  gh_search_code        - GitHub에서 코드 검색
  sql_query             - SQL 쿼리 실행
  sql_list_tables       - 데이터베이스 테이블 나열
```

#### 도구 네임스페이싱

각 MCP 서버의 도구는 이름 충돌을 피하기 위해 설정된 `tool_name_prefix`가 접두사로 붙습니다:

- 접두사 `"fs"`인 서버 `filesystem`은 `fs_read_file`, `fs_write_file` 등을 노출
- 접두사 `"gh"`인 서버 `github`은 `gh_create_issue`, `gh_search_code` 등을 노출
- 접두사 `"sql"`인 서버 `sqlite`은 `sql_query`, `sql_list_tables` 등을 노출

두 서버가 같은 기본 이름의 도구를 노출하면 접두사로 구분됩니다.

#### 도구 새로고침

`mcp` 도구는 각 에이전트 턴 전에 도구를 재검색하는 `refresh()` 훅을 지원합니다. 이는 다음을 의미합니다:

- MCP 서버에 추가된 새 도구가 PRX 재시작 없이 사용 가능
- 제거된 도구는 더 이상 LLM에 제공되지 않음
- 도구 스키마 변경이 즉시 반영됨

#### 에이전트 호출

에이전트는 내장 도구와 동일한 방식으로 MCP 도구를 호출합니다:

```json
{
  "name": "gh_create_issue",
  "arguments": {
    "owner": "prx",
    "repo": "prx",
    "title": "Add support for MCP resource subscriptions",
    "body": "PRX should support MCP resource change notifications..."
  }
}
```

PRX는 이 호출을 적절한 MCP 서버로 라우팅하고, 설정된 전송을 통해 요청을 보내며, 결과를 LLM에 반환합니다.

### 전송 상세

#### Stdio 전송

Stdio 전송은 MCP 서버를 자식 프로세스로 스폰하고 JSON-RPC를 사용하여 stdin/stdout을 통해 통신합니다:

```
PRX 프로세스
    │
    ├── stdin  ──→ MCP 서버 프로세스
    └── stdout ←── MCP 서버 프로세스
```

- 서버는 첫 사용 시(지연 초기화) 또는 데몬 시작 시 시작됨
- 프로세스 수명주기는 PRX가 관리(크래시 시 자동 재시작)
- 서버의 stderr 출력은 진단을 위해 캡처됨

#### HTTP 전송

HTTP 전송은 HTTP를 통해 원격 MCP 서버에 연결합니다:

```
PRX  ──HTTP/SSE──→  원격 MCP 서버
```

- 스트리밍 응답을 위한 Server-Sent Events (SSE) 지원
- 첫 도구 호출 시 연결 설정
- 서버별 설정 가능한 헤더를 통한 인증 지원

#### Streamable HTTP 전송

Streamable HTTP 전송은 최신 MCP streamable HTTP 프로토콜을 사용합니다:

```
PRX  ──HTTP POST──→  MCP 서버 (streamable)
     ←──Streaming──
```

이 전송은 양방향 통신에서 SSE보다 효율적이며 새 MCP 서버 구현에 권장되는 전송입니다.

### 파라미터

MCP 도구 자체에는 고정된 파라미터가 없습니다. 각 MCP 서버는 `tools/list` 프로토콜 메서드를 통해 검색되는 자체 파라미터 스키마를 가진 도구를 노출합니다. 파라미터는 개별 MCP 서버 구현에 의해 정의됩니다.

MCP 메타 도구(관리용)는 다음을 지원합니다:

| 파라미터 | 타입 | 필수 | 기본값 | 설명 |
|----------|------|------|--------|------|
| `action` | `string` | 아니오 | -- | 관리 액션: `"status"`, `"refresh"`, `"servers"` |

### 보안

#### 환경 변수 정리

PRX는 인젝션 공격을 방지하기 위해 MCP 서버 프로세스에서 위험한 환경 변수를 자동으로 제거합니다:

| 제거된 변수 | 위험 |
|-------------|------|
| `LD_PRELOAD` | 라이브러리 인젝션 (Linux) |
| `DYLD_INSERT_LIBRARIES` | 라이브러리 인젝션 (macOS) |
| `NODE_OPTIONS` | Node.js 런타임 조작 |
| `PYTHONPATH` | Python 모듈 경로 하이재킹 |
| `PYTHONSTARTUP` | Python 시작 스크립트 인젝션 |
| `RUBYOPT` | Ruby 런타임 옵션 인젝션 |
| `PERL5OPT` | Perl 런타임 옵션 인젝션 |

명시적으로 설정된 `env` 변수와 안전한 시스템 변수만 자식 프로세스에 전달됩니다.

#### mcp.json 명령 화이트리스트

`mcp.json` 파일 형식은 편리하지만 잠재적으로 위험합니다. PRX는 명령을 알려진 안전한 런처 화이트리스트로 제한하여 이를 완화합니다. 이는 악의적인 `mcp.json`이 임의의 바이너리를 실행하는 것을 방지합니다.

#### 도구 허용/거부 목록

서버별 도구 필터링은 에이전트에 노출되는 도구를 제어합니다:

```toml
[mcp.servers.filesystem]
# 이 도구만 노출
allow_tools = ["read_file", "list_directory"]
# 검색되더라도 이 도구 차단
deny_tools = ["write_file", "delete_file"]
```

거부 목록은 허용 목록보다 우선합니다. 이는 기본적으로 모든 도구를 허용하되 위험한 도구를 명시적으로 차단하는 심층 방어 접근법을 가능하게 합니다.

#### 네트워크 격리

stdio 전송 서버의 경우 서버 프로세스는 샌드박스 설정을 상속합니다. 샌드박스가 네트워크 접근을 차단하면 MCP 서버도 네트워크 요청을 할 수 없습니다.

HTTP 전송 서버의 경우 원격 서버의 보안은 PRX의 통제 밖입니다. HTTP 전송 URL이 신뢰할 수 있는 서버만 가리키도록 하세요.

#### 정책 엔진

MCP 도구는 보안 정책 엔진의 적용을 받습니다:

```toml
[security.tool_policy.tools]
mcp = "allow"           # 전역적으로 모든 MCP 도구 허용
fs_write_file = "deny"  # 접두사 이름으로 특정 MCP 도구 차단
```

#### 감사 로깅

모든 MCP 도구 호출이 감사 로그에 기록됩니다:

- 서버 이름 및 도구 이름
- 인자 (민감한 값은 수정됨)
- 응답 상태
- 실행 시간

### 관련 페이지

- [설정 참조](/ko/prx/config/reference) -- `[mcp]` 및 `[mcp.servers]` 설정
- [도구 개요](/ko/prx/tools/) -- 내장 도구 및 MCP 통합 개요
- [보안 샌드박스](/ko/prx/security/#sandbox) -- MCP 서버 프로세스의 샌드박스
- [시크릿 관리](/ko/prx/security/#secrets) -- MCP 서버 자격 증명의 암호화 저장
- [셸 실행](/ko/prx/tools/#shell) -- 셸 명령을 통한 도구 실행의 대안

---

## Skillforge {#skillforge}

Skillforge는 외부 소스에서 새로운 스킬(도구)을 검색, 평가, 통합하기 위한 PRX의 자동화된 파이프라인입니다. 모든 도구를 수동으로 설정하는 대신, Skillforge가 GitHub 리포지토리와 Clawhub 레지스트리를 탐색하고, 검색된 스킬이 에이전트의 필요에 맞는지 평가하며, 통합 매니페스트를 생성할 수 있습니다 -- 모두 사람의 개입 없이.

### 개요

Skillforge 파이프라인은 세 단계로 구성됩니다:

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐
│   Scout      │────▶│   Evaluate   │────▶│  Integrate   │
│              │     │              │     │              │
│ Discover     │     │ Fitness      │     │ Manifest     │
│ skills from  │     │ scoring,     │     │ generation,  │
│ GitHub,      │     │ security     │     │ config       │
│ Clawhub      │     │ review       │     │ injection    │
└─────────────┘     └──────────────┘     └──────────────┘
```

| 단계 | 트레이트 | 책임 |
|------|---------|------|
| **Scout** | `Scout` | 설정된 소스에서 후보 스킬 검색 |
| **Evaluate** | `Evaluator` | 적합도, 보안, 호환성에 대해 각 후보 점수 산정 |
| **Integrate** | `Integrator` | 매니페스트 생성 및 도구 레지스트리에 스킬 등록 |

### 아키텍처

Skillforge는 세 가지 핵심 비동기 트레이트로 구성됩니다: `Scout` (`SearchCriteria`에 매칭되는 후보 검색), `Evaluator` (적합도와 보안에 대해 후보 점수 산정), `Integrator` (매니페스트 생성 및 스킬 등록). 각 트레이트는 여러 구현을 가질 수 있으며, 파이프라인 오케스트레이터가 이들을 순서대로 실행하면서 각 단계에서 후보를 필터링합니다.

### 설정

```toml
[skillforge]
enabled = true

# 자동 검색: 주기적으로 새 스킬을 탐색.
auto_discover = false
discover_interval_hours = 24

# 스킬이 통합되기 위한 최소 평가 점수 (0.0-1.0).
min_fitness_score = 0.7

# 검색된 스킬 통합 전 수동 승인 필요.
require_approval = true

# 검색 실행당 평가할 최대 후보 수.
max_candidates = 20
```

#### Scout 소스

Skillforge가 스킬을 검색하는 위치를 설정합니다:

```toml
[skillforge.sources.github]
enabled = true

# 검색할 GitHub 리포지토리.
# org/user 패턴 및 토픽 기반 검색 지원.
search_topics = ["prx-skill", "mcp-server", "ai-tool"]
search_orgs = ["prx", "modelcontextprotocol"]

# GitHub API 호출 레이트 리밋.
max_requests_per_hour = 30

# 더 높은 레이트 리밋을 위한 GitHub 토큰 (선택).
# token = "${GITHUB_TOKEN}"

[skillforge.sources.clawhub]
enabled = true

# Clawhub 레지스트리 엔드포인트.
registry_url = "https://registry.clawhub.dev"

# 검색할 카테고리.
categories = ["tools", "integrations", "automation"]
```

### Scout 단계

Scout는 설정된 소스에서 후보 스킬을 검색합니다. 각 소스는 `Scout` 트레이트를 다르게 구현합니다:

#### GitHub Scout

설정된 토픽, 조직, 검색 쿼리에 매칭되는 GitHub 리포지토리를 검색합니다. 매칭되는 각 리포지토리에서 scout가 추출하는 것:

- 리포지토리 메타데이터 (이름, 설명, 별, 마지막 업데이트)
- README 내용 (기능 분석용)
- 매니페스트 파일 (`prx-skill.toml`, `mcp.json`, `package.json`)
- 라이선스 정보

#### Clawhub Scout

발행된 스킬을 위해 Clawhub 레지스트리 API를 쿼리합니다. Clawhub는 다음을 포함하는 구조화된 메타데이터를 제공합니다:

- 스킬 이름, 버전, 설명
- 입출력 스키마
- 의존성 요구사항
- 호환성 태그 (PRX 버전, OS, 런타임)

#### 검색 기준

```rust
pub struct SearchCriteria {
    /// 원하는 기능을 설명하는 키워드.
    pub keywords: Vec<String>,

    /// 필수 런타임: "native", "docker", "wasm", 또는 "any".
    pub runtime: String,

    /// 최소 리포지토리 별 수 (GitHub만).
    pub min_stars: u32,

    /// 마지막 커밋의 최대 경과 일수.
    pub max_age_days: u32,

    /// 필수 라이선스 유형 (예: "MIT", "Apache-2.0").
    pub licenses: Vec<String>,
}
```

### Evaluate 단계

각 후보가 Evaluator를 통과하여 적합도 점수와 보안 평가를 생성합니다:

#### 평가 기준

| 기준 | 가중치 | 설명 |
|------|--------|------|
| **관련성** | 30% | 스킬이 검색 기준에 얼마나 잘 매칭되는지 |
| **품질** | 25% | 코드 품질 신호: 테스트, CI, 문서 |
| **보안** | 25% | 라이선스 호환성, 의존성 감사, 안전하지 않은 패턴 없음 |
| **유지보수** | 10% | 최근 커밋, 활성 메인테이너, 이슈 응답 시간 |
| **호환성** | 10% | PRX 버전 호환성, 런타임 요구사항 충족 |

#### 보안 검사

Evaluator는 자동 보안 분석을 수행합니다: 라이선스 호환성 스캔, 의존성 취약성 감사, 위험한 코드 패턴 감지(네트워크 호출, 파일시스템 접근, eval), 샌드박스 호환성 검증.

`Evaluation` 구조체는 전체 `fitness_score` (0.0-1.0), 기준별 점수, `security_status` (`safe`/`caution`/`blocked`), 사람이 읽을 수 있는 요약, 우려 사항 목록을 포함합니다.

### Integrate 단계

평가 임계값을 통과한 스킬이 통합 단계에 진입합니다:

#### 매니페스트 생성

Integrator가 스킬을 설치하고 등록하는 방법을 설명하는 `Manifest`를 생성합니다:

```toml
# 생성된 매니페스트: ~/.local/share/prx/skills/web-scraper/manifest.toml
[skill]
name = "web-scraper"
version = "1.2.0"
source = "github:example/web-scraper"
runtime = "docker"
fitness_score = 0.85
integrated_at = "2026-03-21T10:30:00Z"

[skill.tool]
name = "web_scrape"
description = "Scrape and extract structured data from web pages."

[skill.tool.parameters]
url = { type = "string", required = true, description = "URL to scrape" }
selector = { type = "string", required = false, description = "CSS selector" }
format = { type = "string", required = false, default = "text", description = "Output format" }

[skill.runtime]
image = "example/web-scraper:1.2.0"
network = "restricted"
timeout_secs = 30
```

#### 등록

매니페스트가 생성되면 스킬이 PRX 도구 레지스트리에 등록됩니다. `require_approval = true`이면 매니페스트가 검토를 위해 대기됩니다:

```bash
# 대기 중인 스킬 통합 나열
prx skillforge pending

# 대기 중인 스킬 검토
prx skillforge review web-scraper

# 통합 승인
prx skillforge approve web-scraper

# 통합 거부
prx skillforge reject web-scraper --reason "Security concerns"
```

### CLI 명령

```bash
# 수동으로 검색 실행 트리거
prx skillforge discover

# 특정 키워드로 검색
prx skillforge discover --keywords "web scraping" "data extraction"

# 특정 리포지토리 평가
prx skillforge evaluate github:example/web-scraper

# 통합된 모든 스킬 나열
prx skillforge list

# 스킬 상세 표시
prx skillforge info web-scraper

# 통합된 스킬 제거
prx skillforge remove web-scraper

# 통합된 모든 스킬 재평가 (업데이트, 보안 이슈 확인)
prx skillforge audit
```

### 자기 진화와의 통합

Skillforge는 PRX의 [자기 진화 파이프라인](/ko/prx/self-evolution/)과 통합됩니다. 에이전트가 기능 격차를 식별하면 자동으로 검색 실행을 트리거하여 -- 탐색, 평가, (승인되면) 다음 턴을 위한 매칭 스킬 통합을 수행할 수 있습니다.

### 보안 참고

- **승인 게이트** -- 프로덕션에서는 항상 `require_approval = true`로 설정하세요. 신뢰할 수 없는 코드의 자동 통합은 보안 위험입니다.
- **샌드박스 강제** -- 통합된 스킬은 내장 도구와 동일한 샌드박스 제약 내에서 실행됩니다. 샌드박스 백엔드가 설정되어 있어야 합니다.
- **소스 신뢰** -- 신뢰하는 scout 소스만 활성화하세요. 공개 GitHub 검색은 악성 리포지토리를 반환할 수 있습니다.
- **매니페스트 검토** -- 승인 전에 생성된 매니페스트를 검토하세요. `runtime`, `network`, `timeout_secs` 설정을 확인하세요.
- **감사 추적** -- 모든 Skillforge 작업이 컴플라이언스 검토를 위해 활동 로그에 기록됩니다.

### 관련 페이지

- [도구 개요](/ko/prx/tools/)
- [자기 진화 파이프라인](/ko/prx/self-evolution/pipeline)
- [보안 정책 엔진](/ko/prx/security/policy-engine)
- [런타임 백엔드](/ko/prx/agent/runtime#runtime-backends)
- [MCP 통합](#mcp)

---

## 훅 {#hooks}

PRX 훅은 에이전트 실행 중 수명주기 이벤트에 반응할 수 있는 이벤트 기반 확장 시스템을 제공합니다. 에이전트 루프의 모든 중요한 순간 -- 턴 시작, LLM 호출, 도구 호출, 오류 발생 -- 은 훅 이벤트를 방출합니다. `hooks.json` 설정 파일, WASM 플러그인 매니페스트, 또는 HTTP API를 통해 이 이벤트에 액션을 연결합니다.

훅은 설계상 **발사 후 잊기**(fire-and-forget)입니다. 에이전트 루프를 차단하지 않고, 실행 흐름을 수정하지 않으며, 대화에 데이터를 주입하지 않습니다. 따라서 핵심 에이전트 파이프라인에 지연이나 실패 모드를 도입하지 않고 감사 로깅, 메트릭 수집, 외부 알림, 부작용 자동화에 이상적입니다.

세 가지 훅 실행 백엔드가 있습니다:

- **셸 훅** -- 이벤트 페이로드를 환경 변수, 임시 파일 또는 stdin을 통해 전달하면서 외부 명령을 실행합니다. `hooks.json`에서 설정됩니다.
- **WASM 플러그인 훅** -- WASM 플러그인이 내보낸 `on-event` 함수를 호출합니다. 플러그인의 `plugin.toml` 매니페스트에서 선언됩니다.
- **이벤트 버스 훅** -- 내부 이벤트 버스의 `prx.lifecycle.<event>` 토픽에 발행합니다. 항상 활성; 설정 불필요.

### 훅 이벤트

PRX는 8가지 수명주기 이벤트를 방출합니다. 각 이벤트는 컨텍스트별 필드가 포함된 JSON 페이로드를 운반합니다.

| 이벤트 | 방출 시점 | 페이로드 필드 |
|--------|----------|--------------|
| `agent_start` | 에이전트 루프가 새 턴을 시작할 때 | `agent` (string), `session` (string) |
| `agent_end` | 에이전트 루프가 턴을 완료할 때 | `success` (bool), `messages_count` (number) |
| `llm_request` | LLM 프로바이더에 요청을 보내기 전 | `provider` (string), `model` (string), `messages_count` (number) |
| `llm_response` | LLM 응답을 받은 후 | `provider` (string), `model` (string), `duration_ms` (number), `success` (bool) |
| `tool_call_start` | 도구 실행 시작 전 | `tool` (string), `arguments` (object) |
| `tool_call` | 도구 실행 완료 후 | `tool` (string), `success` (bool), `output` (string) |
| `turn_complete` | 전체 턴 완료 (모든 도구 해결) | _(빈 객체)_ |
| `error` | 실행 중 오류 발생 | `component` (string), `message` (string) |

#### 페이로드 스키마

모든 페이로드는 JSON 객체입니다. 최상위 구조는 이벤트별 필드를 래핑합니다:

```json
{
  "event": "llm_response",
  "timestamp": "2026-03-21T08:15:30.123Z",
  "session_id": "sess_abc123",
  "payload": {
    "provider": "openai",
    "model": "gpt-4o",
    "duration_ms": 1842,
    "success": true
  }
}
```

`event`, `timestamp`, `session_id` 필드는 모든 훅 이벤트에 존재합니다. `payload` 객체는 위 테이블에 설명된 대로 이벤트 유형에 따라 달라집니다.

### 설정

셸 훅은 워크스페이스 디렉토리(`config.toml`과 같은 디렉토리)에 배치된 `hooks.json` 파일에서 설정됩니다. PRX는 이 파일의 변경을 감시하고 재시작 없이 설정을 **핫 리로드**합니다.

#### 기본 구조

```json
{
  "hooks": {
    "<event_name>": [
      {
        "command": "/path/to/script",
        "args": ["--flag", "value"],
        "env": {
          "CUSTOM_VAR": "value"
        },
        "cwd": "/working/directory",
        "timeout_ms": 5000,
        "stdin_json": true
      }
    ]
  }
}
```

각 이벤트 이름은 훅 액션 배열에 매핑됩니다. 여러 액션을 같은 이벤트에 연결할 수 있으며, 동시에 독립적으로 실행됩니다.

#### 전체 예시

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/usr/local/bin/notify",
        "args": ["--channel", "ops", "--title", "Agent Started"],
        "timeout_ms": 3000
      }
    ],
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/log_latency.py"],
        "stdin_json": true,
        "timeout_ms": 2000
      }
    ],
    "tool_call": [
      {
        "command": "/opt/hooks/audit_tool_usage.sh",
        "env": {
          "LOG_DIR": "/var/log/prx/audit"
        },
        "timeout_ms": 5000
      }
    ],
    "error": [
      {
        "command": "curl",
        "args": [
          "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

### 훅 액션 필드

각 훅 액션 객체는 다음 필드를 지원합니다:

| 필드 | 타입 | 필수 | 기본값 | 설명 |
|------|------|------|--------|------|
| `command` | string | 예 | -- | 실행 파일의 절대 경로 또는 정리된 PATH에서 찾을 수 있는 명령 이름 |
| `args` | string[] | 아니오 | `[]` | 명령에 전달되는 인자 |
| `env` | object | 아니오 | `{}` | 정리된 실행 환경에 병합되는 추가 환경 변수 |
| `cwd` | string | 아니오 | 워크스페이스 디렉토리 | 스폰된 프로세스의 작업 디렉토리 |
| `timeout_ms` | number | 아니오 | `30000` | 최대 실행 시간(밀리초). 이 제한을 초과하면 프로세스가 종료됨(SIGKILL) |
| `stdin_json` | bool | 아니오 | `false` | `true`일 때 전체 이벤트 페이로드 JSON이 stdin을 통해 프로세스에 파이프됨 |

#### `command`에 대한 참고

`command` 필드는 실행 전에 보안 검증을 거칩니다. 셸 메타문자(`;`, `|`, `&`, `` ` ``, `$()`)를 포함하면 안 됩니다 -- 셸 인젝션을 방지하기 위해 거부됩니다. 셸 기능이 필요하면 스크립트 파일로 래핑하고 `command`가 해당 스크립트를 가리키도록 합니다.

상대 경로는 워크스페이스 디렉토리를 기준으로 해석됩니다. 그러나 예측 가능성을 위해 절대 경로를 권장합니다.

### 페이로드 전달

훅 액션은 세 가지 채널을 통해 동시에 이벤트 페이로드를 수신합니다. 이 중복성은 어떤 언어의 스크립트든 가장 편리한 방법으로 데이터에 접근할 수 있도록 합니다.

#### 1. 환경 변수 (`ZERO_HOOK_PAYLOAD`)

페이로드 JSON 문자열이 `ZERO_HOOK_PAYLOAD` 환경 변수로 설정됩니다. 셸 스크립트에서 가장 간단한 접근 방법입니다:

```bash
#!/bin/bash
# 환경 변수에서 페이로드 읽기
echo "$ZERO_HOOK_PAYLOAD" | jq '.payload.tool'
```

**크기 제한**: 8 KB. 직렬화된 페이로드가 8 KB를 초과하면 환경 변수가 **설정되지 않으며** 페이로드는 임시 파일과 stdin 채널을 통해서만 사용할 수 있습니다.

#### 2. 임시 파일 (`ZERO_HOOK_PAYLOAD_FILE`)

페이로드가 임시 파일에 기록되고 파일 경로가 `ZERO_HOOK_PAYLOAD_FILE` 환경 변수에 설정됩니다. 임시 파일은 훅 프로세스 종료 후 자동으로 삭제됩니다.

```python
import os, json

payload_file = os.environ["ZERO_HOOK_PAYLOAD_FILE"]
with open(payload_file) as f:
    data = json.load(f)
print(f"Tool: {data['payload']['tool']}, Success: {data['payload']['success']}")
```

이 채널은 크기 제한이 없으며 큰 페이로드(예: 상세 출력이 있는 `tool_call`)에 권장됩니다.

#### 3. 표준 입력 (stdin)

훅 액션에서 `stdin_json`이 `true`로 설정되면 페이로드 JSON이 stdin을 통해 프로세스에 파이프됩니다. `curl -d @-`이나 `jq`처럼 기본적으로 stdin에서 읽는 명령에 유용합니다.

```bash
#!/bin/bash
# stdin에서 읽기 (훅 설정에서 stdin_json: true 필요)
read -r payload
echo "$payload" | jq -r '.payload.message'
```

### 환경 변수

모든 훅 프로세스는 `ZERO_HOOK_PAYLOAD`와 `ZERO_HOOK_PAYLOAD_FILE` 외에 다음 환경 변수를 수신합니다:

| 변수 | 설명 | 예시 |
|------|------|------|
| `ZERO_HOOK_EVENT` | 이 훅을 트리거한 이벤트 이름 | `tool_call` |
| `ZERO_HOOK_SESSION` | 현재 세션 식별자 | `sess_abc123` |
| `ZERO_HOOK_TIMESTAMP` | 이벤트의 ISO 8601 타임스탬프 | `2026-03-21T08:15:30.123Z` |
| `ZERO_HOOK_PAYLOAD` | JSON 문자열로서의 전체 페이로드 (>8 KB 시 생략) | `{"event":"tool_call",...}` |
| `ZERO_HOOK_PAYLOAD_FILE` | 페이로드를 포함하는 임시 파일 경로 | `/tmp/prx-hook-a1b2c3.json` |

실행 환경은 훅 프로세스 시작 전에 **정리**됩니다. 민감하고 위험한 환경 변수가 제거되며(아래 [보안](#보안) 참조), 위에 나열된 변수와 훅 액션의 `env` 재정의만 사용할 수 있습니다.

### WASM 플러그인 훅

WASM 플러그인은 PRX WIT (WebAssembly Interface Types) 인터페이스에 정의된 `on-event` 함수를 내보내 훅 이벤트를 구독할 수 있습니다.

#### WIT 인터페이스

```wit
interface hooks {
    /// 구독된 이벤트가 발생할 때 호출됩니다.
    /// 성공 시 Ok(()), 실패 시 Err(message)를 반환합니다.
    on-event: func(event: string, payload-json: string) -> result<_, string>;
}
```

`event` 파라미터는 이벤트 이름(예: `"tool_call"`)이고, `payload-json`은 셸 훅이 수신하는 것과 동일한 JSON 문자열로 직렬화된 전체 페이로드입니다.

#### 이벤트 구독 패턴

플러그인은 패턴 매칭을 사용하여 `plugin.toml` 매니페스트에서 수신할 이벤트를 선언합니다:

| 패턴 | 매칭 | 예시 |
|------|------|------|
| 정확한 매칭 | 하나의 특정 이벤트 | `"tool_call"` |
| 와일드카드 접미사 | 접두사에 매칭되는 모든 이벤트 | `"prx.lifecycle.*"` |
| 유니버설 | 모든 이벤트 | `"*"` |

#### 플러그인 매니페스트 예시

```toml
[plugin]
name = "audit-logger"
version = "0.1.0"
description = "Logs all lifecycle events to an audit trail"

[[capabilities]]
type = "hook"
events = ["agent_start", "agent_end", "error"]

[[capabilities]]
type = "hook"
events = ["prx.lifecycle.*"]
```

단일 플러그인이 다른 이벤트 패턴으로 여러 `[[capabilities]]` 블록을 선언할 수 있습니다. 매칭된 모든 이벤트의 합집합이 플러그인이 수신하는 이벤트를 결정합니다.

#### 실행 모델

WASM 플러그인 훅은 다른 플러그인 함수와 동일한 리소스 제한으로 WASM 샌드박스 내에서 실행됩니다. 적용 대상:

- **메모리 제한**: 플러그인의 리소스 설정에서 정의 (기본 64 MB)
- **실행 타임아웃**: 셸 훅의 `timeout_ms`와 동일 (기본 30초)
- **파일시스템 접근 없음**: WASI 기능을 통해 명시적으로 허용되지 않는 한
- **네트워크 접근 없음**: 기능 플래그를 통해 명시적으로 허용되지 않는 한

WASM 훅이 `Err(message)`를 반환하면 오류가 로그되지만 에이전트 루프에는 영향을 미치지 않습니다. 훅은 항상 발사 후 잊기입니다.

### 이벤트 버스 통합

모든 훅 이벤트는 셸이나 WASM 훅이 설정되어 있는지 여부에 관계없이 내부 이벤트 버스의 `prx.lifecycle.<event>` 토픽에 자동으로 발행됩니다.

#### 토픽 형식

```
prx.lifecycle.agent_start
prx.lifecycle.agent_end
prx.lifecycle.llm_request
prx.lifecycle.llm_response
prx.lifecycle.tool_call_start
prx.lifecycle.tool_call
prx.lifecycle.turn_complete
prx.lifecycle.error
```

#### 구독 유형

내부 컴포넌트와 플러그인은 세 가지 패턴을 사용하여 이벤트 버스 토픽을 구독할 수 있습니다:

- **정확한**: `prx.lifecycle.tool_call` -- `tool_call` 이벤트만 수신
- **와일드카드**: `prx.lifecycle.*` -- 모든 수명주기 이벤트 수신
- **계층적**: `prx.*` -- 모든 PRX 도메인 이벤트(수명주기, 메트릭 등) 수신

#### 페이로드 제한

| 제약 | 값 |
|------|------|
| 최대 페이로드 크기 | 64 KB |
| 최대 재귀 깊이 | 8 레벨 |
| 디스패치 모델 | 발사 후 잊기 (비동기) |
| 전달 보장 | 최대 1회(at-most-once) |

훅 이벤트가 다른 훅 이벤트를 트리거하면(예: 훅 스크립트가 `tool_call`을 방출하는 도구를 호출) 재귀 카운터가 증가합니다. 8 레벨 깊이에서 추가 이벤트 방출은 무한 루프를 방지하기 위해 조용히 삭제됩니다.

### HTTP API

훅은 HTTP API를 통해 프로그래밍 방식으로 관리할 수 있습니다. 모든 엔드포인트는 인증이 필요하며 JSON 응답을 반환합니다.

#### 모든 훅 나열

```
GET /api/hooks
```

응답:

```json
{
  "hooks": [
    {
      "id": "hook_01",
      "event": "error",
      "action": {
        "command": "/opt/hooks/notify_error.sh",
        "args": [],
        "timeout_ms": 5000,
        "stdin_json": false
      },
      "enabled": true,
      "created_at": "2026-03-20T10:00:00Z",
      "updated_at": "2026-03-20T10:00:00Z"
    }
  ]
}
```

#### 훅 생성

```
POST /api/hooks
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true
}
```

응답 (201 Created):

```json
{
  "id": "hook_02",
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency.py"],
    "stdin_json": true,
    "timeout_ms": 3000
  },
  "enabled": true,
  "created_at": "2026-03-21T08:00:00Z",
  "updated_at": "2026-03-21T08:00:00Z"
}
```

#### 훅 업데이트

```
PUT /api/hooks/hook_02
Content-Type: application/json

{
  "event": "llm_response",
  "action": {
    "command": "python3",
    "args": ["/opt/hooks/track_latency_v2.py"],
    "stdin_json": true,
    "timeout_ms": 5000
  },
  "enabled": true
}
```

응답 (200 OK): 업데이트된 훅 객체를 반환합니다.

#### 훅 삭제

```
DELETE /api/hooks/hook_02
```

응답 (204 No Content): 성공 시 빈 본문.

#### 훅 토글

```
PATCH /api/hooks/hook_01/toggle
```

응답 (200 OK):

```json
{
  "id": "hook_01",
  "enabled": false
}
```

이 엔드포인트는 `enabled` 상태를 전환합니다. 비활성화된 훅은 설정에 남아있지만 이벤트가 발생할 때 실행되지 않습니다.

### 보안

훅 실행은 권한 상승, 데이터 유출, 서비스 거부를 방지하기 위한 여러 보안 조치의 적용을 받습니다.

#### 차단된 환경 변수

다음 환경 변수는 훅 실행 환경에서 제거되며 훅 액션의 `env` 필드를 통해 재정의할 수 없습니다:

| 변수 | 이유 |
|------|------|
| `LD_PRELOAD` | 라이브러리 인젝션 공격 벡터 |
| `LD_LIBRARY_PATH` | 라이브러리 검색 경로 조작 |
| `DYLD_INSERT_LIBRARIES` | macOS 라이브러리 인젝션 |
| `DYLD_LIBRARY_PATH` | macOS 라이브러리 경로 조작 |
| `PATH` | PATH 하이재킹 방지; 최소한의 안전한 PATH가 제공됨 |
| `HOME` | 홈 디렉토리 스푸핑 방지 |

#### 입력 검증

- **널 바이트 거부**: `command`, `args`, `env` 키 또는 `env` 값에 널 바이트(`\0`)가 포함되면 거부됩니다. 이는 OS 수준에서 문자열을 잘라내는 널 바이트 인젝션 공격을 방지합니다.
- **셸 메타문자 거부**: `command` 필드는 `;`, `|`, `&`, `` ` ``, `$(` 또는 기타 셸 메타문자를 포함하면 안 됩니다. 이는 명령이 실수로 셸을 통해 전달되더라도 셸 인젝션을 방지합니다.
- **경로 탈출**: `cwd` 필드는 `..` 구성요소를 통해 워크스페이스 디렉토리를 벗어나지 않도록 검증됩니다.

#### 타임아웃 강제

모든 훅 프로세스는 설정된 `timeout_ms`(기본 30초)의 적용을 받습니다. 프로세스가 이 제한을 초과하면:

1. 프로세스에 `SIGTERM`이 전송됨
2. 5초 유예 기간 후 `SIGKILL`이 전송됨
3. 훅이 내부 메트릭에서 타임아웃으로 표시됨
4. 에이전트 루프는 **영향받지 않음**

#### 리소스 격리

훅 프로세스는 샌드박스 백엔드가 활성일 때 셸 도구 실행과 동일한 cgroup 및 네임스페이스 제한을 상속합니다. Docker 샌드박스 모드에서는 훅이 기본적으로 네트워크 접근 없이 별도의 컨테이너에서 실행됩니다.

### 예시

#### 감사 로깅 훅

컴플라이언스 감사를 위해 모든 도구 호출을 파일에 기록:

```json
{
  "hooks": {
    "tool_call": [
      {
        "command": "/opt/hooks/audit_log.sh",
        "env": {
          "AUDIT_LOG": "/var/log/prx/tool_audit.jsonl"
        },
        "timeout_ms": 2000
      }
    ]
  }
}
```

`/opt/hooks/audit_log.sh`:

```bash
#!/bin/bash
echo "$ZERO_HOOK_PAYLOAD" >> "$AUDIT_LOG"
```

#### 오류 알림 훅

오류 이벤트를 Slack 채널에 전송:

```json
{
  "hooks": {
    "error": [
      {
        "command": "curl",
        "args": [
          "-s", "-X", "POST",
          "-H", "Content-Type: application/json",
          "-d", "@-",
          "https://hooks.slack.com/services/T00/B00/xxxxx"
        ],
        "stdin_json": true,
        "timeout_ms": 10000
      }
    ]
  }
}
```

#### LLM 지연 메트릭 훅

모니터링 대시보드를 위한 LLM 응답 시간 추적:

```json
{
  "hooks": {
    "llm_response": [
      {
        "command": "python3",
        "args": ["/opt/hooks/metrics.py"],
        "stdin_json": true,
        "timeout_ms": 3000
      }
    ]
  }
}
```

`/opt/hooks/metrics.py`:

```python
import sys, json

data = json.load(sys.stdin)
payload = data["payload"]
provider = payload["provider"]
model = payload["model"]
duration = payload["duration_ms"]
success = payload["success"]

# StatsD, Prometheus pushgateway 또는 메트릭 백엔드에 푸시
print(f"prx.llm.duration,provider={provider},model={model} {duration}")
print(f"prx.llm.success,provider={provider},model={model} {1 if success else 0}")
```

#### 세션 수명주기 추적

사용량 분석을 위한 에이전트 세션 시작 및 종료 추적:

```json
{
  "hooks": {
    "agent_start": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["start"],
        "timeout_ms": 2000
      }
    ],
    "agent_end": [
      {
        "command": "/opt/hooks/session_tracker.sh",
        "args": ["end"],
        "timeout_ms": 2000
      }
    ]
  }
}
```

### 관련 페이지

- [셸 실행](/ko/prx/tools/#shell) -- 훅이 자주 래핑하는 셸 도구
- [MCP 통합](#mcp) -- `tool_call` 이벤트를 방출하는 외부 도구 프로토콜
- [플러그인](/ko/prx/plugins/) -- 훅 기능을 포함하는 WASM 플러그인 시스템
- [관찰성](/ko/prx/observability/) -- 훅을 보완하는 메트릭 및 트레이싱
- [보안](/ko/prx/security/) -- 훅 실행을 관장하는 샌드박스 및 정책 엔진
