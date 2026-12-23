---
title: 설치
description: "Docker Compose(scripts/start.sh), Podman, 또는 Rust 바이너리와 SvelteKit 프론트엔드를 소스에서 빌드하는 방식으로 Sylvode를 설치합니다."
---
# 설치

Sylvode는 `scripts/start.sh`를 통한 Docker Compose, Podman, 또는 소스 빌드로 설치할 수 있습니다. 완전한 인스턴스를 가장 빠르게 얻는 방법은 compose 방식입니다.

::: tip 권장
`scripts/start.sh`는 설정을 생성하고, 릴리스 바이너리를 빌드한 뒤 `docker compose`로 모든 서비스(PostgreSQL, API, 워커, MCP 서버, 프론트엔드)를 실행합니다.
:::

## 사전 요구 사항 {#prerequisites}

| 요구 사항 | 필요한 경우 | 비고 |
|-------------|------------|-------|
| `docker compose` 플러그인이 포함된 Docker 또는 Podman | Compose 설치 | `scripts/start.sh`가 `docker compose`를 호출합니다 |
| Rust 툴체인 | Compose 설치 및 소스 빌드 | `scripts/start.sh`가 호스트에서 `cargo build --workspace --release`를 실행하고, `Dockerfile.prebuilt`가 그 바이너리를 이미지에 복사합니다. `rust-toolchain.toml`은 Rust 1.100.1로 고정합니다 |
| `tomllib`가 포함된 Python 3(3.11+) | Compose 설치 | `scripts/start.sh`가 생성된 파일을 이것으로 검증합니다 |
| `curl` | Compose 설치 | 서비스가 응답할 때까지 기다리는 데 사용합니다 |
| Bun | 프론트엔드 소스 빌드 | compose 프론트엔드 이미지는 컨테이너 안에서 Bun으로 빌드합니다 |
| PostgreSQL 16 | 소스 빌드 | compose 스택은 `postgres:16` 이미지를 실행합니다 |

## 방법 1: Docker Compose (권장) {#method-1-docker-compose-recommended}

저장소를 클론하고 시작 스크립트를 실행합니다:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

첫 실행 시 스크립트는 다음을 수행합니다:

1. `.env.example`에서 무작위 `POSTGRES_PASSWORD`가 담긴 `.env`를 생성합니다. 이 파일은 `docker compose`와 PostgreSQL 이미지만 읽습니다.
2. 무작위 로컬 부트스트랩 시크릿으로 `config/sylvode.compose.toml`(API와 워커가 읽음)과 `config/sylvode.compose.mcp.toml`(MCP 서버가 읽음)을 생성하며, 시크릿은 출력하지 않습니다.
3. 두 파일과 `.env`를 검증합니다.
4. 릴리스 바이너리를 빌드하고 `docker compose up -d --build`를 실행합니다.
5. API, MCP 서버, 프론트엔드가 응답할 때까지 기다린 뒤 URL을 출력합니다.

생성된 파일에는 실제 시크릿이 들어 있습니다. 프로덕션에서 사용하기 전에 부트스트랩 값을 교체하고, 절대 커밋하지 마세요.

compose 파일은 다음 서비스를 정의합니다:

| 서비스 | 공개 포트 | 설명 |
|---------|----------------|-------------|
| `postgres` | 없음 (compose 네트워크 전용) | PostgreSQL 16. 데이터베이스와 역할 이름은 `openpr` |
| `api` | `8081` (컨테이너 포트 `8080`) | REST API |
| `worker` | 없음 | 백그라운드 파이프라인 |
| `mcp-server` | `8090` | MCP 서버, HTTP 전송 |
| `frontend` | `3000` (컨테이너 포트 `80`) | nginx 위의 웹 UI. `/api`를 API로 프록시 |
| `webhook` | `9090`, `connectors` 프로필에서만 | 선택적 Sylvode Webhook 수신기 |

포트는 `SYLVODE_BIND_HOST`로 달리 지정하지 않는 한 `127.0.0.1`에 공개됩니다. compose 변수는 [설정](/ko/sylvode/configuration/#docker-compose-variables)을 참조하세요.

서비스를 확인합니다:

```bash
docker compose ps
```

스크립트는 다음 옵션 중 하나도 받습니다:

| 옵션 | 효과 |
|--------|--------|
| `--check-config` | 누락된 파일을 생성하고 설정 파일과 `.env`를 검증한 뒤, 아무것도 시작하지 않고 종료 |
| `--pull` | 빌드 전에 `docker compose pull` 실행 |
| `--no-build` | `cargo build`를 건너뛰고 `target/release`에 이미 있는 바이너리(`api`, `worker`, `mcp-server`) 사용 |

::: warning 첫 계정
웹 UI에는 가입 페이지가 없습니다. 첫 계정은 데이터베이스에 사용자가 없는 동안 `POST /api/v1/auth/register`로 생성하며, 이 계정이 시스템 관리자가 됩니다. 다른 사람이 API에 접근할 수 있게 되기 전에 수행하세요. [빠른 시작](#quickstart)을 참조하세요.
:::

## 방법 2: Podman

`scripts/start.sh`는 `docker compose`를 실행하므로, Podman 호스트에서는 Podman을 구동하는 `docker` 명령(예: `podman-docker` 호환 패키지)과 compose 제공자를 함께 준비하세요. podman-compose를 사용할 때 `SYLVODE_COMPOSE_STAGED=1`을 설정하면 스크립트가 한 번 빌드한 뒤 의존성 순서대로 서비스를 하나씩 시작합니다:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip 프론트엔드 컨테이너 내부의 DNS
프론트엔드의 nginx는 요청 시점에 `api` 서비스를 해석합니다. 리졸버는 컨테이너 시작 시 컨테이너 자체의 `/etc/resolv.conf`로부터 작성되므로, 이미지를 수정하지 않아도 Docker와 Podman 네트워크 모두에서 작동합니다.
:::

루트리스 Podman에서는 `./uploads`가 컨테이너 안에서 uid 1000 소유가 아니면 `scripts/start.sh`가 경고하고, 이를 고치는 `podman unshare chown` 명령을 출력합니다.

## 방법 3: 소스에서 빌드

### 백엔드

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

바이너리는 `target/release/`에 생성됩니다:

- `api` -- REST API 서버
- `worker` -- 백그라운드 워커
- `mcp-server` -- MCP 서버 (레거시 CLI 이름이기도 함)
- `sylvode` -- 명령줄 도구
- `list-tools` -- MCP 도구 레지스트리 출력

### 데이터베이스

`scripts/dev-up.sh`는 compose의 PostgreSQL 서비스만 시작하고 `127.0.0.1:5432`에 공개합니다. 이름이 `openpr`인 데이터베이스와 역할을 가진 자체 PostgreSQL 16을 사용해도 됩니다.

`migrations/`의 SQL 파일은 API 바이너리에 컴파일되어 들어가며, API는 시작할 때 누락된 마이그레이션을 순서대로 적용합니다. 수동 마이그레이션 단계는 필요 없습니다.

### 설정

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

API와 워커를 위해 최소한 `database.url`과 `auth.jwt_secret`을, MCP 서버를 위해 `[mcp]` 섹션을 설정하세요. 호스트에서 실행하면 공개된 포트를 통해 PostgreSQL에 접근하므로, `database.url`에는 compose 호스트 이름 `postgres`가 아니라 `localhost`를 지정해야 합니다. [설정 레퍼런스](/ko/sylvode/configuration/)를 참조하세요.

### 프론트엔드

```bash
cd frontend
bun install
bun run build
```

빌드 결과물은 `frontend/build/`에 생성되는 정적 단일 페이지 앱입니다. 번들 `frontend/nginx.conf`처럼 `/api`를 API로 프록시하는 웹 서버로 서빙하세요.

### 서비스 시작

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config`는 선택 사항입니다. 모든 바이너리는 작업 디렉터리 기준으로 `config/sylvode.toml`을 찾습니다.

## 설치 확인

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

그런 다음 브라우저에서 `http://localhost:3000`을 엽니다.

## 제거

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### 소스 빌드

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## 다음 단계

- [빠른 시작](#quickstart) -- 첫 관리자, 워크스페이스, 프로젝트 생성
- [Docker 배포](/ko/sylvode/deployment/#docker) -- compose 스택 상세
- [프로덕션 배포](/ko/sylvode/deployment/#production) -- 리버스 프록시, 시크릿, 백업

---

## 빠른 시작 {#quickstart}

이 가이드는 Sylvode를 시작하고 첫 번째 워크스페이스, 프로젝트, 이슈를 생성하는 과정을 안내합니다. Docker Compose로 [설치](/ko/sylvode/getting-started/installation)를 마쳐 API가 `http://localhost:8081`에, 웹 UI가 `http://localhost:3000`에 공개되어 있다고 가정합니다.

### 1단계: Sylvode 시작

저장소 디렉터리에서 다음을 실행합니다:

```bash
bash scripts/start.sh
```

스크립트는 API, MCP 서버, 프론트엔드가 응답할 때까지 기다린 뒤 서비스 URL과 `docker compose ps` 출력을 표시합니다. 언제든지 서비스 상태를 다시 확인할 수 있습니다:

```bash
docker compose ps
```

### 2단계: 첫 관리자 생성

웹 UI에는 로그인 페이지는 있지만 가입 페이지는 없습니다. 데이터베이스에 사용자가 한 명도 없는 동안에는 `POST /api/v1/auth/register`가 인증 없이 첫 계정을 생성하고 시스템 `admin` 역할을 부여합니다:

```bash
curl -X POST http://localhost:8081/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "name": "Admin",
    "password": "a-long-password"
  }'
```

`email`, `name`, `password`는 필수이며, 비밀번호는 8자 이상이어야 합니다.

::: warning 첫 계정만 공개 등록 가능
사용자가 한 명이라도 존재하면 같은 엔드포인트는 시스템 관리자의 bearer 토큰을 요구하며 일반 `user` 계정을 생성합니다. 다른 사람이 API에 접근할 수 있게 되기 전에 첫 계정을 만드세요. 추가 계정은 관리자가 웹 UI의 **관리자 → 사용자**에서 생성합니다.
:::

대신 데이터가 채워진 데모를 원한다면 `scripts/bootstrap-restaurant-demo.sh`가 데모 계정, 워크스페이스, 샘플 레코드가 담긴 `restaurant_ordering_default` 프로젝트, 워크스페이스 봇 토큰을 생성합니다. 이 스크립트는 `OPENPR_DEMO_ALLOW_REMOTE=1`이 설정되지 않으면 로컬이 아닌 API URL을 거부합니다.

### 3단계: 로그인 및 워크스페이스 생성

`http://localhost:3000`을 열고 2단계에서 만든 계정으로 로그인한 뒤 워크스페이스를 생성합니다:

1. **워크스페이스**를 열고 워크스페이스 생성을 선택합니다.
2. 이름을 입력합니다. 슬러그는 이름으로부터 생성되며 편집할 수 있습니다.
3. 확인합니다.

워크스페이스는 프로젝트, 멤버, 레이블, 봇 토큰의 최상위 컨테이너입니다. 워크스페이스를 생성한 사용자가 **owner**가 됩니다.

### 4단계: 프로젝트 생성

워크스페이스 안에서 프로젝트를 생성합니다:

1. 이름과 프로젝트 키(예: `API`)를 입력합니다. 키에는 대문자와 숫자만 사용할 수 있습니다.
2. 프로젝트 유형을 선택합니다.
3. 확인합니다.

이슈 식별자는 프로젝트 키와 프로젝트별 일련번호를 조합합니다(예: `API-1`, `API-2`).

### 5단계: 이슈 생성

프로젝트를 열고 제목과, 선택적으로 설명, 상태, 우선순위, 담당자, 마감일을 입력해 이슈를 생성합니다. 이슈는 REST API로도 생성할 수 있습니다:

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <access_token>" \
  -d '{
    "title": "Set up CI pipeline",
    "state": "todo",
    "priority": "high"
  }'
```

`access_token`은 `POST /api/v1/auth/login`이 반환합니다([인증](/ko/sylvode/api/#authentication) 참조). `state`를 생략하면 프로젝트의 기본 상태가 사용되고, `priority`를 생략하면 `medium`이 됩니다.

### 6단계: 칸반 보드 사용

프로젝트의 **보드** 뷰를 엽니다. 이슈는 워크플로우 상태마다 하나의 열로 배치됩니다. 기본 제공 워크플로우의 열은 다음과 같습니다:

| 열 | 상태 |
|--------|-------|
| Backlog | `backlog` |
| Todo | `todo` |
| In Progress | `in_progress` |
| Done | `done` |

프로젝트는 대신 커스텀 워크플로우를 사용할 수 있습니다. [워크플로우 상태](/ko/sylvode/issues/#workflow)를 참조하세요.

### 7단계: 팀 멤버 추가

멤버는 기존 사용자 계정입니다. **워크스페이스 → 멤버**를 열고 사용자를 검색한 뒤 역할을 선택해 추가합니다.

| 역할 | 부여 방식 |
|------|--------------|
| `owner` | 워크스페이스 생성자입니다. owner의 역할은 변경할 수 없습니다. |
| `admin` | 멤버를 추가하거나 편집할 때 선택합니다. admin은 멤버와 워크스페이스 설정을 관리합니다. |
| `member` | 멤버를 추가하거나 편집할 때 선택합니다. |

정확한 규칙은 [멤버 및 권한](/ko/sylvode/workspace/#members)을 참조하세요.

### 8단계: AI 어시스턴트 연결 (선택 사항)

1. MCP stdio 전송용 봇 토큰을 생성합니다. 봇 토큰은 사용하는 전송 방식에 묶이며, 웹 UI에서 만든 토큰은 REST 직접 사용용이므로 이 토큰은 워크스페이스 owner 또는 admin으로서 API로 생성합니다:

   ```bash
   curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/bots \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <access_token>" \
     -d '{"name": "Claude Assistant", "permissions": ["write"], "transport_surface": "mcp_stdio"}'
   ```

   응답에는 원본 `token`이 한 번만 포함되므로 복사해 두세요.
2. 토큰과 워크스페이스 ID를 Sylvode 설정 파일의 `[mcp]` 섹션에 넣습니다:

   ```toml
   [mcp]
   api_url = "http://localhost:8081"
   bot_token = "opr_your_token_here"
   workspace_id = "your-workspace-uuid"
   ```

3. MCP 클라이언트가 이 파일과 함께 `mcp-server` 바이너리를 실행하도록 설정합니다. Claude Desktop의 경우:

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

`mcp-server` 바이너리는 환경 변수를 읽지 않으므로 `env` 블록은 없습니다. 작업 디렉터리는 클라이언트가 정하므로 절대 경로를 사용하세요. 이제 어시스턴트가 프로젝트 목록 조회, 이슈 생성, 스프린트 관리 등 다른 MCP 도구를 호출할 수 있습니다. HTTP 및 SSE 전송 방식은 [MCP 서버](/ko/sylvode/mcp-server/)를 참조하세요.

### 다음 단계

- [워크스페이스 관리](/ko/sylvode/workspace/) -- 워크스페이스, 프로젝트, 멤버
- [이슈 및 워크플로우](/ko/sylvode/issues/) -- 이슈 필드와 상태
- [스프린트 계획](/ko/sylvode/issues/#sprints) -- 스프린트
- [거버넌스 센터](/ko/sylvode/governance/) -- 제안, 투표, 신뢰 점수
- [API 레퍼런스](/ko/sylvode/api/) -- REST API
- [MCP 서버](/ko/sylvode/mcp-server/) -- MCP 전송 방식과 도구
- [CLI](/ko/sylvode/cli/) -- `sylvode` 명령줄 도구

---

## OpenPR에서 마이그레이션 {#migrating-from-openpr}

Sylvode의 이전 이름은 **OpenPR**입니다. 제품, 명령줄 도구, 설정 파일, compose 변수, MCP 리소스 URI, 릴리스 아카이브, 프로토콜 헤더, 함께 제공되는 웹훅 서비스가 이제 모두 Sylvode 이름을 사용합니다. 데이터는 옮길 필요가 없습니다. REST API, MCP 도구 이름, 데이터베이스 객체, 플러그인 ABI는 기존 식별자를 유지하며, 데이터베이스나 데이터 디렉터리의 이름을 바꿀 필요도 없습니다.

### 호환 기간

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

### 바뀐 이름

#### 제품 진입점

| 이전 이름 | 새 이름 |
|---|---|
| CLI로 사용하는 `mcp-server`(`projects`, `work-items`, `comments`, `labels`, `sprints`, `search`, `files`, `operation-logs`, `tools`) | 같은 명령어를 갖춘 `sylvode`. 두 이름에서 표준 출력과 종료 코드가 동일함 |
| `config/openpr.toml`, `config/openpr.compose.toml`, `config/openpr.compose.mcp.toml`(기본 탐색) | `config/sylvode.toml`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml` |
| `OPENPR_BIND_HOST`, `OPENPR_API_PORT`, `OPENPR_FRONTEND_PORT`, `MCP_SERVER_PORT`, `OPENPR_RUNTIME_BASE`, `OPENPR_FRONTEND_DOCKERFILE`, `OPENPR_WEBHOOK_PORT`, `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG`(compose 변수) | `SYLVODE_BIND_HOST`, `SYLVODE_API_PORT`, `SYLVODE_FRONTEND_PORT`, `SYLVODE_MCP_PORT`, `SYLVODE_RUNTIME_BASE`, `SYLVODE_FRONTEND_DOCKERFILE`, `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` |
| `openpr://` MCP 리소스 URI | `sylvode://` |
| `openpr-<target>` 릴리스 아카이브 | `sylvode-<target>`(`openpr-<target>` 아카이브에도 같은 바이너리가 들어 있음) |
| 저장소 `https://github.com/sylvode/openpr` | `https://github.com/sylvode/sylvode`. GitHub가 클론, 페치, 웹 링크에 대해 이전 URL을 리디렉션하므로 기존 클론은 그대로 동작합니다. 클론이 새 URL을 가리키도록 하려면 `git remote set-url origin https://github.com/sylvode/sylvode.git`을 실행하세요 |

위의 compose 변수는 `docker compose`와 `scripts/start.sh`만 읽습니다. `api`, `worker`, `mcp-server`는 환경 변수를 전혀 읽지 않으며 모든 설정을 TOML 설정 파일에서 가져옵니다. 데이터베이스 URL, JWT 시크릿, MCP 서버의 API URL, 봇 토큰, 워크스페이스처럼 이전 릴리스에서 환경 변수로 받던 애플리케이션 설정은 이제 그 파일의 키입니다. [설정 레퍼런스](/ko/sylvode/configuration/)를 참조하세요.

Flow 명령어(`features`, `objects`, `collections`, `records`, `collab`, `deliveries`)는 `sylvode`에만 있으며, `serve`는 `mcp-server`에만 있습니다.

#### 웹훅 서비스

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

각 레거시 웹훅 이름은 사용될 때 프로세스당 stderr에 지원 중단 안내를 한 줄 출력합니다. 자세한 내용은 Sylvode Webhook을 참조하세요.

#### 프로토콜 헤더

| 대상 | 새 식별자 | 호환 방식 |
|---|---|---|
| MCP에서 API로 보내는 귀속 헤더 | `X-Sylvode-MCP-Tool`, `X-Sylvode-MCP-Surface` | 1.x 기간 동안 `mcp-server`는 같은 값의 `X-OpenPR-MCP-Tool`과 `X-OpenPR-MCP-Surface`도 함께 보내므로, 새 `mcp-server`가 이전 API를 상대로도 올바르게 귀속됩니다. API는 어느 한 세트만 있어도 받아들입니다. |
| 첨부 파일 패키지 다운로드 헤더 | `X-Sylvode-Attachment-Count`, `X-Sylvode-Attachment-File-Count` | API는 같은 값의 `X-OpenPR-Attachment-Count`와 `X-OpenPR-Attachment-File-Count`도 반환합니다. |
| 발신 웹훅의 `User-Agent` | `Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)` | 이전 토큰은 주석 부분에 남습니다. 아래 [동작 변경](#user-agent)을 참고하세요. |

### 그대로 유지되는 것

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

### 충돌 규칙

이전 입력과 새 입력이 서로 다르면 Sylvode는 추측하지 않고 거부합니다.

- **두 설정 파일이 모두 있는 경우.** `config/sylvode.toml`과 `config/openpr.toml`이 모두 있으면 시작에 실패합니다. 두 파일을 함께 유지하는 동안에는 `--config <path>`로 하나를 명시적으로 선택하세요.
- **compose 변수 충돌.** `SYLVODE_*` 변수와 대응하는 이전 변수가 서로 다른 값으로 설정되어 있으면 `scripts/start.sh`가 오류와 함께 중단됩니다. 값이 같으면 허용됩니다.
- **귀속 헤더 충돌.** 한 필드의 표준 헤더와 레거시 헤더, 또는 둘 중 하나가 반복된 경우의 값이 서로 다르면, API는 하나를 고르지 않고 엔벨로프 코드 `401`로 요청을 거부합니다.
- **웹훅 서명 헤더 충돌.** 서명 헤더들이 서로 다른 서명을 담고 있으면, 그중 하나가 유효하더라도 Sylvode Webhook은 `401`로 요청을 거부합니다.
- **safe-mode 변수 충돌.** `SYLVODE_WEBHOOK_SAFE_MODE`와 `OPENPR_WEBHOOK_SAFE_MODE`의 값이 다르면 Sylvode Webhook은 시작을 거부합니다.

### 동작 변경: 웹훅 User-Agent {#user-agent}

`User-Agent` 헤더는 값을 하나만 담을 수 있으므로 두 이름으로 동시에 보낼 수 없습니다. 이제 발신 웹훅은 다음 값을 보냅니다.

```
User-Agent: Sylvode-Webhook/1.0 (compatible; OpenPR-Webhook/1.0)
```

각 전달 기록과 함께 저장되는 `request_headers`에도 같은 값이 담깁니다.

- 헤더 **어디에서든** `OpenPR-Webhook/1.0`을 찾는 수신 측은 계속 동작합니다.
- 헤더를 `OpenPR-Webhook/1.0`과 **정확히** 비교하거나 `OpenPR-Webhook/`로 **시작하는지** 검사하는 수신 측은 더 이상 일치하지 않습니다. 발신 측을 업그레이드하기 전에 `Sylvode-Webhook/`도 받아들이도록 수정하세요.

### 업그레이드 순서

1. 데이터베이스와 기존 설정을 백업합니다.
2. 새 바이너리를 설치합니다. 기존 `mcp-server` 호출과 이전 설정 파일은 계속 동작하며, 이제 위의 지원 중단 경고를 출력합니다.
3. 스크립트의 `mcp-server <command>`를 `sylvode <command>`로 바꿉니다. 출력과 종료 코드는 동일합니다.
4. 이전 설정을 Sylvode 파일 이름으로 복사하고(예: `config/openpr.toml`을 `config/sylvode.toml`로), 두 파일을 비교한 다음, 기본 탐색에 의존하기 전에 이전 파일을 제거하거나 보관합니다.
5. 충돌하는 값을 정의하지 않도록 하면서 compose 변수를 `SYLVODE_*` 이름으로 옮깁니다. 데이터 디렉터리나 데이터베이스의 이름을 바꿀 필요는 없습니다.
6. `User-Agent`를 정확히 일치 또는 접두사로 비교하는 웹훅 수신 측을 수정합니다.
7. MCP 리소스는 `sylvode://` URI로 읽습니다.

이전 릴리스로 롤백해도 안전합니다. 이전 릴리스는 모든 이전 이름을 유지하며, 새 헤더, 경고, `_meta.deprecation`은 무시합니다.
