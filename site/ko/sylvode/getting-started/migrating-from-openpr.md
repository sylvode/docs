---
title: OpenPR에서 마이그레이션
description: Sylvode의 이전 이름은 OpenPR입니다. 이 페이지는 바뀐 모든 이름, 그대로 유지되는 이름, 지원 중단 경고, 충돌 규칙, 업그레이드 순서를 정리합니다.
---

# OpenPR에서 마이그레이션

Sylvode의 이전 이름은 **OpenPR**입니다. 제품, 명령줄 도구, 설정 파일, compose 변수, MCP 리소스 URI, 릴리스 아카이브, 프로토콜 헤더, 함께 제공되는 웹훅 서비스가 이제 모두 Sylvode 이름을 사용합니다. 데이터는 옮길 필요가 없습니다. REST API, MCP 도구 이름, 데이터베이스 객체, 플러그인 ABI는 기존 식별자를 유지하며, 데이터베이스나 데이터 디렉터리의 이름을 바꿀 필요도 없습니다.

## 호환 기간

- 아래에 나열된 모든 이전 이름은 **1.x 시리즈 전체 기간 동안 계속 동작**하며, 대응하는 새 이름과 같은 코드 경로를 거칩니다.
- **v1.0**부터 이전 이름을 사용하면 **지원 중단 경고**가 출력됩니다. 경고에는 이전 이름, 대체 이름, 가장 이른 제거 버전이 표시됩니다.
- 이전 이름은 **빨라도 v2.0 이후에** 제거되며, 별도로 승인된 제거 결정이 있어야 합니다. v1.0에서는 아무것도 제거하지 않습니다.

경고가 나타나는 위치:

| 사용한 이전 이름 | 위치 | 경고 문구 |
|---|---|---|
| `serve`를 제외한 모든 명령어의 `mcp-server <command>` | stderr, 프로세스당 한 번 | ``warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)`` |
| `mcp-server serve` | 없음 | 서버의 실행 파일 이름은 안정적인 서비스 레이블이므로 어떤 전송 방식에서도 경고하지 않습니다. |
| 기본 탐색으로 찾은 `config/openpr.toml` | `api`, `worker`, `mcp-server`, `sylvode`에서 프로세스당 `warn` 로그 한 줄 | `legacy configuration file config/openpr.toml was discovered by default; rename it to config/sylvode.toml or pass --config explicitly (default discovery of config/openpr.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh`가 선택한 `config/openpr.compose.toml` 또는 `config/openpr.compose.mcp.toml` | stderr, 실행마다 파일당 한 번 | `warning: legacy configuration file ./config/openpr.compose.toml is deprecated; use ./config/sylvode.compose.toml instead (./config/openpr.compose.toml is not removed before Sylvode v2.0)` |
| `scripts/start.sh`가 읽은 `OPENPR_*` 또는 `MCP_SERVER_PORT` compose 변수 | stderr, 실행마다 변수당 한 번 | `warning: legacy compose variable OPENPR_API_PORT is deprecated; use SYLVODE_API_PORT instead (OPENPR_API_PORT is not removed before Sylvode v2.0)` |
| `openpr://` MCP 리소스 URI | `resources/read` 결과 | 모든 전송 방식에서 `_meta.canonical_uri` 옆에 `_meta.deprecation = {"replaced_by": "sylvode://…", "earliest_removal": "2.0"}` |

예시 문구는 하나의 명령어, 파일 또는 변수를 보여 줍니다. 실제 출력에는 사용한 이름이 표시됩니다. CLI 경고에는 하위 명령어 이름만 나타나며 인수 값은 절대 나타나지 않습니다. `--config config/openpr.toml`을 명시하면 경고하지 않습니다. `sylvode://`로 읽으면 `_meta.deprecation`이 포함되지 않고, 리소스 본문은 바뀌지 않으며, 목록 엔드포인트는 `sylvode://` URI만 반환합니다.

경고는 표준 출력이나 종료 코드를 바꾸지 않으며, 경고 출력에 실패해도 명령어가 실패하지 않습니다.

## 바뀐 이름

### 제품 진입점

| 이전 이름 | 새 이름 |
|---|---|
| CLI로 사용하는 `mcp-server`(`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | 같은 명령어를 갖춘 `sylvode`. 두 이름에서 표준 출력과 종료 코드가 동일함 |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml`(기본 탐색) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG`(compose 변수) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP 리소스 URI | `sylvode://` |
| `openpr-<target>` 릴리스 아카이브 | `sylvode-<target>`(`openpr-<target>` 아카이브에도 같은 바이너리가 들어 있음) |
| 저장소 `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`. GitHub가 클론, 페치, 웹 링크에 대해 이전 URL을 리디렉션하므로 기존 클론은 그대로 동작합니다. 클론이 새 URL을 가리키도록 하려면 `git remote set-url origin https://github.com/sylvode/sylvode.git`을 실행하세요 |

위의 compose 변수는 `docker compose`와 `scripts/start.sh`만 읽습니다. `api`, `worker`, `mcp-server`는 환경 변수를 전혀 읽지 않으며 모든 설정을 TOML 설정 파일에서 가져옵니다. 데이터베이스 URL, JWT 시크릿, MCP 서버의 API URL, 봇 토큰, 워크스페이스처럼 이전 릴리스에서 환경 변수로 받던 애플리케이션 설정은 이제 그 파일의 키입니다. [설정 레퍼런스](../configuration/)를 참조하세요.

Flow 명령어(`features`, `objects`, `collections`, `records`, `collab`, `deliveries`)는 `sylvode`에만 있으며, `serve`는 `mcp-server`에만 있습니다.

### 웹훅 서비스

| 이전 이름 | 새 이름 |
|---|---|
| 표시 이름 OpenPR Webhook | Sylvode Webhook |
| 실행 파일 `openpr-webhook` | `sylvode-webhook` |
| 이미지 `ghcr.io/sylvode/openpr-webhook` | `ghcr.io/sylvode/sylvode-webhook`(동일한 다이제스트) |
| 아카이브 `openpr-webhook-<platform>.tar.gz` | `sylvode-webhook-<platform>.tar.gz` |
| 수신 서명 헤더 `X-OpenPR-Signature` | `X-Sylvode-Signature`(또는 `X-Webhook-Signature`) |
| 환경 변수 `OPENPR_WEBHOOK_SAFE_MODE` | `SYLVODE_WEBHOOK_SAFE_MODE` |
| `RUST_LOG` 대상 `openpr_webhook` | `sylvode_webhook` |
| 서비스 `openpr-webhook.service` / 런치 에이전트 `dev.openpr.webhook` | `sylvode-webhook.service` / `dev.sylvode.webhook` |

각 레거시 웹훅 이름은 사용될 때 프로세스당 stderr에 지원 중단 안내를 한 줄 출력합니다. 자세한 내용은 [Sylvode Webhook](/ko/sylvode-webhook/)을 참조하세요.

### 프로토콜 헤더

| 대상 | 새 식별자 | 호환 방식 |
|---|---|---|
| MCP에서 API로 보내는 귀속 헤더 | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | 1.x 기간 동안 `mcp-server`는 같은 값의 `X-OpenPR-MCP-Tool`과 `X-OpenPR-MCP-Surface`도 함께 보내므로, 새 `mcp-server`가 이전 API를 상대로도 올바르게 귀속됩니다. API는 어느 한 세트만 있어도 받아들입니다. |
| 첨부 파일 패키지 다운로드 헤더 | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | API는 같은 값의 `X-OpenPR-Attachment-Count`와 `X-OpenPR-Attachment-File-Count`도 반환합니다. |
| 발신 웹훅의 `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | 이전 토큰은 주석 부분에 남습니다. 아래 [동작 변경](#user-agent)을 참고하세요. |

## 그대로 유지되는 것

다음은 안정적인 식별자입니다. 이름이 바뀌지 않으며 제거할 계획도 없습니다.

- REST API 접두사 `/api/v1`과 스키마 식별자
- MCP 도구 이름과 입력 및 출력 스키마
- 데이터베이스, 역할, 테이블, 컬럼 이름과 마이그레이션 이력(예: `openpr` 데이터베이스와 역할)
- 플러그인 ABI: `openpr_alloc`, `openpr_invoke`, `openpr_plugin_abi_version`, `openpr-plugin-v1.wit`
- 봇 토큰 접두사 `opr_`
- compose 서비스 레이블 `api`, `worker`, `mcp-server`, `frontend`와 compose 네트워크 이름 `openpr-network`
- `mcp-server serve` 서비스 실행 파일
- 개발 및 CI용 변수인 `OPENPR_TEST_DATABASE_URL`
- 웹훅 저장소 `https://github.com/sylvode/sylvode`

## 충돌 규칙

이전 입력과 새 입력이 서로 다르면 Sylvode는 추측하지 않고 거부합니다.

- **두 설정 파일이 모두 있는 경우.** `config/sylvode.toml`과 `config/openpr.toml`이 모두 있으면 시작에 실패합니다. 두 파일을 함께 유지하는 동안에는 `--config <path>`로 하나를 명시적으로 선택하세요.
- **compose 변수 충돌.** `SYLVODE_*` 변수와 대응하는 이전 변수가 서로 다른 값으로 설정되어 있으면 `scripts/start.sh`가 오류와 함께 중단됩니다. 값이 같으면 허용됩니다.
- **귀속 헤더 충돌.** 한 필드의 표준 헤더와 레거시 헤더, 또는 둘 중 하나가 반복된 경우의 값이 서로 다르면, API는 하나를 고르지 않고 엔벨로프 코드 `401`로 요청을 거부합니다.
- **웹훅 서명 헤더 충돌.** 서명 헤더들이 서로 다른 서명을 담고 있으면, 그중 하나가 유효하더라도 Sylvode Webhook은 `401`로 요청을 거부합니다.
- **safe-mode 변수 충돌.** `SYLVODE_WEBHOOK_SAFE_MODE`와 `OPENPR_WEBHOOK_SAFE_MODE`의 값이 다르면 Sylvode Webhook은 시작을 거부합니다.

## 동작 변경: 웹훅 User-Agent {#user-agent}

`User-Agent` 헤더는 값을 하나만 담을 수 있으므로 두 이름으로 동시에 보낼 수 없습니다. 이제 발신 웹훅은 다음 값을 보냅니다.

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

각 전달 기록과 함께 저장되는 `request_headers`에도 같은 값이 담깁니다.

- 헤더 **어디에서든** `OpenPR-Webhook/1.0`을 찾는 수신 측은 계속 동작합니다.
- 헤더를 `OpenPR-Webhook/1.0`과 **정확히** 비교하거나 `OpenPR-Webhook/`로 **시작하는지** 검사하는 수신 측은 더 이상 일치하지 않습니다. 발신 측을 업그레이드하기 전에 `Sylvode-Webhook/`도 받아들이도록 수정하세요.

## 업그레이드 순서

1. 데이터베이스와 기존 설정을 백업합니다.
2. 새 바이너리를 설치합니다. 기존 `mcp-server` 호출과 이전 설정 파일은 계속 동작하며, 이제 위의 지원 중단 경고를 출력합니다.
3. 스크립트의 `mcp-server <command>`를 `sylvode <command>`로 바꿉니다. 출력과 종료 코드는 동일합니다.
4. 이전 설정을 Sylvode 파일 이름으로 복사하고(예: `config/openpr.toml`을 `config/sylvode.toml`로), 두 파일을 비교한 다음, 기본 탐색에 의존하기 전에 이전 파일을 제거하거나 보관합니다.
5. 충돌하는 값을 정의하지 않도록 하면서 compose 변수를 `SYLVODE_*` 이름으로 옮깁니다. 데이터 디렉터리나 데이터베이스의 이름을 바꿀 필요는 없습니다.
6. `User-Agent`를 정확히 일치 또는 접두사로 비교하는 웹훅 수신 측을 수정합니다.
7. MCP 리소스는 `sylvode://` URI로 읽습니다.

이전 릴리스로 롤백해도 안전합니다. 이전 릴리스는 모든 이전 이름을 유지하며, 새 헤더, 경고, `_meta.deprecation`은 무시합니다.
