---
title: CLI 레퍼런스
description: "sylvode 명령줄 도구 -- Flow 명령어와 워크스페이스 명령어, 전역 옵션, 설정, 출력 형식과 종료 코드 -- 그리고 레거시 mcp-server CLI 이름."
---
# CLI 레퍼런스

`sylvode`는 Sylvode의 명령줄 도구입니다. 두 계열의 명령어를 제공합니다.

- **Flow 명령어** -- `features`, `objects`, `collections`, `records`, `collab`, `deliveries` -- Flow 객체, Collection, 레코드, 협업 진단을 다룹니다.
- **워크스페이스 명령어** -- `projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools` -- 프로젝트, 이슈 및 워크스페이스의 나머지 요소를 다룹니다.

모든 명령어는 실행 중인 Sylvode API에 연결하며, CLI는 로컬 상태를 전혀 보관하지 않습니다. `sylvode`에는 `serve` 명령어가 없습니다. MCP 서버는 `mcp-server serve`로 시작합니다([MCP 서버](/ko/sylvode/mcp-server/) 참조).

## 설치

`sylvode`는 Sylvode 저장소의 `mcp-server` 패키지에 포함된 바이너리입니다.

```bash
cargo build --release -p mcp-server --bin sylvode
# -> target/release/sylvode
```

`cargo build --workspace --release`를 실행하면 다른 바이너리와 함께 빌드됩니다.

## 설정

`sylvode`는 Sylvode 설정 파일의 `[mcp]` 섹션을 읽으며, 환경 변수는 읽지 않습니다.

```toml
[mcp]
api_url = "http://localhost:8081"        # default: http://localhost:8081
bot_token = "opr_your_token_here"        # required: the CLI always acts as this bot
workspace_id = "your-workspace-uuid"     # required
```

`--config`로 다른 파일을 지정하지 않으면 작업 디렉터리 기준 `config/sylvode.toml` 파일을 사용합니다. 새 파일이 없으면 레거시 `config/openpr.toml`을 사용하고 stderr에 지원 중단 경고를 출력합니다. 두 파일이 모두 있으면 `--config`로 하나를 선택할 때까지 명령어가 실패합니다.

CLI는 `cli` 전송 방식으로 토큰을 제시하며, 봇 토큰은 생성 시 지정한 전송 표면에서만 동작합니다. `POST /api/v1/workspaces/{workspace_id}/bots`에 `"transport_surface": "cli"`를 지정해 토큰을 생성하세요. [봇 토큰](/ko/sylvode/workspace/#bot-tokens)을 참조하세요.

## 전역 옵션

| 옵션 | 설명 | 기본값 |
|--------|-------------|---------|
| `--config <PATH>` | 설정 파일 | `config/sylvode.toml` (레거시 `config/openpr.toml` 대체) |
| `--format <FORMAT>` | `json`(안정적인 기계용 계약) 또는 `table`(사람이 읽는 표시) | `json` |
| `--api-url <API_URL>` | `mcp.api_url`을 재정의 | -- |
| `--bot-token <BOT_TOKEN>` | `mcp.bot_token`을 재정의 | -- |

워크스페이스 명령어는 `mcp.workspace_id`를 재정의하는 `--workspace-id <WORKSPACE_ID>`도 받습니다. 토큰은 설정 파일에 두는 것이 좋습니다. `argv`로 전달한 값은 다른 로컬 프로세스가 읽을 수 있기 때문입니다.

명령어별 옵션은 `sylvode <COMMAND> --help`로 확인하세요. `sylvode`에는 `--version` 옵션이 없습니다.

## 출력과 종료 코드

두 계열은 서로 다른 출력 규칙을 따릅니다.

| | Flow 명령어 | 워크스페이스 명령어 |
|---|---|---|
| `--format json` 출력 | `schema_version`, `ok`, `command`, `data` 또는 `error`, `request_id`를 담은 간결한 `sylvode.cli.v1` 엔벨로프 | MCP 도구 계층을 통해 반환된 도구 텍스트(보기 좋게 출력된 API 엔벨로프)이며 `sylvode.cli.v1` 래퍼는 없음 |
| 실패 | stdout에 실패 엔벨로프 | stderr에 메시지, stdout은 비어 있음 |
| 종료 코드 | 아래 전체 표 | `0` 성공, `1` 실패, `2` 잘못된 인수 |
| 워크스페이스 선택 | 필요한 명령어마다 `--workspace <ID>` | 전역 `--workspace-id`, 기본값은 `mcp.workspace_id` |
| 요청 경로 | REST API 직접 호출 | MCP 도구 계층 경유(프로젝트 정책 검사 및 도구 감사 포함) |

Flow 명령어의 성공과 실패는 다음과 같습니다.

```json
{"schema_version":"sylvode.cli.v1","ok":true,"command":"objects.get","data":{},"request_id":"uuid"}
{"schema_version":"sylvode.cli.v1","ok":false,"command":"objects.get","error":{"code":"not_found","message":"...","recoverable":false,"details":{}},"request_id":"uuid"}
```

Flow 명령어 종료 코드:

| 코드 | 의미 |
|-----:|---------|
| 0 | 성공 |
| 2 | 잘못된 로컬 인수, JSON 또는 파일. 요청을 보내지 않음 |
| 3 | 인증되지 않음 |
| 4 | 금지됨, 또는 기능이나 정책이 비활성화됨 |
| 5 | 찾을 수 없음 |
| 6 | 오래되었거나 충돌하는 상태. 다시 읽은 후 재시도 |
| 7 | 잘못된 프로토콜 또는 원격 페이로드 |
| 8 | 할당량, 속도, 크기 또는 복잡도 제한 |
| 9 | 일시적 실패(드레이닝, 네트워크, 경합). 재시도해도 안전함 |
| 10 | 검증 또는 무결성 명령어가 실행되어 불일치를 발견함 |
| 11 | 서버 측의 영구적 거부. 재시도해도 소용없음 |

## 워크스페이스 명령어

| 명령어 | 개요 |
|---------|----------|
| `projects list` | 워크스페이스의 모든 프로젝트 나열 |
| `projects get <ID>` | UUID로 프로젝트 조회 |
| `projects create --key <KEY> --name <NAME> [--description <TEXT>]` | 프로젝트 생성. 키에는 대문자와 숫자만 사용할 수 있음 |
| `work-items list --project <PROJECT> [--state <STATE>]` | 프로젝트의 작업 항목 나열 |
| `work-items get <ID>` | UUID 또는 식별자(예: `PRX-42`)로 작업 항목 조회 |
| `work-items create --project <PROJECT> --title <TITLE> [--state <STATE>] [--priority <PRIORITY>] [--description <TEXT>]` | 작업 항목 생성. `--state` 기본값은 `backlog`, `--priority` 기본값은 `medium` |
| `work-items search --query <QUERY>` | 작업 항목 검색 |
| `work-items update <ID> [--state <STATE>] [--priority <PRIORITY>] [--title <TITLE>]` | 작업 항목 업데이트 |
| `comments list --work-item <WORK_ITEM>` | 작업 항목의 댓글 나열 |
| `comments create --work-item <WORK_ITEM> --content <CONTENT>` | 댓글 생성 |
| `labels list [--project <PROJECT>]` | 워크스페이스 레이블 또는 특정 프로젝트의 레이블 나열 |
| `sprints list --project <PROJECT>` | 프로젝트의 스프린트 나열 |
| `search <QUERY>` | 워크스페이스 전역 검색 |
| `files upload --file <FILE>` | 디스크의 파일 업로드 |
| `operation-logs list [--bot-id <ID>] [--tool-name <NAME>] [--outcome <OUTCOME>] [--cursor <CURSOR>] [--limit <N>]` | 메타데이터만 담은 봇 작업 기록을 최신순으로 나열(`--limit` 기본값 50) |
| `tools call --name <NAME> [--args-json <JSON>]` | 이름으로 임의의 MCP 도구를 JSON 객체 인수(기본값 `{}`)와 함께 호출 |

`tools call`은 모든 MCP 도구에 접근할 수 있으므로 전용 하위 명령어가 없는 작업도 모두 처리할 수 있습니다. 다른 도구 호출과 똑같이 스키마 검증, 정책, 감사를 거칩니다.

```bash
sylvode projects list --format table
sylvode projects create --key API --name "Backend API"
sylvode work-items create --project <project-uuid> --title "Fix login" --priority high
sylvode work-items get API-42
sylvode comments create --work-item <work-item-uuid> --content "Fixed in commit abc123"
sylvode files upload --file ./report.pdf
sylvode operation-logs list --outcome error --limit 50
sylvode tools call --name forms.list --args-json '{"project_id":"<project-uuid>"}'
```

## Flow 명령어

상태를 변경하는 명령어는 `--idempotency-key`가 필수입니다. 같은 키로 명령어를 반복하면 두 번 적용하지 않고 최초 결과를 재생합니다.

| 명령어 | 개요 |
|---------|----------|
| `features flow get` | `--workspace <ID>`. `flow_enabled`, `default_member_level`, `authz_epoch` 조회 |
| `features flow set` | `--workspace <ID> [--enabled <BOOL>] [--default-member-level <LEVEL>] --idempotency-key <K>`. 워크스페이스 관리자 전용 |
| `objects create` | `--workspace <ID> [--project <ID>] --type <TYPE> --title <TITLE> [--parent <ID>] [--embed-page <ID>] [--schema-file <FILE>] --idempotency-key <K>`. 페이지, 내비게이터 또는 Collection 생성 |
| `objects get <ID>` | `[--at-seq <N>] [--render semantic-json\|markdown]` |
| `objects query` | `--workspace <ID> [--project <ID>] [--unprojected] [--type <TYPE>] [--query <Q>] [--cursor <C>] [--limit <N>]` |
| `objects history <ID>` | `[--before-seq <N>] [--limit <N>]` |
| `objects patch <ID>` | `--patch-file <FILE> [--expected-frontier <F>] --idempotency-key <K>` |
| `objects move <ID>` | `--parent <ID> [--after <ID>] [--expected-target-frontier <F>] [--confirm-self-lockout] --idempotency-key <K>` |
| `objects grants get <ID>` / `objects grants set <ID>` | `set`: `--grant <KIND:ID=LEVEL>...` `[--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects inheritance set <ID>` | `--inherit <BOOL> [--confirm-self-lockout] [--dry-run] --idempotency-key <K>` |
| `objects link <SOURCE> <TARGET>` / `objects unlink <SOURCE>` | `link`: `--kind <TYPE>`, `unlink`: `--relation <ID>`, 둘 다 `--idempotency-key <K>` |
| `objects reference <SOURCE>` / `objects unreference <SOURCE>` | `reference`: `--target-type <TYPE> --target <ID> [--display-file <FILE>]`, `unreference`: `--reference <ID>`, 둘 다 `--idempotency-key <K>` |
| `objects convert-preview <SOURCE>` | `--frontier <F> --to <TYPE> --mapping <FILE> --idempotency-key <K>` |
| `objects convert-commit` | `--preview <ID> --frontier <F> --schema-version <N> [--confirm] --idempotency-key <K>` |
| `objects convert-status <JOB>` / `objects convert-retry <JOB>` | `convert-retry`: `[--confirm] --idempotency-key <K>` |
| `objects diff <ID>` | `--from <SEQ> --to <SEQ> [--render semantic-json\|markdown]` |
| `objects relations <ID>` | `[--direction outgoing\|incoming\|both] [--kind <TYPE>] [--cursor <C>] [--limit <N>]` |
| `objects search` | `--workspace <ID> [--project <ID>] [--unprojected] --query <Q> [--type <TYPE>] [--freshness allow-stale\|require-current] [--cursor <C>] [--limit <N>]` |
| `objects export <ID>` | `--render <RENDER> [--at-seq <N>] [--wait] --idempotency-key <K>` |
| `collections describe <ID>` / `collections query <ID>` | `query`: `--query-file <FILE> [--cursor <C>]` |
| `records create` / `records patch <ID>` | `create`: `--collection <ID>`, 둘 다 `--values-file <FILE> [--body <BODY>] --idempotency-key <K>` |
| `collab status` | `--workspace <ID>`. 워크스페이스 상태, 지연, 무결성 요약 |
| `collab inspect <ID>` | 한 객체의 문서 메타데이터. 원시 바이트는 절대 반환하지 않음 |
| `collab verify <ID>` | `[--deep] [--expected-head <N>]` |
| `collab projection-lag` | `--workspace <ID> [--project <ID>] [--cursor <C>] [--limit <N>]` |
| `collab compact <ID>` / `collab rebuild-projection <ID>` | `--dry-run` 또는 `--execute`, `--expected-head <N> [--confirm <ID>] --idempotency-key <K>` |
| `collab export <ID>` | `--idempotency-key <K>`. 한 객체의 이력 포함 패키지 |
| `collab export-workspace` | `--workspace <ID> [--include-history] --idempotency-key <K>` |
| `collab import-preview` | `--workspace <ID> --package <FILE> --mapping <FILE> --idempotency-key <K>` |
| `collab import-commit` | `--workspace <ID> --import <ID> --package-hash <H> --mapping-hash <H> --conflict-policy <P> [--confirm] --idempotency-key <K>` |
| `collab import-status` | `--workspace <ID> --import <ID> [--wait]` |
| `deliveries replay` | `--workspace <ID> --mode <MODE> --from <TIME> --to <TIME> [--event-type <E>] [--subscriber <S>] --dry-run\|--execute [--confirm] --idempotency-key <K>` |

각 명령어의 인수 목록은 해당 명령어의 `--help` 출력이 기준입니다.

## 레거시 `mcp-server` CLI

`mcp-server` 실행 파일은 여전히 아홉 가지 워크스페이스 명령어를 받습니다. `sylvode`와 동일한 명령어 정의와 핸들러를 사용하므로 표준 출력과 종료 코드가 바이트 단위로 같으며, 프로세스마다 stderr에 지원 중단 안내를 한 줄 출력합니다.

```
warning: `mcp-server projects list` is deprecated; use `sylvode projects list` instead (the mcp-server CLI subcommands are not removed before Sylvode v2.0)
```

`mcp-server serve`는 경고를 출력하지 않습니다. Flow 명령어는 `sylvode`에만 있습니다. 레거시 CLI 이름은 Sylvode v2.0 이전에는 제거되지 않습니다. [OpenPR에서 마이그레이션](/ko/sylvode/getting-started/installation#migrating-from-openpr)을 참조하세요.

## 스크립팅 예제

```bash
# Machine-readable output for jq
sylvode work-items list --project <project-uuid> --state in_progress --format json

# A Flow command reports failures in its envelope and exit code
sylvode objects get <object-uuid>
echo "exit code: $?"
```

## 함께 보기

- [MCP 서버](/ko/sylvode/mcp-server/) -- 워크스페이스 명령어가 호출하는 MCP 도구
- [설정](/ko/sylvode/configuration/) -- `[mcp]` 섹션
- [API 레퍼런스](/ko/sylvode/api/) -- REST API
