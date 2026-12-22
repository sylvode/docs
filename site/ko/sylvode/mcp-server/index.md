---
title: MCP 서버
description: "Sylvode MCP 서버는 HTTP, stdio, SSE를 통해 140개의 도구, 4개의 정적 리소스, 22개의 리소스 템플릿을 노출합니다. 모든 HTTP 및 SSE 요청은 호출자 자신의 워크스페이스 봇으로 동작합니다."
---
# MCP 서버

Sylvode에는 AI 어시스턴트가 프로젝트, 이슈, 스프린트, 레이블, 댓글, 제안, 폼, 플러그인, Flow 객체 등을 다룰 수 있게 해 주는 내장 **MCP(Model Context Protocol) 서버**가 포함되어 있습니다. 서버는 **140개의 도구**를 노출합니다. 도구 개수와 정렬된 도구 이름의 해시는 `apps/mcp-server/tool-registry-baseline.json`에 고정되어 있으며 실제 레지스트리와 대조하여 검사됩니다.

서버는 `serve`로 시작하는 `mcp-server` 바이너리입니다. 데이터베이스 연결도 서명 키도 보유하지 않으며, 모든 호출을 Sylvode API로 전달합니다.

## 전송 프로토콜

| 전송 방식 | 명령어 | 엔드포인트 |
|-----------|---------|-----------|
| **HTTP** | `mcp-server serve --transport http` | `POST /mcp/rpc`, `GET /sse`, `POST /messages`, `GET /health` |
| **stdio** | `mcp-server serve --transport stdio` | stdin/stdout JSON-RPC |
| **SSE** | `mcp-server serve --transport sse` | `GET /sse`, `POST /messages`, `GET /health` -- `/mcp/rpc` 없음 |

전송 방식과 리슨 주소는 설정 파일의 `mcp.transport`(기본값 `stdio`)와 `mcp.bind_addr`(기본값 `127.0.0.1:8090`)에서 가져오며, `--transport`와 `--bind-addr`로 파일 값을 재정의할 수 있습니다. 하나의 포트에서 모든 엔드포인트를 제공하는 것은 HTTP 전송뿐입니다. 번들 compose 스택은 `serve --transport http --bind-addr 0.0.0.0:8090`으로 실행하고 `8090` 포트를 공개합니다.

## 인증 {#authentication}

**HTTP 또는 SSE 요청은 각자 자신의 호출자로서 수행됩니다.** `/mcp/rpc`, `/sse`, `/messages`는 `Authorization: Bearer <opr_ bot token>`을 요구하며 그 밖의 요청에는 `401`로 응답합니다. `/health`만 공개되어 있어 상태 확인은 계속 동작합니다. 서버는 요청이 제시한 토큰을 그대로 API에 전달하고 API가 이를 인증하므로, 모든 호출은 이름이 있는 봇이 수행하며 감사 기록에도 해당 봇이 남습니다. 공유 인바운드 시크릿은 없으며, 이 규칙을 완화하는 설정도 없습니다.

stdio 전송과 CLI에는 요청별 헤더가 없으므로 설정 파일의 `mcp.bot_token`으로 동작합니다.

봇 토큰은 하나의 워크스페이스에 속하고 `opr_` 접두사를 가지며 권한을 포함합니다. `read`(안전한 HTTP 메서드), `write`(안전하지 않은 메서드 추가), `admin`(워크스페이스 관리자로도 간주)이 있습니다. 또한 토큰은 하나의 전송 표면에 묶여 있어 API는 다른 표면에서 사용된 토큰을 거부합니다. stdio 클라이언트에는 `mcp_stdio`를, 공유 HTTP 또는 SSE 서버의 클라이언트에는 `mcp_http` 또는 `mcp_sse`를 사용하세요. 웹 UI에서 만든 토큰은 `rest` 표면을 사용하므로, MCP 토큰은 `POST /api/v1/workspaces/{workspace_id}/bots`에 `transport_surface`를 지정해 생성하세요. [봇 토큰](/ko/sylvode/workspace/#bot-tokens)을 참조하세요. 원본 토큰은 생성 시 한 번만 표시됩니다.

## 설정

서버는 Sylvode 설정 파일의 `[mcp]` 섹션을 읽으며, 환경 변수는 읽지 않습니다.

```toml
[mcp]
api_url = "http://localhost:8081"     # default; use http://api:8080 inside the compose network
bot_token = "opr_your_token_here"     # required for stdio; unused by http and sse
workspace_id = "your-workspace-uuid"  # required
transport = "stdio"                   # stdio | http | sse
bind_addr = "127.0.0.1:8090"          # http and sse only
```

전체 파일은 [설정 레퍼런스](/ko/sylvode/configuration/)를 참조하세요. `--api-url`, `--bot-token`, `--workspace-id`, `--transport`, `--bind-addr`는 파일 값을 재정의합니다. `argv`에 있는 값은 다른 로컬 프로세스가 읽을 수 있으므로 토큰은 파일에 두세요.

### Claude Desktop / Cursor / Codex (stdio)

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

`env` 블록은 없습니다. `--config`에는 절대 경로를 사용하세요. 기본값 `config/sylvode.toml`은 MCP 클라이언트가 프로세스를 시작하는 작업 디렉터리를 기준으로 해석됩니다.

### HTTP 클라이언트

하나의 공유 서버가 여러 호출자를 처리하며, 각 클라이언트는 **자신의** 봇 토큰을 보냅니다.

```json
{
  "mcpServers": {
    "sylvode": {
      "type": "http",
      "url": "http://localhost:8090/mcp/rpc",
      "headers": { "Authorization": "Bearer opr_your_own_workspace_bot_token" }
    }
  }
}
```

### HTTP 모드

```bash
# Start the MCP server
./target/release/mcp-server serve --config config/sylvode.toml --transport http --bind-addr 127.0.0.1:8090

# Health check (no token needed)
curl http://localhost:8090/health

# List the tools
curl -X POST http://localhost:8090/mcp/rpc \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

`tools/list`에 `params.project_id`를 전달하면 해당 프로젝트의 기능에 따라 필터링된 도구 집합을 반환합니다.

### SSE 모드

```bash
# 1. Open the stream; the first event names the session endpoint
curl -N -H "Accept: text/event-stream" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  http://localhost:8090/sse
# -> event: endpoint
# -> data: /messages?session_id=<uuid>

# 2. POST a request to that endpoint
curl -X POST "http://localhost:8090/messages?session_id=<uuid>" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer opr_your_own_workspace_bot_token" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"projects.list","arguments":{}}}'
# -> the response arrives on the stream as event: message
```

### Docker Compose

번들 `docker-compose.yml`은 서비스를 다음과 같이 정의합니다.

```yaml
mcp-server:
  build:
    context: .
    dockerfile: Dockerfile.prebuilt
    args:
      APP_BIN: mcp-server
  command:
    - "/app/mcp-server"
    - "serve"
    - "--config"
    - "/app/config/sylvode.toml"
    - "--transport"
    - "http"
    - "--bind-addr"
    - "0.0.0.0:8090"
  ports:
    - "${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_MCP_PORT:-8090}:8090"
  volumes:
    - ${SYLVODE_MCP_CONFIG_PATH:-./config/sylvode.compose.mcp.toml}:/app/config/sylvode.toml:ro
```

이 서비스의 설정 파일에는 `[logging]`과 `[mcp]`만 있으며, 데이터베이스 URL과 서명 키는 없습니다.

## 도구 (140)

레지스트리의 도메인별 개수:

| 도메인 | 개수 | 예시 도구 |
|--------|------:|---------------|
| Flow: 객체, Collection, 레코드, 협업, 전달, 기능 플래그 | 38 | `objects.create`, `objects.reference`, `collections.query`, `records.create`, `collab.status`, `flow.feature_get` |
| 범용 폼(폼, 레코드, 뷰, 권한, 스키마 버전, 첨부 파일) | 33 | `forms.create`, `forms.update_schema`, `form_records.create`, `form_attachments.list` |
| 작업 항목 | 11 | `work_items.create`, `work_items.get_by_identifier`, `work_items.search` |
| 시나리오 도구 | 9 | `code.change_proposal.create`, `documents.review_risk`, `approval.request` |
| 프로젝트 | 5 | `projects.list`, `projects.create` |
| 레이블 | 5 | `labels.create`, `labels.list_by_project` |
| 플러그인 | 5 | `plugins.install`, `plugins.invoke`, `plugin_invocations.list` |
| 제안 및 검사 결과 | 5 | `proposals.create`, `check_results.create` |
| 프로젝트 유형 및 리소스 | 6 | `project_types.get`, `project_resources.create` |
| 레거시 페이지 가져오기 | 4 | `legacy_pages.inventory`, `legacy_pages.import_preview` |
| 스프린트 | 4 | `sprints.create`, `sprints.update` |
| 댓글 | 3 | `comments.create`, `comments.list`, `comments.delete` |
| 컨텍스트 | 3 | `context.get_project`, `context.get_agent_policy` |
| 시나리오 템플릿 | 3 | `scenario_templates.list`, `scenario_templates.install` |
| 단일 도구 | 6 | `events.tail`, `files.upload`, `members.list`, `search.all`, `release.readiness.get`, `bot_operation_logs.list` |

정확한 매개변수 스키마를 포함한 전체 목록은 코드에서 생성됩니다. 옮겨 적은 목록에 의존하지 마세요. `list-tools` 바이너리(실행 중인 API 불필요)나 `tools/list` 호출로 확인할 수 있습니다.

```bash
cargo run --bin list-tools
```

### 자주 쓰는 도구

| 도구 | 필수 매개변수 | 설명 |
|------|---------------------|-------------|
| `projects.list` | -- | 봇 워크스페이스의 프로젝트 나열 |
| `projects.create` | `key`, `name` | 프로젝트 생성. 키에는 대문자와 숫자만 사용할 수 있음 |
| `work_items.list` | `project_id` | 선택적 필터로 작업 항목을 페이지 단위로 나열 |
| `work_items.get` | `work_item_id` | 작업 항목 조회 |
| `work_items.get_by_identifier` | `identifier` | 식별자(예: `API-42`)로 작업 항목 조회 |
| `work_items.create` | `project_id`, `title` | 작업 항목 생성. 선택 항목: `state`, `priority`, `description`, `assignee_id`, `sprint_id`, `due_at`, `attachments` |
| `work_items.update` | `work_item_id` | 작업 항목 업데이트 |
| `work_items.search` | `query` | 호출자가 접근할 수 있는 프로젝트 전반에서 작업 항목 검색 |
| `comments.create` | `work_item_id`, `content` | 댓글 생성. 내용의 `@mentions`가 해석됨 |
| `labels.create` | `name` | 워크스페이스 레이블 생성. `color`는 선택 |
| `sprints.create` | `project_id`, `name` | 스프린트 생성 |
| `proposals.create` | `title`, `content`, `project_id` | 초안 상태의 거버넌스 제안 생성 |
| `files.upload` | `filename`, `content_base64` | 파일(최대 50 MB)을 업로드하고 URL 반환 |
| `members.list` | -- | 워크스페이스 멤버와 역할 나열 |
| `search.all` | `query` | 프로젝트, 작업 항목, 댓글 검색 |

플러그인은 `tools/list`에 항목을 추가하지 않습니다. 플러그인 로직은 `plugins.invoke`를 통해 호출합니다.

## 리소스

`resources/list`는 네 개의 정적 리소스를 반환합니다.

- `sylvode://skills/openpr-mcp`
- `sylvode://guides/agents`
- `sylvode://guides/workflows`
- `sylvode://scenario-templates`

`resources/templates/list`는 22개의 리소스 템플릿을 반환합니다. 여기에는 프로젝트, 폼, 레코드, 시나리오 템플릿, 이슈 리소스와 함께 Flow 리소스인 `sylvode://objects/{object_id}`, 그 이력과 스키마, Collection 레코드, 워크스페이스 내비게이터가 포함됩니다.

`resources/read`는 모든 URI의 레거시 `openpr://` 형식도 받습니다. 동일한 본문을 반환하되 `_meta.canonical_uri`를 `sylvode://` URI로 설정하며, `openpr://`로 읽은 경우에는 `_meta.deprecation = {"replaced_by": "<sylvode:// URI>", "earliest_removal": "2.0"}`도 설정합니다. 목록 엔드포인트는 `sylvode://` URI만 반환합니다.

## 귀속 헤더

MCP 서버나 CLI가 API를 호출할 때는 `X-Sylvode-MCP-Tool`과 `X-Sylvode-MCP-Surface`, 그리고 같은 값을 담은 레거시 `X-OpenPR-MCP-Tool`과 `X-OpenPR-MCP-Surface`를 함께 보냅니다. API는 어느 쪽 헤더 세트든 받으며, 한 필드의 값이 서로 다르면 엔벨로프 코드 `401`로 요청을 거부합니다.

## 에이전트 통합

코딩 에이전트를 위해 저장소는 다음을 제공합니다.

- **AGENTS.md** (`apps/mcp-server/AGENTS.md`) -- 워크플로우 패턴과 도구 예제.
- **스킬 패키지** (`skills/openpr-mcp/SKILL.md`) -- 워크플로우 템플릿을 갖춘 관리형 스킬로, `sylvode://skills/openpr-mcp` 리소스로도 제공됩니다.

권장 워크플로우:

1. 도구 의미는 `AGENTS.md` 또는 스킬 리소스를 읽어 파악합니다.
2. 런타임에 `tools/list`를 호출하여 현재 도구와 스키마를 가져옵니다.
3. 검색, 생성, 레이블 지정, 댓글 작성의 워크플로우 패턴을 따릅니다.

## 다음 단계

- [CLI](/ko/sylvode/cli/) -- `sylvode` 워크스페이스 명령어와 `tools call`
- [API 개요](/ko/sylvode/api/) -- REST API
- [멤버 및 권한](/ko/sylvode/workspace/#members) -- 봇 토큰
- [설정](/ko/sylvode/configuration/) -- `[mcp]` 섹션
